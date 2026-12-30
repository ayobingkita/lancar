// The dashboard: next session, today's parts, the week, homework, streak, course and skills.
import { h, icon, linkButton, headline, formatDate, plural } from '../ui.js';
import { t, msg } from '../i18n.js';
import { doodle } from '../art.js';
import { weekSummary, weekStart, streak, nextSession, completed, nextPlannedDay, PHASES, TOTAL_SESSIONS } from '../schedule.js';
import { getCourse, getSession, LEVEL_NAMES, FOCUS } from '../course.js';
import { openItems, status } from '../homework.js';
import { weekStrip, dueLabel } from './parts.js';
import { bar } from './welcome.js';

export const PHASE_NAMES = { warm: msg('Warm up'), learn: msg('Learn'), practise: msg('Practise'), real: msg('Real life'), homework: msg('Homework') };

function goalSentence(week, state, today, doneToday) {
  if (week.met) return t('Weekly goal met. Anything more is a bonus.');
  const need = week.goal - week.practiced;
  const open = week.days.filter((d) => d.key >= today && !d.done).length;
  if (need > open) return t('This week’s goal is out of reach now. You can still move ahead in your course.');
  const next = nextPlannedDay(state.weekdays, today, doneToday);
  const when = next === today ? t('today') : next ? formatDate(next, 'long') : '';
  const days = plural(need, msg('{n} more day'), msg('{n} more days'));
  return when ? t('{days} to hit your goal. Next planned: {when}.', { days, when }) : t('{days} to hit your goal.', { days });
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
          headline('h2', session.t, { class: 'big', lang: 'en' }),
          h('p', { class: 'status' }, doneToday ? [icon('check'), h('span', {}, t('Studied today. Keep going if you like.'))] : h('span', {}, t('For {day}, {date}', { day: formatDate(today, 'long'), date: formatDate(today, 'date') }))),
          h('p', { class: 'meta' }, t('Session {n} of {total} · {focus} · {minutes} min', { n, total: TOTAL_SESSIONS, focus: t(FOCUS[session.f]), minutes: state.minutes })),
          h('p', { lang: 'en' }, session.goal),
          h('div', { class: 'actions' }, linkButton(resuming ? t('Resume session') : doneToday ? t('Do the next one') : t('Start session'), `#session/${level}/${n}`, { variant: 'ink' })),
        ]
      : [
          headline('h2', t('Course complete'), { class: 'big' }),
          h('p', {}, t('All {total} {level} sessions are done. Change your course in Progress, or revisit any session.', { total: TOTAL_SESSIONS, level: t(LEVEL_NAMES[level]).toLowerCase() })),
          h('div', { class: 'actions' }, linkButton(t('Revisit the course'), '#course', { variant: 'ink' })),
        ],
    h('div', { class: 'day-progress' },
      h('p', {}, h('strong', {}, t('{done} of {total}', { done: partsDone, total: PHASES.length })), ' ', t('parts done today')),
      h('ol', {}, PHASES.map((p, i) => h('li', { class: parts[i] ? 'on' : '' }, h('i'), h('span', {}, t(PHASE_NAMES[p])), h('span', { class: 'sr-only' }, ' ', parts[i] ? t('done') : t('to do')))))));

  const weekTile = h('section', { class: 'tile sheet week-tile' },
    h('div', { class: 'row-head' },
      h('h2', {}, t('This week')),
      h('p', {}, h('strong', { class: 'count' }, String(week.practiced)), ' ', t('of {days}', { days: plural(week.goal, msg('{n} day'), msg('{n} days')) }))),
    weekStrip(week, state.since),
    h('p', {}, goalSentence(week, state, today, doneToday)));

  const open = openItems(state.homework);
  const hwTile = h('section', { class: `tile block butter${open.length ? '' : ' empty'}` },
    h('h2', {}, t('Homework')),
    open.length
      ? h('ul', { class: 'mini' }, open.slice(0, 3).map((item) => {
          const [itemLevel, itemN] = item.key.split(':');
          return h('li', { class: status(item, today) },
            h('a', { href: '#homework' }, h('span', { lang: 'en' }, getSession(itemLevel, Number(itemN)).t), h('span', { class: 'due' }, dueLabel(item, today))));
        }))
      : h('p', {}, t('Nothing waiting. Finish a session to get your next task.')),
    open.length > 3 && h('a', { class: 'more', href: '#homework' }, t('{n} more', { n: open.length - 3 })));

  const streakTile = h('section', { class: `tile block blush streak${weeks ? '' : ' empty'}` },
    h('h2', {}, t('Streak')),
    weeks > 0 && h('p', { class: 'huge' }, String(weeks)),
    h('p', {}, weeks === 0 ? t('Hit your weekly goal once to start a streak.') : weeks === 1 ? t('week in a row on goal. Hit this week to keep it.') : t('weeks in a row on goal. Hit this week to keep it.')));

  const courseTile = h('a', { class: 'tile block mint course-tile', href: '#course' },
    h('h2', {}, t('{level} course', { level: t(LEVEL_NAMES[level]) })),
    h('div', { class: 'unit-grid', 'aria-hidden': 'true' }, course.units.map((name, u) =>
      h('div', {}, h('span', { lang: 'en' }, name), h('span', { class: 'cells' }, course.sessions.slice(u * 4, u * 4 + 4).map((s) => h('i', { class: done.has(s.n) ? 'on' : s.n === n ? 'next' : '' })))))),
    h('p', {}, h('span', {}, t('{done} of {total} sessions done', { done: done.size, total: TOTAL_SESSIONS })), icon('arrow')));

  const skills = Object.entries(FOCUS).map(([key, label]) => {
    const all = course.sessions.filter((s) => s.f === key);
    return bar(t(label), all.filter((s) => done.has(s.n)).length, all.length);
  });
  const skillTile = h('section', { class: 'tile sheet' },
    h('h2', {}, t('Skills practised')),
    h('ul', { class: 'bars' }, skills));

  const el = h('div', { class: 'page today' },
    h('h1', { class: 'sr-only' }, t('Today')),
    h('div', { class: 'dash' }, hero, weekTile, streakTile, hwTile, courseTile, skillTile));

  return { el, title: t('Today') };
}
