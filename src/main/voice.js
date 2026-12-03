'use strict';
// Dictado: la overlay graba el micrófono, lo convierte a WAV 16 kHz mono y el motor lo transcribe con `bichos voz`.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { VOZ } = require('./paths'),
  engine = require('./engine');

const MAX_BYTES = 20 * 1024 * 1024;

async function transcribir(data) {
  const bytes = ArrayBuffer.isView(data)
    ? Buffer.from(data.buffer, data.byteOffset, data.byteLength)
    : data instanceof ArrayBuffer
      ? Buffer.from(data)
      : null;
  if (!bytes || !bytes.length) return { ok: false, error: 'No llegó audio.' };
  if (bytes.length > MAX_BYTES) return { ok: false, error: 'La grabación es demasiado larga.' };
  if (
    bytes.length < 44 ||
    bytes.toString('ascii', 0, 4) !== 'RIFF' ||
    bytes.toString('ascii', 8, 12) !== 'WAVE'
  )
    return { ok: false, error: 'El audio no es un WAV válido.' };
  fs.mkdirSync(VOZ, { recursive: true });
  const name = crypto.randomBytes(8).toString('hex') + '.wav',
    file = path.join(VOZ, name);
  fs.writeFileSync(file, bytes);
  const r = await engine.run(['voz', name], 120000);
  fs.rmSync(file, { force: true }); // el motor lo borra al transcribir; esto cubre los fallos
  const texto = r.out.trim().split('\n').pop().trim(); // la transcripción es la última línea
  if (!r.ok) return { ok: false, error: (r.err || r.out).trim().split('\n').pop() || 'No pude transcribir.' };
  return texto
    ? { ok: true, texto: texto.slice(0, 4000) }
    : { ok: false, error: 'No entendí nada en la grabación.' };
}

module.exports = { transcribir };
