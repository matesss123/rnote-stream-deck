using System;
using System.Collections.Generic;
using System.Drawing;
using System.Threading;

namespace RnoteDeck
{
    // Ctrl+6 restores the last utility tool. Rnote 0.14.2 has no accelerator
    // for the Laser subtool, so confirm the actual Tools column before input.
    internal static class Laser
    {
        static int R(double n) { return (int)Math.Round(n, MidpointRounding.AwayFromZero); }

        // Icon coordinates are relative to the center between the middle pixels.
        struct Icon
        {
            readonly Pixels pixels;
            readonly int x, y, background;
            readonly double scale;

            public Icon(Pixels p, int cx, int cy, double s)
            {
                pixels = p;
                x = cx;
                y = cy;
                scale = s;
                background = p.At(cx - R(13 * s), cy);
            }

            public bool Ink(double dx, double dy)
            {
                int color = pixels.At(x + (int)Math.Floor(dx * scale), y + (int)Math.Floor(dy * scale));
                return color >= 0 && background >= 0 && Pixels.Distance(color, background) > 160;
            }

            public bool Area(int min, int max)
            {
                int count = 0;
                for (int i = -8; i < 8; i++)
                for (int j = -8; j < 8; j++)
                    if (Ink(i + .5, j + .5)) count++;
                return count >= min && count <= max;
            }

            public bool Target()
            {
                if (!Ink(.5, .5) || !Ink(-.5, -.5) || Ink(4.5, .5) || Ink(-4.5, -.5)) return false;
                int rim = 0, clear = 0, inner = 0;
                for (int i = 0; i < 16; i++)
                {
                    double angle = Math.PI * i / 8;
                    double dx = Math.Cos(angle), dy = Math.Sin(angle);
                    if (Ink(dx * 7, dy * 7)) rim++;
                    if (!Ink(dx * 4.5, dy * 4.5)) clear++;
                    if (i % 4 == 0 && Ink(dx * 2.5, dy * 2.5)) inner++;
                }
                return rim >= 13 && clear >= 13 && inner >= 3;
            }

            public bool Move()
            {
                return Ink(.5, .5) && Ink(-5, .5) && Ink(5, .5) && Ink(.5, 5) && Ink(.5, -5)
                    && !Ink(4, 4) && !Ink(-4, -4) && Area(48, 132);
            }
        }

        internal static Point? Find(Pixels p, double scale)
        {
            int pad = R(15 * scale);
            int top = p.Bounds.Top + R(152 * scale), bottom = p.Bounds.Bottom - pad;
            Point? candidate = null;
            for (int y = top; y < bottom; y++)
            for (int x = p.Bounds.Left + pad; x < p.Bounds.Right - pad; x++)
            {
                int bg = p.At(x - R(13 * scale), y);
                if (Pixels.Distance(p.At(x, y), bg) < 160 ||
                    Pixels.Distance(bg, p.At(x + R(13 * scale), y)) > 95) continue;
                if (!new Icon(p, x, y, scale).Target()) continue;
                // Rnote stacks the gear, four-way arrows, magnifier and
                // bullseye 47 logical pixels apart on both sides of the window.
                if (!new Icon(p, x, y - R(94 * scale), scale).Move() ||
                    !new Icon(p, x, y - R(47 * scale), scale).Area(82, 190) ||
                    !new Icon(p, x, y - R(141 * scale), scale).Area(76, 182)) continue;
                if (candidate.HasValue && (Math.Abs(candidate.Value.X - x) > scale ||
                    Math.Abs(candidate.Value.Y - y) > scale)) return null;
                if (!candidate.HasValue) candidate = new Point(x, y);
            }
            return candidate;
        }

        static Point? Locate(RnoteWindow window, bool left, out double scale)
        {
            var size = window.Bounds.Size;
            var tried = new HashSet<int>();
            foreach (double s in new [] { window.Scale, Math.Round(window.Scale), 1.0 })
            {
                if (!tried.Add(R(s * 100))) continue;
                int width = R(92 * s), center = size.Height / 2 - R(46 * s);
                int reach = R(145 * s);
                var strip = new Rectangle(left ? 0 : size.Width - width, center - reach - R(154 * s),
                    width, 2 * reach + R(172 * s));
                var point = Find(Pixels.Read(window, strip), s);
                if (point.HasValue) { scale = s; return point; }
            }
            scale = 1;
            return null;
        }

        // Test the two sides of the button against its surrounding panel.
        // Rnote highlights the selected tool in both light and dark themes.
        internal static bool Highlighted(Pixels p, Point center, double s)
        {
            int changed = 0;
            foreach (int side in new [] { -1, 1 })
            foreach (int offset in new [] { -6, 0, 6 })
            {
                int y = center.Y + R(offset * s);
                int key = p.At(center.X + side * R(14 * s), y);
                int panel = p.At(center.X + side * R(24 * s), y);
                if (key >= 0 && panel >= 0 && Pixels.Distance(key, panel) >= 21) changed++;
            }
            return changed >= 4;
        }

        public static void Apply(RnoteWindow window)
        {
            bool left = Preferences.Read().rightHanded;
            window.Shortcut("tools");
            Point? previous = null;
            for (int attempt = 0; attempt < 9; attempt++)
            {
                // Wait for GTK to finish revealing the sidebar. Never click
                // a guessed coordinate or a target from a different frame.
                Thread.Sleep(previous.HasValue ? 40 : 65);
                double s;
                var point = Locate(window, left, out s);
                if (point.HasValue && point == previous)
                {
                    window.Click(point.Value);
                    for (int check = 0; check < 5; check++)
                    {
                        Thread.Sleep(45);
                        int pad = R(27 * s);
                        var box = new Rectangle(point.Value.X - pad, point.Value.Y - pad, 2 * pad, 2 * pad);
                        var p = Pixels.Read(window, box);
                        if (new Icon(p, point.Value.X, point.Value.Y, s).Target() &&
                            Highlighted(p, point.Value, s)) return;
                    }
                    break;
                }
                previous = point;
            }
            throw new Refusal("laser-layout");
        }
    }
}
