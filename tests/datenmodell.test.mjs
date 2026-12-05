// Run: node --test tests/datenmodell.test.mjs
// Rule from docs/datenmodell.md: stored download settings are always normalized.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web', 'shared.js'), 'utf8');
const ctx = { navigator: { languages: ['en'] }, document: { documentElement: { lang: 'en' } } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src, ctx, { filename: 'shared.js' });
const norm = (v) => JSON.parse(vm.runInContext(`JSON.stringify(normalizePrefs(${JSON.stringify(v)}))`, ctx));

test('normalizePrefs', () => {
  const def = { videoQuality: 'best', audioFormat: 'm4a' };
  assert.deepEqual(norm(null), def);
  assert.deepEqual(norm({ videoQuality: '9999', audioFormat: 'wav', extra: 1 }), def);
  assert.deepEqual(norm({ videoQuality: '720', audioFormat: 'mp3' }), { videoQuality: '720', audioFormat: 'mp3' });
});
