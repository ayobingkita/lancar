// Free sources to practise with, and the learner's own links.
import { h, icon, extLink, headline, confirmButton, toast, newId } from '../ui.js';
import { doodle } from '../art.js';
import { safeUrl } from '../store.js';
import { SOURCES } from '../data/library.js';

export function libraryView({ state, commit, render }) {
  const title = h('input', { id: 'link-title', type: 'text', maxlength: '120', autocomplete: 'off', placeholder: 'My favourite podcast' });
  const url = h('input', { id: 'link-url', type: 'text', inputmode: 'url', autocapitalize: 'none', spellcheck: 'false', autocomplete: 'off', placeholder: 'https://youtube.com/…' });
  const error = h('p', { class: 'error', role: 'alert' });

  const form = h('form', {
    class: 'link-form',
    onsubmit: (event) => {
      event.preventDefault();
      const href = safeUrl(url.value);
      if (!href) {
        error.textContent = 'That is not a web link. Paste one starting with https://';
        url.setAttribute('aria-invalid', 'true');
        return url.focus();
      }
      state.customLinks.push({ id: newId(), title: title.value.trim() || new URL(href).hostname, url: href });
      commit();
      toast('Link saved.');
      render();
    },
  },
    h('label', { for: 'link-title' }, 'Name'), title,
    h('label', { for: 'link-url' }, 'Link'), url, error,
    h('button', { type: 'submit', class: 'btn btn-ink' }, h('span', {}, 'Save link'), icon('plus')));

  const mine = state.customLinks.length
    ? h('ul', { class: 'menu' }, state.customLinks.map((link) => h('li', { class: 'with-action' },
        extLink(link.url, {}, h('span', { class: 'row-title' }, link.title), h('span', { class: 'row-meta' }, new URL(link.url).hostname), icon('external')),
        confirmButton('Remove', 'Tap to remove', () => {
          state.customLinks = state.customLinks.filter((l) => l.id !== link.id);
          commit();
          render();
        }, { variant: 'line small', 'aria-label': `Remove ${link.title}` }))))
    : h('p', { class: 'muted' }, 'Save videos, podcasts or articles you want to come back to.');

  const el = h('div', { class: 'page library' },
    h('header', { class: 'block apricot hero' },
      doodle('cup', 'corner'),
      headline('h1', 'Library'),
      h('p', {}, 'Free places to practise between sessions.')),
    h('section', {}, h('h2', {}, 'Good sources'),
      h('ul', { class: 'menu' }, SOURCES.map(([name, href, skill, what]) =>
        h('li', {}, extLink(href, {}, h('span', { class: 'row-title' }, name), h('span', { class: 'row-meta' }, skill), h('span', { class: 'row-note' }, what), icon('external')))))),
    h('section', {}, h('h2', {}, 'My links'), mine, form));

  return { el, title: 'Library' };
}
