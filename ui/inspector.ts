import { asPreferences, commands, defaults, ids, type Command, type Settings } from '../src/catalog.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let action: Command | undefined;
let socket: WebSocket;
let context: string;
let uuid: string;
let settings: Settings = {};
let preferences = defaults;
let calibrated = false;
let calibrating = false;
let notice = '';
const saved = localStorage.getItem('rnote.lang');
let cs = saved ? saved === 'cs' : navigator.language.toLowerCase().startsWith('cs');
const t = (en: string, cz: string) => cs ? cz : en;

function send(event: string, payload: unknown) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ event, context, action: uuid, payload }));
}

function render() {
  $('en').setAttribute('aria-pressed', String(!cs));
  $('cs').setAttribute('aria-pressed', String(cs));
  document.documentElement.lang = cs ? 'cs' : 'en';
  if (!action) return;
  const adjustable = action === 'width' || action === 'color';
  const colors = action === 'color';
  const entry = commands[action];
  $('name').textContent = entry[cs ? 1 : 0];
  $('description').textContent = entry[cs ? 3 : 2];
  $('options').hidden = !adjustable;
  if (adjustable) {
    const slots = $('slots');
    slots.className = action;
    slots.setAttribute('aria-label', $('name').textContent || '');
    slots.replaceChildren();
    const values = colors ? preferences.colors : preferences.widths;
    const selected = settings.slot ?? 1;
    $('choice').textContent = '';
    values.forEach((value, i) => {
      const slot = i + 1;
      const btn = document.createElement('button');
      const display = typeof value === 'string'
        ? value.endsWith('FF') ? value.slice(0,7) : value
        : value.toLocaleString(cs ? 'cs' : 'en');
      btn.type = 'button';
      btn.title = (colors ? t('Swatch', 'Barva') : t('Width', 'Šířka')) + ' ' + slot + '  ·  ' + display;
      btn.setAttribute('aria-label', btn.title);
      btn.setAttribute('aria-pressed', String(selected === slot));
      const sample = document.createElement('i');
      const label = document.createElement('span');
      if (typeof value === 'string') sample.style.backgroundColor = value;
      else sample.style.height = Math.min(20, Math.max(2, Math.sqrt(value) * 3.5)) + 'px';
      label.textContent = colors ? String(slot) : display;
      btn.append(sample, label);
      btn.onclick = () => {
        settings = { ...settings, slot };
        send('setSettings', settings);
        notice = '';
        render();
        ($('slots').children[i] as HTMLButtonElement).focus();
      };
      if (selected === slot) $('choice').textContent = btn.title;
      slots.append(btn);
    });
    $('setup').textContent = t('Set up controls', 'Nastavit polohy');
    $('refresh').textContent = t('Refresh', 'Obnovit');
    $<HTMLButtonElement>('setup').disabled = calibrating;
  }
  const problem: Record<string, string> = {
    inactive: t('Bring the Rnote document to the front.', 'Přepněte do okna dokumentu Rnote.'),
    dialog: t('Close the open dialog in Rnote.', 'Zavřete otevřené dialogové okno v Rnote.'),
    busy: t('Release the mouse and modifier keys, then try again.', 'Uvolněte myš a pomocné klávesy a zkuste to znovu.'),
    covered: t('Uncover both toolbars in Rnote.', 'Odkryjte oba panely v Rnote.'),
    'laser-layout': t('Show the Rnote tools panel, exit focus mode and uncover the target below the magnifier.', 'Zobrazte panel nástrojů v Rnote, vypněte režim soustředění a odkryjte terč pod lupou.'),
    invalid: t('Choose a valid preset.', 'Vyberte platnou předvolbu.'),
    layout: t('Show the color and pen panels. Exit focus mode, then run setup.', 'Zobrazte paletu a panel pera. Vypněte režim soustředění a nastavte polohy.'),
    input: t('Run both apps as a normal user.', 'Spusťte obě aplikace bez práv správce.'),
    unavailable: t('The Windows helper is unavailable. Reinstall the plugin.', 'Pomocný program není dostupný. Přeinstalujte plugin.'),
  };
  const error = problem[notice];
  $('state').dataset.kind = calibrating ? 'ok' : error ? 'error' : notice === 'saved' ? 'ok' : '';
  $('state').textContent = calibrating
    ? t('Switch to Rnote within 20 seconds. Mark five points and confirm the preview.', 'Do 20 sekund přepněte do Rnote. Označte pět bodů a potvrďte náhled.')
    : error || (notice === 'saved' ? t('Control positions saved.', 'Polohy byly uloženy.')
    : notice === 'cancelled' ? t('Setup cancelled.', 'Nastavení zrušeno.')
    : adjustable ? (calibrated ? t('Calibrated. Keep the toolbars visible.', 'Nastaveno. Nechte panely viditelné.')
    : t('Auto-detection is on. Use setup to fine-tune the positions.', 'Automatické rozpoznání je zapnuté. Polohy můžete upřesnit.'))
    : t('Only works in the active Rnote window.', 'Funguje jen v aktivním okně Rnote.'));
}

for (const language of ['en', 'cs']) $(language).onclick = () => {
  cs = language === 'cs';
  localStorage.setItem('rnote.lang', language);
  render();
};
$('setup').onclick = () => send('sendToPlugin', { type: 'calibrate', language: cs ? 'cs' : 'en' });
$('refresh').onclick = () => send('sendToPlugin', { type: 'refresh' });

Object.assign(window, {
  connectElgatoStreamDeckSocket(port: number, id: string, register: string, _info: string, raw: string) {
    const event = JSON.parse(raw);
    context = id;
    uuid = event.action;
    action = ids.find(name => uuid.endsWith('.' + name));
    settings = event.payload?.settings || {};
    render();
    socket = new WebSocket('ws://127.0.0.1:' + Number(port));
    socket.onopen = () => {
      socket.send(JSON.stringify({ event: register, uuid: id }));
      send('sendToPlugin', { type: 'refresh' });
    };
    socket.onmessage = ({ data }) => {
      const { event, payload } = JSON.parse(data);
      if (event === 'didReceiveSettings') settings = payload.settings;
      else if (event === 'sendToPropertyInspector' && payload?.type === 'state') {
        preferences = asPreferences(payload.preferences);
        calibrated = !!payload.calibrated;
        calibrating = !!payload.calibrating;
        notice = payload.notice || '';
      } else return;
      render();
    };
  }
});
