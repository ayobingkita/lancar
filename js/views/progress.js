// History, placement result, session log, settings and backups.
import { h, button, linkButton, segmented, confirmButton, toast, headline, formatDate, plural } from '../ui.js';
import { t, msg, getLang, unlockedWords, sessionsDone } from '../i18n.js';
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
  const pick = button(t('Import a backup'), { variant: 'line small', onclick: () => input.click() });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error(msg('That file is too large to be a LANCAR backup.'));
      const data = importJSON(await file.text());
      const replace = () => {
        ctx.replaceState(data);
        onDone();
      };
      if (!ctx.state.setup && !ctx.state.log.length) return replace();
      host.replaceChildren(
        h('span', { role: 'alert' }, t('Backup has {sessions}. Replace what is on this device?', { sessions: plural(data.log.length, msg('{n} session'), msg('{n} sessions')) }), ' '),
        button(t('Replace'), { variant: 'go small', onclick: replace }),
        button(t('Cancel'), { variant: 'line small', onclick: () => host.replaceChildren(input, pick) }));
    } catch (error) {
      toast(t(error.message));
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
    h('figcaption', { class: 'muted' }, t('Days studied in each of the last 12 weeks. The line marks your goal; green weeks met it.')),
    h('table', { class: 'sr-only' },
      h('caption', {}, t('Study by week')),
      h('thead', {}, h('tr', {}, [t('Week'), t('Days'), t('Goal'), t('Minutes')].map((label) => h('th', { scope: 'col' }, label)))),
      h('tbody', {}, weeks.map((w) => h('tr', {}, [formatDate(w.weekStart, 'date'), w.practiced, w.goal, w.minutes].map((v) => h('td', {}, String(v))))))));
}

/** Everything that has switched so far, so a forgotten word can be looked up. */
function wordList(finished) {
  const words = unlockedWords(finished);
  return h('details', {},
    h('summary', {}, t('Words now in English'), ` (${words.length})`),
    words.length
      ? h('ul', { class: 'points' }, words.map(([id, en]) => h('li', {}, h('span', { lang: 'en' }, en), ` = ${id}`)))
      : h('p', { class: 'muted' }, t('No words have switched yet. Finish a session.')));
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

  const el = h('div', { class: 'page progress' },
    h('header', { class: 'block blush hero' },
      doodle('flag', 'corner'),
      headline('h1', t('Progress')),
      h('p', {}, log.length ? t('{sessions} logged so far.', { sessions: plural(log.length, msg('{n} session'), msg('{n} sessions')) }) : t('Your weeks fill up here.'))),
    log.length ? chart(weeks) : h('p', { class: 'muted' }, t('Your 12-week chart appears after your first session.')),
    h('dl', { class: 'facts' }, facts.map(([term, value]) => h('div', {}, h('dt', {}, term), h('dd', {}, value)))),
    h('section', {}, h('h2', {}, t('Placement')),
      h('p', {}, placed ? t('{level} on {date}. Grammar {grammar}, words {words}, reading {reading}, listening {listening}.', { level: t(LEVEL_NAMES[placed.level]), date: formatDate(placed.date, 'date'), grammar: placed.skills.grammar.join('/'), words: placed.skills.vocabulary.join('/'), reading: placed.skills.reading.join('/'), listening: placed.skills.listening.join('/') }) : t('You have not taken the test yet.')),
      h('div', { class: 'actions' }, linkButton(placed ? t('Retake the test') : t('Take the test'), '#test', { variant: 'line' }))),
    h('section', {}, h('h2', {}, t('Recent sessions')), logList),
    h('section', { class: 'settings' },
      h('h2', {}, t('Settings')),
      h('h3', {}, t('Language')),
      segmented(t('Language'), [['en', 'English'], ['id', 'Indonesia'], ['mix', 'Campur']], state.lang, (v) => {
        state.lang = v;
        commit();
        render();
      }, 'language'),
      getLang() === 'mix' && wordList(sessionsDone(log)),
      h('h3', {}, t('Course')),
      segmented(t('Course'), LEVELS.map((l) => [l, t(LEVEL_NAMES[l])]), state.level, (v) => {
        state.level = v;
        commit();
        render();
      }, 'level'),
      h('h3', {}, t('Learning days')),
      dayPicker(state.weekdays, (days) => {
        if (!days.length) return;
        state.weekdays = days;
        state.goalHistory = setGoal(state.goalHistory, today, days.length);
        commit();
        render();
      }),
      h('p', { class: 'muted' }, t('A new goal applies from this week. Earlier weeks keep their old goal.')),
      h('h3', {}, t('Minutes per session')),
      segmented(t('Minutes per session'), MINUTES.map((m) => [m, `${m}`]), state.minutes, (v) => {
        state.minutes = v;
        commit();
      }, 'minutes'),
      h('h3', {}, t('Indonesian help')),
      onOff(t('Indonesian help'), state.help, (v) => {
        state.help = v;
        commit();
      }, 'help'),
      h('h3', {}, t('Theme')),
      segmented(t('Theme'), [['auto', t('Follow phone')], ['light', t('Day')], ['dark', t('Evening')]], state.theme, (v) => {
        state.theme = v;
        commit();
      }, 'theme'),
      h('h3', {}, t('Your data')),
      h('p', { class: 'muted' }, t('Saved only on this device. Export a backup now and then, or to move to another phone.')),
      h('div', { class: 'actions' },
        button(t('Export backup'), { variant: 'ink', onclick: () => download(state, today) }),
        importBackup(ctx, () => {
          toast(t('Backup restored.'));
          render();
        }),
        confirmButton(t('Erase all data'), t('Tap again to erase everything'), () => {
          ctx.replaceState(defaultState(today));
          go('#welcome');
        })),
      h('h3', {}, t('Put it on your home screen')),
      h('p', { class: 'muted' }, t('iPhone: open in Safari, tap Share, then Add to Home Screen. Android: open in Chrome, tap the menu, then Install app or Add to Home screen. It then works offline.'))));

  return { el, title: t('Progress') };
}
