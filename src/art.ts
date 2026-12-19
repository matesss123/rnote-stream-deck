import type { Command, Preferences } from './catalog.ts';
import { defaults } from './catalog.ts';

type Glyph = Command | 'palette' | 'more' | 'back' | 'brand';
const mint = '#79F3C8', blue = '#89C9FF', gold = '#FFCA7A', lilac = '#CDB4FF', white = '#F2F7FC';
const colors: Partial<Record<Glyph,string>> = {
  brush: mint, eraser: '#FF9CA8', select: gold, laser: '#FF626A', shapes: lilac, text: blue,
  undo: blue, redo: blue, save: mint, 'save-as': mint, 'new-tab': mint,
  'add-page': mint, 'full-screen': lilac, 'zoom-in': blue, 'zoom-out': blue,
  'zoom-reset': blue, copy: gold, paste: gold, palette: gold, more: mint, brand: mint
};

// Shared, original 48-unit stroke alphabet. The monochrome variants appear
// beside actions in the Stream Deck sidebar.
const glyphs: Record<Glyph, string> = {
  brush: '<path d="M8 35 11 25 31 5Q34 2 37 5L42 10Q45 13 42 16L22 36 11 39Q7 40 8 35Z M27 9 38 20 M11 25 22 36"/><path d="M25 43H43" stroke-width="3"/>',
  eraser: '<path d="M4 28 25 6Q28 3 31 6L42 17Q45 20 42 23L24 42H16L4 33Q2 31 4 28Z M13 19 30 36 M23 42H44"/>',
  select: '<path d="M17 7C6 7 3 16 6 24S21 35 32 30 45 14 35 9" stroke-dasharray="4.5 6"/><path d="M16 33Q17 44 24 44T30 38C28 33 20 31 16 35L8 42 M23 6H27"/>',
  laser: '<circle cx="24" cy="24" r="15" stroke-width="3"/><path d="M24 3V12 M24 36V45 M3 24H12 M36 24H45"/><circle cx="24" cy="24" r="4.6" stroke-width="4.6" fill="#fff"/>',
  color: '<path d="M24 4C20 11 9 21 9 29A15 15 0 0 0 39 29C39 21 28 11 24 4Z M16 29Q16 35 22 36"/>',
  width: '<path d="M6 9H42" stroke-width="2"/><path d="M6 23H42" stroke-width="5"/><path d="M8 38H40" stroke-width="10"/>',
  shapes: '<path d="M7 25 18 5 30 25Z"/><circle cx="32" cy="31" r="11"/>',
  text: '<path d="M7 15V7H41V15 M24 7V41 M16 41H32"/>',
  tools: '<path d="M27 8A12 12 0 0 0 23 21L6 36A5 5 0 1 0 13 43L28 26A12 12 0 0 0 43 12L35 20 28 13 36 5Q30 4 27 8Z"/>',
  undo: '<path d="M16 7 5 18 16 29 M6 18H28C48 18 47 42 22 41"/>',
  redo: '<path d="M32 7 43 18 32 29 M42 18H20C0 18 1 42 26 41"/>',
  copy: '<rect x="16" y="16" width="26" height="27" rx="4"/><path d="M8 32H6V9Q6 5 10 5H31V8"/>',
  paste: '<rect x="16" y="4" width="16" height="9" rx="3"/><path d="M14 9H8V43H40V9H34 M16 24H32 M16 33H26"/>',
  'zoom-in': '<circle cx="20" cy="20" r="15"/><path d="M32 32 44 44 M13 20H27 M20 13V27"/>',
  'zoom-out': '<circle cx="20" cy="20" r="15"/><path d="M32 32 44 44 M13 20H27"/>',
  'zoom-reset': '<path d="M5 18V6H17 M31 6H43V18 M5 30V42H17 M31 42H43V30 M20 18 24 15V33 M20 33H28"/>',
  'full-screen': '<path d="M6 18V6H18 M30 6H42V18 M6 30V42H18 M30 42H42V30"/>',
  'new-tab': '<rect x="4" y="6" width="40" height="36" rx="5"/><path d="M4 15H44 M24 22V35 M17.5 28.5H30.5"/>',
  open: '<path d="M5 37V9H19L24 14H40V19 M5 40 11 21H45L39 40Z"/>',
  save: '<path d="M6 6H33L42 15V42H6Z M15 6V18H31V6 M15 42V28H33V42"/>',
  'save-as': '<path d="M15 42H6V6H33L42 15V19 M15 6V18H31V6 M21 43 23 35 37 21 44 28 30 42Z"/>',
  import: '<path d="M24 4V30 M13 19 24 30 35 19 M5 29V42H43V29"/>',
  'add-page': '<path d="M8 43V5H29L40 16V43Z M28 5V17H40 M17 30H31 M24 23V37"/>',
  palette: '<path d="M43 23C43 12 34 5 24 5S4 13 4 24 14 43 23 43C33 43 22 31 32 31Q43 32 43 23Z"/><g stroke-width="5.6"><path d="M13 25V25 M18 15V15 M29 14V14 M35 22V22"/></g>',
  more: '<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="29" y="5" width="14" height="14" rx="3"/><rect x="5" y="29" width="14" height="14" rx="3"/><path d="M29 36H43 M36 29V43"/>',
  back: '<path d="M20 8 4 24 20 40 M5 24H43"/>',
  brand: '<path d="M6 36 12 14 32 5 43 16 34 36 12 42Z M7 41 22 26 M30 7 41 18"/><circle cx="25" cy="23" r="4"/>',
};

export function glyph(name: Glyph, side = 20) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 48 48"><g fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">${glyphs[name]}</g></svg>`;
}

function label(text: string | number, x: number, y: number, size: number, ink = white) {
  return `<text x="${x}" y="${y}" text-anchor="middle" fill="${ink}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="700">${text}</text>`;
}

export function keyArt(name: Glyph, index = 1, prefs: Preferences = defaults): string {
  const ink = colors[name] ?? white;
  let shape = `<g transform="translate(24 24) scale(2)" fill="none" stroke="${ink}" stroke-width="3.7" stroke-linejoin="round" stroke-linecap="round">${glyphs[name]}</g>`;
  if (name === 'width') {
    const value = prefs.widths[index - 1];
    const thickness = Math.max(4, Math.min(37, Math.sqrt(value) * 6.7));
    shape = `<path d="M28 66 Q72 32 116 53" fill="none" stroke="${mint}" stroke-width="${thickness}" stroke-linecap="round"/>` +
      label(value, 72, 118, 34);
  } else if (name === 'color') {
    const rgba = prefs.colors[index - 1];
    const alpha = parseInt(rgba.slice(-2), 16) / 255;
    shape = `<defs><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#eee"/><path d="M0 0H16V16H0ZM16 16H32V32H16Z" fill="#a0a5ae"/></pattern></defs>
      <rect x="12" y="12" width="120" height="120" rx="26" fill="url(#grid)"/>
      <rect x="12" y="12" width="120" height="120" rx="26" fill="${rgba.slice(0,7)}" fill-opacity="${alpha}" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="103" cy="103" r="22" fill="#101825" stroke="#edf4fa" stroke-width="2"/>` +
      label(index, 103, 113, 29);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
    <defs><linearGradient id="slate" x1="0" y1="0" x2="0.35" y2="1"><stop stop-color="#213448"/><stop offset="1" stop-color="#111C2C"/></linearGradient></defs>
    <rect width="144" height="144" rx="18" fill="url(#slate)"/>${shape}</svg>`;
}

export function keyImage(command: Command, slot: number, pref: Preferences): string {
  return 'data:image/svg+xml;base64,' + Buffer.from(keyArt(command, slot, pref)).toString('base64');
}
