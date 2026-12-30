// The whole course as a ruled menu: six units of four sessions.
import { h, icon } from '../ui.js';
import { t, msg } from '../i18n.js';
import { pageHead } from './parts.js';
import { completed, nextSession, TOTAL_SESSIONS } from '../schedule.js';
import { getCourse, LEVEL_NAMES, FOCUS } from '../course.js';

export function courseView({ state }) {
  const { level, log } = state;
  const { sessions, units } = getCourse(level);
  const done = completed(log, level);
  const next = nextSession(log, level);

  const row = (s) => {
    const stat = done.has(s.n) ? 'done' : s.n === next ? 'next' : 'todo';
    return h('li', { class: stat },
      h('a', { href: `#session/${level}/${s.n}`, 'data-key': `s-${s.n}` },
        h('span', { class: 'row-n' }, String(s.n)),
        h('span', { class: 'row-title', lang: 'en' }, s.t, s.checkpoint && h('span', { class: 'flag' }, t('Checkpoint'))),
        h('span', { class: 'row-meta' }, `${t(FOCUS[s.f])} · ${stat === 'done' ? t('done') : stat === 'next' ? t('up next') : t('{n} min video', { n: s.video.minutes })}`),
        icon(stat === 'done' ? 'check' : 'arrow')));
  };

  const el = h('div', { class: 'page course' },
    pageHead(t('{level} course', { level: t(LEVEL_NAMES[level]) }), t('{done} of {total} sessions done. Go in order, or open any session.', { done: done.size, total: TOTAL_SESSIONS }), 'book'),
    h('div', { class: 'units' }, units.map((name, u) => {
      const four = sessions.slice(u * 4, u * 4 + 4);
      return h('details', { class: 'unit', open: four.some((s) => s.n === next) },
        h('summary', {},
          h('h2', { lang: 'en' }, name),
          h('span', { class: 'muted' }, t('{done} of {total}', { done: four.filter((s) => done.has(s.n)).length, total: four.length }))),
        h('ol', { class: 'menu', start: u * 4 + 1 }, four.map(row)));
    })));

  return { el, title: t('Course') };
}
