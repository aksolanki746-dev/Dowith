import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcBuf = Buffer.alloc(4);
  const toHash = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(toHash), 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function generatePNG(size, isMaskable = false) {
  const width = size;
  const height = size;

  const rawData = Buffer.alloc((width * 4 + 1) * height);
  const cx = width / 2;
  const cy = height / 2;
  const radius = isMaskable ? width * 0.48 : width * 0.44;

  let pos = 0;
  for (let y = 0; y < height; y++) {
    rawData[pos++] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Background gradient: Indigo to Purple
      // Primary: #4f46e5 (79, 70, 229) -> #7c3aed (124, 58, 237)
      const t = (x + y) / (width + height);
      let r = Math.round(79 + (124 - 79) * t);
      let g = Math.round(70 + (58 - 70) * t);
      let b = Math.round(229 + (237 - 229) * t);
      let a = 255;

      if (!isMaskable) {
        // Squircle / rounded rect for app icon
        const cornerRadius = size * 0.22;
        const qx = Math.max(0, Math.abs(x - cx) - (cx - cornerRadius));
        const qy = Math.max(0, Math.abs(y - cy) - (cy - cornerRadius));
        const qDist = Math.sqrt(qx * qx + qy * qy);
        if (qDist > cornerRadius) {
          a = 0;
        } else if (qDist > cornerRadius - 1.5) {
          a = Math.round(255 * (cornerRadius - qDist) / 1.5);
        }
      }

      // Draw stylized "D" & Shopping Cart shape in white/gold
      // Normalized coords [-1, 1]
      const nx = (x - cx) / (size * 0.35);
      const ny = (y - cy) / (size * 0.35);

      // Cart basket: inverted trapezoid with handle
      const inBasket = (ny >= -0.15 && ny <= 0.45 && nx >= -0.55 && nx <= 0.55 && Math.abs(nx) <= (0.35 + (ny + 0.15) * 0.3));
      const inBasketRim = (Math.abs(ny - (-0.15)) <= 0.05 && Math.abs(nx) <= 0.62);
      const inHandle = (nx >= -0.65 && nx <= -0.52 && ny >= -0.45 && ny <= 0.2);
      const inWheel1 = (Math.hypot(nx - (-0.28), ny - 0.65) <= 0.14);
      const inWheel2 = (Math.hypot(nx - 0.28, ny - 0.65) <= 0.14);
      const inSyncArrow = (Math.hypot(nx - 0.2, ny - (-0.45)) <= 0.22 && Math.hypot(nx - 0.2, ny - (-0.45)) >= 0.12 && (nx > 0.05 || ny < -0.45));

      if (a > 0) {
        if (inWheel1 || inWheel2) {
          // Dark accent wheels
          r = 30; g = 27; b = 75;
        } else if (inBasket || inBasketRim || inHandle || inSyncArrow) {
          // Bright white graphic
          r = 255; g = 255; b = 255;
        }
      }

      rawData[pos++] = r;
      rawData[pos++] = g;
      rawData[pos++] = b;
      rawData[pos++] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData, { level: 9 });

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // Deflate
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // No interlace

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), generatePNG(192, false));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), generatePNG(180, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), generatePNG(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), generatePNG(512, true));
console.log('PWA PNG Icons generated successfully in public/');
