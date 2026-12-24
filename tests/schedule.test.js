import test from 'node:test';
import assert from 'node:assert/strict';
import * as s from '../js/schedule.js';

const day = (date, extra = {}) => ({ date, level: 'intermediate', session: 1, counted: true, minutes: 30, ...extra });
// 2026-12-21 is a Monday.
const goal = (n, from = '2026-11-02') => [{ from, goal: n }];

test('weeks run Monday to Sunday, across a year end', () => {
  assert.equal(s.weekStart('2026-12-27'), '2026-12-21');
  assert.equal(s.weekStart('2027-01-03'), '2026-12-28');
});

test('two sessions on one day count as one day', () => {
  const log = [day('2026-12-21'), day('2026-12-21', { session: 2 })];
  assert.equal(s.weekSummary({ log, goalHistory: goal(3), weekdays: [0, 2, 4] }, '2026-12-21', '2026-12-22').practiced, 1);
});

test('any day can make up for a missed planned day', () => {
  const log = [day('2026-12-22'), day('2026-12-24'), day('2026-12-26')];
  const week = s.weekSummary({ log, goalHistory: goal(3), weekdays: [0, 2, 4] }, '2026-12-21', '2026-12-26');
  assert.equal(week.met, true);
});

test('the running week never breaks the streak, a missed past week does', () => {
  const met = ['2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15'].map((d) => day(d));
  assert.equal(s.streak(met, goal(2), '2026-12-21'), 2);
  assert.equal(s.streak(met, goal(2), '2026-12-28'), 0);
});

test('a new goal applies from this week only', () => {
  const history = s.setGoal(goal(2), '2026-12-23', 5);
  assert.equal(s.goalFor(history, '2026-12-14'), 2);
  assert.equal(s.goalFor(history, '2026-12-21'), 5);
});

test('the next session is the first unfinished one in that level', () => {
  const log = [day('2026-12-01', { session: 1 }), day('2026-12-02', { session: 3 }), day('2026-12-03', { session: 2, level: 'beginner' }), day('2026-12-04', { session: 2, counted: false })];
  assert.equal(s.nextSession(log, 'intermediate'), 2);
  assert.equal(s.nextSession(log, 'beginner'), 1);
  const all = Array.from({ length: 24 }, (_, i) => day('2026-12-01', { session: i + 1 }));
  assert.equal(s.nextSession(all, 'intermediate'), null);
});

test('the five parts always add up to the session length', () => {
  for (const total of [20, 30, 45, 60]) {
    const parts = s.splitMinutes(total);
    assert.deepEqual(Object.keys(parts), s.PHASES);
    assert.equal(Object.values(parts).reduce((a, b) => a + b, 0), total);
    assert.ok(Object.values(parts).every((m) => m >= 2));
  }
});

test('next planned day skips today once it is done', () => {
  assert.equal(s.nextPlannedDay([0, 2, 4], '2026-12-21', false), '2026-12-21');
  assert.equal(s.nextPlannedDay([0, 2, 4], '2026-12-21', true), '2026-12-23');
  assert.equal(s.nextPlannedDay([0], '2026-12-21', true), '2026-12-28');
});

test('move on is suggested only when everything is done and it was not hard', () => {
  const all = Object.fromEntries(s.PHASES.map((p) => [p, true]));
  assert.equal(s.suggestAdvance(all, 'right'), true);
  assert.equal(s.suggestAdvance(all, 'hard'), false);
  assert.equal(s.suggestAdvance({ ...all, real: false }, 'easy'), false);
});
