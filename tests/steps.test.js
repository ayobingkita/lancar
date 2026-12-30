import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, firstOpenStep, stepBy } from '../js/steps.js';
import { PHASES, splitMinutes, checkedMinutes } from '../js/schedule.js';

const checks = (...done) => Object.fromEntries(PHASES.map((p) => [p, done.includes(p)]));

test('a session is the five parts, then the wrap-up', () => {
  assert.deepEqual(STEPS, [...PHASES, 'wrap']);
  assert.equal(stepBy('warm', 1), 'learn');
  assert.equal(stepBy('warm', -1), 'warm');
  assert.equal(stepBy('wrap', 1), 'wrap');
});

test('a session opens at the first part not done', () => {
  assert.equal(firstOpenStep(checks()), 'warm');
  assert.equal(firstOpenStep(checks('warm', 'practise')), 'learn');
  assert.equal(firstOpenStep(checks(...PHASES)), 'wrap');
});

test('a skipped part adds no minutes', () => {
  const parts = splitMinutes(30);
  assert.equal(checkedMinutes(checks('warm'), parts), parts.warm);
});
