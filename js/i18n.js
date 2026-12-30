// The interface is Indonesian. The English text in the code is the key into the dictionary.
import { ID } from './data/id.js';

/** Marks a text for translation where it is defined, not where it is drawn. */
export const msg = (text) => text;

export const t = (english, vars) =>
  (ID[english] ?? english).replace(/\{(\w+)\}/g, (all, name) => (vars && name in vars ? String(vars[name]) : all));
