import test from 'node:test';
import assert from 'node:assert/strict';
import * as hw from '../js/homework.js';

// 2026-12-21 is a Monday; planned days Monday, Wednesday, Friday.
const days = [0, 2, 4];

test('homework is due on the next planned day after the session', () => {
  assert.equal(hw.assign({}, 'beginner', 1, days, '2026-12-21')['beginner:1'].due, '2026-12-23');
  assert.equal(hw.assign({}, 'beginner', 1, days, '2026-12-25')['beginner:1'].due, '2026-12-28');
});

test('assigning keeps an answer written during the session and does not move an existing due date', () => {
  const draft = { 'beginner:1': { assigned: null, due: null, done: null, answer: 'Hello', checks: [true, false, false] } };
  const once = hw.assign(draft, 'beginner', 1, days, '2026-12-21');
  assert.equal(once['beginner:1'].answer, 'Hello');
  const twice = hw.assign(once, 'beginner', 1, days, '2026-12-24');
  assert.equal(twice['beginner:1'].due, '2026-12-23');
});

test('status is open, due today, overdue or done', () => {
  const item = { assigned: '2026-12-21', due: '2026-12-23', done: null };
  assert.equal(hw.status(item, '2026-12-22'), 'open');
  assert.equal(hw.status(item, '2026-12-23'), 'today');
  assert.equal(hw.status(item, '2026-12-24'), 'late');
  assert.equal(hw.status({ ...item, done: '2026-12-30' }, '2026-12-31'), 'done');
});

test('the open list is sorted by due date and leaves out drafts and finished work', () => {
  const all = {
    'beginner:2': { assigned: '2026-12-23', due: '2026-12-25', done: null },
    'beginner:1': { assigned: '2026-12-21', due: '2026-12-23', done: null },
    'beginner:3': { assigned: null, due: null, done: null },
    'beginner:4': { assigned: '2026-12-21', due: '2026-12-23', done: '2026-12-22' },
  };
  assert.deepEqual(hw.openItems(all).map((i) => i.key), ['beginner:1', 'beginner:2']);
});
