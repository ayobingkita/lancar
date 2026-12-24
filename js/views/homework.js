// Every task set so far: waiting ones first, finished ones below.
import { h, headline } from '../ui.js';
import { doodle } from '../art.js';
import { getSession, LEVEL_NAMES } from '../course.js';
import { openItems, status } from '../homework.js';
import { homeworkForm, dueLabel } from './parts.js';

// Which tasks are expanded, kept while the screen redraws.
const openKeys = new Set();

export function homeworkView(ctx) {
  const { state, today, render } = ctx;
  const waiting = openItems(state.homework);
  const finished = Object.entries(state.homework)
    .filter(([, item]) => item.done)
    .map(([key, item]) => ({ key, ...item }))
    .sort((a, b) => b.done.localeCompare(a.done));

  const card = (item) => {
    const [level, n] = item.key.split(':');
    const session = getSession(level, Number(n));
    const onDoneChange = () => render();
    onDoneChange.today = today;
    const details = h('details', { class: `hw-card ${status(item, today)}`, open: openKeys.has(item.key) },
      h('summary', { 'data-key': `hw-${item.key}` },
        h('span', { class: 'row-title' }, session.t),
        h('span', { class: 'row-meta' }, `${LEVEL_NAMES[level]} ${n}`),
        h('span', { class: 'due' }, dueLabel(item, today))),
      homeworkForm(ctx, item.key, session, { onDoneChange }));
    details.addEventListener('toggle', () => {
      if (details.open) openKeys.add(item.key);
      else openKeys.delete(item.key);
    });
    return details;
  };

  const el = h('div', { class: 'page homework' },
    h('header', { class: 'block butter hero' },
      doodle('pencil', 'corner'),
      headline('h1', 'Homework'),
      h('p', {}, waiting.length ? `${waiting.length} waiting. Write it, check it, then compare with the model.` : 'All clear. Finish a session to get a new task.')),
    waiting.length ? h('section', {}, h('h2', {}, 'To do'), waiting.map(card)) : null,
    finished.length ? h('section', {}, h('h2', {}, 'Finished'), finished.map(card)) : null);

  return { el, title: 'Homework' };
}
