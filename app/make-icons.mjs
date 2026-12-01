import fs from 'fs';
import zlib from 'zlib';

const BG = [0x16, 0x18, 0x3a], FG = [0xf2, 0xa9, 0x3b];
const inRoundRect = (x, y) => {
  const r = 112, cx = Math.min(Math.max(x, r), 512 - r), cy = Math.min(Math.max(y, r), 512 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};
const segDist = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const sample = (x, y) => {
  if (!inRoundRect(x, y)) return null;
  const d = Math.hypot(x - 256, y - 256);
  const fg = Math.abs(d - 150) <= 14 || d <= 46 || segDist(x, y, 256, 106, 256, 66) <= 14;
  return fg ? FG : BG;
};
const png = n => {
  const S = 3, raw = Buffer.alloc((n * 4 + 1) * n);
  for (let py = 0; py < n; py++) {
    raw[py * (n * 4 + 1)] = 0;
    for (let px = 0; px < n; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const c = sample(((px + (sx + .5) / S) / n) * 512, ((py + (sy + .5) / S) / n) * 512);
        if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
      }
      const o = py * (n * 4 + 1) + 1 + px * 4, t = S * S;
      raw[o] = a ? r / a : 0; raw[o + 1] = a ? g / a : 0; raw[o + 2] = a ? b / a : 0; raw[o + 3] = Math.round(255 * a / t);
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
};
fs.mkdirSync(new URL('./src/icons/', import.meta.url), { recursive: true });
for (const n of [180, 192, 512]) fs.writeFileSync(new URL(`./src/icons/icon-${n}.png`, import.meta.url), png(n));
