'use strict';
const fs = require('fs'),
  { CFG } = require('./paths');

const MODOS = ['apagado', 'solo-ver', 'aprobacion', 'total'];
const MLABEL = {
  apagado: 'Apagado',
  'solo-ver': 'Solo ver pantalla',
  aprobacion: 'Con aprobación',
  total: 'Control total',
};
// Opciones que la ventana de resultados puede leer y cambiar (todas booleanas), con su valor por defecto.
const OPCIONES = { planificar: true, voz_respuestas: false };
const listeners = [];

function cfg() {
  try {
    const c = JSON.parse(fs.readFileSync(CFG, 'utf8'));
    return c && typeof c === 'object' ? c : {};
  } catch {
    return {};
  }
}
function setCfg(k, v) {
  const c = cfg();
  c[k] = v;
  fs.writeFileSync(CFG, JSON.stringify(c));
  changed();
}
const onChange = (fn) => listeners.push(fn);
const changed = () => listeners.forEach((fn) => fn());

function modo() {
  const m = cfg().modo;
  return MODOS.includes(m) ? m : 'aprobacion';
}
const aprob = () => (cfg().aprobacion === 'auto' ? 'auto' : 'manual');

function opciones() {
  const c = cfg();
  return Object.fromEntries(
    Object.entries(OPCIONES).map(([k, def]) => [k, typeof c[k] === 'boolean' ? c[k] : def]),
  );
}
function setOpcion(k, v) {
  if (!Object.hasOwn(OPCIONES, k) || typeof v !== 'boolean') return { ok: false, error: 'Opción no válida' };
  setCfg(k, v);
  return { ok: true, ...opciones() };
}

module.exports = { MODOS, MLABEL, cfg, setCfg, onChange, changed, modo, aprob, opciones, setOpcion };
