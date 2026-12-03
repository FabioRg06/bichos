'use strict';
// Lee y guarda la configuración del equipo (agents.json y capi.md) que vive dentro de WSL.
const fsp = require('fs/promises'),
  { constants } = require('fs'),
  path = require('path');
const ROOTS = ['\\\\wsl.localhost\\Ubuntu', '\\\\wsl$\\Ubuntu'],
  REL = '\\home\\fabio\\bichos-workspace\\.bichos';
const ORIGINAL = path.join(__dirname, '..', '..', '..', 'backup-v5');
const MODELS = ['haiku', 'sonnet', 'opus'],
  SOBRE = '## Sobre el humano';
const KEY = /^[a-z][a-z0-9_-]{0,30}$/,
  TOOL = /^[A-Za-z][A-Za-z0-9_]{0,80}$/;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const cap = (k) => k.charAt(0).toUpperCase() + k.slice(1);

async function teamDir() {
  for (const r of ROOTS) {
    const d = r + REL;
    try {
      if ((await fsp.stat(path.join(d, 'agents.json'))).isFile()) return d;
    } catch {}
  }
  throw new Error('No encuentro la carpeta de los bichos en WSL (¿está encendido Ubuntu?).');
}

// Separa la sección administrada "## Sobre el humano" (hasta el siguiente título # o ##) del resto de capi.md.
function splitSobre(text) {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n'),
    i = lines.findIndex((l) => l.trim() === SOBRE);
  if (i < 0) return { body: lines.join('\n').trimEnd(), sobre: '' };
  let j = lines.findIndex((l, k) => k > i && /^#{1,2} /.test(l));
  if (j < 0) j = lines.length;
  return {
    body: [...lines.slice(0, i), ...lines.slice(j)].join('\n').trimEnd(),
    sobre: lines
      .slice(i + 1, j)
      .join('\n')
      .trim(),
  };
}
const joinSobre = (body, sobre) =>
  splitSobre(body).body + (sobre.trim() ? `\n\n${SOBRE}\n\n${sobre.trim()}` : '') + '\n';

async function readAgents(dir) {
  let agents;
  try {
    agents = JSON.parse(await fsp.readFile(path.join(dir, 'agents.json'), 'utf8'));
  } catch (e) {
    throw new Error('agents.json no se pudo leer: ' + e.message);
  }
  if (!isObj(agents)) throw new Error('agents.json no tiene el formato esperado.');
  return agents;
}

async function readFrom(dir) {
  const agents = await readAgents(dir),
    { body, sobre } = splitSobre(await fsp.readFile(path.join(dir, 'capi.md'), 'utf8'));
  return { agents, capi: body, sobre };
}

function text(v, label, max) {
  if (typeof v !== 'string' || !v.trim()) throw new Error(`Falta completar ${label}.`);
  if (v.length > max) throw new Error(`${cap(label)} supera el máximo de ${max} caracteres.`);
  return v.trim();
}

function mergeAgents(cur, edits) {
  if (!isObj(edits) || !Object.keys(edits).length) throw new Error('No llegó la lista de bichos.');
  const out = { ...cur };
  for (const [k, v] of Object.entries(edits)) {
    if (!KEY.test(k) || !isObj(v)) throw new Error('Nombre de bicho inválido: ' + String(k).slice(0, 40));
    const name = cap(k),
      prev = isObj(cur[k]) ? cur[k] : {};
    if (!MODELS.includes(v.model) && v.model !== prev.model)
      throw new Error(`Modelo no válido para ${name}.`);
    if (!Array.isArray(v.tools) || !v.tools.length)
      throw new Error(`${name} necesita al menos una herramienta.`);
    if (!v.tools.every((t) => typeof t === 'string' && TOOL.test(t)))
      throw new Error(`Herramienta no válida en ${name}.`);
    out[k] = {
      ...prev,
      description: text(v.description, 'la descripción de ' + name, 4000),
      prompt: text(v.prompt, 'las instrucciones de ' + name, 30000),
      model: v.model,
      tools: [...new Set(v.tools)].slice(0, 60),
    };
  }
  return out;
}

function stamp() {
  const d = new Date(),
    p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// Si ya hay copia de este mismo segundo se conserva esa (es la más antigua).
const backup = (file, s) =>
  fsp.copyFile(file, file + '.bak-' + s, constants.COPYFILE_EXCL).catch((e) => {
    if (e.code !== 'EEXIST') throw e;
  });

async function writeAtomic(file, content) {
  const tmp = file + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, content, 'utf8');
  try {
    await fsp.rename(tmp, file);
  } catch {
    await fsp.copyFile(tmp, file);
    await fsp.unlink(tmp);
  }
}

const wrap = async (f) => {
  try {
    return { ok: true, ...(await f()) };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e).slice(0, 400) };
  }
};

const load = () => wrap(async () => readFrom(await teamDir()));
const loadOriginal = () => wrap(() => readFrom(ORIGINAL));
const save = (d) =>
  wrap(async () => {
    if (!isObj(d)) throw new Error('Datos inválidos.');
    const dir = await teamDir(),
      agents = mergeAgents(await readAgents(dir), d.agents);
    const capi = text(d.capi, 'las instrucciones de Capi', 100000),
      sobre = typeof d.sobre === 'string' ? d.sobre.slice(0, 8000) : '';
    const json = JSON.stringify(agents, null, 2) + '\n';
    JSON.parse(json);
    const s = stamp(),
      A = path.join(dir, 'agents.json'),
      C = path.join(dir, 'capi.md');
    await backup(A, s);
    await backup(C, s);
    await writeAtomic(A, json);
    await writeAtomic(C, joinSobre(capi, sobre));
    return {};
  });

module.exports = { load, loadOriginal, save, splitSobre, joinSobre, mergeAgents, writeAtomic };
