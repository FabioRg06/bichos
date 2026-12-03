'use strict';
// Registros de tareas (%APPDATA%\bichos\historial\<ts>.json) y vigilancia de tareas colgadas.
const fs = require('fs'),
  path = require('path'),
  { HIST, WHO, TSID, str } = require('./paths'),
  { send } = require('./state'),
  { setVis } = require('./presence');

const FILE = /^\d{8}-\d{6}\.json$/;
const listFiles = () =>
  fs
    .readdirSync(HIST)
    .filter((f) => FILE.test(f))
    .sort();

function readRecord(ts) {
  try {
    return JSON.parse(fs.readFileSync(path.join(HIST, ts + '.json'), 'utf8'));
  } catch {
    return null;
  }
}

function readHist() {
  const out = [];
  try {
    for (const f of listFiles().reverse().slice(0, 150)) {
      try {
        out.push(JSON.parse(fs.readFileSync(path.join(HIST, f), 'utf8')));
      } catch {}
    }
  } catch {}
  return out;
}

function histStamp() {
  try {
    return fs.readdirSync(HIST).reduce((a, f) => {
      try {
        return Math.max(a, fs.statSync(path.join(HIST, f)).mtimeMs);
      } catch {
        return a;
      }
    }, 0);
  } catch {
    return 0;
  }
}

// Una tarea "en curso" sin latido por más de 90 s murió sin cerrar: se marca interrumpida y se descongela a los bichos.
function vigilarTareas() {
  let files = [];
  try {
    files = listFiles().slice(-5);
  } catch {
    return;
  }
  for (const f of files) {
    const p = path.join(HIST, f);
    let r;
    try {
      r = JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
      continue;
    }
    if (r.estado !== 'en curso') continue;
    const ultimo = Number(r.latido || r.inicio || 0) * 1000;
    if (Date.now() - ultimo < 90000) continue;
    r.estado = 'error';
    r.fin = Date.now() / 1000;
    r.duracion_s = Math.round(r.fin - r.inicio);
    r.resumen = r.resumen || 'La tarea se interrumpió sin terminar (el proceso dejó de responder).';
    (r.eventos = r.eventos || []).push({ t: r.duracion_s, who: 'Capi', txt: 'Se interrumpió sin terminar' });
    try {
      fs.writeFileSync(p + '.tmp', JSON.stringify(r));
      fs.renameSync(p + '.tmp', p);
    } catch {
      continue;
    }
    for (const w of WHO) {
      send({ cmd: 'status', who: w, busy: false });
      send({ who: w, state: 'normal' });
    }
    send({
      who: 'Capi',
      state: 'error',
      text: 'Una tarea se cortó sin terminar. Revisa Ctrl+Alt+R.',
      ms: 8000,
    });
  }
}

// Abre la caja de tarea de Capi para continuar la conversación de una tarea terminada.
function seguirTarea(ts) {
  if (!TSID.test(ts)) return;
  const r = readRecord(ts);
  if (!r || r.estado === 'en curso') return;
  setVis(true);
  send({ cmd: 'input', sigue: ts, titulo: str(r.texto, 80) });
}

module.exports = { readRecord, readHist, histStamp, vigilarTareas, seguirTarea };
