// Gera os ícones PNG do PWA (192x192 e 512x512) sem dependências externas.
// Uso: node scripts/generate-icons.mjs
import { deflateSync, crc32 } from "node:zlib";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
);

function crc32Buffer(buffer) {
  return crc32(buffer) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32Buffer(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function roundedBoxSdf(px, py, x, y, w, h, r) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const qx = Math.abs(px - cx) - (w / 2 - r);
  const qy = Math.abs(py - cy) - (h / 2 - r);
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.sqrt(ax * ax + ay * ay) + Math.min(Math.max(qx, qy), 0) - r;
}

function inside(sdf) {
  return sdf <= 0;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function gradientColor(t) {
  const stops = [
    [0, [255, 217, 138]],
    [0.45, [255, 200, 87]],
    [1, [255, 77, 141]],
  ];
  const clamped = Math.min(Math.max(t, 0), 1);
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      const local = (clamped - t0) / (t1 - t0);
      return [
        Math.round(lerp(c0[0], c1[0], local)),
        Math.round(lerp(c0[1], c1[1], local)),
        Math.round(lerp(c0[2], c1[2], local)),
      ];
    }
  }
  return stops[stops.length - 1][1];
}

// Coordenadas das barras do equalizador no viewBox 512x512 (mesmas do icon.svg)
const bars = [
  [150, 252, 34, 90],
  [204, 192, 34, 150],
  [258, 142, 34, 200],
  [312, 212, 34, 130],
];

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const inset = 36 * scale;
  const innerRadius = 96 * scale;
  const outerRadius = 112 * scale;
  const dark = [12, 12, 22];

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = px + 0.5;
      const y = py + 0.5;
      const index = (py * size + px) * 4;

      if (!inside(roundedBoxSdf(x, y, 0, 0, size, size, outerRadius))) {
        rgba[index + 3] = 0;
        continue;
      }

      let color = dark;
      const innerSdf = roundedBoxSdf(
        x,
        y,
        inset,
        inset,
        size - inset * 2,
        size - inset * 2,
        innerRadius,
      );
      if (inside(innerSdf)) {
        color = gradientColor((x + y) / (2 * size));
        for (const [bx, by, bw, bh] of bars) {
          const barSdf = roundedBoxSdf(
            x,
            y,
            bx * scale,
            by * scale,
            bw * scale,
            bh * scale,
            (bw / 2) * scale,
          );
          if (inside(barSdf)) {
            color = dark;
            break;
          }
        }
      }

      rgba[index] = color[0];
      rgba[index + 1] = color[1];
      rgba[index + 2] = color[2];
      rgba[index + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

for (const size of [192, 512]) {
  const file = path.join(publicDir, `icon-${size}.png`);
  writeFileSync(file, renderIcon(size));
  console.log(`Gerado: ${file}`);
}
