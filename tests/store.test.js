import test from 'node:test';
import assert from 'node:assert/strict';
import * as st from '../js/store.js';

const TODAY = '2026-12-24';
const memory = (initial = {}) => {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); } };
};

test('storage keys are LANCAR-only, because SLINKEY shares the web address', () => {
  assert.ok(st.KEY.startsWith('lancar:'));
  assert.ok(st.BACKUP_KEY.startsWith('lancar:'));
});

test('a fresh start is three days a week at intermediate, not set up', () => {
  const { state, recovered } = st.load(memory(), TODAY);
  assert.equal(state.setup, false);
  assert.equal(state.level, 'intermediate');
  assert.deepEqual(state.weekdays, [0, 2, 4]);
  assert.equal(recovered, false);
});

test('damaged data is copied aside and the app starts fresh', () => {
  const storage = memory({ [st.KEY]: '{not json' });
  const { state, recovered } = st.load(storage, TODAY);
  assert.equal(recovered, true);
  assert.equal(state.setup, false);
  assert.equal(storage.data[st.BACKUP_KEY], '{not json');
});

test('hostile values are dropped or clamped', () => {
  const state = st.sanitize({
    v: 1, level: 'root', weekdays: [1, 1, 9, 'x'], minutes: 999, theme: 'neon', help: 'yes',
    log: [{ date: 'nope' }, { date: TODAY, level: 'advanced', session: 99 }, { date: TODAY, level: 'advanced', session: 2, minutes: -5, note: 'n'.repeat(900) }],
    homework: { 'evil:1': {}, 'advanced:2': { due: 'x', answer: 'a'.repeat(9000), checks: [1, true] } },
    customLinks: [{ url: 'javascript:alert(1)' }, { url: 'example.com/a', title: 'ok' }],
    review: [{ level: 'beginner', session: 1, q: 9 }, { level: 'beginner', session: 1, q: 1 }, { level: 'beginner', session: 1, q: 1 }],
  }, TODAY);
  assert.equal(state.level, 'intermediate');
  assert.deepEqual(state.weekdays, [1]);
  assert.equal(state.minutes, 30);
  assert.equal(state.theme, 'dark');
  assert.equal(st.defaultState(TODAY).theme, 'dark');
  assert.equal(state.lang, 'en');
  assert.equal(st.sanitize({ lang: 'mix' }, TODAY).lang, 'mix');
  assert.equal(st.sanitize({ lang: 'xx' }, TODAY).lang, 'en');
  assert.equal(state.help, false);
  assert.equal(state.log.length, 1);
  assert.equal(state.log[0].minutes, 0);
  assert.equal(state.log[0].note.length, 500);
  assert.deepEqual(Object.keys(state.homework), ['advanced:2']);
  assert.equal(state.homework['advanced:2'].due, null);
  assert.equal(state.homework['advanced:2'].answer.length, 3000);
  assert.deepEqual(state.homework['advanced:2'].checks, [false, true, false]);
  assert.deepEqual(state.customLinks.map((l) => l.url), ['https://example.com/a']);
  assert.equal(state.review.length, 1);
});

test('save then load gives the same state', () => {
  const storage = memory();
  const state = { ...st.defaultState(TODAY), setup: true, level: 'advanced', help: true, theme: 'dark', hardest: 'speaking', placement: { date: TODAY, level: 'advanced', set: 1, skills: { grammar: [3, 4], vocabulary: [2, 2], reading: [1, 2], listening: [0, 2] } } };
  assert.equal(st.save(storage, state), true);
  assert.deepEqual(st.load(storage, TODAY).state, state);
});

test('a backup round-trips and other files are refused', () => {
  const state = { ...st.defaultState(TODAY), setup: true };
  assert.equal(st.importJSON(st.exportJSON(state), TODAY).setup, true);
  assert.throws(() => st.importJSON('{"app":"slinkey","data":{}}', TODAY), /not a LANCAR backup/);
  assert.throws(() => st.importJSON('nope', TODAY), /not a LANCAR backup/);
  assert.throws(() => st.importJSON('{"app":"lancar","data":{"v":2}}', TODAY), /newer version/);
});

test('only web links are accepted, and YouTube ids are read from common forms', () => {
  assert.equal(st.safeUrl('javascript:alert(1)'), null);
  assert.equal(st.safeUrl('data:text/html,x'), null);
  assert.equal(st.youtubeId('https://youtu.be/amxeGGNwwzE?t=3'), 'amxeGGNwwzE');
  assert.equal(st.youtubeId('youtube.com/watch?v=amxeGGNwwzE'), 'amxeGGNwwzE');
  assert.equal(st.youtubeId('https://evil.com/watch?v=amxeGGNwwzE'), null);
});
