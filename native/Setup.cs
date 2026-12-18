using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Threading;
using System.Windows.Forms;

namespace RnoteDeck
{
    // One temporary, in-memory view. Mouse input is handled by this form,
    // so marking a location never draws on the user's document.
    internal sealed class Setup : Form
    {
        readonly RnoteWindow window;
        readonly Bitmap snapshot;
        readonly bool cs;
        readonly Point[] points = new Point[5];
        readonly System.Windows.Forms.Timer timeout = new System.Windows.Forms.Timer();
        readonly string[] steps;
        readonly string[] hints;
        readonly double scale;
        int step;
        bool invalid;
        Toolbar preview;
        Layout candidate;
        Rectangle card, back, close, save;
        int U(double value) { return (int)Math.Round(value * scale); }
        string T(string en, string cz) { return cs ? cz : en; }

        Setup(RnoteWindow target, bool czech)
        {
            window = target;
            cs = czech;
            scale = Math.Max(.85, Math.Min(target.Scale, Math.Min(target.Bounds.Width / 560.0, target.Bounds.Height / 520.0)));
            steps = cs ? new [] {
                "Označte barvu tahu", "Označte první barvu", "Označte poslední barvu",
                "Označte první tloušťku", "Označte třetí tloušťku", "Zkontrolujte polohy"
            } : new [] {
                "Mark the stroke color", "Mark the first swatch", "Mark the last swatch",
                "Mark the first width", "Mark the third width", "Check the markers"
            };
            hints = cs ? new [] {
                "Klikněte na ikonu pera vlevo od barevné řady.",
                "Klikněte do středu prvního políčka za oddělovačem.",
                "Klikněte do středu devátého políčka v řadě.",
                "Klikněte na horní tečku pod tlačítkem mínus.",
                "Klikněte na spodní tečku ve stejné řadě.",
                "Značky musí sedět na tahu, 9 barvách a 3 tloušťkách."
            } : new [] {
                "Click the pen icon on the left of the color row.",
                "Click the center of the first swatch after the divider.",
                "Click the center of the ninth swatch in the row.",
                "Click the first dot below the minus button.",
                "Click the bottom dot in the same column.",
                "Check the stroke icon, nine swatches and three widths."
            };
            FormBorderStyle = FormBorderStyle.None;
            AutoScaleMode = AutoScaleMode.None;
            StartPosition = FormStartPosition.Manual;
            Bounds = target.Bounds;
            DoubleBuffered = true;
            KeyPreview = true;
            Text = "Rnote for Stream Deck";
            TopMost = true;
            Cursor = Cursors.Cross;
            snapshot = new Bitmap(Width, Height);
            using (var g = Graphics.FromImage(snapshot))
                g.CopyFromScreen(target.Bounds.Location, Point.Empty, target.Bounds.Size, CopyPixelOperation.SourceCopy);
            target.Check();
            card = new Rectangle((Width - U(384)) / 2, Math.Max(U(164), (Height - U(178)) / 2), U(384), U(178));
            if (card.Bottom > Height - U(10)) card.Y = Height - card.Height - U(10);
            back = new Rectangle(card.X + U(18), card.Bottom - U(49), U(90), U(32));
            close = new Rectangle(card.Right - U(115), back.Y, U(97), back.Height);
            save = new Rectangle(card.Right - U(222), back.Y, U(98), back.Height);
            timeout.Interval = 120000;
            timeout.Tick += delegate { DialogResult = DialogResult.Cancel; };
            timeout.Start();
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                timeout.Dispose();
                if (snapshot != null) snapshot.Dispose();
            }
            base.Dispose(disposing);
        }

        void Label(Graphics g, string value, Rectangle box, float size, Color ink, bool bold, bool center)
        {
            using (var font = new Font("Segoe UI", U(size), bold ? FontStyle.Bold : FontStyle.Regular, GraphicsUnit.Pixel))
            {
                var flags = TextFormatFlags.NoPadding | TextFormatFlags.NoPrefix | TextFormatFlags.WordBreak;
                if (center) flags |= TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter;
                TextRenderer.DrawText(g, value, font, box, ink, flags);
            }
        }

        void Button(Graphics g, Rectangle box, string caption, bool primary)
        {
            using (var bg = new SolidBrush(primary ? Color.FromArgb(86, 230, 191) : Color.FromArgb(52, 65, 81)))
                g.FillRectangle(bg, box);
            Label(g, caption, box, 13, primary ? Color.FromArgb(8, 24, 35) : Color.White, true, true);
        }

        void Marker(Graphics g, Point p, int number)
        {
            int radius = U(11);
            var r = new Rectangle(p.X - radius, p.Y - radius, radius * 2, radius * 2);
            using (var ring = new Pen(Color.FromArgb(61, 249, 191), Math.Max(2, U(2))))
            using (var fill = new SolidBrush(Color.FromArgb(225, 15, 29, 46)))
            {
                g.FillEllipse(fill, r);
                g.DrawEllipse(ring, r);
            }
            Label(g, number == 0 ? "+" : number.ToString(), r, 12, Color.White, true, true);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.DrawImageUnscaled(snapshot, 0, 0);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            if (preview == null)
                for (int i = 0; i < step; i++) Marker(g, points[i], i + 1);
            else
            {
                Marker(g, preview.Stroke, 0);
                for (int i = 0; i < 9; i++) Marker(g, preview.Colors[i], i + 1);
                for (int i = 0; i < 3; i++) Marker(g, preview.Widths[i], i + 1);
            }
            using (var bg = new SolidBrush(Color.FromArgb(21, 33, 48))) g.FillRectangle(bg, card);
            int x = card.Left + U(18), y = card.Top + U(15), w = card.Width - U(36);
            var accent = Color.FromArgb(86, 230, 191);
            Label(g, "RNOTE    /    " + T("SETUP", "NASTAVENÍ") + "    " + Math.Min(step + 1, 5) + " / 5",
                new Rectangle(x, y, w, U(21)), 12, accent, true, false);
            Label(g, invalid ? T("Check these points", "Zkontrolujte body") : steps[step],
                new Rectangle(x, y + U(22), w, U(32)), 21, Color.White, true, false);
            string hint = invalid ?
                T("The brush controls did not match. Reset and mark the centers, or cancel and show the brush panels.",
                  "Panel pera nesouhlasí. Zkuste znovu označit středy, nebo zrušte průvodce a zobrazte panely pera.")
                : hints[step];
            Label(g, hint, new Rectangle(x, y + U(57), w, U(54)), 14, Color.FromArgb(209, 224, 240), false, false);
            if (step > 0) Button(g, back, invalid ? T("Reset", "Znovu") : T("Back", "Zpět"), false);
            if (preview != null) Button(g, save, T("Save", "Uložit"), true);
            Button(g, close, T("Cancel", "Zrušit"), false);
        }

        void Undo()
        {
            step = invalid ? 0 : Math.Max(0, step - 1);
            preview = null;
            invalid = false;
            Invalidate();
        }

        void Review()
        {
            try
            {
                var map = RnoteDeck.Layout.FromPoints(points, snapshot.Size, window.Scale);
                var pixels = new Pixels(snapshot, Point.Empty);
                var pref = Preferences.Read();
                double measured = map.PitchX / 40;
                foreach (double s in new [] { window.Scale, Math.Round(window.Scale), 1.0, measured })
                {
                    if (Math.Abs(s - measured) > .09 * s) continue;
                    var fit = new Toolbar();
                    int range = (int)Math.Round(16 * s);
                    int wx = (points[3].X + points[4].X) / 2, wy = (points[3].Y + points[4].Y) / 2;
                    if (!fit.FindPalette(pixels, pref, points[1].X, points[1].Y, 40 * s, 84 * s, range, range) ||
                        !fit.FindWidths(pixels, wx, wy, s, 45 * s, range, range)) continue;
                    if (Math.Abs(fit.Stroke.X - points[0].X) > range || Math.Abs(fit.Stroke.Y - points[0].Y) > range)
                        throw new Refusal("layout");
                    candidate = RnoteDeck.Layout.FromPoints(new [] { fit.Stroke, fit.Colors[0], fit.Colors[8],
                        fit.Widths[0], fit.Widths[2] }, snapshot.Size, window.Scale);
                    preview = fit;
                    return;
                }
                invalid = true;
            }
            catch (Refusal) { invalid = true; }
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Right) { Undo(); return; }
            if (e.Button != MouseButtons.Left) return;
            if (close.Contains(e.Location)) { DialogResult = DialogResult.Cancel; return; }
            if (back.Contains(e.Location)) { Undo(); return; }
            if (preview != null && save.Contains(e.Location)) { DialogResult = DialogResult.OK; return; }
            if (card.Contains(e.Location) || step == points.Length) return;
            points[step++] = e.Location;
            if (step == points.Length) Review();
            Invalidate();
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Escape) DialogResult = DialogResult.Cancel;
            if (e.KeyCode == Keys.Back) Undo();
            if (e.KeyCode == Keys.Enter && preview != null) DialogResult = DialogResult.OK;
        }

        public static void Run(bool czech)
        {
            Application.EnableVisualStyles();
            RnoteWindow target = null;
            // Clicking Setup in the inspector gives Stream Deck the focus.
            // Wait for the user to deliberately return to Rnote.
            for (int i = 0; i < 200; i++)
            {
                try { target = new RnoteWindow(); break; }
                catch (Refusal) { Thread.Sleep(100); }
            }
            if (target == null) throw new Refusal("inactive");
            Thread.Sleep(350);
            target.Shortcut("brush");
            Thread.Sleep(400);
            target.Check();
            using (var wizard = new Setup(target, czech))
            {
                if (wizard.ShowDialog() != DialogResult.OK || wizard.preview == null) throw new Refusal("cancelled");
                wizard.candidate.Save();
            }
        }
    }
}
