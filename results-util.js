'use strict';
const $ = (t, c, txt) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (txt != null) e.textContent = txt;
  return e;
};
const md = (s) => {
  const d = $('div', 'md');
  d.innerHTML = DOMPurify.sanitize(marked.parse(String(s || '')));
  return d;
};
const fmtTs = (ts) => `${ts.slice(6, 8)}/${ts.slice(4, 6)} ${ts.slice(9, 11)}:${ts.slice(11, 13)}`;
const fmtSec = (t) => {
  t = Math.max(0, Number(t) || 0);
  return t < 90
    ? (t < 10 ? t.toFixed(1) : Math.round(t)) + ' s'
    : Math.floor(t / 60) + ' min ' + Math.round(t % 60) + ' s';
};
const capName = (k) => String(k).charAt(0).toUpperCase() + String(k).slice(1);
// Título corto generado con IA (titulo/puntos en el registro); si falta, la primera línea del pedido como first_line() de comun.py.
const firstLine = (t) =>
  (
    String(t || '')
      .split('\n')
      .map((l) =>
        l
          .trim()
          .replace(/^[*#> ]+|[*#> ]+$/g, '')
          .trim(),
      )
      .find(Boolean) || ''
  ).slice(0, 150);
const taskTitle = (r) =>
  typeof r.titulo === 'string' && r.titulo.trim() ? r.titulo.trim() : firstLine(r.texto);
const taskPoints = (r) =>
  Array.isArray(r.puntos) ? r.puntos.filter((p) => typeof p === 'string' && p.trim()).slice(0, 8) : [];

const TOOL_LABEL = {
  Bash: 'Ejecutar comandos',
  Read: 'Leer archivos',
  Write: 'Crear archivos',
  Edit: 'Editar archivos',
  Glob: 'Buscar archivos',
  Grep: 'Buscar dentro de archivos',
  WebSearch: 'Buscar en internet',
  WebFetch: 'Leer páginas web',
  mcp__bichos__captura_pantalla: 'Ver la pantalla (captura)',
  mcp__bichos__clic: 'Hacer clic',
  mcp__bichos__mover_mouse: 'Mover el mouse',
  mcp__bichos__escribir: 'Escribir con el teclado',
  mcp__bichos__tecla: 'Presionar teclas',
  mcp__bichos__desplazar: 'Desplazar con la rueda',
  mcp__bichos__abrir: 'Abrirte archivos o páginas',
};
const toolLabel = (n) =>
  TOOL_LABEL[n] ||
  TOOL_LABEL['mcp__bichos__' + n] ||
  String(n)
    .replace(/^mcp__\w+?__/, '')
    .replace(/_/g, ' ');

// Las entregas viejas traen el envoltorio interno del harness (etiquetas, aviso en inglés, agentId, uso);
// aquí se deja solo el informe del bicho. Tolera textos truncados (los eventos se cortan a 200 caracteres).
function cleanResult(raw) {
  let s = String(raw || '');
  const tools = [];
  s = s.replace(/<tools-used-before-summary>([^<]*)(<\/tools-used-before-summary>?)?/g, (_m, l) => {
    tools.push(...l.split(/[,\s]+/).filter(Boolean));
    return '';
  });
  if (/^\s*Async agent launched/.test(s)) return { text: '', tools, async: true };
  const MARK = 'The report follows:',
    i = s.indexOf(MARK);
  if (s.includes('[Subagent hand-back]') && i >= 0) s = s.slice(i + MARK.length);
  s = s.replace(/<usage>[\s\S]*?(<\/usage>|$)/g, '').replace(/\n\s*agentId: [\s\S]*$/, '');
  const lines = s.split('\n'),
    ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length), 99);
  return {
    text: lines
      .map((l) => l.slice(ind))
      .join('\n')
      .trim(),
    tools,
    async: false,
  };
}

// Mantiene la posición de lectura al redibujar; si el usuario estaba al final, lo sigue llevando al final.
function keepScroll(el, render, stickBottom) {
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48,
    y = el.scrollTop;
  render();
  el.scrollTop = stickBottom && atBottom ? el.scrollHeight : y;
}
