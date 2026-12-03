'use strict';
// Panel «Proveedor de IA»: guarda la elección en ~/.config/bichos de WSL (junto a las integraciones).
//   proveedor-panel.json: estado del panel (con secretos) · proveedor.json: { id, env } que aplica el lanzador.
// Los secretos nunca vuelven al renderer: solo se informa si ya hay uno guardado.
const fsp = require('fs/promises'),
  path = require('path'),
  { writeAtomic } = require('./team-store'),
  { confDir } = require('./integraciones-store'),
  { PROVEEDORES, entorno, publico } = require('./proveedores-catalogo');
const porId = new Map(PROVEEDORES.map((p) => [p.id, p]));
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

async function leer(dir) {
  try {
    const d = JSON.parse(await fsp.readFile(path.join(dir, 'proveedor-panel.json'), 'utf8'));
    return isObj(d) && isObj(d.items) ? d : { activo: 'claude', items: {} };
  } catch (e) {
    if (e.code === 'ENOENT') return { activo: 'claude', items: {} };
    throw new Error('proveedor-panel.json está dañado: ' + e.message);
  }
}

const faltan = (p, v) => p.campos.filter((c) => c.requerido && !(v[c.k] || c.valor)).map((c) => c.label);
const valores = (p, v) => Object.fromEntries(p.campos.map((c) => [c.k, v[c.k] || c.valor || '']));

function vista(estado) {
  const items = {};
  for (const p of PROVEEDORES) {
    const v = estado.items[p.id] || {},
      pub = {};
    for (const c of p.campos) pub[c.k] = c.secreto ? { guardado: !!v[c.k] } : (v[c.k] ?? '');
    items[p.id] = { valores: pub, faltan: faltan(p, v) };
  }
  return { ok: true, activo: porId.has(estado.activo) ? estado.activo : 'claude', catalogo: publico(), items };
}

async function escribir(dir, estado) {
  const p = porId.get(estado.activo) || porId.get('claude');
  await writeAtomic(path.join(dir, 'proveedor-panel.json'), JSON.stringify(estado, null, 2));
  const env = entorno(p, valores(p, estado.items[p.id] || {}));
  await writeAtomic(path.join(dir, 'proveedor.json'), JSON.stringify({ id: p.id, nombre: p.nombre, env }, null, 2));
}

function limpio(v, label) {
  if (typeof v !== 'string' || v.length > 4000 || /[\r\n\0]/.test(v)) throw new Error(label + ' no es válido.');
  return v.trim();
}

const wrap = async (f) => {
  try {
    return await f();
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

const load = () => wrap(async () => vista(await leer(await confDir())));

// d: { id, valores?, activar? }. Guardar datos no cambia el proveedor activo salvo que venga activar: true.
const save = (d) =>
  wrap(async () => {
    const p = isObj(d) && porId.get(d.id);
    if (!p) throw new Error('Proveedor desconocido.');
    const dir = await confDir(),
      estado = await leer(dir),
      v = { ...estado.items[p.id] };
    if (isObj(d.valores))
      for (const c of p.campos) {
        if (d.valores[c.k] === undefined) continue;
        const x = limpio(d.valores[c.k], c.label);
        if (x || !c.secreto) v[c.k] = x;
      }
    if (v.base && !/^https?:\/\/[^\s]+$/i.test(v.base)) throw new Error('La dirección debe empezar por http:// o https://');
    estado.items[p.id] = v;
    if (d.activar === true) {
      const f = faltan(p, v);
      if (f.length) throw new Error('Para usarlo falta: ' + f.join(', ') + '.');
      estado.activo = p.id;
    }
    await escribir(dir, estado);
    return vista(estado);
  });

module.exports = { load, save };
