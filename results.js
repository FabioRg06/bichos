const COL = {
  Capi: '#2F6FDE',
  Bolo: '#F26B3A',
  Zapi: '#C99700',
  Luma: '#9B6BF2',
  Glup: '#2BB673',
  Champi: '#E2483D',
  Nube: '#E27A9E',
  Bit: '#0EA5B7',
};
const ROLE = {
  Capi: 'Orquestador',
  Bolo: 'Ejecutor',
  Zapi: 'Rápido',
  Luma: 'Creativa',
  Glup: 'Investigador',
  Champi: 'Revisor',
  Nube: 'Tareas largas',
  Bit: 'Programador senior',
};
const TABS = [
  ['resumen', 'Resumen'],
  ['conv', 'Conversación'],
  ['tl', 'Línea de tiempo'],
];
let data = [],
  sel = null,
  stamp = 0,
  view = 'task',
  tab = 'resumen';
const mainEl = () => document.getElementById('main');
const stCls = (s) => (s === 'listo' ? 'st-listo' : s === 'error' ? 'st-error' : 'st-curso');
const stTxt = (s) => (s === 'listo' ? 'Listo' : s === 'error' ? 'Con error' : 'En curso…');
const running = () => data.find((r) => r.estado === 'en curso');

function renderList() {
  const L = document.getElementById('list');
  L.replaceChildren();
  document.getElementById('count').textContent = data.length || '';
  document.getElementById('teamBtn').classList.toggle('sel', view === 'team');
  document.getElementById('integBtn').classList.toggle('sel', view === 'integ');
  document.getElementById('provBtn').classList.toggle('sel', view === 'prov');
  for (const r of data) {
    const it = $('div', 'item' + (view === 'task' && r.ts === sel ? ' sel' : ''));
    it.onclick = () => select(r.ts);
    const t = $('div', 't', taskTitle(r));
    t.title = r.texto || '';
    it.append(t);
    const m = $('div', 'm');
    const d = $('span', 'dot ' + stCls(r.estado));
    m.append(d, document.createTextNode(fmtTs(r.ts)));
    const mini = $('span', 'mini');
    [...new Set((r.agentes || []).map((a) => a.who))].forEach((w) => {
      const i = $('i');
      i.style.background = COL[w];
      i.title = w;
      mini.append(i);
    });
    m.append(mini);
    it.append(m);
    L.append(it);
  }
}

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
  if (r.agentes && r.agentes.length) {
    M.append($('h2', null, 'Lo que hizo cada bicho'));
    const g = $('div', 'agents');
    r.agentes.forEach((a, i) => g.append(agentSummaryCard(a, i)));
    M.append(g);
  }
}

function header(r, M) {
  const h = $('h1', null, taskTitle(r)),
    pts = taskPoints(r);
  h.title = r.texto || '';
  M.append(h);
  if (pts.length > 1) M.append(md(pts.map((p) => '- ' + p).join('\n')));
  if (taskTitle(r) !== String(r.texto || '').trim())
    M.append(details('prompt', 'Ver el pedido completo', md(r.texto)));
  const ch = $('div', 'chips');
  const c1 = $('span', 'chip');
  c1.append($('span', 'dot ' + stCls(r.estado)), document.createTextNode(' ' + stTxt(r.estado)));
  ch.append(c1, $('span', 'chip', fmtTs(r.ts)));
  if (r.duracion_s != null)
    ch.append(
      $('span', 'chip', r.duracion_s < 90 ? r.duracion_s + ' s' : Math.round(r.duracion_s / 60) + ' min'),
    );
  if (r.costo_usd != null)
    ch.append($('span', 'chip', '≈ ' + Number(r.costo_usd).toFixed(2) + ' USD de uso'));
  if (r.sigue_a) {
    const c = $('span', 'chip', '↪ Sigue a la tarea del ' + fmtTs(r.sigue_a));
    if (data.some((x) => x.ts === r.sigue_a)) {
      c.style.cursor = 'pointer';
      c.title = 'Ver la tarea anterior';
      c.onclick = () => select(r.sigue_a, 'resumen');
    }
    ch.append(c);
  }
  ch.append($('span', 'chip', r.pantalla ? 'Con pantalla (' + r.modo + ')' : 'Sin pantalla'));
  M.append(ch);
  const tb = $('div', 'tabs');
  for (const [k, l] of TABS) {
    const b = $('button', 'tab' + (tab === k ? ' on' : ''), l);
    b.onclick = () => select(r.ts, k);
    tb.append(b);
  }
  M.append(tb);
}

function renderMain() {
  if (view !== 'task') return;
  const M = mainEl(),
    r = data.find((x) => x.ts === sel);
  const open = [...M.querySelectorAll('details[open][data-k]')].map((d) => d.dataset.k);
  keepScroll(
    M,
    () => {
      M.replaceChildren();
      if (!r) {
        M.append($('div', 'empty', 'Todavía no hay tareas. Haz clic en Capi para darle una.'));
        return;
      }
      header(r, M);
      if (r.estado === 'en curso') M.append(renderLive(r));
      const box = $('div', 'tabbox');
      M.append(box);
      if (tab === 'conv') renderConversation(r, box);
      else if (tab === 'tl') renderTimeline(r, box);
      else renderSummary(r, box);
      for (const k of open) {
        const d = M.querySelector(`details[data-k="${CSS.escape(k)}"]`);
        if (d) d.open = true;
      }
    },
    tab !== 'resumen',
  );
}

function select(ts, t) {
  const changed = ts !== sel || (t && t !== tab) || view !== 'task';
  sel = ts;
  if (t) tab = t;
  view = 'task';
  renderList();
  renderMain();
  if (!changed) return;
  const M = mainEl(),
    r = data.find((x) => x.ts === sel);
  M.scrollTop = tab === 'conv' && r && r.estado === 'en curso' ? M.scrollHeight : 0;
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (a) {
    e.preventDefault();
    window.hist.openUrl(a.href);
  }
});
document.getElementById('teamBtn').onclick = () => {
  view = 'team';
  renderList();
  openTeam(false);
};
document.getElementById('provBtn').onclick = () => {
  view = 'prov';
  renderList();
  openProv();
};
document.getElementById('integBtn').onclick = () => {
  view = 'integ';
  renderList();
  openInteg();
};

async function load(force) {
  const s = await window.hist.stamp();
  if (!force && s === stamp) return;
  stamp = s;
  data = await window.hist.list();
  if (!sel || !data.some((r) => r.ts === sel)) {
    const run = running();
    sel = (run || data[0] || {}).ts || null;
    if (run) tab = 'conv';
  }
  renderList();
  renderMain();
}

// ts explícito (notificación de tarea terminada) abre su resumen; sin ts (atajo o bandeja) salta a la tarea en curso.
window.hist.onSelect(async (ts) => {
  await load(true);
  const run = running();
  if (ts && data.some((r) => r.ts === ts)) select(ts, 'resumen');
  else if (!ts && run) select(run.ts, 'conv');
});
load(true);
setInterval(load, 1500);
