import { createHash } from 'node:crypto';
import { strToU8, zipSync } from 'fflate';
import { Resvg } from '@resvg/resvg-js';
import { keyArt } from '../src/art.ts';
import { commands, pluginId } from '../src/catalog.ts';

export const layouts = {
  home: [
    'brush', 'eraser', 'select', 'undo', 'redo',
    'color:1', 'color:5', 'color:6', 'color:9', 'palette',
    'width:1', 'width:2', 'width:3', 'full-screen', 'more'
  ],
  palette: [
    'back', 'color:1', 'color:2', 'color:3', 'color:4',
    'color:5', 'color:6', 'color:7', 'color:8', 'color:9',
    'width:1', 'width:2', 'width:3', 'undo', 'laser'
  ],
  more: [
    'back', 'shapes', 'text', 'tools', 'add-page',
    'zoom-out', 'zoom-reset', 'zoom-in', 'copy', 'paste',
    'new-tab', 'open', 'save', 'save-as', 'import'
  ]
};

function id(name) {
  // Stable, project-specific IDs. Never copy a device ID or local profile.
  const hash = createHash('sha256').update(pluginId + ':' + name).digest('hex');
  return [hash.slice(0, 8), hash.slice(8, 12), '4' + hash.slice(13, 16),
    'a' + hash.slice(17, 20), hash.slice(20, 32)].join('-');
}

export function profile(version) {
  const files = {};
  const root = id('profile').toUpperCase() + '.sdProfile/';
  const put = (path, data) => { files[root + path] = strToU8(JSON.stringify(data)); };
  put('manifest.json', {
    Device: { Model: '20GBA9901', UUID: '' }, Name: 'Rnote 15',
    Pages: { Current: id('home'), Default: id('default'), Pages: [id('home')] },
    Version: '3.0'
  });
  for (const [layer, keys] of Object.entries({ default: [], ...layouts })) {
    const dir = 'Profiles/' + id(layer).toUpperCase() + '/';
    const Actions = {};
    for (const [index, command] of keys.entries()) {
      const [name, slot] = command.split(':');
      const parent = name === 'back';
      const nav = parent || name === 'palette' || name === 'more';
      const UUID = nav ? 'com.elgato.streamdeck.profile.' + (parent ? 'backtoparent' : 'openchild') : pluginId + '.' + name;
      const Name = nav ? (parent ? 'Open Parent Folder' : 'Create Folder') : commands[name][0];
      const Plugin = nav ? { Name, UUID, Version: '1.0' } : { Name: 'Rnote', UUID: pluginId, Version: version };
      const Settings = nav && !parent ? { ProfileUUID: id(name) } : slot ? { slot: Number(slot) } : {};
      const state = {};
      if (nav) {
        state.Image = 'Images/' + name + '.png';
        state.ShowTitle = false;
        files[root + dir + state.Image] = new Resvg(keyArt(name), { font: { loadSystemFonts: false } }).render().asPng();
      }
      Actions[(index % 5) + ',' + Math.floor(index / 5)] = {
        UUID, ActionID: id(layer + '-' + index), Name, Plugin,
        LinkedTitle: true, Resources: null, Settings, State: 0, States: [state]
      };
    }
    put(dir + 'manifest.json', { Controllers: [{ Actions, Type: 'Keypad' }], Icon: '', Name: '' });
  }
  return zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) });
}
