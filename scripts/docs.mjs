// Documentation illustrations use the same icon renderer as live keys.
// They contain no desktop captures, account details or hardware identifiers.
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { keyArt } from '../src/art.ts';
import { defaults } from '../src/catalog.ts';
import { layouts } from './profile.mjs';

mkdirSync('docs', { recursive: true });
function render(file, w, h, content) {
  const fonts = ['segoeui.ttf', 'segoeuib.ttf'].map(f => join(process.env.SystemRoot, 'Fonts', f));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`;
  const image = new Resvg(svg, { font: { loadSystemFonts: false, fontFiles: fonts, defaultFontFamily: 'Segoe UI' } });
  writeFileSync('docs/' + file + '.png', image.render().asPng());
}
const text = (x,y,content,size,fill,weight=400,anchor='start') =>
  `<text x="${x}" y="${y}" font-family="Segoe UI" font-weight="${weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${content}</text>`;
const box = (x,y,w,h,r,fill,stroke='none',sw=1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
function key(code,x,y,w,i) {
  const [name,slot] = code.split(':');
  const content = keyArt(name, Number(slot || 1)).replace(/<\/?svg[^>]*>/g, '')
    .replace(/\bslate\b/g,'s'+i).replace(/\bgrid\b/g,'g'+i);
  return `<g transform="translate(${x} ${y}) scale(${w/144})">${content}</g>`;
}
const mint = '#79F3C8', night = '#101C2C';
let cover = `<defs>
<linearGradient id="bg" x2="1" y2=".38"><stop stop-color="#0e1a2a"/><stop offset="1" stop-color="#173243"/></linearGradient>
<linearGradient id="bezel" x2=".1" y2="1"><stop stop-color="#435363"/><stop offset=".045" stop-color="#2b3846"/><stop offset="1" stop-color="#111720"/></linearGradient>
<pattern id="dots" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="18" cy="18" r="1.7" fill="#6ba2bd" opacity=".23"/></pattern>
</defs>`;
cover += box(0,0,1440,590,0,'url(#bg)') + box(0,0,1440,590,0,'url(#dots)');
cover += text(73,116,'WINDOWS    /    15-KEY PROFILE',22,mint,700);
cover += text(65,250,'Rnote',130,'#f3f9ff',700) + text(73,323,'for Stream Deck',53,'#e1e9f5',400);
cover += `<path d="M75 441 C132 363 178 384 157 438 S215 481 298 403 S375 404 331 449 S412 462 518 398" fill="none" stroke="${mint}" stroke-width="11" stroke-linecap="round"/>`;
cover += box(591,65,788,481,46,'#08121d') + box(586,48,788,481,46,'url(#bezel)','#536676',2);
for (const [i,code] of layouts.home.entries()) {
  const x = 628 + i % 5 * 146, y = 84 + Math.floor(i / 5) * 145;
  cover += box(x-6,y-6,130,130,22,'#060d18','#485868',2);
  cover += key(code,x,y,118,i);
}
render('rnote-stream-deck',1440,590,cover);

// Show the two presses without relying on labels or on a personal profile.
let route = box(0,0,1240,374,28,'#101c2c');
for (const [page, keys] of [layouts.home, layouts.palette].entries()) {
  for (const [i, code] of keys.entries()) {
    const x = 36 + page * 660 + i % 5 * 104, y = 39 + Math.floor(i / 5) * 104;
    const highlight = code === 'palette' || code === 'laser';
    const edge = code === 'palette' ? '#FFCA7A' : '#FF626A';
    route += box(x-5,y-5,98,98,18,'#060d18',highlight ? edge : '#344863',highlight ? 5 : 1);
    route += key(code,x,y,88,100 + 15 * page + i);
  }
}
route += '<path d="M582 187H657M630 160L657 187L630 214" fill="none" stroke="#79F3C8" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>';
render('laser',1240,374,route);

function guide(cs) {
  const pick = (en,cz) => cs ? cz : en;
  let page = box(0,0,1240,635,28,'#edf2f7');
  page += text(54,73,pick('Five clicks to map the pen','Pět kliknutí pro nastavení pera'),42,night,700);
  page += box(52,104,1136,139,22,'#fff','#c8d6e5',2);
  page += box(78,133,83,83,10,night);
  page += key('brush',87,142,65,99);
  page += box(177,134,82,82,10,'#c7ced9');
  page += '<path d="M218 152C213 161 201 171 201 179a17 17 0 0 0 34 0c0-8-12-18-17-27Z" fill="none" stroke="#5b6d7f" stroke-width="4"/><path d="M204 180H232A14 14 0 0 1 204 180" fill="#5b6d7f"/>';
  page += box(280,142,2,66,1,'#c7ced9');
  page += '<defs><pattern id="tiles" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#fff"/><path d="M0 0H18V18H0ZM18 18H36V36H18Z" fill="#aeb6bf"/></pattern></defs>';
  for (const [i,c] of defaults.colors.entries()) {
    page += box(303+i*96,134,82,82,7,i===2?'url(#tiles)':c.slice(0,7),'#bdc8d8',1.8);
  }
  page += box(52,266,155,337,20,'#fff','#c8d6e5',2);
  page += box(72,282,115,53,9,'#e4e9ef') + text(129,320,'−',38,night,700,'middle');
  for(const [i,r] of [5,11,18].entries()) {
    page += `<circle cx="129" cy="${380+i*86}" r="${r}" fill="#243548"/>`;
  }
  function dot(x,y,n,r=22) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#153245" stroke="#57ebc1" stroke-width="4"/>` + text(x,y+8,n,24,'#fff',700,'middle');
  }
  page += dot(149,136,1,18)+dot(344,175,2)+dot(1112,175,3)+dot(179,380,4,19)+dot(179,552,5,19);
  const items = cs ? ['Barva tahu vlevo od palety', 'První barva za oddělovačem', 'Devátá barva na konci řady','Horní tečka pod tlačítkem mínus', 'Spodní tečka téže řady']
    : ['Stroke color to the left of the palette','First swatch after the divider','Ninth swatch at the end of the row','Top dot below the minus button','Bottom dot in the same column'];
  for(const [i,line] of items.entries()) {
    page += dot(315,305+i*64,i+1,19) + text(357,315+i*64,line,28,night, i===0 ? 700 : 400);
  }
  page += '<path d="M157 380H138 M157 552H149" stroke="#165e5d" stroke-width="3"/>';
  render('setup-' + pick('en','cs'),1240,635,page);
}
guide(false);
guide(true);
