// Draws the app icons (a speech bubble with two lines) as PNGs, with no dependencies. Run: node tools/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const GREEN = [31, 107, 76];
const BUTTER = [245, 230, 161];
const INK = [32, 35, 31];

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

// Shapes on a 0..1 square, as signed distances (negative is inside).
const ellipse = (x, y) => (Math.hypot((x - 0.5) / 0.34, (y - 0.45) / 0.27) - 1) * 0.27;
const line = (x, y, x1, x2, atY) => Math.hypot(x - Math.max(x1, Math.min(x2, x)), y - atY) - 0.033;
const tail = (x, y) => {
  const points = [[0.29, 0.62], [0.27, 0.82], [0.49, 0.69]];
  return Math.max(...points.map(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % 3];
    const length = Math.hypot(bx - ax, by - ay);
    return ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / length;
  }));
};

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
      let color = mix(GREEN, BUTTER, Math.min(ellipse(x, y), tail(x, y)));
      color = mix(color, INK, Math.min(line(x, y, 0.34, 0.66, 0.39), line(x, y, 0.34, 0.53, 0.52)));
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
