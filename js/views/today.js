// The dashboard: next session, today's parts, the week, homework, streak, course and skills.
import { h, icon, linkButton, headline, formatDate, plural } from '../ui.js';
import { doodle } from '../art.js';
import { weekSummary, weekStart, streak, nextSession, completed, nextPlannedDay, PHASES, TOTAL_SESSIONS } from '../schedule.js';
import { getCourse, getSession, LEVEL_NAMES, FOCUS } from '../course.js';
import { openItems, status } from '../homework.js';
import { weekStrip, dueLabel } from './parts.js';
import { bar } from './welcome.js';

export const PHASE_NAMES = { warm: 'Warm up', learn: 'Learn', practise: 'Practise', real: 'Real life', homework: 'Homework' };

function goalSentence(week, state, today, doneToday) {
  if (week.met) return 'Weekly goal met. Anything more is a bonus.';
  const need = week.goal - week.practiced;
  const open = week.days.filter((d) => d.key >= today && !d.done).length;
  if (need > open) return 'This week’s goal is out of reach now. Studying still moves your course forward.';
  const next = nextPlannedDay(state.weekdays, today, doneToday);
  const when = next === today ? 'today' : next ? formatDate(next, 'long') : '';
  return `${plural(need, 'more day')} to hit your goal.${when ? ` Next planned: ${when}.` : ''}`;
}

export function todayView({ state, today }) {
  const { level, log } = state;
  const week = weekSummary(state, weekStart(today), today);
  const doneToday = log.some((e) => e.date === today);
  const n = nextSession(log, level);
  const session = n && getSession(level, n);
  const done = completed(log, level);
  const weeks = streak(log, state.goalHistory, today);
  const course = getCourse(level);

  const draft = state.draft?.date === today && state.draft.level === level && state.draft.session === n ? state.draft : null;
  const resuming = draft && (Object.values(draft.checks).some(Boolean) || Object.keys(draft.answers).length > 0);
  // Today's parts: the running draft, or all done if a session was logged today.
  const parts = PHASES.map((p) => (draft ? draft.checks[p] : doneToday));
  const partsDone = parts.filter(Boolean).length;

  const hero = h('article', { class: 'tile block apricot next' },
    doodle(session ? ({ speaking: 'bubbles', listening: 'phone', grammar: 'pencil', vocabulary: 'book', writing: 'pencil' }[session.f]) : 'flag', 'corner'),
    session
      ? [
          headline('h2', session.t, { class: 'big' }),
          h('p', { class: 'status' }, doneToday ? [icon('check'), ' Studied today. Keep going if you like.'] : `For ${formatDate(today, 'long')}, ${formatDate(today, 'date')}`),
          h('p', { class: 'meta' }, `Session ${n} of ${TOTAL_SESSIONS} · ${FOCUS[session.f]} · ${state.minutes} min`),
          h('p', {}, session.goal),
          h('div', { class: 'actions' }, linkButton(resuming ? 'Resume session' : doneToday ? 'Do the next one' : 'Start session', `#session/${level}/${n}`, { variant: 'ink' })),
        ]
      : [
          headline('h2', 'Course complete', { class: 'big' }),
          h('p', {}, `All ${TOTAL_SESSIONS} ${LEVEL_NAMES[level].toLowerCase()} sessions are done. Change your course in Progress, or revisit any session.`),
          h('div', { class: 'actions' }, linkButton('Revisit the course', '#course', { variant: 'ink' })),
        ],
    h('div', { class: 'day-progress' },
      h('p', {}, h('strong', {}, `${partsDone} of ${PHASES.length}`), ' parts done today'),
      h('ol', {}, PHASES.map((p, i) => h('li', { class: parts[i] ? 'on' : '' }, h('i'), h('span', {}, PHASE_NAMES[p]), h('span', { class: 'sr-only' }, parts[i] ? ' done' : ' to do'))))));

  const weekTile = h('section', { class: 'tile sheet week-tile' },
    h('div', { class: 'row-head' },
      h('h2', {}, 'This week'),
      h('p', {}, h('strong', { class: 'count' }, String(week.practiced)), ` of ${plural(week.goal, 'day')}`)),
    weekStrip(week, state.since),
    h('p', {}, goalSentence(week, state, today, doneToday)));

  const open = openItems(state.homework);
  const hwTile = h('section', { class: `tile block butter${open.length ? '' : ' empty'}` },
    h('h2', {}, 'Homework'),
    open.length
      ? h('ul', { class: 'mini' }, open.slice(0, 3).map((item) => {
          const [itemLevel, itemN] = item.key.split(':');
          return h('li', { class: status(item, today) },
            h('a', { href: '#homework' }, h('span', {}, getSession(itemLevel, Number(itemN)).t), h('span', { class: 'due' }, dueLabel(item, today))));
        }))
      : h('p', {}, 'Nothing waiting. Finish a session to get your next task.'),
    open.length > 3 && h('a', { class: 'more', href: '#homework' }, `${open.length - 3} more`));

  const streakTile = h('section', { class: `tile block blush streak${weeks ? '' : ' empty'}` },
    h('h2', {}, 'Streak'),
    weeks > 0 && h('p', { class: 'huge' }, String(weeks)),
    h('p', {}, weeks ? `${weeks === 1 ? 'week' : 'weeks'} in a row on goal. Hit this week to keep it.` : 'Hit your weekly goal once to start a streak.'));

  const courseTile = h('a', { class: 'tile block mint course-tile', href: '#course' },
    h('h2', {}, `${LEVEL_NAMES[level]} course`),
    h('div', { class: 'unit-grid', 'aria-hidden': 'true' }, course.units.map((name, u) =>
      h('div', {}, h('span', {}, name), h('span', { class: 'cells' }, course.sessions.slice(u * 4, u * 4 + 4).map((s) => h('i', { class: done.has(s.n) ? 'on' : s.n === n ? 'next' : '' })))))),
    h('p', {}, `${done.size} of ${TOTAL_SESSIONS} sessions done `, icon('arrow')));

  const skills = Object.entries(FOCUS).map(([key, label]) => {
    const all = course.sessions.filter((s) => s.f === key);
    return bar(label, all.filter((s) => done.has(s.n)).length, all.length);
  });
  const skillTile = h('section', { class: 'tile sheet' },
    h('h2', {}, 'Skills practised'),
    h('ul', { class: 'bars' }, skills));

  const el = h('div', { class: 'page today' },
    h('h1', { class: 'sr-only' }, 'Today'),
    h('div', { class: 'dash' }, hero, weekTile, streakTile, hwTile, courseTile, skillTile));

  return { el, title: 'Today' };
}
