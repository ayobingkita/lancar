import test from 'node:test';
import assert from 'node:assert/strict';
import { shuffledOrder, recordAnswer, dueReviews } from '../js/quiz.js';

test('shuffled order keeps every option exactly once', () => {
  assert.deepEqual([...shuffledOrder(4)].sort(), [0, 1, 2, 3]);
});

test('a wrong answer queues the question once; a right one removes it', () => {
  let list = recordAnswer([], 'beginner', 1, 0, false);
  list = recordAnswer(list, 'beginner', 1, 0, false);
  assert.equal(list.length, 1);
  assert.equal(recordAnswer(list, 'beginner', 1, 0, true).length, 0);
});

test('comebacks come from other sessions of the same level, two at most', () => {
  const list = [['beginner', 1, 0], ['beginner', 2, 0], ['advanced', 3, 0], ['beginner', 3, 1], ['beginner', 4, 2]]
    .map(([level, session, q]) => ({ level, session, q }));
  assert.deepEqual(dueReviews(list, 'beginner', 2).map((r) => r.session), [1, 3]);
});
