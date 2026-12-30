// One sitting: warm up, learn, practise, real life, homework, then wrap up.
import { h, icon, button, extLink, segmented, headline, toast, stamp, newId, formatDate, rich } from '../ui.js';
import { t, plain, sessionsDone, unlockedCount, unlockedWords } from '../i18n.js';
import { doodle } from '../art.js';
import { PHASES, TOTAL_SESSIONS, splitMinutes, checkedMinutes, suggestAdvance, nextPlannedDay } from '../schedule.js';
import { getSession, LEVEL_NAMES, FOCUS } from '../course.js';
import { recordAnswer, dueReviews } from '../quiz.js';
import { createRecorder, listenButtons, speak } from '../speech.js';
import { assign, hwKey } from '../homework.js';
import { questionCard, sayLine, help, homeworkForm, backButton } from './parts.js';
import { PHASE_NAMES } from './today.js';

const TINT = { warm: 'butter', learn: 'blush', practise: 'mint', real: 'apricot', homework: 'butter' };
const quizQuestion = ([ask, right, wrong1, wrong2, why]) => ({ ask, options: [right, wrong1, wrong2], why });

function phaseTimer(minutes, timers) {
  let id = null;
  const label = h('span', {}, t('{n} min', { n: minutes }));
  const btn = h('button', { type: 'button', class: 'timer', 'aria-label': t('Start {n} minute timer', { n: minutes }) }, icon('timer'), label);
  const reset = () => {
    clearInterval(id);
    id = null;
    label.replaceChildren(...rich(t('{n} min', { n: minutes })));
    btn.classList.remove('running');
    btn.setAttribute('aria-label', plain(t('Start {n} minute timer', { n: minutes })));
  };
  btn.addEventListener('click', () => {
    if (id !== null) return reset();
    timers.forEach((stop) => stop()); // one countdown at a time
    const end = Date.now() + minutes * 60000; // wall clock, so a locked screen does not pause it
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      label.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (!left) {
        reset();
        navigator.vibrate?.([120, 80, 120]);
        toast(t('Time. Tick it off and move on.'));
      }
    };
    btn.classList.add('running');
    btn.setAttribute('aria-label', plain(t('Stop timer')));
    id = setInterval(tick, 500);
    tick();
  });
  timers.push(reset);
  return btn;
}

/** The player is only downloaded after a tap. */
function player({ id, title }) {
  const frame = h('div', { class: 'video-frame' });
  const facade = h('button', { type: 'button', class: 'facade', 'aria-label': t('Play here: {title}', { title }) },
    h('img', { src: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, alt: '', width: '320', height: '180', loading: 'lazy', decoding: 'async', onerror: (e) => e.target.remove() }),
    h('span', { class: 'play-dot' }, icon('play')));
  facade.addEventListener('click', () => {
    frame.replaceChildren(h('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
      title,
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      allowfullscreen: true,
      referrerpolicy: 'strict-origin-when-cross-origin',
    }));
  });
  frame.append(facade);
  return frame;
}

export function sessionView(ctx) {
  const { state, today, commit, go, route } = ctx;
  const { level, n } = route;
  const session = getSession(level, n);
  const parts = splitMinutes(state.minutes);
  const timers = [];
  const recorder = createRecorder();
  const key = hwKey(level, n);

  const fresh = () => ({ level, session: n, date: today, checks: Object.fromEntries(PHASES.map((p) => [p, false])) });
  const draft = state.draft;
  const resuming = draft && draft.level === level && draft.session === n && draft.date === today;
  const checks = resuming ? { ...draft.checks } : fresh().checks;
  const answers = resuming ? { ...draft.answers } : {};
  const saveDraft = () => {
    state.draft = { ...fresh(), checks: { ...checks }, answers: { ...answers } };
    commit();
  };

  // Missed questions from other sessions come back during the warm-up.
  const comebacks = dueReviews(state.review, level, n).map((r) =>
    questionCard(quizQuestion(getSession(level, r.session).q[r.q]), {
      label: t('Coming back from session {n}: {title}', { n: r.session, title: getSession(level, r.session).t }),
      onAnswer: (choice) => {
        state.review = recordAnswer(state.review, level, r.session, r.q, choice === 0);
        commit();
      },
    }));

  const previous = n > 1 ? getSession(level, n - 1) : null;
  const warm = [
    previous
      ? [h('p', {}, t('Say these from “{title}” without reading twice.', { title: previous.t })), h('ul', { class: 'says' }, previous.say.map((s) => sayLine(s)))]
      : h('p', {}, t('Say out loud, in English: your name, where you are, and one thing you did today.')),
    comebacks,
  ];

  const videoUrl = `https://www.youtube.com/watch?v=${session.video.id}`;
  const learn = [
    player(session.video),
    h('p', { class: 'video-title', lang: 'en' }, session.video.title),
    h('p', { class: 'muted' }, `${session.video.channel} · `, t('{n} min', { n: session.video.minutes })),
    h('div', { class: 'actions' }, extLink(videoUrl, { class: 'btn btn-line small' }, h('span', {}, t('Open in YouTube')), icon('external'))),
    h('p', {}, h('strong', {}, t('Listen for:')), ' ', h('span', { lang: 'en' }, session.listen)),
    h('h3', {}, t('Key points')),
    h('ul', { class: 'points', lang: 'en' }, session.points.map((p) => h('li', {}, p))),
    help(state, session.id[0]),
    h('div', { class: 'slip' }, h('h3', {}, t('Common slip for Indonesian speakers')), h('p', { lang: 'en' }, session.slip), help(state, session.id[1])),
  ];

  const quiz = session.q.map((row, q) =>
    questionCard(quizQuestion(row), {
      chosen: answers[q],
      onAnswer: (choice) => {
        answers[q] = choice;
        state.review = recordAnswer(state.review, level, n, q, choice === 0);
        saveDraft();
      },
    }));
  const practise = [
    h('h3', {}, t('Quick check')),
    quiz,
    h('h3', {}, t('Say it')),
    h('p', { class: 'muted' }, t('Listen, repeat, then record and compare. Recordings are not saved or sent.')),
    h('ul', { class: 'says' }, session.say.map((s) => sayLine(s, recorder))),
  ];

  const real = [
    h('p', {}, h('strong', {}, t('With {who}.', { who: session.role.with })), ' ', h('span', { lang: 'en' }, session.role.scene)),
    h('ol', { class: 'turns' }, session.role.turns.map(([line, task, sample]) =>
      h('li', {},
        h('div', { class: 'them' }, h('p', { lang: 'en' }, line), h('div', { class: 'actions' }, listenButtons(line))),
        h('div', { class: 'you' },
          h('p', {}, h('strong', {}, t('Your turn:')), ' ', h('span', { lang: 'en' }, task)),
          h('div', { class: 'actions' }, recorder.control(t('Answer aloud'))),
          h('details', {}, h('summary', {}, t('Show a sample reply')), h('p', { class: 'model', lang: 'en' }, sample), button(t('Listen'), { variant: 'line small', iconName: 'sound', onclick: () => speak(sample) })))))),
    h('h3', {}, t('Mission outside the app')),
    h('p', { class: 'mission', lang: 'en' }, session.mission),
  ];

  const nextDay = state.homework[key]?.due ?? nextPlannedDay(state.weekdays, today, true);
  const homework = [
    h('p', { class: 'muted' }, nextDay ? t('Due {date}, your next learning day. You can finish it later under Homework.', { date: formatDate(nextDay, 'full') }) : t('You can finish it later under Homework.')),
    homeworkForm(ctx, key, session),
  ];

  const bodies = { warm, learn, practise, real, homework };

  const bar = h('div', { class: 'phase-bar', role: 'progressbar', 'aria-label': t('Session progress'), 'aria-valuemin': '0', 'aria-valuemax': String(PHASES.length) }, PHASES.map(() => h('i')));
  const barText = h('p', { class: 'bar-text' });
  const finishBtn = h('button', { type: 'submit', class: 'btn btn-go' }, h('span', {}, t('Finish session')), icon('check'));
  const finishHint = h('p', { class: 'muted' });
  const advanceHost = h('div', {});
  let rating = null;
  let advance = null; // null until the learner chooses

  const refresh = () => {
    const count = PHASES.filter((p) => checks[p]).length;
    [...bar.children].forEach((seg, i) => seg.classList.toggle('on', checks[PHASES[i]]));
    bar.setAttribute('aria-valuenow', String(count));
    bar.setAttribute('aria-valuetext', plain(t('{done} of {total} parts done', { done: count, total: PHASES.length })));
    barText.replaceChildren(...rich(t('{done} of {total}', { done: count, total: PHASES.length })));
    finishBtn.disabled = count === 0;
    finishHint.replaceChildren(...rich(count === 0 ? t('Tick at least one part to log this session.') : t('{n} minutes will be logged.', { n: checkedMinutes(checks, parts) })));
    const value = advance ?? suggestAdvance(checks, rating);
    advanceHost.replaceChildren(segmented(t('Next time'), [['yes', n < TOTAL_SESSIONS ? t('Move on') : t('Mark done')], ['no', t('Repeat this one')]], value ? 'yes' : 'no', (v) => {
      advance = v === 'yes';
    }, 'advance'));
  };

  const phase = (name, i) => {
    const check = h('button', { type: 'button', class: 'check', 'aria-pressed': String(checks[name]), 'data-key': `check-${name}` }, h('span', { class: 'box' }, icon('check')), h('span', {}, name === 'homework' ? t('I’ve read the task') : t('{part} done', { part: t(PHASE_NAMES[name]) })));
    const section = h('section', { class: `phase ${TINT[name]}${checks[name] ? ' done' : ''}`, id: `part-${name}` },
      h('header', {}, h('h2', {}, `${i + 1}. ${t(PHASE_NAMES[name])}`), phaseTimer(parts[name], timers)),
      h('div', { class: 'phase-body' }, bodies[name], check));
    check.addEventListener('click', () => {
      checks[name] = !checks[name];
      check.setAttribute('aria-pressed', String(checks[name]));
      section.classList.toggle('done', checks[name]);
      saveDraft();
      refresh();
      if (checks[name]) navigator.vibrate?.(15);
    });
    return section;
  };

  const note = h('textarea', { id: 'note', rows: '2', maxlength: '500', placeholder: t('What clicked? What was hard?') });
  const finish = h('form', {
    class: 'finish block mint',
    onsubmit: (event) => {
      event.preventDefault();
      if (!PHASES.some((p) => checks[p])) return;
      const counted = advance ?? suggestAdvance(checks, rating);
      const given = Object.values(answers);
      const score = given.length ? { right: given.filter((a) => a === 0).length, total: given.length } : null;
      const date = ctx.now();
      const before = sessionsDone(state.log);
      state.log.push({ id: newId(), date, level, session: n, minutes: checkedMinutes(checks, parts), rating, counted, note: note.value.trim(), quiz: score });
      state.homework = assign(state.homework, level, n, state.weekdays, date);
      state.draft = null;
      commit();
      stamp(date);
      const message = counted ? t('Session {n} done. Your homework is waiting.', { n }) : t('Practice logged. Session {n} stays next.', { n });
      const fresh = unlockedWords(sessionsDone(state.log)).slice(unlockedCount(before)).map(([, en]) => en);
      toast(state.lang === 'mix' && fresh.length ? `${message} ${t('New in English: {words}', { words: fresh.join(', ') })}` : message);
      go('#today');
    },
  },
    h('h2', {}, t('Wrap up')),
    h('p', {}, t('How did it feel?')),
    segmented(t('How did it feel?'), [['easy', t('Easy')], ['right', t('Just right')], ['hard', t('Hard')]], null, (v) => {
      rating = v;
      refresh();
    }, 'rating'),
    h('p', {}, t('Next time')),
    advanceHost,
    h('label', { for: 'note' }, t('Note to yourself')),
    note,
    finishHint,
    finishBtn);

  const el = h('div', { class: 'page session' },
    h('header', { class: 'session-head' }, backButton('#today'), bar, barText),
    h('div', { class: 'block blush hero' },
      doodle(session.checkpoint ? 'flag' : 'cup', 'corner'),
      headline('h1', session.t, { lang: 'en' }),
      h('p', { class: 'meta' }, t('{level} · Session {n} of {total} · {focus}', { level: t(LEVEL_NAMES[level]), n, total: TOTAL_SESSIONS, focus: t(FOCUS[session.f]) }), session.checkpoint && ` · ${plain(t('Checkpoint'))}`),
      h('p', { lang: 'en' }, session.goal)),
    h('div', { class: 'phases' }, PHASES.map(phase)),
    finish);

  refresh();

  return {
    el,
    title: session.t,
    cleanup() {
      timers.forEach((stop) => stop());
      recorder.stopAll();
      window.speechSynthesis?.cancel();
    },
  };
}
