using System;
using System.Drawing;
using System.Globalization;

namespace RnoteDeck
{
    // In-memory drawings only. No desktop, registry or active window required.
    internal static class VisionTests
    {
        static void Check(bool success, string reason)
        {
            if (!success) throw new Exception(reason);
        }

        static readonly Preferences Pref = new Preferences();

        static Pixels Draw(int k, bool dark, int side, bool palette, bool brush, int dots)
        {
            using (var bitmap = new Bitmap(650 * k, 735 * k))
            using (var g = Graphics.FromImage(bitmap))
            {
                g.ScaleTransform(k, k);
                g.Clear(dark ? Color.FromArgb(42, 44, 49) : Color.FromArgb(241, 241, 244));
                var ink = dark ? Brushes.White : Brushes.Black;
                if (palette)
                {
                    for (int i = 0; i < 9; i++)
                    {
                        var rgb = Int32.Parse(Pref.colors[i].Substring(1, 6), NumberStyles.HexNumber);
                        using (var fill = new SolidBrush(Color.FromArgb(255, Color.FromArgb(rgb))))
                            g.FillRectangle(fill, 166 + 40 * i - 17, 90 - 17, 34, 34);
                    }
                }
                if (brush) g.FillRectangle(ink, side - 7, 389 - 240 - 13, 14, 26);
                // The eraser can still have controls that resemble a gear, +/- and dots.
                g.FillRectangle(ink, side - 5, 389 - 202 - 5, 11, 11);
                g.FillRectangle(ink, side - 5, 389 - 155 - 1, 11, 2);
                g.FillRectangle(ink, side - 1, 389 - 155 - 5, 2, 11);
                g.FillRectangle(ink, side - 5, 389 - 89 - 1, 11, 2);
                for (int i = 0; i < dots; i++)
                {
                    int r = 2 + i * 4;
                    g.FillEllipse(ink, side - r, 389 + (i - 1) * 45 - r, 2 * r, 2 * r);
                }
                return new Pixels(bitmap, Point.Empty);
            }
        }

        static bool Palette(Toolbar toolbar, Pixels p, int k, Preferences pref)
        {
            return toolbar.FindPalette(p, pref, 170 * k, 86 * k, 40 * k, 84 * k, 12 * k, 12 * k);
        }

        static bool Widths(Toolbar toolbar, Pixels p, int k, int x)
        {
            return toolbar.FindWidths(p, (x + 3) * k, 379 * k, k, 45 * k, 10 * k, 18 * k);
        }

        static void Match(int k, bool dark, int x)
        {
            var p = Draw(k, dark, x, true, true, 3);
            var toolbar = new Toolbar();
            Check(Palette(toolbar, p, k, Pref), "palette");
            Check(Widths(toolbar, p, k, x), "widths");
            Check(Math.Abs(toolbar.Stroke.X - 82 * k) <= 3 * k, "stroke position");
            for (int i = 0; i < 9; i++)
                Check(Math.Abs(toolbar.Colors[i].X - (166 + 40 * i) * k) <= 3 * k &&
                    Math.Abs(toolbar.Colors[i].Y - 90 * k) <= 3 * k, "palette position");
            for (int i = 0; i < 3; i++)
                Check(Math.Abs(toolbar.Widths[i].X - x * k) <= 2 * k &&
                    Math.Abs(toolbar.Widths[i].Y - (344 + i * 45) * k) <= 2 * k, "width position");

            var points = new [] { toolbar.Stroke, toolbar.Colors[0], toolbar.Colors[8],
                toolbar.Widths[0], toolbar.Widths[2] };
            var map = Layout.FromPoints(points, p.Bounds.Size, k);
            Check(map.Valid && map.PitchX == 40 * k && map.PitchY == 45 * k, "setup pitches");
            Check((map.SideOffset > 0) == (x == 51), "side anchor");
            points[2] = points[1];
            try { Layout.FromPoints(points, p.Bounds.Size, k); throw new Exception("collapsed palette"); }
            catch (Refusal reason) { Check(reason.Message == "layout", "invalid setup"); }
        }

        // A geometric test pattern, independent of the installed Rnote theme.
        // Keep the entire sequence in a narrow strip at a non-zero window offset.
        static Pixels Tools(int k, bool dark, bool selected, bool arrows, bool target, bool duplicate)
        {
            using (var bitmap = new Bitmap(92 * k, 470 * k))
            using (var g = Graphics.FromImage(bitmap))
            {
                var ink = dark ? Brushes.White : Brushes.Black;
                var button = dark ? Brushes.DimGray : Brushes.Gainsboro;
                g.Clear(dark ? Color.FromArgb(42, 44, 49) : Color.WhiteSmoke);
                g.ScaleTransform(k, k);
                foreach (int y in duplicate ? new [] { 200, 411 } : new [] { 200 })
                {
                    if (selected) g.FillRectangle(button, 30, y - 17, 42, 34);
                    g.FillRectangle(ink, 46, y - 141 - 5, 11, 11);
                    if (arrows)
                    {
                        g.FillRectangle(ink, 43, y - 94 - 1, 16, 2);
                        g.FillRectangle(ink, 50, y - 94 - 8, 2, 16);
                    }
                    g.FillRectangle(ink, 46, y - 47 - 5, 10, 10);
                    if (!target) continue;
                    for (int dy = -9 * k; dy < 9 * k; dy++)
                    for (int dx = -9 * k; dx < 9 * k; dx++)
                    {
                        double r = Math.Sqrt(Math.Pow(dx + .5, 2) + Math.Pow(dy + .5, 2)) / k;
                        if (r <= 1.1 || (r >= 1.8 && r <= 3.2) || (r >= 6 && r <= 8))
                            bitmap.SetPixel(51 * k + dx, y * k + dy, dark ? Color.White : Color.Black);
                    }
                }
                return new Pixels(bitmap, new Point(400, 62));
            }
        }

        static void CheckLaser()
        {
            foreach (int k in new [] { 1, 2 })
            foreach (bool dark in new [] { false, true })
            foreach (bool selected in new [] { false, true })
            {
                var pixels = Tools(k, dark, selected, true, true, false);
                var center = new Point(400 + k * 51, 62 + k * 200);
                var match = Laser.Find(pixels, k);
                Check(match.HasValue && Math.Abs(match.Value.X - center.X) <= 1 &&
                    Math.Abs(match.Value.Y - center.Y) <= 1, "laser position");
                Check(Laser.Highlighted(pixels, center, k) == selected, "laser highlight");
            }
            Check(!Laser.Find(Tools(1, false, false, false, true, false), 1).HasValue, "isolated target");
            Check(!Laser.Find(Tools(1, false, true, true, false, false), 1).HasValue, "covered laser");
            Check(!Laser.Find(Tools(1, true, false, true, true, true), 1).HasValue, "ambiguous targets");
        }

        public static void Main()
        {
            CheckLaser();
            foreach (int k in new [] { 1, 2 })
            foreach (bool dark in new [] { false, true })
            foreach (int x in new [] { 51, 599 }) Match(k, dark, x);

            Check(!Palette(new Toolbar(), Draw(1, false, 51, false, true, 3), 1, Pref), "hidden palette");
            Check(!Widths(new Toolbar(), Draw(1, true, 51, true, false, 3), 1, 51), "eraser lookalike");
            Check(!Widths(new Toolbar(), Draw(1, false, 51, true, true, 1), 1, 51), "missing dots");
            var uncertain = new Preferences();
            for (int i = 0; i < 8; i++) uncertain.colors[i] = "#00000000";
            Check(!Palette(new Toolbar(), Draw(1, true, 51, true, true, 3), 1, uncertain), "invisible colors");

            Check(Preferences.Rgba("(1, 0.5, 0, 0.2)", "x") == "#FF800033", "custom swatch");
            foreach (var s in new [] { null, "()", "(0,0,0)", "(NaN,0,0,1)", "(2,0,0,1)" })
                Check(Preferences.Rgba(s, "fallback") == "fallback", "invalid swatch");
            Console.WriteLine("OK");
        }
    }
}
