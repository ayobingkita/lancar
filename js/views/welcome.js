// First visit: three questions, a placement test, the result, then the week. "#test" retakes only the test.
import { h, icon, button, segmented, headline, toast, reducedMotion, plural, rich } from '../ui.js';
import { t, msg } from '../i18n.js';
import { doodle } from '../art.js';
import { speak, canSpeak } from '../speech.js';
import { shuffledOrder } from '../quiz.js';
import { LEVELS, SKILLS, nextLevel, placeLevel, pickSet, skillScores } from '../placement.js';
import { QUESTIONS } from '../data/placement.js';
import { LEVEL_NAMES } from '../course.js';
import { setGoal } from '../schedule.js';
import { MINUTES } from '../store.js';
import { dayPicker, onOff } from './parts.js';
import { importBackup } from './progress.js';

const HARDEST = [['speaking', msg('Speaking')], ['listening', msg('Listening')], ['grammar', msg('Grammar')], ['vocabulary', msg('Words')], ['writing', msg('Writing')], ['reading', msg('Reading')]];
const SELF = [
  ['beginner', msg('Beginner'), msg('I know some words and short sentences.')],
  ['intermediate', msg('Intermediate'), msg('I can chat and follow many videos, with mistakes.')],
  ['advanced', msg('Advanced'), msg('I work or study in English and want polish.')],
];
const SKILL_NAMES = { grammar: msg('Grammar'), vocabulary: msg('Words'), reading: msg('Reading'), listening: msg('Listening') };

export function welcomeView(ctx) {
  const { state, today, commit, go } = ctx;
  const retake = ctx.route.name === 'test';
  const stage = h('div', { class: 'stage' });
  let claim = state.level;
  let helpChosen = false;

  function show(...nodes) {
    stage.replaceChildren(h('div', { class: 'step-in' }, nodes));
    window.scrollTo(0, 0);
    stage.querySelector('h1')?.focus({ preventScroll: true });
  }

  const title = (text) => headline('h1', text, { tabindex: '-1' });

  function intro() {
    const list = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': t('Your level now') }, SELF.map(([value, name, text]) =>
      h('label', { class: 'choice' },
        h('input', { type: 'radio', name: 'self', value, checked: value === claim, onchange: () => { claim = value; state.level = value; commit(); } }),
        h('span', {}, h('strong', {}, t(name)), h('span', {}, t(text))))));
    show(
      h('header', { class: 'block apricot hero' },
        doodle('bubbles', 'corner'),
        title(t('Get lancar in English')),
        h('p', {}, t('Lancar means fluent. Answer three questions, take a short test, and get a course that fits your week.'))),
      h('section', {}, h('h2', {}, t('1. How is your English now?')), list),
      h('section', {}, h('h2', {}, t('2. What feels hardest?')),
        segmented(t('Hardest skill'), HARDEST.map(([value, name]) => [value, t(name)]), state.hardest, (v) => { state.hardest = v; commit(); }, 'hard')),
      h('section', {}, h('h2', {}, t('3. Indonesian help?')),
        h('p', { class: 'muted', lang: 'id' }, 'Tampilkan penjelasan singkat dalam bahasa Indonesia.'),
        onOff(t('Indonesian help'), state.help, (v) => { state.help = v; helpChosen = true; commit(); }, 'help')),
      h('div', { class: 'actions' },
        button(t('Take the pre-test'), { variant: 'go', iconName: 'arrow', onclick: () => test(claim) }),
        button(t('Skip the test'), { variant: 'line', onclick: () => week(claim) })),
      h('p', { class: 'muted' }, t('Moving from another phone?'), ' ', importBackup(ctx, () => {
        toast(t('Backup restored.'));
        go('#today');
      })));
    list.addEventListener('change', () => defaultHelp(claim));
  }

  // Beginners get Indonesian help, others do not, until the learner chooses for themselves.
  function defaultHelp(level) {
    if (helpChosen) return;
    state.help = level === 'beginner';
    for (const b of stage.querySelectorAll('[data-key^="help-"]')) b.setAttribute('aria-pressed', String((b.dataset.value === 'on') === state.help));
  }

  // Past the first step a redraw would lose your place, so the language switch hides.
  const lockLanguage = () => { document.documentElement.dataset.testing = ''; };

  function test(start) {
    lockLanguage();
    const set = state.placement ? 1 - state.placement.set : 0;
    const results = {};
    const answers = [];

    function level(name) {
      const questions = pickSet(QUESTIONS, name, set);
      let i = 0;
      let score = 0;
      const ask = () => {
        const q = questions[i];
        const order = shuffledOrder(q.options.length);
        const answer = (index) => {
          const right = index === 0;
          if (right) score += 1;
          answers.push({ skill: q.skill, right });
          i += 1;
          if (i < questions.length) return ask();
          results[name] = score;
          const next = nextLevel(results, start);
          if (next) return level(next);
          return result(placeLevel(results), skillScores(answers), set);
        };
        const dots = h('div', { class: 'phase-bar', role: 'progressbar', 'aria-label': t('Question {n} of {total} in this set', { n: i + 1, total: questions.length }), 'aria-valuemin': '0', 'aria-valuemax': '6', 'aria-valuenow': String(i) },
          questions.map((_, n) => h('i', { class: n < i ? 'on' : n === i ? 'now' : '' })));
        const textShown = q.skill === 'listening' && !canSpeak();
        show(
          dots,
          title(t('Question {n}', { n: answers.length + 1 })),
          h('p', { class: 'muted' }, t('{skill} · {level} set', { skill: t(SKILL_NAMES[q.skill]), level: t(LEVEL_NAMES[name]) })),
          q.text && h('blockquote', { class: 'passage', lang: 'en' }, q.text),
          q.say && h('div', { class: 'actions' },
            button(t('Play the audio'), { variant: 'ink', iconName: 'sound', onclick: () => speak(q.say, 0.95) })),
          textShown && h('blockquote', { class: 'passage' }, t('Your browser cannot play audio, so read it: “{text}”', { text: q.say })),
          h('p', { class: 'ask big', lang: 'en' }, q.ask),
          h('div', { class: 'options' }, order.map((index) => h('button', { type: 'button', class: 'option', onclick: () => answer(index) }, h('span', { lang: 'en' }, q.options[index])))),
          h('div', { class: 'actions' }, button(t('I don’t know'), { variant: 'line', onclick: () => answer(-1) })));
      };
      ask();
    }
    level(start);
  }

  function result(level, skills, set) {
    state.placement = { date: today, level, set, skills };
    commit();
    let chosen = level;
    const scored = SKILLS.filter((s) => skills[s][1]);
    const weakest = [...scored].sort((a, b) => skills[a][0] / skills[a][1] - skills[b][0] / skills[b][1])[0];
    show(
      h('header', { class: 'block mint hero' },
        doodle('flag', 'corner'),
        title(t('Start at {level}', { level: t(LEVEL_NAMES[level]) })),
        h('p', {}, t('This is a quick placement to choose your course, not an official CEFR, IELTS or TOEFL score.'))),
      h('section', {}, h('h2', {}, t('Skills')),
        h('ul', { class: 'bars' }, scored.map((s) => bar(t(SKILL_NAMES[s]), skills[s][0], skills[s][1]))),
        weakest && h('p', {}, t('Work on {skill} first. Quiz questions you miss in a session come back until you get them right.', { skill: t(SKILL_NAMES[weakest]).toLowerCase() }))),
      h('section', {}, h('h2', {}, t('Course to follow')),
        segmented(t('Course'), LEVELS.map((l) => [l, t(LEVEL_NAMES[l])]), chosen, (v) => { chosen = v; }, 'course-level')),
      h('div', { class: 'actions' },
        button(retake ? t('Use this course') : t('Plan my week'), {
          variant: 'go',
          iconName: 'arrow',
          onclick: () => {
            if (!retake) return week(chosen);
            state.level = chosen;
            commit();
            go('#today');
          },
        })));
  }

  function week(level) {
    lockLanguage();
    state.level = level;
    defaultHelp(level);
    commit();
    let weekdays = [...state.weekdays];
    const start = button(t('Start learning'), {
      variant: 'go',
      iconName: 'arrow',
      onclick: () => {
        state.weekdays = weekdays;
        if (!state.log.length) state.since = today;
        state.goalHistory = setGoal(state.goalHistory, today, weekdays.length);
        state.setup = true;
        commit();
        go('#today');
      },
    });
    const summary = h('p', { class: 'muted' });
    const describe = () => {
      summary.replaceChildren(...rich(weekdays.length ? t('The {level} course takes about {weeks} at this pace.', { level: t(LEVEL_NAMES[level]).toLowerCase(), weeks: plural(Math.ceil(24 / weekdays.length), msg('{n} week'), msg('{n} weeks')) }) : ''));
      start.disabled = !weekdays.length;
    };
    describe();
    show(
      h('header', { class: 'block butter hero' },
        doodle('chair', 'corner'),
        title(t('Set your week')),
        h('p', {}, t('Pick days you can really keep. Three is a strong start.'))),
      h('section', {}, h('h2', {}, t('Learning days')), dayPicker(weekdays, (days) => { weekdays = days; describe(); }), summary),
      h('section', {}, h('h2', {}, t('Minutes per session')),
        segmented(t('Minutes per session'), MINUTES.map((m) => [m, `${m}`]), state.minutes, (v) => { state.minutes = v; commit(); }, 'minutes')),
      h('div', { class: 'actions' }, start));
  }

  if (retake) test(state.level);
  else intro();

  return {
    el: h('div', { class: 'page welcome' }, stage),
    title: retake ? t('Retake the test') : t('Welcome'),
    cleanup: () => {
      delete document.documentElement.dataset.testing;
      window.speechSynthesis?.cancel();
    },
  };
}

export function bar(label, value, max) {
  const fill = h('i');
  fill.style.setProperty('--v', String(max ? value / max : 0));
  return h('li', {}, h('span', {}, label), h('span', { class: 'track', 'aria-hidden': 'true' }, fill), h('span', { class: 'num' }, `${value}/${max}`));
}
