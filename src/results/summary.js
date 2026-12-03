'use strict';
// Pestaña «Resumen» de una tarea: resumen de Capi, archivos, acciones y lo que hizo cada bicho.
function fileRow(p) {
  const row = $('div', 'file'),
    n = $('div', 'n'),
    parts = p.split('/');
  n.append(
    document.createTextNode(parts.pop() + ' '),
    $('small', null, parts.join('/').replace('/home/fabio', '~')),
  );
  const open = $('button', 'pri', 'Abrir'),
    show = $('button', null, 'Ver en carpeta'),
    er = $('span', 'err');
  open.onclick = async () => {
    const e = await window.hist.openFile(p);
    er.textContent = e ? 'No se pudo: ' + e : '';
  };
  show.onclick = () => window.hist.showFile(p);
  row.append(n, er, open, show);
  return row;
}

function details(key, label, content) {
  const d = $('details');
  d.dataset.k = key;
  d.append($('summary', null, label), content);
  return d;
}

function agentSummaryCard(a, i) {
  const c = $('div', 'card');
  const w = $('div', 'who');
  const tt = $('div');
  tt.append(
    $('b', null, a.who + ' · ' + (a.encargo || '')),
    document.createElement('br'),
    $('span', null, (ROLE[a.who] || '') + ' · ' + (a.estado === 'trabajando' ? 'trabajando…' : a.estado)),
  );
  w.append(av(a.who), tt);
  c.append(w);
  const res = cleanResult(a.resultado);
  if (res.async)
    c.append($('div', 'tl', 'Trabaja en segundo plano; su entrega aparecerá en la conversación.'));
  else if (res.text) {
    const lines = res.text.split('\n').filter((l) => l.trim());
    c.append(md(lines.slice(0, 3).join('\n')));
    if (lines.length > 3) c.append(details('res' + i, 'Ver entrega completa', md(res.text)));
  }
  if (a.prompt) c.append(details('enc' + i, 'Ver el encargo de Capi', md(a.prompt)));
  return c;
}

function renderSummary(r, M) {
  const capi = $('div', 'card capi');
  const w = $('div', 'who');
  const tt = $('div');
  tt.append($('b', null, 'Capi'), document.createElement('br'), $('span', null, 'Resumen del líder'));
  w.append(av('Capi'), tt);
  capi.append(w);
  capi.append(
    r.resumen
      ? md(r.resumen)
      : $(
          'div',
          'tl',
          r.estado === 'en curso'
            ? 'El equipo está trabajando… esto se actualiza solo (mira la pestaña Conversación).'
            : 'Sin resumen.',
        ),
  );
  M.append(capi);
  if (r.archivos && r.archivos.length) {
    M.append($('h2', null, 'Archivos (' + r.archivos.length + ')'));
    const f = $('div', 'files');
    r.archivos.forEach((p) => f.append(fileRow(p)));
    M.append(f);
  }
  const fb = $('button', null, 'Abrir carpeta de esta tarea');
  fb.style.marginTop = '10px';
  fb.onclick = () => window.hist.openFile(r.carpeta + '/');
  if (r.carpeta) M.append(fb);
  if (r.estado !== 'en curso') {
    const sb = $('button', 'pri', 'Seguir esta conversación');
    sb.title = 'Abre la caja de Capi: lo que escribas continúa esta tarea con su contexto';
    sb.style.margin = '10px 0 0 8px';
    sb.onclick = () => window.hist.seguir(r.ts);
    M.append(sb);
  }
  if (r.estado !== 'en curso' && tieneCambios(r)) M.append(...deshacerBtn(r));
  M.append(...detalleBlocks(r));
  if (r.agentes && r.agentes.length) {
    M.append($('h2', null, 'Lo que hizo cada bicho'));
    const g = $('div', 'agents');
    r.agentes.forEach((a, i) => g.append(agentSummaryCard(a, i)));
    M.append(g);
  }
}
