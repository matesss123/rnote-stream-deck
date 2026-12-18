import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const uuid = 'io.github.matesss123.rnote';
export const plugin = 'build/' + uuid + '.sdPlugin';
export const helper = plugin + '/bin/RnoteBridge.exe';

export function compileNative(output = helper, extra = []) {
  if (process.platform !== 'win32') throw Error('Build the Windows bridge on Windows x64.');
  mkdirSync(plugin + '/bin', { recursive: true });
  const csc = join(process.env.SystemRoot, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
  const files = readdirSync('native').filter(f => f.endsWith('.cs')).map(f => join('native', f));
  execFileSync(csc, [
    '/nologo', '/target:exe', '/platform:x64', '/optimize+', '/warnaserror+',
    '/codepage:65001', '/win32manifest:native/bridge.manifest',
    '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll', '/r:System.Web.Extensions.dll',
    '/out:' + output, ...files, ...extra
  ], { stdio: 'inherit', windowsHide: true });
}
