'use strict';
// Datos de calidad de una tarea (campos opcionales del registro: las tareas viejas no los traen):
// ruta y líder, revisión de Champi, plan aprobado, consumo por bicho, traza y deshacer cambios.
const RUTAS = { rapida: 'Ruta rápida', directa: 'Ruta directa', equipo: 'Equipo', seguir: 'Seguimiento' };
const TRAZA_TIPO = { modelo: 'Modelo', herramienta: 'Herramienta', subagente: 'Subagente' };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const miles = (v) => num(v).toLocaleString('es');

function rutaChip(r) {
  const ruta = RUTAS[r.ruta];
  if (!ruta) return null;
  const c = $('span', 'chip ruta', ruta + (typeof r.lider === 'string' && r.lider ? ' · ' + r.lider : ''));
  if (COL[r.lider]) c.style.setProperty('--c', COL[r.lider]);
  return c;
}

function revisionCard(rev) {
  const ok = rev.aprobado === true,
    nota = Math.max(0, Math.min(5, Math.round(num(rev.nota)))),
    c = $('div', 'card rev ' + (ok ? 'rev-ok' : 'rev-bad')),
    h = $('div', 'who'),
    tt = $('div');
  tt.append(
    $('b', null, 'Revisión de Champi'),
    document.createElement('br'),
    $('span', null, ok ? 'Aprobada' : 'Con reparos'),
  );
  h.append(av('Champi'), tt, $('span', 'rev-nota', '★'.repeat(nota) + '☆'.repeat(5 - nota)));
  c.append(h);
  const probs = (Array.isArray(rev.problemas) ? rev.problemas : []).filter(
    (p) => typeof p === 'string' && p.trim(),
  );
  if (probs.length) c.append(md(probs.map((p) => '- ' + p).join('\n')));
  else c.append($('div', 'tl', 'Sin problemas encontrados.'));
  return c;
}

function consumoTabla(consumo) {
  const t = $('table', 'consumo'),
    head = $('tr');
  for (const h of [
    'Bicho',
    'Turnos',
    'Herramientas',
    'Tiempo en herramientas',
    'Tokens entrada',
    'Tokens salida',
  ])
    head.append($('th', null, h));
  t.append(head);
  for (const [who, c] of Object.entries(consumo)) {
    if (!isObj(c)) continue;
    const tr = $('tr'),
      n = $('td');
    n.append(av(who, 'xs'), document.createTextNode(' ' + who));
    tr.append(
      n,
      $('td', null, miles(c.turnos)),
      $('td', null, miles(c.herramientas)),
      $('td', null, fmtSec(c.seg_herramientas)),
      $('td', null, miles(c.tokens_entrada)),
      $('td', null, miles(c.tokens_salida)),
    );
    t.append(tr);
  }
  return t;
}

// Traza agrupada por bicho, en orden de tiempo.
function trazaLista(traza) {
  const box = $('div', 'traza'),
    grupos = new Map();
  for (const s of traza) {
    if (!isObj(s)) continue;
    const who = typeof s.who === 'string' ? s.who : '?';
    if (!grupos.has(who)) grupos.set(who, []);
    grupos.get(who).push(s);
  }
  for (const [who, spans] of grupos) {
    const g = $('div', 'tr-grupo'),
      h = $('div', 'tr-h');
    h.append(av(who, 'xs'), $('b', null, who), $('span', 'muted', spans.length + ' pasos'));
    g.append(h);
    for (const s of spans.sort((a, b) => num(a.t) - num(b.t))) {
      const row = $('div', 'tr-row' + (s.ok === false ? ' bad' : ''));
      row.append(
        $('span', 'time', fmtSec(s.t)),
        $('span', 'tr-tipo', TRAZA_TIPO[s.tipo] || String(s.tipo || '')),
        $('span', 'tr-nombre', s.tipo === 'herramienta' ? toolLabel(s.nombre) : String(s.nombre || '')),
        $('span', 'time', num(s.dur) ? fmtSec(s.dur) : ''),
      );
      g.append(row);
    }
    box.append(g);
  }
  return box;
}

function deshacerBtn(r) {
  const b = $('button', null, 'Deshacer cambios'),
    out = $('pre', 'aj-out');
  out.hidden = true;
  b.title = 'Deja los archivos como estaban antes de esta tarea';
  b.style.margin = '10px 0 0 8px';
  b.onclick = async () => {
    if (
      !confirm(
        '¿Deshacer los cambios de esta tarea? Los archivos vuelven a como estaban antes y los que creó se borran.',
      )
    )
      return;
    b.disabled = true;
    b.textContent = 'Deshaciendo…';
    const res = await window.hist.deshacer(r.ts);
    b.disabled = false;
    b.textContent = 'Deshacer cambios';
    out.hidden = false;
    out.textContent = (res.ok ? '' : 'No se pudo deshacer.\n') + (res.texto || '');
  };
  return [b, out];
}

const tieneCambios = (r) =>
  isObj(r.puntos_control) && isObj(r.puntos_control.antes) && Object.keys(r.puntos_control.antes).length > 0;

// Bloques extra del resumen; los que no tienen datos no aparecen.
function detalleBlocks(r) {
  const out = [];
  if (isObj(r.revision)) out.push(revisionCard(r.revision));
  if (typeof r.plan === 'string' && r.plan.trim()) out.push(details('plan', 'Plan aprobado', md(r.plan)));
  if (isObj(r.consumo) && Object.keys(r.consumo).length)
    out.push($('h2', null, 'Consumo'), consumoTabla(r.consumo));
  if (Array.isArray(r.traza) && r.traza.length)
    out.push(details('traza', 'Ver la traza (' + r.traza.length + ' pasos)', trazaLista(r.traza)));
  return out;
}
