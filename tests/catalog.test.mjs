import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { Resvg } from '@resvg/resvg-js';
import { slotFor, asPreferences, ids, pluginId, defaults } from '../src/catalog.ts';
import { keyArt, keyImage } from '../src/art.ts';
import { plugin } from '../scripts/native.mjs';
import { profile, layouts } from '../scripts/profile.mjs';

const manifest = JSON.parse(readFileSync(join(plugin, 'manifest.json')));
test('all commands have a matching key action, original art and a native implementation', () => {
  const sources = ['Window', 'Program'].map(f => readFileSync('native/' + f + '.cs', 'utf8')).join('\n');
  assert.equal(ids.length, 23);
  assert.deepEqual(manifest.Actions.map(a => a.UUID), ids.map(id => pluginId + '.' + id));
  for (const [i, id] of ids.entries()) {
    assert.ok(sources.includes('"' + id + '"'), id);
    assert.ok(existsSync(join(plugin, manifest.Actions[i].Icon + '.svg')));
    assert.equal(new Resvg(keyArt(id), { font: { loadSystemFonts: false } }).render().width, 144);
  }
  assert.equal(manifest.Version, JSON.parse(readFileSync('package.json')).version + '.0');
  assert.deepEqual(manifest.OS, [{ Platform: 'windows', MinimumVersion: '10' }]);
  assert.ok(existsSync(join(plugin, manifest.CodePath)));
  assert.ok(existsSync(join(plugin, manifest.PropertyInspectorPath)));
});

test('out-of-range or ill-typed settings are rejected, new keys default to preset one', () => {
  assert.equal(slotFor('color', undefined), 1);
  assert.equal(slotFor('width', 3), 3);
  assert.equal(slotFor('color', 9), 9);
  assert.equal(slotFor('save', 5), 0);
  for (const slot of [0, -1, null, '1', 4, Infinity, NaN, 1.5]) assert.throws(() => slotFor('width', slot));
  assert.throws(() => slotFor('color', 10));
  assert.throws(() => asPreferences({ ...defaults, widths: [1,2,900] }));
  assert.throws(() => asPreferences({ ...defaults, colors: Array(9).fill('<svg>') }));
  assert.deepEqual(asPreferences(defaults), defaults);
});

test('all palette slots and widths have distinct images, including transparency', () => {
  assert.equal(new Set(defaults.colors.map((_, i) => keyImage('color', i + 1, defaults))).size, 9);
  assert.ok(keyArt('color', 3).includes('fill-opacity="0"'));
  assert.ok(keyArt('width', 3, { ...defaults, widths: [0.1, 7, 42.8] }).includes('42.8'));
  assert.ok(keyArt('color', 1, { ...defaults, colors: ['#CB5244FF'] }).includes('#CB5244'));
});

test('Laser replaces only the extra Redo in Palette and keeps the home row intact', () => {
  assert.deepEqual(layouts.home, [
    'brush', 'eraser', 'select', 'undo', 'redo',
    'color:1', 'color:5', 'color:6', 'color:9', 'palette',
    'width:1', 'width:2', 'width:3', 'full-screen', 'more'
  ]);
  assert.deepEqual(layouts.palette, [
    'back', ...Array.from({ length: 9 }, (_, i) => 'color:' + (i + 1)),
    'width:1', 'width:2', 'width:3', 'undo', 'laser'
  ]);
  assert.equal(Object.values(layouts).flat().filter(id => id === 'laser').length, 1);
  assert.equal(slotFor('laser', undefined), 0);
  assert.notEqual(keyArt('laser'), keyArt('tools'));
});

test('profile is portable and deterministic with working back links, slots and full action coverage', () => {
  const data = profile(manifest.Version);
  assert.deepEqual(data, profile(manifest.Version));
  const files = unzipSync(data);
  const root = Object.keys(files).find(key => key.split('/').length === 2);
  const base = root.split('/')[0] + '/';
  const info = JSON.parse(strFromU8(files[root]));
  assert.equal(info.Device.UUID, '');
  assert.equal(info.Device.Model, '20GBA9901');
  assert.equal(info.Pages.Pages.length, 1);
  assert.equal(info.Pages.Current, info.Pages.Pages[0]);
  const buttonIds = new Set(), visited = new Set(), actions = new Set();
  function visit(layer, page) {
    const path = base + 'Profiles/' + layer.toUpperCase() + '/';
    assert.ok(!visited.has(layer));
    visited.add(layer);
    const keys = JSON.parse(strFromU8(files[path + 'manifest.json'])).Controllers[0].Actions;
    assert.equal(Object.keys(keys).length, page === 'default' ? 0 : 15);
    for (const [xy, key] of Object.entries(keys)) {
      const [x,y] = xy.split(',').map(Number);
      assert.ok(x < 5 && y < 3);
      assert.ok(!buttonIds.has(key.ActionID));
      buttonIds.add(key.ActionID);
      const expected = layouts[page][y * 5 + x];
      if (key.UUID.endsWith('.openchild')) {
        assert.ok(files[path + key.States[0].Image]);
        visit(key.Settings.ProfileUUID, expected);
      } else if (key.UUID.endsWith('.backtoparent')) {
        assert.equal(expected, 'back');
        assert.equal(xy, '0,0');
      } else {
        const [id, slot] = expected.split(':');
        assert.equal(key.UUID, pluginId + '.' + id);
        assert.equal(key.Settings.slot, slot ? Number(slot) : undefined);
        assert.equal(key.Plugin.Version, manifest.Version);
        actions.add(id);
      }
    }
  }
  visit(info.Pages.Current, 'home');
  visit(info.Pages.Default, 'default');
  assert.equal(buttonIds.size, 45);
  assert.equal(visited.size, 4);
  assert.deepEqual(actions, new Set(ids));
});
