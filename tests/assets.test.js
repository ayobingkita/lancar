import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { assetList, assetHash, root } from '../tools/stamp-sw.mjs';

const read = (p) => readFileSync(new URL(p, root));
const filesIn = (dir) => readdirSync(new URL(`${dir}/`, root), { recursive: true })
  .map((f) => `${dir}/${String(f).replaceAll('\\', '/')}`)
  .filter((f) => /\.(js|css|woff2|png|svg)$/.test(f));
// One course level is downloaded when it is first needed, not with the page.
const isLevel = (p) => /js\/data\/(beginner|intermediate|advanced)\.js$/.test(p);
const size = (p) => (p.endsWith('.woff2') ? read(p).length : gzipSync(read(p)).length);

test('every offline asset exists', () => {
  for (const path of assetList()) if (path !== './') assert.ok(existsSync(new URL(path, root)), path);
});

test('every script, style, font and icon is available offline', () => {
  const cached = new Set(assetList());
  for (const path of ['js', 'css', 'fonts', 'icons'].flatMap(filesIn)) assert.ok(cached.has(`./${path}`), `${path} missing from sw.js`);
});

test('the offline cache version matches the files (run node tools/stamp-sw.mjs)', () => {
  assert.match(read('sw.js').toString(), new RegExp(`const VERSION = 'lancar-${assetHash()}';`));
});

test('every module except the course levels is preloaded by the page', () => {
  const html = read('index.html').toString();
  for (const path of filesIn('js')) assert.equal(html.includes(`rel="modulepreload" href="${path}"`), !isLevel(path), path);
});

test('manifest icons exist and paths are relative', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(existsSync(new URL(icon.src, root)), icon.src);
});

test('first load stays under 120 KB compressed, even with one course level', () => {
  const page = assetList().filter((p) => /\.(html|js|css|woff2)$/.test(p) && p !== './sw.js');
  const base = page.filter((p) => !isLevel(p)).reduce((sum, p) => sum + size(p), 0);
  const largest = Math.max(...page.filter(isLevel).map(size));
  console.log(`first load: ${(base / 1024).toFixed(1)} KB compressed, plus at most ${(largest / 1024).toFixed(1)} KB for a level`);
  assert.ok(base + largest < 120 * 1024, `${base + largest} bytes`);
});
