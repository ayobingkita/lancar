// The whole course as a ruled menu: six units of four sessions.
import { h, icon, headline } from '../ui.js';
import { t, msg } from '../i18n.js';
import { doodle } from '../art.js';
import { completed, nextSession, TOTAL_SESSIONS } from '../schedule.js';
import { getCourse, LEVEL_NAMES, FOCUS } from '../course.js';

const TINTS = ['apricot', 'blush', 'butter', 'mint'];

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
    h('header', { class: 'block mint hero' },
      doodle('book', 'corner'),
      headline('h1', t('{level} course', { level: t(LEVEL_NAMES[level]) })),
      h('p', {}, t('{done} of {total} sessions done. Go in order, or open any session.', { done: done.size, total: TOTAL_SESSIONS }))),
    units.map((name, u) =>
      h('section', { class: `unit tint-${TINTS[u % TINTS.length]}` },
        h('h2', { lang: 'en' }, name),
        h('ol', { class: 'menu', start: u * 4 + 1 }, sessions.slice(u * 4, u * 4 + 4).map(row)))));

  return { el, title: t('Course') };
}
