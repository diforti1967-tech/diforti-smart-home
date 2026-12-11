#!/usr/bin/env node
/* Genera le icone PNG (192 / 512 / apple-touch 180) senza dipendenze, con zlib */
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
function png(size, pixelFn) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  let p = 0;
  for (let y = 0; y < size; y++) {
    raw[p++] = 0;
    for (let x = 0; x < size; x++) {
      const c = pixelFn(x / size, y / size);
      raw[p++] = c[0]; raw[p++] = c[1]; raw[p++] = c[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))
  ]);
}
// disegno: casa stilizzata + cerchio, colori Diforti
function logo(x, y) {
  // sfondo radiale scuro
  const dx = x - 0.5, dy = y - 0.38, r = Math.sqrt(dx * dx + dy * dy);
  const t = Math.min(1, r / 0.72);
  let R = Math.round(13 * (1 - t) + 4 * t);
  let G = Math.round(32 * (1 - t) + 8 * t);
  let B = Math.round(54 * (1 - t) + 15 * t);
  // gradiente accento per le linee
  const g = Math.min(1, (x + y) / 2);
  const aR = Math.round(46 * (1 - g) + 138 * g);
  const aG = Math.round(230 * (1 - g) + 123 * g);
  const aB = Math.round(214 * (1 - g) + 255 * g);
  const inRect = (x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const nearLine = (d, w) => Math.abs(d) < w;
  // tetto: triangolo
  const roofTop = 0.18, roofBottom = 0.40;
  if (y > roofTop && y < roofBottom) {
    const spread = (y - roofTop) / (roofBottom - roofTop) * 0.30;
    const cx = 0.5;
    const left = cx - spread, right = cx + spread;
    // bordi del tetto
    if (nearLine(x - left, 0.016) || nearLine(x - right, 0.016)) { R = aR; G = aG; B = aB; }
    // corpo
    else if (inRect(left + 0.012, roofBottom - 0.02, right - 0.012, 0.79)) { /* corpo riempito dopo */ }
  }
  // corpo casa
  if (inRect(0.26, 0.40, 0.74, 0.79)) {
    if (nearLine(x - 0.26, 0.015) || nearLine(x - 0.74, 0.015) || nearLine(y - 0.79, 0.015)) { R = aR; G = aG; B = aB; }
  }
  // porta
  if (inRect(0.43, 0.60, 0.57, 0.79)) {
    if (nearLine(x - 0.43, 0.013) || nearLine(x - 0.57, 0.013) || nearLine(y - 0.60, 0.013)) { R = aR; G = aG; B = aB; }
  }
  // cerchio centrale (sensore)
  const cdx = x - 0.5, cdy = y - 0.49, cd = Math.sqrt(cdx * cdx + cdy * cdy);
  if (nearLine(cd - 0.055, 0.013)) { R = aR; G = aG; B = aB; }
  if (cd < 0.019) { R = 46; G = 230; B = 214; }
  return [R, G, B];
}
const out = path.join(__dirname, '..', 'app', 'assets', 'img');
[192, 512, 180].forEach(s => {
  const name = s === 180 ? 'apple-touch-icon.png' : 'icon-' + s + '.png';
  fs.writeFileSync(path.join(out, name), png(s, logo));
  console.log('creata', name);
});
