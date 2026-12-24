// Loads one level at a time, so a phone only downloads the course it is using up front.
import { VIDEOS } from './data/videos.js';

export const LEVEL_NAMES = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
export const FOCUS = { speaking: 'Speaking', listening: 'Listening', grammar: 'Grammar', vocabulary: 'Words', writing: 'Writing' };

const loaded = {};

export async function loadLevel(level) {
  if (loaded[level]) return loaded[level];
  const { default: rows, units } = await import(`./data/${level}.js`);
  const sessions = rows.map((row, i) => {
    const [id, channel, minutes, title] = VIDEOS[level][i];
    return { ...row, n: i + 1, level, unit: Math.floor(i / 4), checkpoint: (i + 1) % 4 === 0, video: { id, channel, minutes, title } };
  });
  loaded[level] = { sessions, units };
  return loaded[level];
}

export const getCourse = (level) => loaded[level];
export const getSession = (level, n) => loaded[level]?.sessions[n - 1] ?? null;
