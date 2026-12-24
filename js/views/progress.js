// History, placement result, session log, settings and backups.
import { h, button, linkButton, segmented, confirmButton, toast, headline, formatDate, plural } from '../ui.js';
import { doodle } from '../art.js';
import { history, streak, completed, setGoal, TOTAL_SESSIONS } from '../schedule.js';
import { getSession, LEVEL_NAMES } from '../course.js';
import { LEVELS } from '../placement.js';
import { exportJSON, importJSON, defaultState, MINUTES } from '../store.js';
import { dayPicker, onOff } from './parts.js';

/** File picker that previews a backup and asks before replacing anything. */
export function importBackup(ctx, onDone) {
  const host = h('span', { class: 'import' });
  const input = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, tabindex: '-1' });
  const pick = button('Import a backup', { variant: 'line small', onclick: () => input.click() });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('That file is too large to be a LANCAR backup.');
      const data = importJSON(await file.text());
      const replace = () => {
        ctx.replaceState(data);
        onDone();
      };
      if (!ctx.state.setup && !ctx.state.log.length) return replace();
      host.replaceChildren(
        h('span', { role: 'alert' }, `Backup has ${plural(data.log.length, 'session')}. Replace what is on this device? `),
        button('Replace', { variant: 'go small', onclick: replace }),
        button('Cancel', { variant: 'line small', onclick: () => host.replaceChildren(input, pick) }));
    } catch (error) {
      toast(error.message);
    }
  });
  host.append(input, pick);
  return host;
}

function download(state, today) {
  const href = URL.createObjectURL(new Blob([exportJSON(state)], { type: 'application/json' }));
  const a = h('a', { href, download: `lancar-${today}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function chart(weeks) {
  return h('figure', { class: 'chart tile sheet' },
    h('div', { class: 'columns', 'aria-hidden': 'true' }, weeks.map((w, i) => {
      const column = h('div', { class: `column${w.met ? ' met' : ''}` },
        h('div', { class: 'cells' }, Array.from({ length: 7 }, (_, d) => h('i', { class: `${d < w.practiced ? 'on' : ''}${d === w.goal - 1 ? ' goal-line' : ''}` }))),
        h('span', {}, i % 4 === 3 ? formatDate(w.weekStart, 'date') : ''));
      column.style.setProperty('--i', i);
      return column;
    })),
    h('figcaption', { class: 'muted' }, 'Days studied in each of the last 12 weeks. The line marks your goal; green weeks met it.'),
    h('table', { class: 'sr-only' },
      h('caption', {}, 'Study by week'),
      h('thead', {}, h('tr', {}, ['Week of', 'Days', 'Goal', 'Minutes'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, weeks.map((w) => h('tr', {}, [formatDate(w.weekStart, 'date'), w.practiced, w.goal, w.minutes].map((v) => h('td', {}, String(v))))))));
}

export function progressView(ctx) {
  const { state, today, commit, render, go } = ctx;
  const { log } = state;
  const weeks = history(log, state.goalHistory, today, 12);
  const minutes = log.reduce((a, e) => a + e.minutes, 0);
  const run = streak(log, state.goalHistory, today);
  const quizzes = log.filter((e) => e.quiz);
  const answered = quizzes.reduce((a, e) => a + e.quiz.total, 0);
  const homeworkDone = Object.values(state.homework).filter((i) => i.done).length;
  const facts = [
    ['Week streak', `${run}`],
    ['Minutes studied', `${minutes}`],
    ['Quick check answers', answered ? `${quizzes.reduce((a, e) => a + e.quiz.right, 0)} of ${answered} right` : 'Not yet'],
    ['Questions coming back', `${state.review.length}`],
    ['Homework done', `${homeworkDone}`],
    ...LEVELS.filter((l) => l === state.level || completed(log, l).size).map((l) => [`${LEVEL_NAMES[l]} sessions`, `${completed(log, l).size} of ${TOTAL_SESSIONS}`]),
  ];

  const recent = [...log].reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  const logList = recent.length
    ? h('ul', { class: 'log' }, recent.map((e) => h('li', {},
        h('div', {},
          h('span', { class: 'row-title' }, getSession(e.level, e.session).t),
          h('span', { class: 'muted' }, [formatDate(e.date, 'full'), LEVEL_NAMES[e.level], `${e.minutes} min`, e.rating && `felt ${e.rating === 'right' ? 'just right' : e.rating}`, e.quiz && `quiz ${e.quiz.right}/${e.quiz.total}`, !e.counted && 'repeat queued'].filter(Boolean).join(' · ')),
          e.note && h('q', {}, e.note)),
        confirmButton('Remove', 'Tap to remove', () => {
          state.log = state.log.filter((x) => x.id !== e.id);
          commit();
          render();
        }, { variant: 'line small' }))))
    : h('p', { class: 'muted' }, 'Your log starts with your first finished session.');

  const placed = state.placement;

  const el = h('div', { class: 'page progress' },
    h('header', { class: 'block blush hero' },
      doodle('flag', 'corner'),
      headline('h1', 'Progress'),
      h('p', {}, log.length ? `${plural(log.length, 'session')} logged so far.` : 'Your weeks fill up here.')),
    log.length ? chart(weeks) : h('p', { class: 'muted' }, 'Your 12-week chart appears after your first session.'),
    h('dl', { class: 'facts' }, facts.map(([term, value]) => h('div', {}, h('dt', {}, term), h('dd', {}, value)))),
    h('section', {}, h('h2', {}, 'Placement'),
      h('p', {}, placed ? `${LEVEL_NAMES[placed.level]} on ${formatDate(placed.date, 'date')}. Grammar ${placed.skills.grammar.join('/')}, words ${placed.skills.vocabulary.join('/')}, reading ${placed.skills.reading.join('/')}, listening ${placed.skills.listening.join('/')}.` : 'You have not taken the test yet.'),
      h('div', { class: 'actions' }, linkButton(placed ? 'Retake the test' : 'Take the test', '#test', { variant: 'line' }))),
    h('section', {}, h('h2', {}, 'Recent sessions'), logList),
    h('section', { class: 'settings' },
      h('h2', {}, 'Settings'),
      h('h3', {}, 'Course'),
      segmented('Course', LEVELS.map((l) => [l, LEVEL_NAMES[l]]), state.level, (v) => {
        state.level = v;
        commit();
        render();
      }, 'level'),
      h('h3', {}, 'Learning days'),
      dayPicker(state.weekdays, (days) => {
        if (!days.length) return;
        state.weekdays = days;
        state.goalHistory = setGoal(state.goalHistory, today, days.length);
        commit();
        render();
      }),
      h('p', { class: 'muted' }, 'A new goal applies from this week. Earlier weeks keep their old goal.'),
      h('h3', {}, 'Minutes per session'),
      segmented('Minutes per session', MINUTES.map((m) => [m, `${m}`]), state.minutes, (v) => {
        state.minutes = v;
        commit();
      }, 'minutes'),
      h('h3', {}, 'Indonesian help'),
      onOff('Indonesian help', state.help, (v) => {
        state.help = v;
        commit();
      }, 'help'),
      h('h3', {}, 'Theme'),
      segmented('Theme', [['auto', 'Follow phone'], ['light', 'Day'], ['dark', 'Evening']], state.theme, (v) => {
        state.theme = v;
        commit();
      }, 'theme'),
      h('h3', {}, 'Your data'),
      h('p', { class: 'muted' }, 'Saved only on this device. Export a backup now and then, or to move to another phone.'),
      h('div', { class: 'actions' },
        button('Export backup', { variant: 'ink', onclick: () => download(state, today) }),
        importBackup(ctx, () => {
          toast('Backup restored.');
          render();
        }),
        confirmButton('Erase all data', 'Tap again to erase everything', () => {
          ctx.replaceState(defaultState(today));
          go('#welcome');
        })),
      h('h3', {}, 'Put it on your home screen'),
      h('p', { class: 'muted' }, 'iPhone: open in Safari, tap Share, then Add to Home Screen. Android: open in Chrome, tap the menu, then Install app or Add to Home screen. It then works offline.')));

  return { el, title: 'Progress' };
}
