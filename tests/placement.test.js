import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../js/placement.js';
import { QUESTIONS } from '../js/data/placement.js';

/** Plays the test, scoring each level's set with a fixed number right. */
function run(start, scores) {
  const results = {};
  for (let level = start; level; level = p.nextLevel(results, level)) results[level] = scores[level];
  return { results, level: p.placeLevel(results), asked: Object.keys(results).length * 6 };
}

test('everything right climbs to advanced', () => {
  assert.deepEqual([run('beginner', { beginner: 6, intermediate: 6, advanced: 6 }).level, run('beginner', { beginner: 6, intermediate: 6, advanced: 6 }).asked], ['advanced', 18]);
  assert.equal(run('intermediate', { intermediate: 6, advanced: 6 }).level, 'advanced');
});

test('everything wrong lands on beginner', () => {
  assert.equal(run('advanced', { advanced: 0, intermediate: 0, beginner: 0 }).level, 'beginner');
  assert.equal(run('beginner', { beginner: 0 }).asked, 6);
});

test('four of six passes a level and three does not', () => {
  assert.equal(run('intermediate', { intermediate: 4, advanced: 3 }).level, 'intermediate');
  assert.equal(run('intermediate', { intermediate: 3, beginner: 6 }).level, 'beginner');
  assert.equal(run('advanced', { advanced: 3, intermediate: 4 }).level, 'intermediate');
  assert.equal(run('advanced', { advanced: 4 }).level, 'advanced');
});

test('an intermediate who knows the middle answers twelve questions', () => {
  assert.equal(run('intermediate', { intermediate: 5, advanced: 2 }).asked, 12);
});

test('each level has two full sets with all four skills', () => {
  for (const level of p.LEVELS) {
    for (const set of [0, 1]) {
      const qs = QUESTIONS.filter((q) => q.level === level && q.set === set);
      assert.equal(qs.length, 6, `${level} set ${set}`);
      for (const skill of p.SKILLS) assert.ok(qs.some((q) => q.skill === skill), `${level} set ${set} lacks ${skill}`);
    }
  }
});

test('question ids are unique and every question has a right answer and three wrong ones', () => {
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const q of QUESTIONS) {
    assert.equal(q.options.length, 4, q.id);
    assert.equal(new Set(q.options).size, 4, q.id);
    if (q.skill === 'listening') assert.ok(q.say, q.id);
    if (q.skill === 'reading') assert.ok(q.text, q.id);
  }
});

test('a retake uses the other set', () => {
  const first = p.pickSet(QUESTIONS, 'intermediate', 0);
  const second = p.pickSet(QUESTIONS, 'intermediate', 1);
  assert.equal(first.length, 6);
  assert.equal(second.length, 6);
  assert.ok(first.every((q) => !second.includes(q)));
});

test('skill scores count right answers per skill', () => {
  const answers = [{ skill: 'grammar', right: true }, { skill: 'grammar', right: false }, { skill: 'listening', right: true }];
  assert.deepEqual(p.skillScores(answers), { grammar: [1, 2], vocabulary: [0, 0], reading: [0, 0], listening: [1, 1] });
});
