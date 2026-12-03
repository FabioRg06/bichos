'use strict';
// IPC de la ventana de resultados (src/results/preload.js).
const { ipcMain, shell } = require('electron'),
  { TSID, str } = require('./paths'),
  { fromResults } = require('./state'),
  config = require('./config'),
  engine = require('./engine'),
  history = require('./history'),
  { wsPath } = require('./pc'),
  team = require('./stores/team-store'),
  integ = require('./stores/integraciones-store'),
  prov = require('./stores/proveedores-store');

const NO = { ok: false, error: 'No permitido' };
// Solo responde si el pedido viene de la ventana de resultados.
const soloResultados = (canal, fn) => ipcMain.handle(canal, (e, ...a) => (fromResults(e) ? fn(...a) : NO));
const limpio = (v, n) =>
  str(v, n)
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .trim();
const ultimas = (s, n) => s.trim().split('\n').slice(-n).join('\n');

async function probarProveedor() {
  const r = await engine.run(['proveedor', 'probar'], 120000),
    out = r.out + r.err;
  return r.ok ? { ok: true, texto: str(out, 400) } : { ok: false, error: str(out, 600) || 'Falló.' };
}

async function deshacer(ts) {
  if (!TSID.test(ts)) return { ok: false, error: 'Tarea no válida' };
  const r = await engine.run(['deshacer', ts], 60000);
  return { ok: r.ok, texto: ultimas(r.out || r.err, 20) };
}

async function evalsRuta() {
  const r = await engine.run(['evals', 'ruta'], 180000);
  return { ok: r.ok, texto: ultimas(r.out + (r.ok ? '' : '\n' + r.err), 12) };
}

const agendaLista = () =>
  engine.agenda().map((i) => ({
    id: str(String(i.id ?? ''), 20),
    cuando: str(i.cuando, 60),
    texto: str(i.texto, 300),
    ultimo: str(i.ultimo, 30),
    activa: i.activa === true,
  }));

async function agendaAgregar(d) {
  const cuando = limpio(d && d.cuando, 40),
    pedido = limpio(d && d.pedido, 2000);
  if (!/^[\p{L}\d :-]{3,40}$/u.test(cuando))
    return { ok: false, error: 'Escribe cuándo, p. ej. «diario 08:00».' };
  if (!pedido) return { ok: false, error: 'Escribe el pedido.' };
  const antes = agendaLista().length,
    r = await engine.run(['agenda', cuando, pedido], 60000),
    items = agendaLista();
  if (items.length > antes) return { ok: true, items };
  return { ok: false, error: ultimas(r.out || r.err, 3) || 'No se pudo agendar.', items };
}

async function agendaQuitar(id) {
  if (typeof id !== 'string' || !/^\d{1,15}$/.test(id)) return { ok: false, error: 'Id no válido' };
  const r = await engine.run(['agenda', 'quitar', id], 60000);
  return { ok: r.ok, error: r.ok ? '' : ultimas(r.err || r.out, 3), items: agendaLista() };
}

function registrarIpcResults() {
  soloResultados('team-load', () => team.load());
  soloResultados('team-original', () => team.loadOriginal());
  soloResultados('team-save', (d) => team.save(d));
  soloResultados('integ-load', () => integ.load());
  soloResultados('integ-save', (d) => integ.save(d));
  soloResultados('integ-remove', (id) => integ.remove(id));
  soloResultados('prov-load', () => prov.load());
  soloResultados('prov-save', (d) => prov.save(d));
  soloResultados('prov-probar', probarProveedor);
  soloResultados('opciones-get', () => ({ ok: true, ...config.opciones() }));
  soloResultados('opcion-set', (k, v) => config.setOpcion(k, v));
  soloResultados('evals-ruta', evalsRuta);
  soloResultados('agenda-list', () => ({ ok: true, items: agendaLista() }));
  soloResultados('agenda-add', agendaAgregar);
  soloResultados('agenda-remove', agendaQuitar);
  soloResultados('deshacer', deshacer);
  ipcMain.handle('hist-list', () => history.readHist());
  ipcMain.handle('hist-stamp', () => history.histStamp());
  ipcMain.handle('open-file', async (_e, p) => {
    try {
      const w = wsPath(p);
      if (!w) return 'Ruta no permitida';
      return await shell.openPath(w);
    } catch (e) {
      return String(e.message || e);
    }
  });
  ipcMain.handle('show-file', (_e, p) => {
    const w = wsPath(p);
    if (w) shell.showItemInFolder(w);
  });
  ipcMain.handle('open-url', (_e, u) => {
    if (typeof u === 'string' && /^https?:\/\//i.test(u)) shell.openExternal(u);
  });
  ipcMain.on('seguir', (e, ts) => {
    if (fromResults(e)) history.seguirTarea(str(ts, 20));
  });
}

module.exports = { registrarIpcResults };
