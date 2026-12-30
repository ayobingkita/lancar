// Free sources to practise with, and the learner's own links.
import { h, icon, extLink, confirmButton, toast, newId } from '../ui.js';
import { t } from '../i18n.js';
import { pageHead } from './parts.js';
import { safeUrl } from '../store.js';
import { SOURCES } from '../data/library.js';

export function libraryView({ state, commit, render }) {
  const title = h('input', { id: 'link-title', type: 'text', maxlength: '120', autocomplete: 'off', placeholder: t('My favourite podcast') });
  const url = h('input', { id: 'link-url', type: 'text', inputmode: 'url', autocapitalize: 'none', spellcheck: 'false', autocomplete: 'off', placeholder: 'https://youtube.com/…' });
  const error = h('p', { class: 'error', role: 'alert' });

  const form = h('form', {
    class: 'link-form',
    onsubmit: (event) => {
      event.preventDefault();
      const href = safeUrl(url.value);
      if (!href) {
        error.textContent = t('That is not a web link. Paste one starting with https://');
        url.setAttribute('aria-invalid', 'true');
        return url.focus();
      }
      state.customLinks.push({ id: newId(), title: title.value.trim() || new URL(href).hostname, url: href });
      commit();
      toast(t('Link saved.'));
      render();
    },
  },
    h('label', { for: 'link-title' }, t('Name')), title,
    h('label', { for: 'link-url' }, t('Link')), url, error,
    h('button', { type: 'submit', class: 'btn btn-ink' }, h('span', {}, t('Save link')), icon('plus')));

  const mine = state.customLinks.length
    ? h('ul', { class: 'menu' }, state.customLinks.map((link) => h('li', { class: 'with-action' },
        extLink(link.url, {}, h('span', { class: 'row-title' }, link.title), h('span', { class: 'row-meta' }, new URL(link.url).hostname), icon('external')),
        confirmButton(t('Remove'), t('Tap to remove'), () => {
          state.customLinks = state.customLinks.filter((l) => l.id !== link.id);
          commit();
          render();
        }, { variant: 'line small', 'aria-label': t('Remove {title}', { title: link.title }) }))))
    : h('p', { class: 'muted' }, t('Save videos, podcasts or articles you want to come back to.'));

  const skills = [...new Set(SOURCES.map(([, , skill]) => skill))];
  const sources = skills.map((skill) => h('div', { class: 'group' },
    h('h3', {}, t(skill)),
    h('ul', { class: 'menu' }, SOURCES.filter((source) => source[2] === skill).map(([name, href, , what]) =>
      h('li', {}, extLink(href, {}, h('span', { class: 'row-title' }, name), h('span', { class: 'row-note' }, t(what)), icon('external')))))));

  const el = h('div', { class: 'page library' },
    pageHead(t('Library'), t('Free places to practise between sessions.')),
    h('section', {}, h('h2', {}, t('Good sources')),
      h('p', { class: 'muted' }, t('Most of these sites are in English. The ones marked “in Indonesian” explain in Indonesian.')),
      sources),
    h('section', {}, h('h2', {}, t('My links')), mine, form));

  return { el, title: t('Library') };
}
