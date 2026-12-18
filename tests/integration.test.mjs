import test from 'node:test';
import assert from 'node:assert/strict';
import { connect } from './host.mjs';
import { Bridge } from '../src/bridge.ts';
import { resolve } from 'node:path';
import { helper } from '../scripts/native.mjs';
import { asPreferences } from '../src/catalog.ts';

test('the compiled helper returns typed preferences and rejects unsupported inputs', async t => {
  const bridge = new Bridge(resolve(helper));
  t.after(() => bridge.dispose());
  assert.equal(asPreferences(await bridge.send('preferences')).colors.length, 9);
  assert.equal(typeof (await bridge.send('status')).calibrated, 'boolean');
  await assert.rejects(bridge.send('not-a-command'), /unknown|inactive|dialog|layout/);
  await assert.rejects(bridge.send('color', 10), /invalid|inactive|dialog|layout/);
});

test('native SDK registration, settings, dynamic icons and rejected key feedback', async t => {
  const { close, wait, send, messages } = await connect();
  t.after(close);
  send('willAppear', 'color', 2);
  send('propertyInspectorDidAppear', 'color', 2);
  send('sendToPlugin', 'color', 2, { type: 'refresh' });
  const message = await wait(m => m.event === 'sendToPropertyInspector' && m.payload.type === 'state');
  assert.equal(message.payload.preferences.colors.length, 9);
  assert.equal(message.payload.notice, '');
  await wait(m => m.event === 'setImage' && m.context === 'color-key');
  messages.length = 0;
  send('didReceiveSettings', 'color', 5);
  const update = await wait(m => m.event === 'setImage' && m.context === 'color-key');
  const svg = Buffer.from(update.payload.image.split(',')[1], 'base64').toString();
  assert.ok(svg.includes('>5</text>'));
  send('keyDown', 'color', 55);
  await wait(m => m.event === 'showAlert' && m.context === 'color-key');
  send('willDisappear', 'color', 5);
});
