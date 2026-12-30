// Interface language. The English text is the key, so English needs no lookup.
// In "mix" mode, [bracketed] Indonesian words turn English as sessions are finished.
import { ID, WORDS } from './data/id.js';

export const LANGS = ['en', 'id', 'mix'];
export const FULL_AT = 24;

let lang = 'en';
let sessions = 0;

export function setLang(next, finished = 0) {
  lang = LANGS.includes(next) ? next : 'en';
  sessions = finished;
}
export const getLang = () => lang;

/** Marks a text for translation where it is defined, not where it is drawn. */
export const msg = (text) => text;

export const unlockedCount = (finished) => Math.floor((WORDS.length * Math.min(finished, FULL_AT)) / FULL_AT);
export const unlockedWords = (finished = sessions) => WORDS.slice(0, unlockedCount(finished));
export const sessionsDone = (log) => new Set(log.map((e) => `${e.level}:${e.session}`)).size;

// A switched piece of text travels as one string: \u0001 shown \u0002 Indonesian \u0003.
const MARK = /\u0001([^\u0002]*)\u0002([^\u0003]*)\u0003/;
export const splitMarks = (text) => text.split(new RegExp(MARK, 'g'));
export const plain = (text) => String(text).replace(new RegExp(MARK, 'g'), '$1');
const mark = (shown, was) => `\u0001${shown}\u0002${was}\u0003`;

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (all, name) => (vars && name in vars ? String(vars[name]) : all));
const matchCase = (word, like) => (like[0] === like[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word);
const capitalise = (text) => text.replace(/^(\u0001?)(\p{Ll})/u, (all, lead, letter) => lead + letter.toUpperCase());

export function t(english, vars) {
  const template = lang === 'en' ? null : ID[english];
  if (!template) return fill(english, vars);

  const index = new Map(unlockedWords(lang === 'mix' ? sessions : 0).map(([id, en]) => [id.toLowerCase(), en]));
  const tokens = template.match(/\[[^\]]+\]/g) ?? [];
  // A line with no switchable word waits for the end.
  const done = lang === 'mix' && (sessions >= FULL_AT || (tokens.length > 0 && tokens.every((x) => index.has(x.slice(1, -1).toLowerCase()))));

  if (done) {
    const out = fill(english, vars);
    // At the end of the journey the screen is simply English, with nothing underlined.
    if (sessions >= FULL_AT || out.includes('\u0001')) return out;
    return mark(out, plain(fill(template.replace(/[[\]]/g, ''), vars)));
  }

  const mixed = template.replace(/\[([^\]]+)\]/g, (all, word) => {
    const en = index.get(word.toLowerCase());
    return en ? mark(matchCase(en, word), word) : word;
  });
  // Only a line that opens with a switchable word gets a capital; '{n} [menit]' must not.
  return template.startsWith('[') ? capitalise(fill(mixed, vars)) : fill(mixed, vars);
}
