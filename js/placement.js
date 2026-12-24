// Placement rules: sets of six, 4 of 6 passes a level. Pass moves up, fail moves down.
export const LEVELS = ['beginner', 'intermediate', 'advanced'];
export const SKILLS = ['grammar', 'vocabulary', 'reading', 'listening'];
export const PASS = 4;

/** The level to test next given scores so far, or null when the test is over. */
export function nextLevel(results, start) {
  const tested = Object.keys(results);
  if (!tested.length) return start;
  const last = tested.at(-1);
  const step = results[last] >= PASS ? 1 : -1;
  const next = LEVELS[LEVELS.indexOf(last) + step];
  return next && !(next in results) ? next : null;
}

/** The highest level passed; beginner when none was. */
export const placeLevel = (results) => [...LEVELS].reverse().find((l) => results[l] >= PASS) ?? 'beginner';

export const pickSet = (pool, level, set) => pool.filter((q) => q.level === level && q.set === set);

export function skillScores(answers) {
  return Object.fromEntries(SKILLS.map((skill) => {
    const mine = answers.filter((a) => a.skill === skill);
    return [skill, [mine.filter((a) => a.right).length, mine.length]];
  }));
}
