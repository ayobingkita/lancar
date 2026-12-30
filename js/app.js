// Holds the state, routes on the URL hash, and draws one view at a time.
import { dateKey, weekStart } from './schedule.js';
import { load, save, KEY } from './store.js';
import { LEVELS } from './placement.js';
import { loadLevel } from './course.js';
import { h, icon, toast, reducedMotion, formatDate, segmented } from './ui.js';
import { t, msg, plain, setLang, sessionsDone } from './i18n.js';
import { welcomeView } from './views/welcome.js';
import { todayView } from './views/today.js';
import { courseView } from './views/course.js';
import { sessionView } from './views/session.js';
import { homeworkView } from './views/homework.js';
import { libraryView } from './views/library.js';
import { progressView } from './views/progress.js';
import { settingsView } from './views/settings.js';

// Touching localStorage itself throws when storage is blocked.
const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => { throw new Error('blocked'); } };
  }
})();

const boot = load(storage);
let state = boot.state;
let warnedAboutStorage = false;

function commit() {
  if (!save(storage, state) && !warnedAboutStorage) {
    warnedAboutStorage = true;
    toast(t('This browser is blocking storage, so progress will be lost when you close it.'));
  }
  applyTheme();
}

function applyTheme() {
  const root = document.documentElement;
  root.dataset.level = state.level;
  if (state.theme === 'auto') delete root.dataset.theme;
  else root.dataset.theme = state.theme;
  const page = getComputedStyle(root).getPropertyValue('--page').trim();
  if (page) document.querySelector('meta[name="theme-color"]').content = page;
}

const NAV = [['today', msg('Today')], ['course', msg('Course')], ['homework', msg('Homework')], ['library', msg('Library')], ['progress', msg('Progress')]];
const VIEWS = { welcome: welcomeView, test: welcomeView, today: todayView, course: courseView, session: sessionView, homework: homeworkView, library: libraryView, progress: progressView, settings: settingsView };
const view = document.getElementById('view');
const nav = document.getElementById('nav');
let cleanup = null;
let shownRoute = null;
let shownDay = dateKey();
let drawCount = 0;

let frameKey = '';
/** Navigation, language switch and skip link: redrawn only when the wording changes. */
function paintFrame() {
  const finished = sessionsDone(state.log);
  setLang(state.lang, finished);
  const key = `${state.lang}:${finished}`;
  if (key === frameKey) return;
  frameKey = key;
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'id';
  nav.setAttribute('aria-label', plain(t('Main')));
  const tab = (route, label, extra = '', glyph = route) => h('a', { class: `tab${extra}`, href: `#${route}`, 'data-route': route }, icon(glyph), h('span', {}, t(label)));
  // Settings is a sixth row in the desktop sidebar only; phones keep the gear in the header.
  nav.replaceChildren(...NAV.map(([route, label]) => tab(route, label)), tab('settings', msg('Settings'), ' tab-settings', 'gear'));
  const gear = document.getElementById('settings-link');
  gear.setAttribute('aria-label', plain(t('Settings')));
  gear.replaceChildren(icon('gear'));
  document.querySelector('.skip').textContent = plain(t('Skip to content'));
  document.getElementById('lang').replaceChildren(segmented(t('Language'), [['en', 'EN'], ['id', 'ID'], ['mix', 'Campur']], state.lang, (value) => {
    state.lang = value;
    commit();
    draw(false);
    document.querySelector(`[data-key="lang-${value}"]`)?.focus();
  }, 'lang'));
}

/** A tapped switched word shows what it was. Inside buttons and links the tap keeps its own job. */
function showOriginal(event) {
  const word = event.target.closest?.('.sw');
  if (word && !word.closest('a, button, label, summary')) toast(`${word.textContent} = ${word.dataset.id}`);
}
document.addEventListener('click', showOriginal);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') showOriginal(event);
});

const go = (hash) => {
  if (location.hash === hash) draw(true);
  else location.hash = hash;
};

function parseRoute() {
  const [name = 'today', a, b] = location.hash.slice(1).split('/');
  if (!state.setup) return { name: 'welcome' };
  if (name === 'session' && LEVELS.includes(a) && Number.isInteger(Number(b)) && Number(b) >= 1 && Number(b) <= 24) return { name, level: a, n: Number(b) };
  return { name: name !== 'session' && name !== 'welcome' && name in VIEWS ? name : 'today' };
}

/** Every course the screen might show titles from. */
function levelsFor(route) {
  const needed = new Set([state.level]);
  if (route.level) needed.add(route.level);
  for (const key of Object.keys(state.homework)) needed.add(key.split(':')[0]);
  if (route.name === 'progress') for (const e of state.log) needed.add(e.level);
  if (route.name === 'welcome' || route.name === 'test') return [];
  return [...needed];
}

function paint(route, isNewPage) {
  const focusKey = document.activeElement?.dataset?.key;
  const scroll = window.scrollY;
  // A redraw of the same page (for example a language change) keeps what was typed and picked.
  const typed = isNewPage ? [] : [...view.querySelectorAll('input[id], textarea[id]')].map((el) => [el.id, el.value]);
  const rated = isNewPage ? null : view.querySelector('[data-key^="rating-"][aria-pressed="true"]')?.dataset.key;
  cleanup?.();
  paintFrame();
  const today = dateKey();
  shownDay = today;
  const ctx = {
    state,
    today,
    now: dateKey,
    route,
    isNewPage,
    commit,
    go,
    render: () => draw(false),
    replaceState(next) {
      state = next;
      commit();
    },
  };
  const page = VIEWS[route.name](ctx);
  cleanup = page.cleanup ?? null;

  document.documentElement.dataset.route = route.name;
  document.documentElement.dataset.level = route.level ?? state.level;
  document.title = `${plain(page.title)} · LANCAR`;
  document.getElementById('week-label').textContent = plain(t('Week of {date}', { date: formatDate(weekStart(today), 'date') }));
  document.getElementById('settings-link').toggleAttribute('data-current', route.name === 'settings');
  for (const tab of nav.querySelectorAll('.tab')) {
    if (tab.dataset.route === route.name) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  page.el.classList.toggle('enter', isNewPage);
  view.replaceChildren(page.el);
  for (const [id, value] of typed) {
    const field = view.querySelector(`#${CSS.escape(id)}`);
    if (field && field.type !== 'file') field.value = value;
  }
  if (rated) view.querySelector(`[data-key="${rated}"]`)?.click();
  for (const word of view.querySelectorAll('.sw')) if (!word.closest('a, button, label, summary')) word.tabIndex = 0;

  if (isNewPage) {
    window.scrollTo(0, 0);
    if (shownRoute !== null) view.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, scroll);
    if (focusKey) view.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  }
}

async function draw(forceNew) {
  const ticket = ++drawCount;
  const route = parseRoute();
  const id = `${route.name}/${route.level ?? ''}/${route.n ?? ''}`;
  const isNewPage = forceNew || id !== shownRoute;
  try {
    await Promise.all(levelsFor(route).map(loadLevel));
  } catch {
    view.replaceChildren(h('div', { class: 'page' }, h('p', {}, t('The course could not load. Check your connection, then reload.'))));
    return;
  }
  if (ticket !== drawCount) return; // a newer navigation won
  if (isNewPage && shownRoute !== null && document.startViewTransition && !reducedMotion()) {
    // A second tap mid-animation skips the first transition; the page still paints, so ignore that rejection.
    document.startViewTransition(() => paint(route, true)).ready.catch(() => {});
  } else {
    paint(route, isNewPage);
  }
  shownRoute = id;
}

document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault(); // keep the hash, which is the route
  view.focus();
});
window.addEventListener('hashchange', () => draw(false));
document.addEventListener('visibilitychange', () => {
  // Left open overnight: refresh the week, but never wipe a session or test in progress.
  if (document.visibilityState === 'visible' && dateKey() !== shownDay && !/^#(session|test)/.test(location.hash) && state.setup) draw(false);
});
window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return;
  state = load(storage).state; // another tab saved
  applyTheme();
  draw(false);
});

// Browsers without View Transitions fade new pages in with CSS instead.
document.documentElement.classList.toggle('no-vt', !document.startViewTransition);
applyTheme();
draw(false);
if (boot.recovered) toast(t('Saved data could not be read, so LANCAR started fresh. A copy was kept on this device.'));

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
