// Run: node --test tests/keep.test.mjs
// nfoFromWatchPage (shared.js): the .nfo written next to a kept video.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web', 'shared.js'), 'utf8');
const ctx = { URL, navigator: { languages: ['en'] }, document: { documentElement: { lang: 'en' } } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src, ctx, { filename: 'shared.js' });
const nfo = (html, title) => vm.runInContext(`nfoFromWatchPage(${JSON.stringify(html)}, ${JSON.stringify(title)})`, ctx);

const page = '<script>var ytInitialPlayerResponse = {"videoDetails":{"videoId":"RlhGKn2739E","title":"The Making of CRAFT (1979)",' +
  '"lengthSeconds":"754","keywords":["x"],"shortDescription":"Line one\\nTom \\u0026 Jerry <3\\u000b","author":"LatentDiffusion"},' +
  '"microformat":{"playerMicroformatRenderer":{"title":{"simpleText":"ignored"},"category":"Film & Animation",' +
  '"publishDate":"2026-12-07T09:00:00-08:00","uploadDate":"2026-12-07T09:00:00-08:00"}}};</script>';

test('nfo from a watch page', () => {
  const x = nfo(page, 'fallback');
  assert.match(x, /^<\?xml version="1.0" encoding="utf-8"\?>\n<movie>\n/);
  assert.match(x, /<title>The Making of CRAFT \(1979\)<\/title>/);
  assert.match(x, /<plot>Line one\nTom &amp; Jerry &lt;3<\/plot>/, 'unescaped JSON, XML-escaped, control character dropped');
  assert.match(x, /<studio>LatentDiffusion<\/studio>/);
  assert.match(x, /<premiered>2026-12-07<\/premiered>\n {2}<year>2026<\/year>/);
  assert.match(x, /<runtime>13<\/runtime>/);
  assert.match(x, /<genre>Film &amp; Animation<\/genre>/);
  assert.match(x, /<uniqueid type="youtube" default="true">RlhGKn2739E<\/uniqueid>\n<\/movie>\n$/);
});

test('nfo without a watch page: title only', () => {
  assert.equal(nfo('', 'A & B'), '<?xml version="1.0" encoding="utf-8"?>\n<movie>\n  <title>A &amp; B</title>\n</movie>\n');
});

test('savedFormat: by YouTube id, in the download folder, a history folder or KEEP_DIR', async () => {
  const listings = {
    '': ['Other [aaaaaaaaaaa].webm', 'Clip [jNQXAC9IVRw].en.txt'],
    'social-eingang': ['Reel [bbbbbbbbbbb].mp4'],
    library: ['Film [ccccccccccc].webm', 'Film [ccccccccccc].nfo'],
  };
  ctx.listDir = async (dir) => new Map((listings[dir] || []).map((n) => [n, 0]));
  const saved = (url, kind, dirs) => vm.runInContext(`savedFormat(${JSON.stringify(url)}, ${JSON.stringify(kind)}, ${JSON.stringify(dirs)}, 'library', listDir).then((r) => JSON.stringify(r))`, ctx);
  assert.equal(await saved('https://www.youtube.com/watch?v=jNQXAC9IVRw', 'captions', []), '{"name":"Clip","kept":false}');
  assert.equal(await saved('https://www.youtube.com/watch?v=jNQXAC9IVRw', 'video', []), 'null', 'other format: send');
  assert.equal(await saved('https://www.youtube.com/watch?v=ccccccccccc', 'video', []), '{"name":"Film","kept":true}');
  assert.equal(await saved('https://www.youtube.com/watch?v=bbbbbbbbbbb', 'video', []), 'null', 'history folder not given');
  assert.equal(await saved('https://www.youtube.com/watch?v=bbbbbbbbbbb', 'video', ['social-eingang']), '{"name":"Reel","kept":false}');
  assert.equal(await saved('https://vimeo.com/123', 'video', []), 'null', 'no YouTube id');
});
