import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { defaults, pluginId } from '../src/catalog.ts';
import { plugin } from '../scripts/native.mjs';

const html = readFileSync(plugin + '/ui/index.html', 'utf8');
const script = readFileSync(plugin + '/ui/inspector.js', 'utf8');

// Exercise the actual browser bundle with a small DOM and WebSocket host.
// Only elements that exist in index.html are exposed to the bundle.
function inspect(name, slot = 1, language = 'en-US') {
  const events = [], storage = new Map(), window = {};
  let host;
  class Socket {
    static OPEN = 1;
    readyState = 1;
    constructor(url) {
      assert.equal(url, 'ws://127.0.0.1:12345');
      host = this;
    }
    send(text) { events.push(JSON.parse(text)); }
    notify(event, payload) { this.onmessage({ data: JSON.stringify({ event, payload }) }); }
  }
  function element() {
    return {
      children: [], style: {}, dataset: {}, attributes: {},
      setAttribute(k, v) { this.attributes[k] = v; },
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren() { this.children.length = 0; },
      focus() { this.focused = true; }
    };
  }
  const dom = Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m => [m[1], element()]));
  const document = { documentElement: {}, createElement: element, getElementById: id => dom[id] };
  const localStorage = { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v) };
  runInNewContext(script, { document, window, localStorage, WebSocket: Socket, navigator: { language } });
  window.connectElgatoStreamDeckSocket(12345, 'button', 'registerPropertyInspector', '{}',
    JSON.stringify({ action: pluginId + '.' + name, payload: { settings: { slot } } }));
  host.onopen();
  const state = data => host.notify('sendToPropertyInspector', { type: 'state', preferences: defaults, ...data });
  return { dom, host, state, events, storage };
}

test('Czech color inspector sends the chosen slot, language and setup request', () => {
  const { dom, events, state, storage } = inspect('color', 5, 'cs-CZ');
  assert.deepEqual(events[0], { event: 'registerPropertyInspector', uuid: 'button' });
  assert.equal(events[1].payload.type, 'refresh');
  assert.equal(dom.name.textContent, 'Barva pera');
  assert.equal(dom.slots.children.length, 9);
  assert.equal(dom.slots.children[4].attributes['aria-pressed'], 'true');
  dom.slots.children[8].onclick();
  assert.deepEqual(events.at(-1), {
    event: 'setSettings', context: 'button', action: pluginId + '.color', payload: { slot: 9 }
  });
  assert.ok(dom.slots.children[8].focused);
  dom.setup.onclick();
  assert.deepEqual(events.at(-1).payload, { type: 'calibrate', language: 'cs' });
  state({ calibrating: true });
  assert.ok(dom.setup.disabled);
  assert.match(dom.state.textContent, /20 sekund/);
  state({ calibrated: true, notice: 'saved' });
  assert.equal(dom.setup.disabled, false);
  assert.equal(dom.state.dataset.kind, 'ok');
  dom.en.onclick();
  assert.equal(storage.get('rnote.lang'), 'en');
  assert.equal(dom.name.textContent, 'Pen color');
  assert.equal(dom.state.textContent, 'Control positions saved.');
});

test('Laser requires no slot and explains hidden tools in both languages', () => {
  const { dom, state } = inspect('laser');
  assert.equal(dom.name.textContent, 'Laser');
  assert.ok(dom.options.hidden);
  state({ notice: 'laser-layout' });
  assert.equal(dom.state.dataset.kind, 'error');
  assert.match(dom.state.textContent, /magnifier/);
  dom.cs.onclick();
  assert.match(dom.state.textContent, /terč pod lupou/);
});

test('width previews follow live preferences and key settings, other commands have no slots', () => {
  const { dom, state, host } = inspect('width');
  state({ preferences: { ...defaults, widths: [1.5, 6, 12.4] } });
  assert.equal(dom.slots.children.length, 3);
  assert.match(dom.choice.textContent, /1\.5/);
  host.notify('didReceiveSettings', { settings: { slot: 3 } });
  assert.match(dom.choice.textContent, /12\.4/);
  dom.cs.onclick();
  assert.match(dom.choice.textContent, /12,4/);
  state({ notice: 'layout' });
  assert.equal(dom.state.dataset.kind, 'error');
  const simple = inspect('undo');
  assert.equal(simple.dom.options.hidden, true);
  simple.state({ notice: 'inactive' });
  assert.match(simple.dom.state.textContent, /Rnote document/);
});
