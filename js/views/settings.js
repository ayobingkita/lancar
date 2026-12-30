// Choices about learning, the screen and your data.
import { h, button, segmented, confirmButton, toast, plural } from '../ui.js';
import { t, msg, getLang, unlockedWords, sessionsDone } from '../i18n.js';
import { setGoal } from '../schedule.js';
import { LEVEL_NAMES } from '../course.js';
import { LEVELS } from '../placement.js';
import { exportJSON, importJSON, defaultState, MINUTES } from '../store.js';
import { dayPicker, onOff, pageHead } from './parts.js';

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

/** Everything that has switched so far, so a forgotten word can be looked up. */
function wordList(finished) {
  const words = unlockedWords(finished);
  return h('details', {},
    h('summary', {}, t('Words now in English'), ` (${words.length})`),
    words.length
      ? h('ul', { class: 'points' }, words.map(([id, en]) => h('li', {}, h('span', { lang: 'en' }, en), ` = ${id}`)))
      : h('p', { class: 'muted' }, t('No words have switched yet. Finish a session.')));
}

const field = (label, ...children) => h('div', { class: 'field' }, h('h3', {}, label), ...children);

export function settingsView(ctx) {
  const { state, today, commit, render, go } = ctx;

  const el = h('div', { class: 'page settings' },
    pageHead(t('Settings')),
    h('section', {}, h('h2', {}, t('Learning')),
      field(t('Course'), segmented(t('Course'), LEVELS.map((l) => [l, t(LEVEL_NAMES[l])]), state.level, (v) => {
        state.level = v;
        commit();
        render();
      }, 'level')),
      field(t('Learning days'), dayPicker(state.weekdays, (days) => {
        if (!days.length) return;
        state.weekdays = days;
        state.goalHistory = setGoal(state.goalHistory, today, days.length);
        commit();
        render();
      }), h('p', { class: 'muted' }, t('A new goal applies from this week. Earlier weeks keep their old goal.'))),
      field(t('Minutes per session'), segmented(t('Minutes per session'), MINUTES.map((m) => [m, `${m}`]), state.minutes, (v) => {
        state.minutes = v;
        commit();
      }, 'minutes'))),
    h('section', {}, h('h2', {}, t('Language and display')),
      field(t('Language'), segmented(t('Language'), [['en', 'English'], ['id', 'Indonesia'], ['mix', 'Campur']], state.lang, (v) => {
        state.lang = v;
        commit();
        render();
      }, 'language'), getLang() === 'mix' && wordList(sessionsDone(state.log))),
      field(t('Indonesian help'), onOff(t('Indonesian help'), state.help, (v) => {
        state.help = v;
        commit();
      }, 'help')),
      field(t('Theme'), segmented(t('Theme'), [['auto', t('Follow phone')], ['light', t('Day')], ['dark', t('Evening')]], state.theme, (v) => {
        state.theme = v;
        commit();
      }, 'theme'))),
    h('section', {}, h('h2', {}, t('Your data')),
      h('p', { class: 'muted' }, t('Saved only on this device. Export a backup now and then, or to move to another phone.')),
      h('div', { class: 'actions' },
        button(t('Export backup'), { variant: 'ink', onclick: () => download(state, today) }),
        importBackup(ctx, () => {
          toast(t('Backup restored.'));
          render();
        })),
      h('div', { class: 'actions erase' },
        confirmButton(t('Erase all data'), t('Tap again to erase everything'), () => {
          ctx.replaceState(defaultState(today));
          go('#welcome');
        })),
      field(t('Put it on your home screen'), h('p', { class: 'muted' }, t('iPhone: open in Safari, tap Share, then Add to Home Screen. Android: open in Chrome, tap the menu, then Install app or Add to Home screen. It then works offline.')))));

  return { el, title: t('Settings') };
}
