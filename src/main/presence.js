'use strict';
// Presencia en pantalla (la aplica src/overlay/vista.js): visibilidad global, ocultos individuales,
// aparición siempre|tarea y acomodo fila|libre.
const { globalShortcut, Notification } = require('electron'),
  fs = require('fs'),
  { POS, WHO } = require('./paths'),
  { state, send } = require('./state'),
  { cfg, setCfg, changed } = require('./config');

function vista() {
  const c = cfg();
  return {
    ocultos: Array.isArray(c.ocultos) ? c.ocultos.filter((n) => WHO.includes(n)) : [],
    aparicion: c.aparicion === 'tarea' ? 'tarea' : 'siempre',
    acomodo: c.acomodo === 'libre' ? 'libre' : 'fila',
  };
}
function pushVista() {
  changed();
  send({ cmd: 'vista', ...vista() });
}
function setVista(k, v) {
  setCfg(k, v);
  pushVista();
}

// Esconder/mostrar toda la overlay; `escondidos` en config.json hace que sobreviva a un reinicio.
function setVis(v) {
  state.visible = v;
  if (v) state.win.showInactive();
  else state.win.hide();
  if (cfg().escondidos !== !v) setCfg('escondidos', !v);
  else changed();
}

// Aviso corto en una burbuja del primer bicho visible (Capi si se puede); si todos están ocultos, notificación.
function aviso(text) {
  const o = vista().ocultos,
    who = ['Capi', ...WHO].find((n) => !o.includes(n));
  if (who && state.visible) return send({ who, state: 'feliz', text, ms: 3500 });
  if (Notification.isSupported()) new Notification({ title: 'Bichos', body: text }).show();
}

// Organizar: vuelve a la formación por defecto y olvida las posiciones arrastradas.
function organizar() {
  try {
    fs.rmSync(POS, { force: true });
  } catch (e) {
    console.warn('No pude borrar positions.json:', e.message);
  }
  setVista('acomodo', 'fila');
}
function toggleAcomodo() {
  if (vista().acomodo === 'libre') {
    organizar();
    return aviso('Organizados en fila (esquina inferior derecha).');
  }
  setVista('acomodo', 'libre');
  aviso('Modo libre: arrástranos donde quieras (Ctrl+Alt+M nos organiza).');
}
function toggleOculto(n) {
  const o = vista().ocultos;
  setVista('ocultos', o.includes(n) ? o.filter((x) => x !== n) : [...o, n]);
}

function registrarAtajoVis() {
  for (const [acc, label] of [
    ['Control+Alt+B', 'Ctrl+Alt+B'],
    ['Control+Alt+Shift+B', 'Ctrl+Alt+Shift+B'],
  ])
    if (globalShortcut.register(acc, () => setVis(!state.visible))) return (state.atajoVis = label);
  state.atajoVis = '';
  console.warn('Ctrl+Alt+B y Ctrl+Alt+Shift+B están ocupados; usa la bandeja o «bichos aparecer».');
}

module.exports = {
  vista,
  pushVista,
  setVista,
  setVis,
  aviso,
  organizar,
  toggleAcomodo,
  toggleOculto,
  registrarAtajoVis,
};
