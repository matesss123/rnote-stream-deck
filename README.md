# Rnote for Stream Deck

[Český návod](docs/README-cs.md) · [Download the plugin](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote.streamDeckPlugin) · [Optional 15-key profile](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote-15.streamDeckProfile) · [Releases](https://github.com/matesss123/rnote-stream-deck/releases)

Keep the pen on your tablet and use your other hand to switch tools, point with the laser, pick a color, change stroke width or undo a mark in [Rnote](https://github.com/flxzt/rnote). The plugin has 23 actions. Each color or width key switches back to the pen first, even from the laser or eraser.

![Rnote for Stream Deck on Windows. The 15-key layout includes tools, undo, redo, four swatches, three stroke widths, full screen and two folders.](docs/rnote-stream-deck.png)

## Install

You'll need **Windows 10 or 11 x64**, .NET Framework 4.8, [Stream Deck 7.1 or later](https://docs.elgato.com/streamdeck/sdk/upgrading/v3/) and [Rnote 0.14.2 for Windows](https://github.com/flxzt/rnote/releases/tag/v0.14.2). Stream Deck supplies the Node.js runtime. No MCP server or developer tools are needed to use the plugin.

1. Open Stream Deck. Download and double-click [Rnote.streamDeckPlugin](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote.streamDeckPlugin), then confirm installation. This is an unsigned community release. [SHA-256 checksums](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/SHA256SUMS.txt) are available for both downloads.
2. On a 5 × 3 Stream Deck, double-click [Rnote-15.streamDeckProfile](https://github.com/matesss123/rnote-stream-deck/releases/latest/download/Rnote-15.streamDeckProfile) and import **Rnote 15** as a separate profile. On other layouts, drag individual actions from **Rnote** onto keys in any profile.
3. Select your profile, bring an Rnote document to the front and try **Pen** and **Eraser**. The plugin leaves the active app in place. Pressing a command in another app shows a warning on the key.

## Use the laser pointer

Open **Palette** on the right of the middle row. Press **Laser**, the red target at the bottom right, and drag the pen or mouse on the canvas. Rnote's red trail fades on its own. Select any width or color to resume writing, or return to the main page and press **Pen**.

![Open the gold Palette folder on the main page, then press the red target at the bottom right.](docs/laser.png)

**Upgrading from 1.0** — Install the new plugin, then drag **Rnote → Laser** onto the extra **Redo** key in the Palette folder of your existing profile. The main page keeps its Redo button. You can keep your custom keys and pen calibration without reimporting the profile.

Laser requires a visible, unobstructed tools panel. It opens [Rnote's Tools group](https://github.com/flxzt/rnote/blob/v0.14.2/crates/rnote-ui/data/ui/penssidebar/toolspage.ui), checks the icons in memory and clicks the target below the magnifier. It works without pen calibration. If the panel is hidden or the target cannot be confirmed, the key shows a warning. Rnote may already have switched to Tools.

## Set up the pen

Choose your nine colors and three width presets **in Rnote**. A key remembers the position of a preset. Changing a preset in Rnote updates the key preview once Rnote saves it. The numbers on color keys are swatch positions. Width keys display the saved values.

1. Open a blank document in Rnote and show both the color row and pen controls. Leave the window unobstructed.
2. In the Stream Deck editor select a **Pen color** or **Stroke width** key. Choose the slot in its settings. Use **EN** or **CZ** to change the language of the settings and setup wizard.
3. Standard layouts are detected automatically. For guided setup, click **Set up controls** and switch back to Rnote within **20 seconds**. The wizard selects the pen, then freezes a temporary view of the window.
4. Click the center of the stroke color icon, the first and ninth swatches, then the top and bottom width dots. Check all markers in the preview and click **Save**. **Backspace** steps back and **Esc** cancels. One setup covers all keys.

![The five targets for setup, in order. Select stroke color, swatches one and nine, then width dots one and three.](docs/setup-en.png)

Try switching from the eraser to a color, then draw a short line. Pick a width and draw another line. A transparent swatch produces an invisible stroke. Use **Refresh** in the settings if you just changed presets in Rnote.

## Rnote 15 layout

| Row | Left | 2 | 3 | 4 | Right |
| --- | --- | --- | --- | --- | --- |
| Top | Pen | Eraser | Selection | Undo | Redo |
| Middle | Color 1 | Color 5 | Color 6 | Color 9 | Palette folder |
| Bottom | Width 1 | Width 2 | Width 3 | Full screen | More folder |

- **Palette** has all nine swatches, all three widths, undo and the laser pointer.
- **More** has shapes, text, tools, add page, zoom out, zoom 100%, zoom in, copy, paste, new tab, open, save, save as and import. Add page works with fixed-size pages.
- The upper-left arrow in either folder returns to the main page. The profile is optional. Switch it manually or use Stream Deck's app-specific profile settings.

## When a key shows a warning

| What you see | What to try |
| --- | --- |
| Every command fails | Bring the Rnote document to the front. Close dialogs, release the pen, mouse buttons and modifier keys, and run both apps as a normal user. Select the affected key in the Stream Deck editor for details. |
| A tool shortcut does nothing | Use Rnote's default shortcuts. On keyboard layouts with accented characters on the number row, enable Num Lock. |
| Color or width fails | Leave focus mode, show both panels and move any overlays away. Keep the pointer still for a moment. After a scale, theme or handedness change, run setup again. |
| Setup cannot find the palette | Keep at least three swatches opaque, four visibly different from the toolbar background and at least two width dots visible. Try the default Rnote theme and 100% scaling. |
| A key shows an unexpected color | Check the numbered slot and transparency in Rnote. Wait a few seconds for the saved settings to refresh. The illustration shows example values. |

The controls were exercised on **Windows 11 x64**, Stream Deck **8.0** and Rnote **0.14.2** at 100% scale. Windows 10 is a target, without a separate physical-device test. Other versions of Rnote, display scales and custom themes can move or restyle the controls. Try a blank document first.

## Local operation and privacy

Most keys use [Rnote's keyboard shortcuts](https://github.com/flxzt/rnote/blob/v0.14.2/crates/rnote-ui/src/appwindow/actions.rs). For the pen, a bundled Windows helper reads [Rnote's saved preferences](https://github.com/flxzt/rnote/blob/v0.14.2/crates/rnote-ui/data/app.gschema.xml.in) from the current user's GSettings registry key, checks the visible toolbar pixels and briefly moves the pointer to click the controls. It restores the pointer if you have left it in place. An unrecognized toolbar stops the click. A failed operation may already have selected the pen.

The helper leaves Rnote's registry settings to Rnote. Setup keeps the window image in memory and stores only layout measurements in `%LOCALAPPDATA%\RnoteStreamDeck\layout-v1.json`. Remove that file to reset calibration. The plugin communicates with Stream Deck on the same computer, uses no telemetry and uploads no images or documents.

## Build and test

On Windows x64, install Node.js 24 with npm. The build uses the 64-bit .NET Framework compiler in Windows, the Windows `tar.exe` utility and the [Elgato CLI](https://docs.elgato.com/streamdeck/sdk/introduction/distribution/) from the lockfile.

```powershell
npm ci --ignore-scripts
npm run check
```

This type-checks the code, compiles the helper, builds the plugin, runs tests, validates the manifest and writes the installer, profile and hashes to `dist/`. The tests use a local SDK host and generated toolbar images. They do not operate your documents. Run `npm run docs` to redraw the illustrations.

[Report a problem](https://github.com/matesss123/rnote-stream-deck/issues) with your app versions, Windows display scaling, keyboard layout, theme and the warning in the key settings. Omit private document content.

[MIT license](LICENSE) © 2026 matesss123. Independent community project. Rnote and Elgato Stream Deck belong to their respective owners.
