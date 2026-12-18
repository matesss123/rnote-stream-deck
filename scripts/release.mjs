import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { profile } from './profile.mjs';
import { plugin, uuid } from './native.mjs';

const manifest = JSON.parse(readFileSync(plugin + '/manifest.json', 'utf8'));
const dest = 'dist/';
mkdirSync(dest, { recursive: true });
execFileSync(process.execPath, [
  'node_modules/@elgato/cli/bin/streamdeck.mjs', 'pack', plugin,
  '--output', 'build', '--force', '--no-update-check', '--no-file-list'
], { stdio: 'inherit', windowsHide: true });
const installer = 'Rnote.streamDeckPlugin';
const layout = 'Rnote-15.streamDeckProfile';
const source = 'build/' + uuid + '.streamDeckPlugin';
// Elgato CLI emits Zip64. Use the Windows-supplied bsdtar to list the
// archive without materializing or extracting any of the entries.
const entries = execFileSync('tar.exe', ['-tf', source], { encoding: 'utf8', windowsHide: true }).trim().split(/\r?\n/);
if (!entries.some(name => name.endsWith('/bin/RnoteBridge.exe')) ||
  entries.some(name => /(^|\/)(logs?|node_modules|\.env|\.git)(\.|\/|$)|\.log$/i.test(name))) {
  throw Error('Unexpected package contents. Inspect before release.');
}
copyFileSync(source, dest + installer);
writeFileSync(dest + layout, profile(manifest.Version));
writeFileSync(dest + 'SHA256SUMS.txt', [installer, layout].map(name =>
  createHash('sha256').update(readFileSync(dest + name)).digest('hex') + '  ' + name
).join('\n') + '\n');
console.log('Installer, optional 15-key profile and SHA256SUMS.txt are in dist.');
