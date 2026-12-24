// Pieces shared by several screens.
import { h, icon, button, linkButton, segmented, formatDate, toast } from '../ui.js';
import { listenButtons } from '../speech.js';
import { shuffledOrder } from '../quiz.js';
import { status, blankItem } from '../homework.js';

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Weekday chips shared by setup and settings. */
export function dayPicker(selected, onchange) {
  const days = new Set(selected);
  const count = h('p', { class: 'muted', 'aria-live': 'polite' });
  const describe = () => {
    count.textContent = days.size ? `${days.size} ${days.size === 1 ? 'day' : 'days'} a week` : 'Pick at least one day.';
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
    }, name));
  describe();
  return h('div', {}, h('div', { class: 'day-chips', role: 'group', 'aria-label': 'Learning days' }, chips), count);
}

export const onOff = (label, value, onchange, key) =>
  segmented(label, [['on', 'On'], ['off', 'Off']], value ? 'on' : 'off', (v) => onchange(v === 'on'), key);

/** Indonesian explanation, shown only when the learner switched help on. */
export const help = (state, text) => state.help && h('p', { class: 'help', lang: 'id' }, text);

export function weekStrip(week, since) {
  return h('ol', { class: 'week', 'aria-label': 'This week' }, week.days.map((d, i) => {
    const stat = d.done ? 'done' : d.planned && d.key >= since ? (d.past ? 'missed' : 'planned') : 'rest';
    const mark = h('span', { class: 'mark' }, d.done && icon('check'));
    mark.style.setProperty('--i', i);
    const spoken = { done: 'done', rest: 'rest day', planned: 'planned', missed: 'missed' }[stat];
    return h('li', { class: `day ${stat}${d.today ? ' is-today' : ''}`, 'aria-current': d.today ? 'date' : false },
      h('span', { class: 'sr-only' }, `${formatDate(d.key, 'full')}${d.today ? ', today' : ''}: ${spoken}`),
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
    const el = h('button', { type: 'button', class: 'option' }, h('span', {}, options[index]), mark);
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
      if (state === 'right') mark.replaceChildren(icon('check'), h('span', { class: 'sr-only' }, 'Correct answer'));
      if (state === 'wrong') mark.replaceChildren(icon('cross'), h('span', { class: 'sr-only' }, 'Your answer'));
    }
    feedback.replaceChildren(h('strong', {}, picked === 0 ? 'Right. ' : 'Not quite. '), why);
  }

  const el = h('div', { class: 'question' },
    label && h('p', { class: 'muted' }, label),
    h('p', { class: 'ask' }, ask),
    h('div', { class: 'options', role: 'group', 'aria-label': 'Answers' }, buttons.map((b) => b.el)),
    feedback);

  if (picked !== undefined) reveal();
  return el;
}

export const sayLine = (text, recorder) => h('li', { class: 'say' },
  h('p', { class: 'line' }, text),
  h('div', { class: 'actions' }, listenButtons(text), recorder?.control('Record')));

export const STATUS_TEXT = { open: 'Due', today: 'Due today', late: 'Late', done: 'Done' };

export function dueLabel(item, today) {
  const s = status(item, today);
  if (s === 'done') return `Done ${formatDate(item.done, 'date')}`;
  if (s === 'today') return 'Due today';
  if (!item.due) return 'Not set yet';
  return `${STATUS_TEXT[s]} ${formatDate(item.due, 'full')}`;
}

/** Task, checklist, answer box and model answer. Saves as you type. */
export function homeworkForm({ state, commit }, key, session, { onDoneChange } = {}) {
  const read = () => state.homework[key] ?? blankItem();
  const write = (patch) => {
    state.homework[key] = { ...read(), ...patch };
    commit();
  };
  const id = `hw-${key.replace(':', '-')}`;
  const answer = h('textarea', { id, rows: '6', maxlength: '3000', placeholder: 'Write here. It saves as you type.' });
  answer.value = read().answer;
  answer.addEventListener('input', () => write({ answer: answer.value }));

  const checks = session.hw.check.map((label, i) => {
    const box = h('input', { type: 'checkbox' });
    box.checked = read().checks[i];
    box.addEventListener('change', () => write({ checks: read().checks.map((v, n) => (n === i ? box.checked : v)) }));
    return h('label', { class: 'tick' }, box, h('span', {}, label));
  });

  return h('div', { class: 'hw-form' },
    h('p', { class: 'task' }, session.hw.task),
    help(state, session.id[2]),
    h('label', { for: id, class: 'field-label' }, 'Your answer'),
    answer,
    h('fieldset', { class: 'checklist' }, h('legend', {}, 'Check your own work'), checks),
    h('details', {}, h('summary', {}, 'Compare with a model answer'), h('p', { class: 'model' }, session.hw.model)),
    onDoneChange && h('div', { class: 'actions' },
      read().done
        ? button('Reopen', { variant: 'line', 'data-key': `done-${key}`, onclick: () => { write({ done: null }); onDoneChange(); } })
        : button('Mark homework done', {
          variant: 'go',
          iconName: 'check',
          'data-key': `done-${key}`,
          onclick: () => {
            write({ done: onDoneChange.today });
            toast('Homework done. Nice work.');
            onDoneChange();
          },
        })));
}

export const backButton = (href = '#today') => linkButton('Back', href, { variant: 'line', iconName: 'back' });
