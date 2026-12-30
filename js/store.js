// Versioned localStorage with strict sanitising: whatever comes back out is safe to render.
// SLINKEY is served from the same web address, so every key here starts with "lancar:".
import { dateKey, weekStart, PHASES, TOTAL_SESSIONS } from './schedule.js';
import { LEVELS, SKILLS } from './placement.js';
import { LANGS, msg } from './i18n.js';

export const VERSION = 1;
export const KEY = 'lancar:v1';
export const BACKUP_KEY = 'lancar:corrupt';
export const MINUTES = [20, 30, 45, 60];
export const THEMES = ['auto', 'light', 'dark'];
const RATINGS = ['easy', 'right', 'hard'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function defaultState(today = dateKey()) {
  return {
    v: VERSION,
    setup: false,
    since: today,
    level: 'intermediate',
    hardest: null,
    help: false,
    theme: 'dark',
    lang: 'en',
    weekdays: [0, 2, 4],
    minutes: 30,
    goalHistory: [{ from: weekStart(today), goal: 3 }],
    log: [],
    homework: {},
    customLinks: [],
    review: [],
    placement: null,
    draft: null,
  };
}

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const list = (x) => (Array.isArray(x) ? x : []);
const text = (x, max) => (typeof x === 'string' ? x.slice(0, max) : '');
const date = (x) => (typeof x === 'string' && DATE.test(x) ? x : null);
const validSession = (n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_SESSIONS;
const validQuestion = (q) => Number.isInteger(q) && q >= 0 && q <= 2;

export function safeUrl(input) {
  const raw = String(input ?? '').trim();
  if (!raw || /\s/.test(raw)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function youtubeId(input) {
  const href = safeUrl(input);
  if (!href) return null;
  const url = new URL(href);
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = url.pathname.slice(1);
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
  }
  return /^[\w-]{11}$/.test(id ?? '') ? id : null;
}

/** Questions waiting to come back, without duplicates. */
function reviewList(raw) {
  const seen = new Set();
  return list(raw)
    .filter((r) => isObj(r) && LEVELS.includes(r.level) && validSession(r.session) && validQuestion(r.q))
    .map(({ level, session, q }) => ({ level, session, q }))
    .filter((r) => {
      const key = `${r.level}:${r.session}:${r.q}`;
      return !seen.has(key) && seen.add(key);
    });
}

// Quick check choices in an unfinished session: question number -> chosen option (0 is the right one).
const answerMap = (raw) => Object.fromEntries(
  Object.entries(isObj(raw) ? raw : {}).filter(([q, a]) => validQuestion(Number(q)) && Number.isInteger(a) && a >= 0 && a <= 3));

function logRow(r) {
  if (!isObj(r) || !date(r.date) || !LEVELS.includes(r.level) || !validSession(r.session)) return null;
  const quiz = r.quiz;
  const validQuiz = isObj(quiz) && Number.isInteger(quiz.total) && quiz.total >= 1 && quiz.total <= 3 && Number.isInteger(quiz.right) && quiz.right >= 0 && quiz.right <= quiz.total;
  return {
    id: text(r.id, 40) || `${r.date}-${r.level}-${r.session}`,
    date: r.date,
    level: r.level,
    session: r.session,
    minutes: Number.isFinite(r.minutes) && r.minutes >= 0 && r.minutes <= 600 ? Math.round(r.minutes) : 0,
    rating: RATINGS.includes(r.rating) ? r.rating : null,
    counted: r.counted !== false,
    note: text(r.note, 500),
    quiz: validQuiz ? { right: quiz.right, total: quiz.total } : null,
  };
}

function homeworkMap(raw) {
  const out = {};
  for (const [key, item] of Object.entries(isObj(raw) ? raw : {})) {
    const [level, n] = key.split(':');
    if (!LEVELS.includes(level) || !validSession(Number(n)) || !isObj(item)) continue;
    out[key] = {
      assigned: date(item.assigned),
      due: date(item.due),
      done: date(item.done),
      answer: text(item.answer, 3000),
      checks: [0, 1, 2].map((i) => item.checks?.[i] === true),
    };
  }
  return out;
}

function linkRow(r) {
  if (!isObj(r)) return null;
  const url = safeUrl(r.url);
  if (!url) return null;
  return { id: text(r.id, 40) || url, title: text(r.title, 120) || new URL(url).hostname, url };
}

function placementRow(raw) {
  if (!isObj(raw) || !date(raw.date) || !LEVELS.includes(raw.level)) return null;
  const skills = Object.fromEntries(SKILLS.map((s) => {
    const [right, total] = list(raw.skills?.[s]);
    const ok = Number.isInteger(total) && total >= 0 && total <= 18 && Number.isInteger(right) && right >= 0 && right <= total;
    return [s, ok ? [right, total] : [0, 0]];
  }));
  return { date: raw.date, level: raw.level, set: raw.set === 1 ? 1 : 0, skills };
}

export function sanitize(raw, today = dateKey()) {
  const base = defaultState(today);
  if (!isObj(raw)) return base;
  const weekdays = [...new Set(list(raw.weekdays).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  const goalHistory = list(raw.goalHistory)
    .filter((h) => isObj(h) && date(h.from) && Number.isInteger(h.goal) && h.goal >= 1 && h.goal <= 7)
    .map((h) => ({ from: h.from, goal: h.goal }))
    .sort((a, b) => a.from.localeCompare(b.from));
  const d = raw.draft;
  const draft = isObj(d) && LEVELS.includes(d.level) && validSession(d.session) && date(d.date)
    ? {
        level: d.level,
        session: d.session,
        date: d.date,
        checks: Object.fromEntries(PHASES.map((k) => [k, d.checks?.[k] === true])),
        answers: answerMap(d.answers),
      }
    : null;
  const log = list(raw.log).map(logRow).filter(Boolean);

  return {
    v: VERSION,
    setup: raw.setup === true,
    since: date(raw.since) ?? log.map((e) => e.date).sort()[0] ?? today,
    level: LEVELS.includes(raw.level) ? raw.level : base.level,
    hardest: SKILLS.concat('speaking', 'writing').includes(raw.hardest) ? raw.hardest : null,
    help: raw.help === true,
    theme: THEMES.includes(raw.theme) ? raw.theme : base.theme,
    lang: LANGS.includes(raw.lang) ? raw.lang : base.lang,
    weekdays: weekdays.length ? weekdays : base.weekdays,
    minutes: MINUTES.includes(raw.minutes) ? raw.minutes : base.minutes,
    goalHistory: goalHistory.length ? goalHistory : base.goalHistory,
    log,
    homework: homeworkMap(raw.homework),
    customLinks: list(raw.customLinks).map(linkRow).filter(Boolean),
    review: reviewList(raw.review),
    placement: placementRow(raw.placement),
    draft,
  };
}

export function load(storage, today = dateKey()) {
  let stored = null;
  try {
    stored = storage.getItem(KEY);
    if (stored === null) return { state: defaultState(today), recovered: false };
    const raw = JSON.parse(stored);
    if (!isObj(raw) || raw.v !== VERSION) throw new Error('unknown format');
    return { state: sanitize(raw, today), recovered: false };
  } catch {
    try {
      if (stored !== null) storage.setItem(BACKUP_KEY, stored);
    } catch { /* storage blocked: nothing more we can do */ }
    return { state: defaultState(today), recovered: stored !== null };
  }
}

export function save(storage, state) {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const exportJSON = (state) => JSON.stringify({ app: 'lancar', data: state }, null, 2);

export function importJSON(json, today = dateKey()) {
  let file;
  try {
    file = JSON.parse(json);
  } catch {
    throw new Error(msg('That file is not a LANCAR backup.'));
  }
  if (file?.app !== 'lancar' || !isObj(file.data)) throw new Error(msg('That file is not a LANCAR backup.'));
  if (file.data.v > VERSION) throw new Error(msg('That backup was made by a newer version of LANCAR. Reload the app, then import again.'));
  return sanitize(file.data, today);
}
