'use strict';
// Integraciones MCP: guarda el estado del panel y genera el mcpServers que lee el lanzador `bichos`.
// Ambos archivos viven en ~/.config/bichos de WSL (fuera del workspace); el lanzador les pone permisos 600.
// Los secretos van en claro allí porque `bichos` (Linux) no puede descifrar safeStorage/DPAPI de Windows,
// y nunca vuelven al renderer: este solo sabe si un secreto ya está guardado.
const fsp = require('fs/promises'),
  path = require('path'),
  { writeAtomic } = require('./team-store'),
  { CATALOGO, publico } = require('./integraciones-catalogo');
const ROOTS = ['\\\\wsl.localhost\\Ubuntu', '\\\\wsl$\\Ubuntu'],
  HOME = '\\home\\fabio',
  REL = '\\.config\\bichos';
const ID = /^[a-z0-9][a-z0-9_-]{0,39}$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const porId = new Map(CATALOGO.map((c) => [c.id, c]));
// Las integraciones personalizadas (ya no soportadas) siguen en el archivo de estado pero se ignoran.
const delCatalogo = (estado) => Object.entries(estado.items).filter(([, it]) => it.catalogo && porId.has(it.catalogo));

async function confDir() {
  for (const r of ROOTS) {
    try {
      if (!(await fsp.stat(r + HOME)).isDirectory()) continue;
    } catch {
      continue;
    }
    const d = r + HOME + REL;
    await fsp.mkdir(d, { recursive: true });
    return d;
  }
  throw new Error('No encuentro tu carpeta de WSL (¿está encendido Ubuntu?).');
}

async function readEstado(dir) {
  try {
    const d = JSON.parse(await fsp.readFile(path.join(dir, 'integraciones-panel.json'), 'utf8'));
    return isObj(d) && isObj(d.items) ? d : { items: {} };
  } catch (e) {
    if (e.code === 'ENOENT') return { items: {} };
    throw new Error('integraciones-panel.json está dañado: ' + e.message);
  }
}

function texto(v, label, max) {
  if (typeof v !== 'string' || v.length > max || /[\r\n\0]/.test(v)) throw new Error(label + ' no es válido.');
  return v.trim();
}

function itemCatalogo(prev, d, c) {
  const valores = { ...(prev && prev.valores) };
  for (const f of c.campos || []) {
    if (!isObj(d.valores) || d.valores[f.k] === undefined) continue;
    const v = texto(d.valores[f.k], f.label, 4000);
    if (v || !f.secreto) valores[f.k] = v;
  }
  return { catalogo: c.id, valores };
}

function faltantes(it) {
  const c = it.catalogo && porId.get(it.catalogo);
  if (!c) return [];
  return (c.campos || []).filter((f) => f.requerido && !it.valores[f.k]).map((f) => f.label);
}

function servidor(it) {
  const c = porId.get(it.catalogo),
    s = c.tipo === 'stdio' ? { type: 'stdio', command: c.command, args: [...c.args], env: {} } : { type: c.tipo, url: c.url, headers: {} };
  for (const f of c.campos || []) {
    const v = it.valores[f.k];
    if (!v) continue;
    if (f.donde === 'header') s.headers[f.nombre] = (f.prefijo || '') + v;
    else if (f.donde === 'env') s.env[f.k] = v;
    else s.args.push(...(f.flag ? [f.flag, v] : [v]));
  }
  return s;
}

function vistaItem(id, it) {
  const c = porId.get(it.catalogo),
    valores = {};
  for (const f of c.campos || []) {
    const v = it.valores[f.k] || '';
    valores[f.k] = f.secreto ? { guardado: !!v } : v;
  }
  return { id, activa: !!it.activa, catalogo: it.catalogo, faltan: faltantes(it), valores };
}

const vista = (estado) => ({
  ok: true,
  catalogo: publico(),
  items: delCatalogo(estado).map(([id, it]) => vistaItem(id, it)),
});

async function escribir(dir, estado) {
  const mcpServers = {};
  for (const [id, it] of delCatalogo(estado))
    if (it.activa && !faltantes(it).length) mcpServers[id] = servidor(it);
  await writeAtomic(path.join(dir, 'integraciones-panel.json'), JSON.stringify(estado, null, 2));
  await writeAtomic(path.join(dir, 'integraciones.json'), JSON.stringify({ mcpServers }, null, 2));
}

const wrap = async (f) => {
  try {
    return await f();
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

const load = () => wrap(async () => vista(await readEstado(await confDir())));

// d: { id, activa?, valores? } con el id de una integración del catálogo.
const save = (d) =>
  wrap(async () => {
    if (!isObj(d) || typeof d.id !== 'string' || !ID.test(d.id)) throw new Error('Identificador no válido.');
    const c = porId.get(d.id);
    if (!c) throw new Error(`No existe la integración «${d.id}».`);
    const dir = await confDir(),
      estado = await readEstado(dir),
      prev = estado.items[d.id],
      it = itemCatalogo(prev, d, c);
    it.activa = d.activa === undefined ? !!prev?.activa : d.activa === true;
    const falta = faltantes(it);
    if (it.activa && falta.length) throw new Error('Para activarla falta: ' + falta.join(', ') + '.');
    estado.items[d.id] = it;
    await escribir(dir, estado);
    return vista(estado);
  });

const remove = (id) =>
  wrap(async () => {
    const dir = await confDir(),
      estado = await readEstado(dir);
    delete estado.items[String(id)];
    await escribir(dir, estado);
    return vista(estado);
  });

module.exports = { load, save, remove, confDir };
