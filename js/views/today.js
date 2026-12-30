// The dashboard: next session, today's parts, the week, homework, streak, course and skills.
import { h, icon, linkButton, formatDate, plural } from '../ui.js';
import { t, msg } from '../i18n.js';
import { weekSummary, weekStart, streak, nextSession, completed, nextPlannedDay, PHASES, TOTAL_SESSIONS } from '../schedule.js';
import { getCourse, getSession, LEVEL_NAMES, FOCUS } from '../course.js';
import { openItems, status } from '../homework.js';
import { weekStrip, dueLabel } from './parts.js';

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
  const zone = n ? Math.floor((n - 1) / 4) : 0;

  const draft = state.draft?.date === today && state.draft.level === level && state.draft.session === n ? state.draft : null;
  const resuming = draft && (Object.values(draft.checks).some(Boolean) || Object.keys(draft.answers).length > 0);
  // Today's parts: the running draft, or all done if a session was logged today.
  const parts = PHASES.map((p) => (draft ? draft.checks[p] : doneToday));
  const partsDone = parts.filter(Boolean).length;

  const hero = h('article', { class: 'card next' },
    h('div', { class: 'next-head' },
      session && h('span', { class: 'roundel', 'aria-hidden': 'true' }, String(n)),
      h('h2', session ? { lang: 'en' } : {}, session ? session.t : t('Course complete'))),
    session
      ? [
          h('p', { class: 'meta' }, t('Session {n} of {total} · {focus} · {minutes} min', { n, total: TOTAL_SESSIONS, focus: t(FOCUS[session.f]), minutes: state.minutes })),
          h('p', { class: 'study', lang: 'en' }, session.goal),
          h('p', { class: 'zone-name', lang: 'en' }, course.units[zone]),
          h('ol', { class: 'route', 'aria-hidden': 'true' }, course.sessions.slice(zone * 4, zone * 4 + 4).map((s) =>
            h('li', { class: s.n === n ? 'here' : done.has(s.n) ? 'done' : '' }, h('i'), h('span', {}, String(s.n))))),
          doneToday && h('p', { class: 'status' }, icon('check'), h('span', {}, t('Studied today. Keep going if you like.'))),
          h('div', { class: 'actions' }, linkButton(resuming ? t('Resume session') : doneToday ? t('Do the next one') : t('Start session'), `#session/${level}/${n}`, { variant: 'go' })),
        ]
      : [
          h('p', {}, t('All {total} {level} sessions are done. Change your course in Settings, or revisit any session.', { total: TOTAL_SESSIONS, level: t(LEVEL_NAMES[level]).toLowerCase() })),
          h('div', { class: 'actions' }, linkButton(t('Revisit the course'), '#course', { variant: 'go' })),
        ],
    h('div', { class: 'day-progress' },
      h('ol', { 'aria-hidden': 'true' }, PHASES.map((p, i) => h('li', { class: parts[i] ? 'on' : '' }))),
      h('p', {}, h('strong', {}, t('{done} of {total}', { done: partsDone, total: PHASES.length })), ' ', t('parts done today'))));

  const weekTile = h('section', { class: 'card' },
    h('div', { class: 'row-head' },
      h('h2', {}, t('This week')),
      h('p', {}, h('strong', { class: 'count' }, String(week.practiced)), ' ', t('of {days}', { days: plural(week.goal, msg('{n} day'), msg('{n} days')) }))),
    weekStrip(week, state.since),
    h('p', {}, goalSentence(week, state, today, doneToday)),
    h('p', { class: 'muted' }, weeks ? t('Streak: {weeks} on goal. Keep it up.', { weeks: plural(weeks, msg('{n} week'), msg('{n} weeks')) }) : t('Hit your weekly goal once to start a streak.')));

  const open = openItems(state.homework);
  const hwTile = open.length > 0 && h('section', { class: 'card' },
    h('h2', {}, t('Homework')),
    h('ul', { class: 'mini' }, open.slice(0, 3).map((item) => {
      const [itemLevel, itemN] = item.key.split(':');
      return h('li', { class: status(item, today) },
        h('a', { href: '#homework' }, h('span', { lang: 'en' }, getSession(itemLevel, Number(itemN)).t), h('span', { class: 'due' }, dueLabel(item, today))));
    })),
    open.length > 3 && h('a', { class: 'more', href: '#homework' }, t('{n} more', { n: open.length - 3 })));

  const courseTile = h('a', { class: 'card course-tile', href: '#course' },
    h('h2', {}, t('{level} course', { level: t(LEVEL_NAMES[level]) })),
    h('div', { class: 'unit-grid', 'aria-hidden': 'true' }, course.units.map((name, u) =>
      h('div', {}, h('span', { lang: 'en' }, name), h('span', { class: 'cells' }, course.sessions.slice(u * 4, u * 4 + 4).map((s) => h('i', { class: done.has(s.n) ? 'on' : s.n === n ? 'next' : '' })))))),
    h('p', { class: 'go-line' }, h('span', {}, t('{done} of {total} sessions done', { done: done.size, total: TOTAL_SESSIONS })), icon('arrow')));

  const el = h('div', { class: 'page today' },
    h('h1', {}, t('Today'), ' ', h('span', { class: 'muted' }, formatDate(today, 'full'))),
    h('div', { class: 'dash' },
      h('div', { class: 'col' }, hero, weekTile),
      h('div', { class: 'col' }, hwTile, courseTile)));

  return { el, title: t('Today') };
}
