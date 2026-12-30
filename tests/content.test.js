import test from 'node:test';
import assert from 'node:assert/strict';
import { VIDEOS } from '../js/data/videos.js';
import { LEVELS } from '../js/placement.js';
import { FOCUS } from '../js/course.js';

const courses = Object.fromEntries(await Promise.all(LEVELS.map(async (l) => [l, await import(`../js/data/${l}.js`)])));
const words = (x) => typeof x === 'string' && x.trim().length > 0;

for (const level of LEVELS) {
  const { default: sessions, units } = courses[level];

  test(`${level}: 24 complete sessions in 6 units`, () => {
    assert.equal(units.length, 6);
    assert.equal(sessions.length, 24);
    sessions.forEach((s, i) => {
      const at = `${level} ${i + 1}`;
      for (const key of ['t', 'goal', 'listen', 'slip', 'mission']) assert.ok(words(s[key]), `${at} ${key}`);
      assert.ok(!('id' in s), `${at} still has the old help field`);
      assert.ok(s.f in FOCUS, `${at} focus`);
      for (const [key, size] of [['points', 3], ['say', 3]]) {
        assert.equal(s[key].length, size, `${at} ${key}`);
        assert.ok(s[key].every(words), `${at} ${key}`);
      }
      assert.equal(s.q.length, 3, `${at} quiz`);
      for (const row of s.q) {
        assert.equal(row.length, 5, `${at} quiz row`);
        assert.equal(new Set(row.slice(1, 4)).size, 3, `${at} options differ: ${row[0]}`);
      }
      assert.ok(words(s.role.with) && words(s.role.scene), `${at} role`);
      assert.equal(s.role.turns.length, 3, `${at} turns`);
      assert.ok(s.role.turns.every((turn) => turn.length === 3 && turn.every(words)), `${at} turn shape`);
      assert.ok(words(s.hw.task) && words(s.hw.model), `${at} homework`);
      assert.equal(s.hw.check.length, 3, `${at} checklist`);
    });
  });

  test(`${level}: one lesson video per session, none repeated`, () => {
    assert.equal(VIDEOS[level].length, 24);
    assert.equal(new Set(VIDEOS[level].map((v) => v[0])).size, 24);
    for (const [id, channel, minutes, title] of VIDEOS[level]) {
      assert.match(id, /^[\w-]{11}$/);
      assert.ok(words(channel) && words(title) && minutes >= 3 && minutes <= 25, `${level} ${id}`);
    }
  });
}
