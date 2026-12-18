import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { compileNative } from '../scripts/native.mjs';

test('toolbar detection, guard conditions and calibration across scale, side and theme', () => {
  const file = join('build', 'VisionTests.exe');
  compileNative(file, ['/main:RnoteDeck.VisionTests', join('tests', 'Vision.cs')]);
  const result = execFileSync(file, [], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.trim(), 'OK');
});
