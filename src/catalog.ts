export const pluginId = 'io.github.matesss123.rnote';

export const commands = {
  brush: ['Pen', 'Pero', 'Use the current brush style.', 'Použít aktuální styl pera.'],
  eraser: ['Eraser', 'Guma', 'Switch to the eraser.', 'Přepnout na gumu.'],
  select: ['Selection', 'Výběr', 'Select strokes or objects.', 'Vybrat tahy nebo objekty.'],
  laser: ['Laser', 'Laser', 'Point with a fading red trail. Press Pen to resume writing.', 'Ukazovat dočasnou červenou stopou. K psaní se vraťte tlačítkem Pero.'],
  color: ['Pen color', 'Barva pera', 'Select the pen and a palette swatch.', 'Vybrat pero a políčko palety.'],
  width: ['Stroke width', 'Tloušťka pera', 'Select the pen and a saved width.', 'Vybrat pero a předvolbu tloušťky.'],
  undo: ['Undo', 'Zpět', 'Undo the last edit.', 'Vrátit poslední změnu.'],
  redo: ['Redo', 'Znovu', 'Redo the last undone edit.', 'Obnovit vrácenou změnu.'],
  shapes: ['Shapes', 'Tvary', 'Switch to the shape tool.', 'Přepnout na kreslení tvarů.'],
  text: ['Text', 'Text', 'Switch to the text tool.', 'Přepnout na psaní textu.'],
  tools: ['Tools', 'Nástroje', 'Select the current utility tool.', 'Přepnout na aktuální pomocný nástroj.'],
  copy: ['Copy', 'Kopírovat', 'Copy the current selection.', 'Zkopírovat vybraný obsah.'],
  paste: ['Paste', 'Vložit', 'Paste from the clipboard.', 'Vložit obsah schránky.'],
  'zoom-in': ['Zoom in', 'Přiblížit', 'Zoom in one step.', 'Přiblížit o jeden krok.'],
  'zoom-out': ['Zoom out', 'Oddálit', 'Zoom out one step.', 'Oddálit o jeden krok.'],
  'zoom-reset': ['Zoom 100%', 'Zobrazení 100 %', 'Return to 100% zoom.', 'Obnovit zobrazení na 100 %.'],
  'full-screen': ['Full screen', 'Celá obrazovka', 'Enter or exit full screen.', 'Zapnout nebo vypnout celou obrazovku.'],
  'new-tab': ['New tab', 'Nová karta', 'Create a blank document in a new tab.', 'Otevřít prázdný dokument v nové kartě.'],
  open: ['Open', 'Otevřít', 'Choose a document to open.', 'Vybrat dokument k otevření.'],
  save: ['Save', 'Uložit', 'Save the active document.', 'Uložit aktivní dokument.'],
  'save-as': ['Save as', 'Uložit jako', 'Select a destination in Rnote.', 'Vybrat umístění v Rnote.'],
  import: ['Import', 'Importovat', 'Choose a file to import.', 'Vybrat soubor k importu.'],
  'add-page': ['Add page', 'Přidat stránku', 'Add a page in fixed-size documents only.', 'Přidat stránku v dokumentu s pevnou velikostí stránek.'],
} as const;

export type Command = keyof typeof commands;
export type Settings = { slot?: number };
export type Preferences = { colors: string[]; widths: number[]; rightHanded: boolean };
export const ids = Object.keys(commands) as Command[];
export const defaults: Preferences = {
  colors: ['#000000FF', '#FFFFFFFF', '#00000000', '#98C0F0FF', '#1A5FB3FF', '#26A169FF', '#F4C111FF', '#E56000FF', '#A41D2DFF'],
  widths: [2, 6, 12], rightHanded: true,
};

export function slotFor(command: Command, value: unknown): number {
  const max = command === 'color' ? 9 : command === 'width' ? 3 : 0;
  if (!max) return 0;
  if (value === undefined) return 1;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > max) throw Error('invalid');
  return value;
}

export function asPreferences(value: unknown): Preferences {
  const p = value as Preferences;
  if (!Array.isArray(p?.colors) || p.colors.length !== 9 ||
    !p.colors.every(c => typeof c === 'string' && /^#[0-9a-f]{8}$/i.test(c)) ||
    !Array.isArray(p.widths) || p.widths.length !== 3 ||
    !p.widths.every(w => Number.isFinite(w) && w >= 0.1 && w <= 500)) throw Error('preferences');
  return p;
}
