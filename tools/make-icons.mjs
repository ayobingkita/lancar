// Draws the app icons (a short line with three stops) as PNGs, with no dependencies. Run: node tools/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const BLUE = [11, 87, 196];
const WHITE = [255, 255, 255];

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

// Shapes on a 0..1 square, as signed distances (negative is inside).
const disc = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
const track = (x, y) => {
  const t = Math.max(0.27, Math.min(0.73, (x + 1 - y) / 2));
  return Math.hypot(x - t, y - (1 - t)) - 0.055;
};
const stops = [[0.27, 0.73], [0.5, 0.5]];

function png(size) {
  const mix = (a, b, distance) => {
    const t = Math.max(0, Math.min(1, 0.5 - distance * size));
    return a.map((v, i) => Math.round(v + (b[i] - v) * t));
  };
  const rows = [];
  for (let py = 0; py < size; py += 1) {
    const row = Buffer.alloc(1 + size * 3);
    for (let px = 0; px < size; px += 1) {
      const x = (px + 0.5) / size;
      const y = (py + 0.5) / size;
      let color = mix(BLUE, WHITE, Math.min(track(x, y), disc(x, y, 0.73, 0.27, 0.15), ...stops.map(([cx, cy]) => disc(x, y, cx, cy, 0.12))));
      color = mix(color, BLUE, Math.min(...stops.map(([cx, cy]) => disc(x, y, cx, cy, 0.06))));
      row.set(color, 1 + px * 3);
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
  writeFileSync(new URL(`../icons/${name}.png`, import.meta.url), png(size));
  console.log(`icons/${name}.png`);
}
