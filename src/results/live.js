'use strict';
// Panel "En vivo": mientras la tarea corre, una fila por bicho con su estado y lo último que hizo.
function liveRows(r) {
  const now = Date.now() / 1000 - (Number(r.inicio) || 0),
    rows = new Map();
  const capiPasos = (r.mensajes || []).filter((m) => m.de === 'Capi' && m.tipo === 'paso');
  const capiLast = capiPasos[capiPasos.length - 1];
  rows.set('Capi', {
    who: 'Capi',
    estado: 'trabajando',
    paso: capiLast ? capiLast.texto : 'Coordinando al equipo',
    t: capiLast ? capiLast.t : 0,
  });
  for (const a of r.agentes || []) {
    const p = (a.pasos || [])[a.pasos.length - 1];
    rows.set(a.who + '|' + a.id, {
      who: a.who,
      estado: a.estado,
      encargo: a.encargo,
      paso: p
        ? p.etiqueta + (p.detalle ? ': ' + p.detalle : '')
        : a.estado === 'trabajando'
          ? 'Leyendo el encargo…'
          : '',
      t: p ? p.t : null,
    });
  }
  return { rows: [...rows.values()], now };
}

function renderLive(r) {
  const box = $('div', 'live'),
    { rows, now } = liveRows(r);
  const h = $('div', 'live-h');
  h.append($('span', 'pulse'), document.createTextNode(' En vivo · ' + fmtSec(now)));
  box.append(h);
  for (const x of rows) {
    const row = $(
      'div',
      'live-row ' + (x.estado === 'trabajando' ? 'busy' : x.estado === 'error' ? 'bad' : 'done'),
    );
    const txt = $('div', 'live-t');
    txt.append($('b', null, x.who + (x.encargo ? ' · ' + x.encargo : '')));
    const st =
      x.estado === 'trabajando'
        ? x.paso || 'Trabajando…'
        : x.estado === 'listo'
          ? 'Entregó ✓'
          : x.estado === 'error'
            ? 'Falló'
            : x.estado;
    txt.append($('div', 'live-p', st));
    row.append(av(x.who, 'sm'), txt);
    if (x.t != null && x.estado === 'trabajando') row.append($('span', 'live-ago', fmtSec(now - x.t)));
    box.append(row);
  }
  return box;
}
