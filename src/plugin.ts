import streamDeck, { type KeyAction, type WillAppearEvent, type DidReceiveSettingsEvent } from '@elgato/streamdeck';
import { Bridge } from './bridge.ts';
import { asPreferences, defaults, ids, pluginId, slotFor, type Command, type Settings } from './catalog.ts';
import { keyImage } from './art.ts';

const bridge = new Bridge();
const commands = new Map(ids.map(id => [pluginId + '.' + id, id]));
const visible = new Map<string, { key: KeyAction<Settings>; name: Command; slot: number }>();
const lastErrors = new Map<string, string>();
let preferences = defaults;
let pending: Promise<void> | undefined;
let calibrating = false;

async function paint(id: string) {
  const item = visible.get(id);
  if (!item) return;
  await item.key.setImage(keyImage(item.name, item.slot, preferences));
}

function refresh() {
  pending ??= (async () => {
    try {
      const current = asPreferences(await bridge.send('preferences'));
      if (JSON.stringify(current) !== JSON.stringify(preferences)) {
        preferences = current;
        await Promise.all([...visible.keys()].map(paint));
      }
    } catch {
      // A missing bridge should not blank existing keys. The next press
      // reports a visible error, and the next refresh retries.
    }
  })().finally(() => { pending = undefined; });
  return pending;
}

async function update(ev: WillAppearEvent<Settings> | DidReceiveSettingsEvent<Settings>) {
  const name = commands.get(ev.action.manifestId);
  if (!ev.action.isKey() || (name !== 'width' && name !== 'color')) return;
  const key = ev.action;
  try {
    visible.set(key.id, { key, name, slot: slotFor(name, ev.payload.settings.slot) });
    await paint(key.id);
    await refresh();
  } catch {
    visible.delete(key.id);
    await key.showAlert();
  }
}

streamDeck.actions.onWillAppear<Settings>(update);
streamDeck.settings.onDidReceiveSettings<Settings>(update);
streamDeck.actions.onWillDisappear(ev => {
  visible.delete(ev.action.id);
  lastErrors.delete(ev.action.id);
});

streamDeck.actions.onKeyDown<Settings>(async ev => {
  const name = commands.get(ev.action.manifestId);
  if (!name) return;
  try {
    await bridge.send(name, slotFor(name, ev.payload.settings.slot));
    lastErrors.delete(ev.action.id);
    if (name === 'width' || name === 'color') await refresh();
  } catch (error) {
    lastErrors.set(ev.action.id, error instanceof Error ? error.message : 'unavailable');
    await ev.action.showAlert();
  }
  if (streamDeck.ui.action?.id === ev.action.id) await describe(ev.action.id);
});

async function describe(context: string, notice?: string) {
  let calibrated = false;
  if (!calibrating) {
    await refresh();
    try {
      const status = await bridge.send('status') as { calibrated: boolean };
      calibrated = status.calibrated;
    } catch {
      notice ??= 'unavailable';
    }
  }
  if (streamDeck.ui.action?.id !== context) return;
  await streamDeck.ui.sendToPropertyInspector({
    type: 'state', preferences, calibrated, calibrating,
    notice: notice ?? lastErrors.get(context) ?? ''
  });
}

streamDeck.ui.onDidAppear(ev => { void describe(ev.action.id); });
streamDeck.ui.onSendToPlugin(async ev => {
  const data = ev.payload;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return;
  const id = ev.action.id;
  if (data.type === 'refresh') return describe(id);
  if (data.type !== 'calibrate' || calibrating || streamDeck.ui.action?.id !== id) return;
  calibrating = true;
  await describe(id);
  let result = 'saved';
  try {
    await bridge.send('calibrate', 0, data.language === 'cs' ? 'cs' : 'en');
    lastErrors.clear();
  } catch (error) {
    result = error instanceof Error ? error.message : 'unavailable';
  } finally {
    calibrating = false;
  }
  const current = streamDeck.ui.action?.id;
  if (current) await describe(current, result);
});

// Keep icons current even when Rnote's palette is edited with a stylus.
setInterval(() => {
  if (!calibrating && visible.size) void refresh();
}, 3000).unref();
process.once('exit', () => bridge.dispose());
streamDeck.connect();
