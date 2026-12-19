import { WebSocketServer } from 'ws';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { plugin, uuid } from '../scripts/native.mjs';

// Minimal offline SDK host. A test cannot send arbitrary keys or window handles.
export async function connect() {
  const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  await once(server, 'listening');
  const cwd = resolve('build/test-host');
  mkdirSync(cwd, { recursive: true });
  copyFileSync(plugin + '/manifest.json', cwd + '/manifest.json');
  const info = {
    application: { font: 'Segoe UI', language: 'en', platform: 'windows', platformVersion: '10.0', version: '8.0.0.0' },
    colors: {}, devicePixelRatio: 1, plugin: { uuid, version: JSON.parse(readFileSync(plugin + '/manifest.json')).Version },
    devices: [{ id: 'test', name: 'Test device', type: 0, size: { rows: 3, columns: 5 } }]
  };
  const messages = [];
  const child = spawn(process.execPath, [
    resolve(plugin, 'bin/plugin.mjs'), '-port', String(server.address().port), '-pluginUUID', 'test-instance',
    '-registerEvent', 'registerPlugin', '-info', JSON.stringify(info)
  ], { cwd, windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let errors = '';
  child.stderr.on('data', data => { errors += data; });
  let socket;
  server.on('connection', ws => {
    socket = ws;
    ws.on('message', data => messages.push(JSON.parse(data.toString())));
  });
  const close = () => {
    socket?.terminate();
    child.kill();
    server.close();
  };
  const wait = async (predicate, timeout = 6000) => {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      const msg = messages.find(predicate);
      if (msg) return msg;
      if (child.exitCode != null) break;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    throw Error('SDK event missing. Observed ' + messages.map(m => m.event).join(',') + ' ' + errors.slice(0, 400));
  };
  const send = (event, name, slot, payload) => socket.send(JSON.stringify({
    event, action: uuid + '.' + name, context: name + '-key', device: 'test',
    payload: payload ?? { controller: 'Keypad', coordinates: { column: 1, row: 1 }, isInMultiAction: false, settings: { slot }, state: 0 }
  }));
  try { await wait(m => m.event === 'registerPlugin' && m.uuid === 'test-instance'); }
  catch (error) { close(); throw error; }
  return { send, wait, close, messages };
}
