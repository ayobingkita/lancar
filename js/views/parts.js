// Pieces shared by several screens.
import { h, icon, button, segmented, formatDate, toast, plural, rich } from '../ui.js';
import { t, msg } from '../i18n.js';
import { doodle } from '../art.js';
import { listenButtons } from '../speech.js';
import { shuffledOrder } from '../quiz.js';
import { status, blankItem } from '../homework.js';

export const DAY_NAMES = [msg('Mon'), msg('Tue'), msg('Wed'), msg('Thu'), msg('Fri'), msg('Sat'), msg('Sun')];

/** Weekday chips shared by setup and settings. */
export function dayPicker(selected, onchange) {
  const days = new Set(selected);
  const count = h('p', { class: 'muted', 'aria-live': 'polite' });
  const describe = () => {
    count.replaceChildren(...rich(days.size ? plural(days.size, msg('{n} day a week'), msg('{n} days a week')) : t('Pick at least one day.')));
  };
  const chips = DAY_NAMES.map((name, i) =>
    h('button', {
      type: 'button',
      class: 'day-chip',
      'aria-pressed': String(days.has(i)),
      'data-key': `day-${i}`,
      onclick: (event) => {
        if (days.has(i)) days.delete(i);
        else days.add(i);
        event.currentTarget.setAttribute('aria-pressed', String(days.has(i)));
        describe();
        onchange([...days].sort());
      },
    }, t(name)));
  describe();
  return h('div', {}, h('div', { class: 'day-chips', role: 'group', 'aria-label': t('Learning days') }, chips), count);
}

export const onOff = (label, value, onchange, key) =>
  segmented(label, [['on', t('On')], ['off', t('Off')]], value ? 'on' : 'off', (v) => onchange(v === 'on'), key);

/** Indonesian explanation, shown only when the learner switched help on. */
export const help = (state, text) => state.help && h('p', { class: 'help', lang: 'id' }, text);

export function weekStrip(week, since) {
  return h('ol', { class: 'week', 'aria-label': t('This week') }, week.days.map((d, i) => {
    const stat = d.done ? 'done' : d.planned && d.key >= since ? (d.past ? 'missed' : 'planned') : 'rest';
    const mark = h('span', { class: 'mark' }, d.done && icon('check'));
    mark.style.setProperty('--i', i);
    const spoken = t({ done: msg('done'), rest: msg('rest day'), planned: msg('planned'), missed: msg('missed') }[stat]);
    return h('li', { class: `day ${stat}${d.today ? ' is-today' : ''}`, 'aria-current': d.today ? 'date' : false },
      h('span', { class: 'sr-only' }, `${formatDate(d.key, 'full')}${d.today ? `, ${t('today')}` : ''}: ${spoken}`),
      h('span', { class: 'day-name', 'aria-hidden': 'true' }, formatDate(d.key, 'short')),
      mark,
      h('span', { class: 'day-date', 'aria-hidden': 'true' }, formatDate(d.key, 'day')));
  }));
}

/**
 * One multiple-choice question. options[0] is right. chosen: index into options, or undefined.
 * onAnswer(index) is called once.
 */
export function questionCard({ ask, options, why }, { chosen, onAnswer, label }) {
  let picked = chosen;
  const feedback = h('p', { class: 'why', 'aria-live': 'polite' });

  const buttons = shuffledOrder(options.length).map((index) => {
    const mark = h('span', { class: 'option-mark' });
    const el = h('button', { type: 'button', class: 'option' }, h('span', { lang: 'en' }, options[index]), mark);
    el.addEventListener('click', () => {
      if (picked !== undefined) return;
      picked = index;
      reveal();
      onAnswer(index);
    });
    return { el, index, mark };
  });

  function reveal() {
    for (const { el, index, mark } of buttons) {
      const state = index === 0 ? 'right' : index === picked ? 'wrong' : 'other';
      el.classList.add(state);
      el.setAttribute('aria-disabled', 'true');
      if (state === 'right') mark.replaceChildren(icon('check'), h('span', { class: 'sr-only' }, t('Correct answer')));
      if (state === 'wrong') mark.replaceChildren(icon('cross'), h('span', { class: 'sr-only' }, t('Your answer')));
    }
    feedback.replaceChildren(h('strong', {}, picked === 0 ? t('Right.') : t('Not quite.')), ' ', h('span', { lang: 'en' }, why));
  }

  const el = h('div', { class: 'question' },
    label && h('p', { class: 'muted' }, label),
    h('p', { class: 'ask', lang: 'en' }, ask),
    h('div', { class: 'options', role: 'group', 'aria-label': t('Answers') }, buttons.map((b) => b.el)),
    feedback);

  if (picked !== undefined) reveal();
  return el;
}

export const sayLine = (text, recorder) => h('li', { class: 'say' },
  h('p', { class: 'line', lang: 'en' }, text),
  h('div', { class: 'actions' }, listenButtons(text), recorder?.control(t('Record'))));

export function dueLabel(item, today) {
  const s = status(item, today);
  if (s === 'done') return t('Done {date}', { date: formatDate(item.done, 'date') });
  if (s === 'today') return t('Due today');
  if (!item.due) return t('Not set yet');
  const date = formatDate(item.due, 'full');
  return s === 'late' ? t('Late {date}', { date }) : t('Due {date}', { date });
}

/** Task, checklist, answer box and model answer. Saves as you type. */
export function homeworkForm({ state, commit }, key, session, { onDoneChange } = {}) {
  const read = () => state.homework[key] ?? blankItem();
  const write = (patch) => {
    state.homework[key] = { ...read(), ...patch };
    commit();
  };
  const id = `hw-${key.replace(':', '-')}`;
  const answer = h('textarea', { id, rows: '6', maxlength: '3000', placeholder: t('Write here. It saves as you type.') });
  answer.value = read().answer;
  answer.addEventListener('input', () => write({ answer: answer.value }));

  const checks = session.hw.check.map((label, i) => {
    const box = h('input', { type: 'checkbox' });
    box.checked = read().checks[i];
    box.addEventListener('change', () => write({ checks: read().checks.map((v, n) => (n === i ? box.checked : v)) }));
    return h('label', { class: 'tick' }, box, h('span', { lang: 'en' }, label));
  });

  return h('div', { class: 'hw-form' },
    h('p', { class: 'task', lang: 'en' }, session.hw.task),
    help(state, session.id[2]),
    h('label', { for: id, class: 'field-label' }, t('Your answer')),
    answer,
    h('fieldset', { class: 'checklist' }, h('legend', {}, t('Check your own work')), checks),
    h('details', {}, h('summary', {}, t('Compare with a model answer')), h('p', { class: 'model', lang: 'en' }, session.hw.model)),
    onDoneChange && h('div', { class: 'actions' },
      read().done
        ? button(t('Reopen'), { variant: 'line', 'data-key': `done-${key}`, onclick: () => { write({ done: null }); onDoneChange(); } })
        : button(t('Mark homework done'), {
          variant: 'go',
          iconName: 'check',
          'data-key': `done-${key}`,
          onclick: () => {
            write({ done: onDoneChange.today });
            toast(t('Homework done. Nice work.'));
            onDoneChange();
          },
        })));
}

/** The title block of a page: heading and a line of text, with a small sketch beside them. */
export const pageHead = (title, lead, sketch) => h('header', { class: 'page-head' },
  h('div', {}, typeof title === 'string' ? h('h1', {}, title) : title, lead && h('p', {}, lead)),
  sketch && doodle(sketch));
