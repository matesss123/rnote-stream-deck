using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace RnoteDeck
{
    internal sealed class Refusal : Exception
    {
        internal Refusal(string reason) : base(reason) { }
    }

    // Only the active, unowned document window is eligible. No focus stealing,
    // keyboard hooks, arbitrary key sequences or externally supplied coordinates.
    internal sealed class RnoteWindow
    {
        public readonly IntPtr Handle;
        public readonly Rectangle Bounds;
        public readonly double Scale;
        public readonly int Language;
        const int Root = 2, Owner = 4;
        [StructLayout(LayoutKind.Sequential)]
        private struct Rect { public int Left, Top, Right, Bottom; }
        [StructLayout(LayoutKind.Sequential)]
        private struct Input { public uint Type; public Data Data; }
        [StructLayout(LayoutKind.Explicit)]
        private struct Data
        {
            [FieldOffset(0)] public Mouse Mouse;
            [FieldOffset(0)] public Keyboard Keyboard;
        }
        [StructLayout(LayoutKind.Sequential)]
        private struct Mouse { public int X, Y; public uint Extra, Flags, Time; public UIntPtr Info; }
        [StructLayout(LayoutKind.Sequential)]
        private struct Keyboard { public ushort Key, Scan; public uint Flags, Time; public UIntPtr Info; }

        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
        [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, int cmd);
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder text, int length);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder name, int length);
        [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out Rect bounds);
        [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref Point p);
        [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr h);
        [DllImport("user32.dll")] static extern IntPtr GetKeyboardLayout(uint thread);
        [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
        [DllImport("user32.dll")] static extern short GetKeyState(int key);
        [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, int flags);
        [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
        [DllImport("user32.dll")] static extern bool GetCursorPos(out Point p);
        [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
        [DllImport("user32.dll")] static extern uint SendInput(uint count, Input[] input, int size);

        static Rectangle Client(IntPtr handle)
        {
            Rect r;
            Point origin = Point.Empty;
            if (!GetClientRect(handle, out r) || !ClientToScreen(handle, ref origin))
                throw new Refusal("inactive");
            return new Rectangle(origin.X, origin.Y, r.Right, r.Bottom);
        }

        public RnoteWindow()
        {
            Handle = GetForegroundWindow();
            if (Handle == IntPtr.Zero || IsIconic(Handle) || !IsWindowEnabled(Handle) ||
                GetWindow(Handle, Owner) != IntPtr.Zero) throw new Refusal("inactive");
            uint pid;
            uint thread = GetWindowThreadProcessId(Handle, out pid);
            using (Process process = Process.GetProcessById((int)pid))
                if (!String.Equals(process.ProcessName, "rnote", StringComparison.OrdinalIgnoreCase))
                    throw new Refusal("inactive");

            var title = new StringBuilder(1024);
            var cls = new StringBuilder(128);
            GetWindowText(Handle, title, title.Capacity);
            GetClassName(Handle, cls, cls.Capacity);
            if (cls.ToString() == "#32770" || !title.ToString().EndsWith(" - Rnote", StringComparison.OrdinalIgnoreCase))
                throw new Refusal("dialog");

            Bounds = Client(Handle);
            Scale = Math.Max(1, GetDpiForWindow(Handle) / 96.0);
            Language = (int)(GetKeyboardLayout(thread).ToInt64() & 65535);
            if (Bounds.Width < 320 || Bounds.Height < 240) throw new Refusal("layout");
        }

        public void Check()
        {
            if (Handle != GetForegroundWindow() || !IsWindowEnabled(Handle) ||
                IsIconic(Handle) || Client(Handle) != Bounds) throw new Refusal("inactive");
        }

        static void CheckInput()
        {
            foreach (int key in new [] { 1, 2, 4, 16, 17, 18, 91, 92 })
                if ((GetAsyncKeyState(key) & 0x8000) != 0) throw new Refusal("busy");
        }

        void CheckPoint(Point p)
        {
            Check();
            if (!Bounds.Contains(p) || GetAncestor(WindowFromPoint(p), Root) != Handle)
                throw new Refusal("covered");
        }

        static Input Key(int code, bool up)
        {
            var entry = new Input { Type = 1 };
            entry.Data.Keyboard.Key = (ushort)code;
            entry.Data.Keyboard.Flags = up ? 2u : 0u;
            return entry;
        }

        static void Send(Input[] entries)
        {
            uint sent = SendInput((uint)entries.Length, entries, Marshal.SizeOf(typeof(Input)));
            if (sent == entries.Length) return;
            // Do not leave an injected modifier or mouse button held after partial input.
            if (sent != 0)
            {
                var releases = new List<Input>();
                for (int i = (int)sent - 1; i >= 0; --i)
                {
                    if (entries[i].Type == 1 && entries[i].Data.Keyboard.Flags == 0)
                        releases.Add(Key(entries[i].Data.Keyboard.Key, true));
                    if (entries[i].Type == 0 && entries[i].Data.Mouse.Flags == 2)
                        releases.Add(entries[1]);
                }
                if (releases.Count > 0) SendInput((uint)releases.Count, releases.ToArray(), Marshal.SizeOf(typeof(Input)));
            }
            throw new Refusal("input");
        }

        // GTK binds both Ctrl+number and Ctrl+KP_number. Prefer the latter
        // on layouts whose top row normally types punctuation or accents.
        static int Number(int digit)
        {
            return ((GetKeyState(0x90) & 1) != 0 ? 0x60 : 0x30) + digit;
        }

        public void Shortcut(string action)
        {
            int code;
            bool ctrl = true, shift = false;
            switch (action)
            {
                case "brush": code = Number(1); break;
                case "shapes": code = Number(2); break;
                case "text": code = Number(3); break;
                case "eraser": code = Number(4); break;
                case "select": code = Number(5); break;
                case "tools": code = Number(6); break;
                case "undo": code = 'Z'; break;
                case "redo": code = 'Z'; shift = true; break;
                case "copy": code = 'C'; break;
                case "paste": code = 'V'; break;
                case "zoom-in": code = 0x6B; break;
                case "zoom-out": code = 0x6D; break;
                case "zoom-reset": code = Number(0); break;
                case "full-screen": code = 0x7A; ctrl = false; break;
                case "new-tab": code = 'T'; break;
                case "open": code = 'O'; break;
                case "save": code = 'S'; break;
                case "save-as": code = 'S'; shift = true; break;
                case "import": code = 'I'; shift = true; break;
                case "add-page": code = 'A'; shift = true; break;
                default: throw new Refusal("unknown");
            }
            var chord = new List<Input>();
            if (ctrl) chord.Add(Key(17, false));
            if (shift) chord.Add(Key(16, false));
            chord.Add(Key(code, false));
            chord.Add(Key(code, true));
            if (shift) chord.Add(Key(16, true));
            if (ctrl) chord.Add(Key(17, true));
            CheckInput();
            Check();
            Send(chord.ToArray());
        }

        // Coordinates in all other classes are physical pixels relative to
        // the client area. Translate only at the input boundary.
        public void Click(Point client)
        {
            var p = new Point(Bounds.X + client.X, Bounds.Y + client.Y);
            Point old;
            CheckInput();
            CheckPoint(p);
            if (!GetCursorPos(out old) || !SetCursorPos(p.X, p.Y)) throw new Refusal("input");
            try
            {
                Thread.Sleep(20);
                Point now;
                CheckInput();
                CheckPoint(p);
                if (!GetCursorPos(out now) || now != p) throw new Refusal("busy");
                var down = new Input();
                var up = new Input();
                down.Data.Mouse.Flags = 2;
                up.Data.Mouse.Flags = 4;
                Send(new [] { down, up });
                Thread.Sleep(14);
            }
            finally
            {
                Point current;
                if (GetCursorPos(out current) && current == p) SetCursorPos(old.X, old.Y);
            }
        }
    }
}
