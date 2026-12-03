'use strict';
// IPC de la overlay (src/overlay/preload.js).
const { ipcMain } = require('electron'),
  fs = require('fs'),
  { POS, WHO, TSID, str } = require('./paths'),
  { state, fromOverlay } = require('./state'),
  { vista, setVista, setVis } = require('./presence'),
  { openResults } = require('./results-window'),
  approvals = require('./approvals'),
  engine = require('./engine'),
  voice = require('./voice');

function leerPos() {
  try {
    const p = JSON.parse(fs.readFileSync(POS, 'utf8'));
    const o = {};
    for (const n of WHO) {
      const v = p[n];
      if (v && isFinite(v.x) && isFinite(v.y)) o[n] = { x: +v.x, y: +v.y };
    }
    return o;
  } catch {
    return {};
  }
}

function guardarPos(p) {
  if (!p || typeof p !== 'object') return;
  const o = {};
  for (const n of WHO) {
    const v = p[n];
    if (v && isFinite(v.x) && isFinite(v.y)) o[n] = { x: Math.round(v.x), y: Math.round(v.y) };
  }
  try {
    fs.writeFileSync(POS, JSON.stringify(o));
  } catch {}
}

function nuevaTarea(d) {
  const text = str(d && d.text, 2000)
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .trim();
  if (!text) return;
  engine.launchTask(text, d.pantalla === true, TSID.test(d.sigue) ? d.sigue : null);
}

function registrarIpcOverlay() {
  const win = () => state.win;
  ipcMain.on('open-results', () => openResults());
  ipcMain.on('mouse', (_e, on) => win().setIgnoreMouseEvents(!on, { forward: true }));
  ipcMain.on('focus', (_e, on) => {
    win().setFocusable(!!on);
    if (on) {
      win().setIgnoreMouseEvents(false);
      win().focus();
    }
  });
  ipcMain.handle('vista-get', () => vista());
  ipcMain.on('acomodo-libre', () => {
    if (vista().acomodo !== 'libre') setVista('acomodo', 'libre');
  });
  ipcMain.handle('pos-get', leerPos);
  ipcMain.on('pos-save', (_e, p) => guardarPos(p));
  ipcMain.on('hide', () => setVis(false));
  ipcMain.on('answer', (_e, d) => d && approvals.answerOk(d.id, d.ok));
  ipcMain.on('answer-text', (e, d) => fromOverlay(e) && d && approvals.answerText(d.id, d.texto));
  ipcMain.on('task', (_e, d) => nuevaTarea(d));
  ipcMain.handle('voz', (e, data) =>
    fromOverlay(e) ? voice.transcribir(data) : { ok: false, error: 'No permitido' },
  );
}

module.exports = { registrarIpcOverlay };
