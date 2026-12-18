using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

namespace RnoteDeck
{
    // Five anchors relative to the window. Saved values are search hints.
    // They never authorize a click on their own.
    internal sealed class Layout
    {
        public double DpiScale { get; set; }
        public double PaletteOffset { get; set; }
        public double PaletteY { get; set; }
        public double PitchX { get; set; }
        public double StrokeOffset { get; set; }
        public double SideOffset { get; set; }
        public double MiddleOffset { get; set; }
        public double PitchY { get; set; }

        public static Layout Standard(bool rightHanded)
        {
            return new Layout { DpiScale = 1, PaletteOffset = -138.5, PaletteY = 91, PitchX = 40,
                StrokeOffset = 84, SideOffset = rightHanded ? 51 : -51, MiddleOffset = 22, PitchY = 45 };
        }

        public static Layout FromPoints(Point[] points, Size size, double dpi)
        {
            if (points.Length != 5) throw new Refusal("layout");
            double sx = (points[2].X - points[1].X) / 8.0;
            double sy = (points[4].Y - points[3].Y) / 2.0;
            double x = (points[3].X + points[4].X) / 2.0;
            var map = new Layout {
                DpiScale = dpi, PaletteOffset = points[1].X - size.Width / 2.0,
                PaletteY = (points[0].Y + points[1].Y + points[2].Y) / 3.0,
                PitchX = sx, StrokeOffset = points[1].X - points[0].X,
                SideOffset = x < size.Width / 2.0 ? x : x - size.Width,
                MiddleOffset = (points[3].Y + points[4].Y - size.Height) / 2.0, PitchY = sy
            };
            if (!map.Valid || Math.Abs(points[3].X - points[4].X) > sx * .55 ||
                Math.Abs(points[1].Y - points[2].Y) > sx * .55 ||
                Math.Abs(points[0].Y - map.PaletteY) > sx * .55) throw new Refusal("layout");
            return map;
        }

        internal bool Valid
        {
            get {
                return DpiScale >= 1 && DpiScale <= 5 && PitchX >= 30 && PitchX <= 200 &&
                    PitchY >= PitchX * .82 && PitchY <= PitchX * 1.48 &&
                    StrokeOffset >= PitchX * 1.65 && StrokeOffset <= PitchX * 2.55 &&
                    Math.Abs(SideOffset) >= 20 && Math.Abs(SideOffset) <= 2000 &&
                    Math.Abs(PaletteOffset) <= 2000 && PaletteY > 0 && PaletteY < 1300 &&
                    Math.Abs(MiddleOffset) < 1200;
            }
        }

        static readonly string Folder = Path.Combine(Environment.GetFolderPath(
            Environment.SpecialFolder.LocalApplicationData), "RnoteStreamDeck");
        static readonly string FileName = Path.Combine(Folder, "layout-v1.json");

        public void Save()
        {
            Directory.CreateDirectory(Folder);
            string temp = Path.Combine(Folder, Guid.NewGuid().ToString("N") + ".tmp");
            File.WriteAllText(temp, Program.Json.Serialize(this));
            if (File.Exists(FileName)) File.Replace(temp, FileName, null);
            else File.Move(temp, FileName);
        }

        public static Layout Read()
        {
            try
            {
                if (!File.Exists(FileName) || new FileInfo(FileName).Length > 4096) return null;
                var value = Program.Json.Deserialize<Layout>(File.ReadAllText(FileName));
                return value != null && value.Valid ? value : null;
            }
            catch (Exception) { return null; }
        }
    }

    // Only the toolbar bands are sampled during key presses. Pixels are
    // transient. Neither window titles nor document contents go into settings.
    internal sealed class Pixels
    {
        private readonly int[] buffer;
        public readonly Rectangle Bounds;

        public Pixels(Bitmap image, Point origin)
        {
            Bounds = new Rectangle(origin, image.Size);
            var data = image.LockBits(new Rectangle(Point.Empty, image.Size),
                ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            try
            {
                buffer = new int[image.Width * image.Height];
                Marshal.Copy(data.Scan0, buffer, 0, buffer.Length);
            }
            finally { image.UnlockBits(data); }
        }

        public static Pixels Read(RnoteWindow window, Rectangle band)
        {
            window.Check();
            band.Intersect(new Rectangle(Point.Empty, window.Bounds.Size));
            if (band.Width < 1 || band.Height < 1) throw new Refusal("layout");
            using (var bitmap = new Bitmap(band.Width, band.Height))
            {
                using (var g = Graphics.FromImage(bitmap))
                    g.CopyFromScreen(window.Bounds.X + band.X, window.Bounds.Y + band.Y,
                        0, 0, band.Size, CopyPixelOperation.SourceCopy);
                window.Check();
                return new Pixels(bitmap, band.Location);
            }
        }

        public int At(int x, int y)
        {
            if (!Bounds.Contains(x, y)) return -1;
            return buffer[(y - Bounds.Y) * Bounds.Width + (x - Bounds.X)] & 0xFFFFFF;
        }

        public static int Distance(int a, int b)
        {
            if (a < 0 || b < 0) return 765;
            return Math.Abs((a >> 16) - (b >> 16)) + Math.Abs(((a >> 8) & 255) - ((b >> 8) & 255)) +
                Math.Abs((a & 255) - (b & 255));
        }
    }

    internal sealed class Toolbar
    {
        public Point Stroke;
        public readonly Point[] Colors = new Point[9];
        public readonly Point[] Widths = new Point[3];
        public bool PaletteFound, BrushFound;
        public double Scale;
        static int R(double n) { return (int)Math.Round(n, MidpointRounding.AwayFromZero); }

        // Check the whole row including the gaps. A single matching patch
        // of color in the document is never sufficient.
        public bool FindPalette(Pixels pixels, Preferences pref, int expectedX, int expectedY,
                                double pitch, double strokeOffset, int reachX, int reachY)
        {
            var rgb = new int[9];
            var offsets = new int[9];
            int solid = 0;
            for (int i = 0; i < 9; i++)
            {
                offsets[i] = R(i * pitch);
                rgb[i] = Convert.ToInt32(pref.colors[i].Substring(7), 16) >= 235 ?
                    Int32.Parse(pref.colors[i].Substring(1, 6), NumberStyles.HexNumber) : -1;
                if (rgb[i] != -1) solid++;
            }
            int inset = R(.29 * pitch), gap = R(.50 * pitch), step = Math.Max(1, R(pitch / 20));
            double best = Double.MinValue;
            int left = Math.Max(pixels.Bounds.Left + R(strokeOffset), expectedX - reachX);
            int right = Math.Min(pixels.Bounds.Right - offsets[8] - inset - 1, expectedX + reachX);
            int top = Math.Max(pixels.Bounds.Top + inset, expectedY - reachY);
            int bottom = Math.Min(pixels.Bounds.Bottom - inset - 1, expectedY + reachY);
            for (int y = top; y <= bottom; y += step)
            for (int x = left; x <= right; x += step)
            {
                int matches = 0, edges = 0, outside = 0, stable = 0;
                for (int i = 0; i < 9; i++)
                {
                    int cx = x + offsets[i], color = pixels.At(cx, y);
                    if (rgb[i] >= 0 && Pixels.Distance(color, rgb[i]) <= 66) matches++;
                    if (matches + (8 - i) < solid - 1) break;
                    if (Pixels.Distance(color, pixels.At(cx + inset, y - inset)) < 60 &&
                        Pixels.Distance(color, pixels.At(cx - inset, y + inset)) < 60) stable++;
                    if (Pixels.Distance(color, pixels.At(cx - gap, y)) > 76 &&
                        Pixels.Distance(color, pixels.At(cx + gap, y)) > 76) edges++;
                    if (Pixels.Distance(color, pixels.At(cx, y - gap)) > 76 &&
                        Pixels.Distance(color, pixels.At(cx, y + gap)) > 76) outside++;
                }
                if (matches < Math.Max(3, solid - 1) || stable < 6 || edges < 4 || outside < 4) continue;
                double score = matches * 20 + stable * 2 + edges * 3 + outside * 3 -
                    (Math.Abs(x - expectedX) + Math.Abs(y - expectedY)) / pitch;
                if (score <= best) continue;
                best = score;
                PaletteFound = true;
                for (int i = 0; i < 9; i++) Colors[i] = new Point(x + offsets[i], y);
                Stroke = new Point(x - R(strokeOffset), y);
            }
            return PaletteFound;
        }

        static bool Mark(Pixels pixels, int x, int y, double s, bool plus)
        {
            int ink = pixels.At(x, y), pad = R(9 * s), d = Math.Max(2, R(3 * s));
            int bg = pixels.At(x + pad, y);
            if (ink < 0 || bg < 0 || Pixels.Distance(ink, bg) < 190 ||
                Pixels.Distance(bg, pixels.At(x - pad, y)) > 65) return false;
            if (Pixels.Distance(ink, pixels.At(x - d, y)) > 135 ||
                Pixels.Distance(ink, pixels.At(x + d, y)) > 135) return false;
            int vertical = plus ? ink : bg;
            return Pixels.Distance(vertical, pixels.At(x, y - d)) <= 135 &&
                Pixels.Distance(vertical, pixels.At(x, y + d)) <= 135 &&
                Pixels.Distance(bg, pixels.At(x + d, y + d)) < 65;
        }

        static bool HasGear(Pixels pixels, int x, int y, double scale)
        {
            // The gear above the width control distinguishes a brush from
            // an eraser. Compare local contrast, not light/dark theme colors.
            int bg = pixels.At(x - R(12 * scale), y), edges = 0;
            if (bg < 0) return false;
            for (int dx = -7; dx <= 7; dx++)
            for (int dy = -7; dy <= 7; dy++)
                if (Pixels.Distance(bg, pixels.At(x + R(dx * scale), y + R(dy * scale))) > 160) edges++;
            if (edges < 86 || edges > 192) return false;
            // Eraser controls have similar +/- glyphs, but never a large
            // 32 px brush sample above their mode picker.
            int brush = y - R(38 * scale);
            int sample = pixels.At(x - R(18 * scale), brush);
            int dark = 0, rim = 0;
            if (sample < 0 || brush - R(16 * scale) < pixels.Bounds.Top) return false;
            for (int dx = -15; dx <= 15; dx++)
            for (int dy = -15; dy <= 15; dy++)
            {
                if (Pixels.Distance(sample, pixels.At(x + R(dx * scale), brush + R(dy * scale))) < 170)
                    continue;
                dark++;
                if (Math.Abs(dx) >= 10 || Math.Abs(dy) >= 10) rim++;
            }
            return dark >= 142 && dark < 730 && rim >= 45;
        }

        public bool FindWidths(Pixels pixels, int expectedX, int expectedY, double scale,
                               double pitch, int reachX, int reachY)
        {
            double best = Double.MaxValue;
            int top = Math.Max(pixels.Bounds.Top + R(258 * scale), expectedY - reachY);
            int bottom = Math.Min(pixels.Bounds.Bottom - R(pitch + 14 * scale), expectedY + reachY);
            for (int cy = top; cy <= bottom; cy++)
            for (int x = expectedX - reachX; x <= expectedX + reachX; x++)
            {
                int plus = cy - R(155 * scale), minus = cy - R(89 * scale);
                if (!Mark(pixels, x, plus, scale, true) || !Mark(pixels, x, minus, scale, false) ||
                    !HasGear(pixels, x, cy - R(202 * scale), scale)) continue;
                int dots = 0;
                for (int i = -1; i <= 1; i++)
                {
                    int y = cy + R(i * pitch), pad = R(17 * scale);
                    int ink = pixels.At(x, y), bg = pixels.At(x - pad, y);
                    if (ink >= 0 && bg >= 0 && Pixels.Distance(ink, bg) > 160 &&
                        Pixels.Distance(bg, pixels.At(x + pad, y)) < 78) dots++;
                }
                if (dots < 2) continue;
                double score = Math.Abs(x - expectedX) + Math.Abs(cy - expectedY) - dots * scale * 5;
                if (score >= best) continue;
                best = score;
                BrushFound = true;
                for (int i = 0; i < 3; i++) Widths[i] = new Point(x, cy + R((i - 1) * pitch));
            }
            return BrushFound;
        }

        public static Toolbar Locate(RnoteWindow w, Layout hint, Preferences pref, bool checkBrush)
        {
            var size = w.Bounds.Size;
            var layouts = new List<Layout>();
            if (hint != null) layouts.Add(hint);
            layouts.Add(Layout.Standard(pref.rightHanded));
            foreach (var map in layouts)
            {
                var scales = new [] { w.Scale / map.DpiScale, Math.Round(w.Scale) / map.DpiScale, 1.0 };
                var tried = new HashSet<int>();
                foreach (double ratio in scales)
                {
                    double step = map.PitchX * ratio, s = step / 40;
                    if (s < .76 || !tried.Add(R(step * 10))) continue;
                    var found = new Toolbar { Scale = s };
                    int px = R(size.Width / 2.0 + map.PaletteOffset * ratio);
                    int py = R(map.PaletteY * ratio);
                    int reachX = R(215 * s), reachY = R(85 * s);
                    int left = px - R(100 * s) - reachX;
                    var top = Pixels.Read(w, new Rectangle(left, py - reachY - R(24 * s),
                        R(455 * s) + 2 * reachX, 2 * reachY + R(48 * s)));
                    if (!found.FindPalette(top, pref, px, py, step, map.StrokeOffset * ratio, reachX, reachY))
                        continue;
                    if (!checkBrush) return found;
                    int wx = R(map.SideOffset * ratio) + (map.SideOffset < 0 ? size.Width : 0);
                    int wy = R(size.Height / 2.0 + map.MiddleOffset * ratio);
                    int dx = R(22 * s), dy = R(160 * s);
                    var side = Pixels.Read(w, new Rectangle(wx - R(43 * s), wy - dy - R(264 * s),
                        R(86 * s), 2 * dy + R(340 * s)));
                    if (found.FindWidths(side, wx, wy, s, map.PitchY * ratio, dx, dy)) return found;
                }
            }
            throw new Refusal("layout");
        }

        public static void Apply(RnoteWindow window, string action, int slot)
        {
            if (slot < 1 || slot > (action == "color" ? 9 : 3)) throw new Refusal("invalid");
            var pref = Preferences.Read();
            var map = Layout.Read();
            bool alreadyBrush = true;
            try { Locate(window, map, pref, true); }
            catch (Refusal reason)
            {
                if (reason.Message != "layout") throw;
                alreadyBrush = false;
                Locate(window, map, pref, false);
            }
            window.Shortcut("brush");
            Toolbar tools = null;
            // GTK animates the tool transition. Recheck the live controls
            // rather than clicking at a fixed delay or using a stale target.
            for (int attempt = 0; attempt < 6 && tools == null; attempt++)
            {
                Thread.Sleep(attempt == 0 ? (alreadyBrush ? 30 : 225) : 65);
                try
                {
                    var first = Locate(window, map, pref, true);
                    Thread.Sleep(35);
                    var second = Locate(window, map, pref, true);
                    if (first.Widths[1] == second.Widths[1] && first.Stroke == second.Stroke) tools = second;
                }
                catch (Refusal reason) { if (reason.Message != "layout") throw; }
            }
            if (tools == null) throw new Refusal("layout");
            if (action == "width")
            {
                window.Click(tools.Widths[slot - 1]);
                return;
            }
            window.Click(tools.Stroke);
            Thread.Sleep(35);
            var verified = Locate(window, map, pref, true);
            if (tools.Stroke != verified.Stroke) throw new Refusal("layout");
            window.Click(verified.Colors[slot - 1]);
        }
    }
}
