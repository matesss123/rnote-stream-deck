using System;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;

namespace RnoteDeck
{
    internal sealed class Request
    {
        public int id { get; set; }
        public string action { get; set; }
        public int slot { get; set; }
        public string language { get; set; }
        public long issued { get; set; }
    }

    internal static class Program
    {
        internal static readonly JavaScriptSerializer Json =
            new JavaScriptSerializer { MaxJsonLength = 4096, RecursionLimit = 8 };

        static object Execute(Request req)
        {
            if (req.action == "preferences") return Preferences.Read();
            if (req.action == "status") return new { calibrated = Layout.Read() != null };
            if (req.action == "calibrate")
            {
                Setup.Run(req.language == "cs");
                return new { calibrated = true };
            }
            if (req.issued > 0 && DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() - req.issued > 700)
                throw new Refusal("busy");
            var view = new RnoteWindow();
            if (req.action == "inspect")
                return new { width = view.Bounds.Width, height = view.Bounds.Height, scale = view.Scale, keyboard = view.Language };
            if (req.action == "locate" || req.action == "palette")
            {
                var match = Toolbar.Locate(view, Layout.Read(), Preferences.Read(), req.action == "locate");
                return new { stroke = match.Stroke, first = match.Colors[0], width = match.Widths[1] };
            }
            if (req.action == "laser") Laser.Apply(view);
            else if (req.action == "color" || req.action == "width") Toolbar.Apply(view, req.action, req.slot);
            else view.Shortcut(req.action);
            return null;
        }

        [STAThread]
        public static void Main()
        {
            Console.InputEncoding = new UTF8Encoding(false);
            Console.OutputEncoding = new UTF8Encoding(false);
            string line;
            while ((line = Console.ReadLine()) != null)
            {
                int id = 0;
                try
                {
                    var req = Json.Deserialize<Request>(line);
                    if (req == null || req.action == null) throw new Refusal("invalid");
                    id = req.id;
                    var result = Execute(req);
                    Console.WriteLine(Json.Serialize(new { id, ok = true, result }));
                }
                catch (Refusal reason)
                {
                    Console.WriteLine(Json.Serialize(new { id, ok = false, error = reason.Message }));
                }
                catch (Exception)
                {
                    Console.WriteLine(Json.Serialize(new { id, ok = false, error = "unavailable" }));
                }
            }
        }
    }
}
