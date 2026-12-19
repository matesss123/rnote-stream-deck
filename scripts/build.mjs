import { build } from 'esbuild';
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { compileNative, plugin, uuid } from './native.mjs';
import { glyph, keyArt } from '../src/art.ts';
import { ids, commands, pluginId } from '../src/catalog.ts';

if (pluginId !== uuid) throw Error('Plugin ID mismatch');
const path = name => join(plugin, name);
const put = (name, value) => writeFileSync(path(name), value);
const json = (name, value) => put(name, JSON.stringify(value, null, 2) + '\n');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const version = pkg.version + '.0';

for (const name of ['bin', 'imgs', 'ui']) mkdirSync(path(name), { recursive: true });
compileNative();

const manifest = {
  $schema: 'https://schemas.elgato.com/streamdeck/plugins/manifest.json',
  UUID: uuid, Name: 'Rnote', Version: version, Author: pkg.author,
  Description: 'Use the Rnote laser pointer, drawing tools, colors and widths. Edit, zoom and save the active document on Windows.',
  URL: 'https://github.com/matesss123/rnote-stream-deck',
  Category: 'Rnote', CategoryIcon: 'imgs/category', Icon: 'imgs/plugin',
  SDKVersion: 3, Software: { MinimumVersion: '7.1' },
  OS: [{ Platform: 'windows', MinimumVersion: '10' }],
  Nodejs: { Version: '24' }, CodePath: 'bin/plugin.mjs',
  PropertyInspectorPath: 'ui/index.html',
  Actions: ids.map(id => ({
    UUID: uuid + '.' + id, Name: commands[id][0], Tooltip: commands[id][2],
    Icon: 'imgs/' + id + '-list', Controllers: ['Keypad'],
    States: [{ Image: 'imgs/' + id, TitleAlignment: 'bottom', FontSize: 10 }]
  }))
};
json('manifest.json', manifest);
put('imgs/category.svg', glyph('brand', 28));
for (const size of [256, 512]) {
  const logo = new Resvg(keyArt('brand'), { fitTo: { mode: 'width', value: size }, font: { loadSystemFonts: false } });
  put('imgs/plugin' + (size === 512 ? '@2x' : '') + '.png', logo.render().asPng());
}
for (const id of ids) {
  put('imgs/' + id + '-list.svg', glyph(id));
  put('imgs/' + id + '.svg', keyArt(id));
}
for (const file of ['index.html', 'style.css']) copyFileSync('ui/' + file, path('ui/' + file));
copyFileSync('LICENSE', path('LICENSE.txt'));

const result = await build({
  entryPoints: ['src/plugin.ts'], platform: 'node', target: 'node24', bundle: true,
  format: 'esm', outfile: path('bin/plugin.mjs'), metafile: true,
  banner: { js: 'import {createRequire} from "node:module"; const require = createRequire(import.meta.url);' },
});
await build({
  entryPoints: ['ui/inspector.ts'], platform: 'browser', target: 'chrome120', bundle: true,
  format: 'iife', outfile: path('ui/inspector.js'),
});

const packages = new Set(Object.keys(result.metafile.inputs)
  .map(file => file.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)\//)?.[1]).filter(Boolean));
const notices = [...packages].sort().map(name => {
  const dir = join('node_modules', name);
  const license = readdirSync(dir).find(f => /^license(\.(txt|md))?$/i.test(f));
  if (!license) throw Error('Check third-party license for ' + name);
  return name + '\n\n' + readFileSync(join(dir, license), 'utf8');
});
put('ThirdPartyNotices.txt', notices.join('\n\n-----------------\n\n'));
console.log('Built ' + manifest.Name + ' ' + version + ' with ' + ids.length + ' actions.');
