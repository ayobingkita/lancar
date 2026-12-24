// Homework rules. An item exists once a learner writes in it or finishes the session;
// it only counts as set once it has an assigned date.
import { nextPlannedDay } from './schedule.js';

export const hwKey = (level, n) => `${level}:${n}`;
export const blankItem = () => ({ assigned: null, due: null, done: null, answer: '', checks: [false, false, false] });

/** Due on the next planned day after the session. Repeating a session does not move it. */
export function assign(all, level, n, weekdays, today) {
  const key = hwKey(level, n);
  const item = all[key] ?? blankItem();
  if (item.assigned) return all;
  return { ...all, [key]: { ...item, assigned: today, due: nextPlannedDay(weekdays, today, true) } };
}

export function status(item, today) {
  if (item.done) return 'done';
  if (!item.due || item.due > today) return 'open';
  return item.due === today ? 'today' : 'late';
}

export const openItems = (all) =>
  Object.entries(all)
    .filter(([, item]) => item.assigned && !item.done)
    .map(([key, item]) => ({ key, ...item }))
    .sort((a, b) => String(a.due).localeCompare(String(b.due)) || a.key.localeCompare(b.key, 'en', { numeric: true }));
