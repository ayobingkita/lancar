// Tiny DOM helpers. User text only ever goes in as text nodes, never as HTML.
import { toUTC } from './schedule.js';
import { t, msg, plain, splitMarks, getLang } from './i18n.js';

/** Text with switched words as tappable spans. */
export function rich(text) {
  if (!text.includes('\u0001')) return [text];
  const parts = splitMarks(text);
  const nodes = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) nodes.push(document.createTextNode(parts[i]));
    if (i + 1 < parts.length) {
      const span = document.createElement('span');
      span.className = 'sw';
      span.lang = 'en';
      span.dataset.id = parts[i + 2];
      span.textContent = parts[i + 1];
      nodes.push(span);
    }
  }
  return nodes;
}

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === false || value === null || value === undefined) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : plain(value));
  }
  el.append(...children.flat(Infinity)
    .filter((c) => c !== false && c !== null && c !== undefined && c !== '')
    .flatMap((c) => (typeof c === 'string' ? rich(c) : c)));
  return el;
}

const PATHS = {
  today: 'M4 5h7v7H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 14h7v5H4z',
  course: 'M5 6h14M5 12h14M5 18h14',
  homework: 'M6 3h9l4 4v14H6zM14 3v5h5M9 14l2 2 4-4',
  library: 'M4 4v16M9 4v16M14 5l5 14',
  progress: 'M5 20v-6M12 20V9M19 20V4',
  play: 'M8 5.5v13l10-6.5-10-6.5Z',
  stop: 'M7 7h10v10H7Z',
  sound: 'M4 10v4h4l5 4V6L8 10H4ZM16 9c1.500 1.500 1.500 4.500 0 6M19 6.500c3 3 3 8 0 11',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M8.500 21h7',
  check: 'M5 12.5l4.5 4.5L19 7',
  arrow: 'M4 12h15M13 6l6 6-6 6',
  back: 'M20 12H5M11 6l-6 6 6 6',
  external: 'M14 5h5v5M19 5l-8 8M11 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5',
  timer: 'M12 8v5l3 2M9 3h6M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
  cross: 'M7 7l10 10M17 7L7 17',
  gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM8 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  plus: 'M12 6v12M6 12h12',
};

export function icon(name) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `icon icon-${name}`);
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

export const button = (label, { variant = 'ink', iconName, onclick, ...rest } = {}) =>
  h('button', { type: 'button', class: `btn btn-${variant}`, onclick, ...rest }, h('span', {}, label), iconName && icon(iconName));

export const linkButton = (label, href, { variant = 'ink', iconName = 'arrow', ...rest } = {}) =>
  h('a', { class: `btn btn-${variant}`, href, ...rest },
    iconName === 'back' && icon(iconName), h('span', {}, label), iconName && iconName !== 'back' && icon(iconName));

export const extLink = (href, props, ...children) =>
  h('a', { href, target: '_blank', rel: 'noopener noreferrer', ...props }, ...children);

/** Segmented single choice. */
export function segmented(label, options, value, onchange, keyPrefix) {
  const group = h('div', { class: 'segmented', role: 'group', 'aria-label': label });
  for (const [optionValue, text] of options) {
    group.append(h('button', {
      type: 'button',
      'aria-pressed': String(optionValue === value),
      'data-key': `${keyPrefix}-${optionValue}`,
      'data-value': optionValue,
      onclick: () => {
        for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.value === String(optionValue)));
        onchange(optionValue);
      },
    }, text));
  }
  return group;
}

/** A button that needs a second tap before doing something destructive. */
export function confirmButton(label, confirmLabel, action, { variant = 'line', ...rest } = {}) {
  let armed = false;
  let timer = null;
  const text = h('span', {}, label);
  const btn = h('button', {
    type: 'button',
    class: `btn btn-${variant}`,
    ...rest,
    onclick: () => {
      if (armed) {
        clearTimeout(timer);
        action();
        return;
      }
      armed = true;
      text.replaceChildren(...rich(confirmLabel));
      btn.classList.add('armed');
      timer = setTimeout(() => {
        armed = false;
        text.replaceChildren(...rich(label));
        btn.classList.remove('armed');
      }, 4000);
    },
  }, text);
  return btn;
}

/** A headline whose letters drop into place. Screen readers get the plain text. */
export function headline(tag, source, props = {}) {
  const text = plain(source);
  let i = 0;
  const words = text.split(' ').map((word) =>
    h('span', { class: 'word' }, [...word].map((letter) => {
      const el = h('span', { class: 'letter' }, letter);
      el.style.setProperty('--i', i++);
      el.style.setProperty('--r', `${((i * 37) % 21) - 10}deg`);
      return el;
    })));
  return h(tag, { ...props, class: `drop ${props.class ?? ''}`.trim() },
    h('span', { class: 'sr-only' }, text),
    h('span', { 'aria-hidden': 'true' }, words.flatMap((w, n) => (n ? [' ', w] : [w]))));
}

const DATE_FORMATS = {
  long: { weekday: 'long' },
  short: { weekday: 'short' },
  day: { day: 'numeric' },
  date: { day: 'numeric', month: 'short' },
  full: { weekday: 'short', day: 'numeric', month: 'short' },
};

export const formatDate = (key, style) => new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'id-ID', { ...DATE_FORMATS[style], timeZone: 'UTC' }).format(toUTC(key));

export const plural = (n, one, many) => t(n === 1 ? one : many, { n });

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function toast(message) {
  const host = document.getElementById('toast');
  host.replaceChildren(h('p', {}, message));
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => host.replaceChildren(), 4500);
}

/** A finished session moves the train one stop; a repeat stays where it is. */
export function stamp(dateKey, moved = true) {
  if (reducedMotion()) return;
  const el = h('div', { class: moved ? 'stamp' : 'stamp stay', 'aria-hidden': 'true' }, h('div', {}, h('strong', {}, t('Done')), h('span', { class: 'hop' }, h('i'), h('b'), h('i')), h('span', {}, formatDate(dateKey, 'full'))));
  document.body.append(el);
  setTimeout(() => el.remove(), 1800);
}
