import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { t } from '../js/i18n.js';
import { ID } from '../js/data/id.js';
import { SOURCES } from '../js/data/library.js';

const root = new URL('../js/', import.meta.url);
const sources = readdirSync(root, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.js') && !f.startsWith('data') && f !== 'i18n.js')
  .map((f) => readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8'));

// Every literal handed to t() or msg(), plus the library descriptions drawn through t().
const used = new Set([
  ...sources.flatMap((code) => [...code.matchAll(/(?<![\w.])(?:t|msg)\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1])),
  ...SOURCES.flatMap(([, , skill, what]) => [skill, what]),
]);
const vars = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();

test('every interface text has an Indonesian version with the same {values}', () => {
  assert.ok(used.size > 150, `only ${used.size} texts found`);
  for (const english of used) {
    assert.ok(ID[english], `no Indonesian for: ${english}`);
    assert.deepEqual(vars(ID[english]), vars(english), english);
    assert.ok(!/[[\]]/.test(ID[english]), `leftover word marks: ${ID[english]}`);
  }
});

test('t() draws Indonesian and fills in values', () => {
  assert.equal(t('Start session'), 'Mulai sesi');
  assert.equal(t('Session {n} of {total} · {focus} · {minutes} min', { n: 1, total: 24, focus: 'x', minutes: 30 }), 'Sesi 1 dari 24 · x · 30 menit');
});
