import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { t, setLang, plain, unlockedCount, sessionsDone } from '../js/i18n.js';
import { ID, WORDS } from '../js/data/id.js';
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
const tokens = (text) => (text.match(/\[[^\]]+\]/g) ?? []).map((x) => x.slice(1, -1).toLowerCase());
const vars = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();

test('every interface text has an Indonesian version with the same {values}', () => {
  assert.ok(used.size > 150, `only ${used.size} texts found`);
  for (const english of used) {
    assert.ok(ID[english], `no Indonesian for: ${english}`);
    assert.deepEqual(vars(ID[english]), vars(english), english);
  }
});

test('switchable words and the word list match each other', () => {
  const listed = new Set(WORDS.map(([id]) => id.toLowerCase()));
  assert.equal(listed.size, WORDS.length, 'a word is listed twice');
  const found = new Set(Object.values(ID).flatMap(tokens));
  for (const word of found) assert.ok(listed.has(word), `[${word}] is not in WORDS`);
  for (const word of listed) assert.ok(found.has(word), `${word} is never used`);
});

test('mix mode goes from Indonesian to exactly English over 24 sessions', () => {
  setLang('mix', 0);
  assert.equal(t('Start session'), 'Mulai sesi');
  setLang('mix', 1);
  assert.equal(plain(t('Start session')), 'Mulai session');
  setLang('mix', 2);
  assert.equal(plain(t('Start session')), 'Start session');
  assert.equal(unlockedCount(12), Math.floor(WORDS.length / 2));
  setLang('mix', 24);
  for (const english of used) assert.equal(t(english), english);
  setLang('en');
});

test('a switched word keeps its Indonesian and values are filled in', () => {
  setLang('mix', 1); // sesi has switched, mulai has not
  assert.equal(plain(t('Start session')), 'Mulai session');
  assert.match(t('Start session'), /\u0001session\u0002sesi\u0003/);
  setLang('id');
  assert.equal(t('Session {n} of {total} · {focus} · {minutes} min', { n: 1, total: 24, focus: 'x', minutes: 30 }), 'Sesi 1 dari 24 · x · 30 menit');
  assert.equal(sessionsDone([{ level: 'a', session: 1 }, { level: 'a', session: 1 }]), 1);
  setLang('en');
});
