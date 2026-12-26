// Clean high-contrast paper-tape calculator icon on deep forest green.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(x, y, cx, cy, hw, hh, r) {
  const dx = Math.max(Math.abs(x - cx) - (hw - r), 0);
  const dy = Math.max(Math.abs(y - cy) - (hh - r), 0);
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      const card = inRoundedRect(u, v, 0.5, 0.5, 0.31, 0.35, 0.08);
      const tapeLine1 = u > 0.28 && u < 0.72 && v > 0.24 && v < 0.285;
      const tapeLine2 = u > 0.36 && u < 0.72 && v > 0.33 && v < 0.375;
      const plusV = Math.abs(u - 0.37) < 0.035 && v > 0.50 && v < 0.72;
      const plusH = Math.abs(v - 0.61) < 0.035 && u > 0.26 && u < 0.48;
      const eqTop = u > 0.54 && u < 0.74 && Math.abs(v - 0.555) < 0.032;
      const eqBot = u > 0.54 && u < 0.74 && Math.abs(v - 0.665) < 0.032;
      let color = 0x22543d;
      if (card) {
        if (plusV || plusH || eqTop || eqBot) color = 0x22543d;
        else if (tapeLine1 || tapeLine2) color = 0x9b6b2f;
        else color = 0xf6f4ee;
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
