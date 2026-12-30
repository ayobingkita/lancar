// What has been studied: chart, numbers, skills, placement and the session log.
import { h, linkButton, confirmButton, formatDate, plural } from '../ui.js';
import { t, msg } from '../i18n.js';
import { history, streak, completed, TOTAL_SESSIONS } from '../schedule.js';
import { getCourse, getSession, LEVEL_NAMES, FOCUS } from '../course.js';
import { LEVELS } from '../placement.js';
import { pageHead } from './parts.js';
import { bar } from './welcome.js';

function chart(weeks) {
  return h('figure', { class: 'chart tile sheet' },
    h('div', { class: 'columns', 'aria-hidden': 'true' }, weeks.map((w, i) => {
      const column = h('div', { class: `column${w.met ? ' met' : ''}` },
        h('div', { class: 'cells' }, Array.from({ length: 7 }, (_, d) => h('i', { class: `${d < w.practiced ? 'on' : ''}${d === w.goal - 1 ? ' goal-line' : ''}` }))),
        h('span', {}, i % 4 === 3 ? formatDate(w.weekStart, 'date') : ''));
      column.style.setProperty('--i', i);
      return column;
    })),
    h('figcaption', { class: 'muted' }, t('Days studied in each of the last 12 weeks. The line marks your goal; green weeks met it.')),
    h('table', { class: 'sr-only' },
      h('caption', {}, t('Study by week')),
      h('thead', {}, h('tr', {}, [t('Week'), t('Days'), t('Goal'), t('Minutes')].map((label) => h('th', { scope: 'col' }, label)))),
      h('tbody', {}, weeks.map((w) => h('tr', {}, [formatDate(w.weekStart, 'date'), w.practiced, w.goal, w.minutes].map((v) => h('td', {}, String(v))))))));
}

export function progressView(ctx) {
  const { state, today, commit, render } = ctx;
  const { log } = state;
  const weeks = history(log, state.goalHistory, today, 12);
  const minutes = log.reduce((a, e) => a + e.minutes, 0);
  const run = streak(log, state.goalHistory, today);
  const quizzes = log.filter((e) => e.quiz);
  const answered = quizzes.reduce((a, e) => a + e.quiz.total, 0);
  const homeworkDone = Object.values(state.homework).filter((i) => i.done).length;
  const facts = [
    [t('Week streak'), `${run}`],
    [t('Minutes studied'), `${minutes}`],
    [t('Quick check answers'), answered ? t('{right} of {total} right', { right: quizzes.reduce((a, e) => a + e.quiz.right, 0), total: answered }) : t('Not yet')],
    [t('Questions to review'), `${state.review.length}`],
    [t('Homework done'), `${homeworkDone}`],
    ...LEVELS.filter((l) => l === state.level || completed(log, l).size).map((l) => [t('{level} sessions', { level: t(LEVEL_NAMES[l]) }), t('{done} of {total}', { done: completed(log, l).size, total: TOTAL_SESSIONS })]),
  ];

  const recent = [...log].reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  const logList = recent.length
    ? h('ul', { class: 'log' }, recent.map((e) => h('li', {},
        h('div', {},
          h('span', { class: 'row-title', lang: 'en' }, getSession(e.level, e.session).t),
          h('span', { class: 'muted' }, [formatDate(e.date, 'full'), t(LEVEL_NAMES[e.level]), t('{n} min', { n: e.minutes }), e.rating && t({ easy: msg('felt easy'), right: msg('felt just right'), hard: msg('felt hard') }[e.rating]), e.quiz && t('quiz {right}/{total}', e.quiz), !e.counted && t('will repeat')].filter(Boolean).join(' · ')),
          e.note && h('q', {}, e.note)),
        confirmButton(t('Remove'), t('Tap to remove'), () => {
          state.log = state.log.filter((x) => x.id !== e.id);
          commit();
          render();
        }, { variant: 'line small' }))))
    : h('p', { class: 'muted' }, t('Your log starts with your first finished session.'));

  const placed = state.placement;

  const course = getCourse(state.level);
  const done = completed(log, state.level);
  const skills = Object.entries(FOCUS).map(([key, label]) => {
    const all = course.sessions.filter((s) => s.f === key);
    return all.length > 0 && bar(t(label), all.filter((s) => done.has(s.n)).length, all.length);
  });

  const el = h('div', { class: 'page progress' },
    pageHead(t('Progress'), log.length ? t('{sessions} logged so far.', { sessions: plural(log.length, msg('{n} session'), msg('{n} sessions')) }) : t('Your weeks fill up here.'), 'flag'),
    log.length ? chart(weeks) : h('p', { class: 'muted' }, t('Your 12-week chart appears after your first session.')),
    h('dl', { class: 'facts' }, facts.map(([term, value]) => h('div', {}, h('dt', {}, term), h('dd', {}, value)))),
    h('section', {}, h('h2', {}, t('Skills practised')), h('ul', { class: 'bars' }, skills)),
    h('section', {}, h('h2', {}, t('Placement')),
      h('p', {}, placed ? t('{level} on {date}. Grammar {grammar}, words {words}, reading {reading}, listening {listening}.', { level: t(LEVEL_NAMES[placed.level]), date: formatDate(placed.date, 'date'), grammar: placed.skills.grammar.join('/'), words: placed.skills.vocabulary.join('/'), reading: placed.skills.reading.join('/'), listening: placed.skills.listening.join('/') }) : t('You have not taken the test yet.')),
      h('div', { class: 'actions' }, linkButton(placed ? t('Retake the test') : t('Take the test'), '#test', { variant: 'line' }))),
    h('section', {}, h('h2', {}, t('Recent sessions')), logList));

  return { el, title: t('Progress') };
}
