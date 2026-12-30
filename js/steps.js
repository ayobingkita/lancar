// The order of a session, one step on screen at a time. Pure logic: no DOM.
import { PHASES } from './schedule.js';

export const STEPS = [...PHASES, 'wrap'];

/** Where a session opens: the first part not done yet, else the wrap-up. */
export const firstOpenStep = (checks) => PHASES.find((p) => !checks[p]) ?? 'wrap';

/** The neighbouring step, staying inside the list. */
export const stepBy = (step, delta) => STEPS[Math.max(0, Math.min(STEPS.length - 1, STEPS.indexOf(step) + delta))];
