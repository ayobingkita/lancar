// Checks every lesson video through YouTube's oEmbed endpoint and every library site. Run: node tools/check-links.mjs
import { VIDEOS } from '../js/data/videos.js';
import { SOURCES } from '../js/data/library.js';

const jobs = [
  ...Object.entries(VIDEOS).flatMap(([level, list]) => list.map(([id, channel], i) => ({ kind: 'video', label: `${level} ${i + 1}`, id, channel }))),
  ...SOURCES.map(([title, url]) => ({ kind: 'site', label: title, url })),
];

async function check(job) {
  const url = job.kind === 'video'
    ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${job.id}`)}`
    : job.url;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 link-check' } });
      if (job.kind === 'site') return { ...job, ok: res.ok, status: res.status };
      if (!res.ok) return { ...job, ok: false, status: res.status };
      const data = await res.json();
      return { ...job, ok: true, status: 200, author: data.author_name };
    } catch (error) {
      if (attempt === 2) return { ...job, ok: false, status: error.message };
    }
  }
}

const results = [];
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < jobs.length) {
    const i = next++;
    results[i] = await check(jobs[i]);
  }
}));

for (const r of results) {
  const moved = r.ok && r.kind === 'video' && r.author !== r.channel;
  if (!r.ok || moved) console.log(`${r.ok ? 'NOTE' : 'FAIL'} ${r.label} ${r.status}${moved ? ` channel is now ${r.author}` : ''}`);
}
console.log(`${results.filter((r) => r.ok).length}/${results.length} reachable`);
process.exitCode = results.some((r) => !r.ok) ? 1 : 0;
