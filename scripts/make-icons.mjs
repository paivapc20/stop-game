// Genera los iconos PNG de la PWA (octógono rojo con una "S" manuscrita) sin dependencias.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const PAPER = [246, 239, 224];
const RED = [214, 69, 44];
const WHITE = [255, 250, 240];

const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePng(w, h, rgba) {
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const S_PATH = [
  [[0.14, -0.15], [0.15, -0.3], [-0.2, -0.31], [-0.16, -0.09]],
  [[-0.16, -0.09], [-0.13, 0.05], [0.17, 0.02], [0.16, 0.12]],
  [[0.16, 0.12], [0.15, 0.3], [-0.19, 0.31], [-0.15, 0.15]],
];
function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}

function render(size, R, sScale) {
  const SS = 3;
  const W = size * SS;
  const hi = new Uint8Array(W * W); // 0 papel, 1 rojo, 2 borde blanco, 3 S blanca
  const c = W / 2;
  const ap = R * W * Math.cos(Math.PI / 8);
  const border = 0.03 * W;
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - c, dy = y + 0.5 - c;
      const d = Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) / Math.SQRT2);
      hi[y * W + x] = d <= ap ? (d > ap - border ? 2 : 1) : 0;
    }
  }
  const r = 0.05 * W;
  const pts = [];
  for (const seg of S_PATH) for (let i = 0; i <= 140; i++) pts.push(bez(...seg, i / 140).map((v) => v * sScale * W + c));
  for (const [px, py] of pts) {
    const x0 = Math.max(0, Math.floor(px - r)), x1 = Math.min(W - 1, Math.ceil(px + r));
    const y0 = Math.max(0, Math.floor(py - r)), y1 = Math.min(W - 1, Math.ceil(py + r));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const ddx = x + 0.5 - px, ddy = y + 0.5 - py;
        if (ddx * ddx + ddy * ddy <= r * r) hi[y * W + x] = 3;
      }
    }
  }
  const palette = [PAPER, RED, WHITE, WHITE];
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const p = palette[hi[(y * SS + sy) * W + (x * SS + sx)]];
          acc[0] += p[0]; acc[1] += p[1]; acc[2] += p[2];
        }
      }
      const o = (y * size + x) * 4;
      out[o] = Math.round(acc[0] / 9);
      out[o + 1] = Math.round(acc[1] / 9);
      out[o + 2] = Math.round(acc[2] / 9);
      out[o + 3] = 255;
    }
  }
  return encodePng(size, size, out);
}

const files = {
  "icon-192.png": render(192, 0.42, 0.9),
  "icon-512.png": render(512, 0.42, 0.9),
  "icon-maskable-512.png": render(512, 0.36, 0.8),
};
for (const [name, buf] of Object.entries(files)) {
  const a = path.join("src/assets", name);
  const b = path.join("public/icons", name);
  fs.mkdirSync(path.dirname(a), { recursive: true });
  fs.mkdirSync(path.dirname(b), { recursive: true });
  fs.writeFileSync(a, buf);
  fs.writeFileSync(b, buf);
  console.log(name, buf.length, "bytes");
}
fs.copyFileSync("src/assets/icon.svg", "public/icons/icon.svg");
const manifest = {
  name: "¡Stop! · El juego de la letra",
  short_name: "¡Stop!",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: "#f6efe0",
  theme_color: "#f6efe0",
  lang: "es",
  icons: [
    { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};
fs.writeFileSync("public/manifest.webmanifest", JSON.stringify(manifest, null, 2));
console.log("manifest + icons listos");
