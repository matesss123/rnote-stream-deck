using System;
using System.Globalization;
using Microsoft.Win32;

namespace RnoteDeck
{
    internal sealed class Preferences
    {
        public string[] colors = {
            "#000000FF", "#FFFFFFFF", "#00000000", "#98C0F0FF", "#1A5FB3FF",
            "#26A169FF", "#F4C111FF", "#E56000FF", "#A41D2DFF"
        };
        public double[] widths = { 2, 6, 12 };
        public bool rightHanded = true;

        internal static string Rgba(string value, string fallback)
        {
            if (String.IsNullOrEmpty(value)) return fallback;
            string[] parts = value.Trim().Trim('(', ')').Split(',');
            if (parts.Length != 4) return fallback;
            string color = "#";
            foreach (string part in parts)
            {
                double number;
                if (!Double.TryParse(part, NumberStyles.Float, CultureInfo.InvariantCulture, out number)
                    || !(number >= 0 && number <= 1)) return fallback;
                color += ((int)Math.Round(number * 255)).ToString("X2");
            }
            return color;
        }

        public static Preferences Read()
        {
            var pref = new Preferences();
            // The Windows build uses the GSettings registry backend. Missing
            // values imply schema defaults. Never change Rnote's preferences.
            using (var key = Registry.CurrentUser.OpenSubKey(@"Software\GSettings\com\github\flxzt\rnote", false))
            {
                if (key == null) return pref;
                for (int i = 0; i < pref.colors.Length; i++)
                    pref.colors[i] = Rgba(key.GetValue("colorpicker-color-" + (i + 1)) as string, pref.colors[i]);
                for (int i = 0; i < pref.widths.Length; i++)
                {
                    double width;
                    if (Double.TryParse(key.GetValue("brush-width-" + (i + 1)) as string,
                        NumberStyles.Float, CultureInfo.InvariantCulture, out width) && width >= 0.1 && width <= 500)
                        pref.widths[i] = Math.Round(width, 1);
                }
                pref.rightHanded = Convert.ToInt32(key.GetValue("righthanded", 1)) != 0;
            }
            return pref;
        }
    }
}
