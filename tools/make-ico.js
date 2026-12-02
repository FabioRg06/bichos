// Genera icon.ico con entradas BMP clásicas (32 bpp + máscara) desde icon.png. Uso: electron tools/make-ico.js
const { app, nativeImage } = require('electron'),
  fs = require('fs'),
  path = require('path');
app.whenReady().then(() => {
  const dir = path.join(__dirname, '..'),
    src = nativeImage.createFromPath(path.join(dir, 'icon.png'));
  const sizes = [16, 24, 32, 48, 64, 256],
    imgs = sizes.map((s) => {
      const bgra = src.resize({ width: s, height: s, quality: 'best' }).toBitmap(),
        row = s * 4,
        mask = Math.ceil(s / 32) * 4 * s;
      const hdr = Buffer.alloc(40);
      hdr.writeUInt32LE(40, 0);
      hdr.writeInt32LE(s, 4);
      hdr.writeInt32LE(s * 2, 8);
      hdr.writeUInt16LE(1, 12);
      hdr.writeUInt16LE(32, 14);
      hdr.writeUInt32LE(row * s + mask, 20);
      const px = Buffer.alloc(row * s);
      for (let y = 0; y < s; y++) bgra.copy(px, (s - 1 - y) * row, y * row, (y + 1) * row); // BMP va de abajo hacia arriba
      return Buffer.concat([hdr, px, Buffer.alloc(mask)]);
    });
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let off = head.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    head[e] = s >= 256 ? 0 : s;
    head[e + 1] = s >= 256 ? 0 : s;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(imgs[i].length, e + 8);
    head.writeUInt32LE(off, e + 12);
    off += imgs[i].length;
  });
  fs.writeFileSync(path.join(dir, 'icon.ico'), Buffer.concat([head, ...imgs]));
  app.quit();
});
