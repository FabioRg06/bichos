'use strict';
const TIPOS = ['encargo', 'entrega', 'plan', 'pase', 'nota', 'paso'];
const KIND = { encargo: 'encargo', entrega: 'entrega', plan: 'plan' };
const STEPS_KEY = 'bichos.mostrarPasos',
  LONG_CHARS = 700,
  LONG_LINES = 14;
let showSteps = localStorage.getItem(STEPS_KEY) !== '0';
const expanded = new Set();
const whoName = (w) => (w === 'Humano' ? 'Tú' : w);

function normMsg(m) {
  if (!m || typeof m !== 'object' || typeof m.de !== 'string') return null;
  const tipo = TIPOS.includes(m.tipo) ? m.tipo : 'nota';
  let texto = String(m.texto || '');
  if (tipo === 'entrega') {
    const c = cleanResult(texto);
    texto = c.async ? 'Se puso a trabajar en segundo plano.' : c.text;
  }
  return { t: Number(m.t) || 0, de: m.de, para: typeof m.para === 'string' ? m.para : null, tipo, texto };
}

function endTime(r) {
  const ev = r.eventos || [];
  return r.duracion_s != null ? Number(r.duracion_s) : ev.length ? Number(ev[ev.length - 1].t) || 0 : 0;
}

// Registros sin "mensajes": la conversación se deduce de texto, encargos, entregas, eventos de pase y resumen.
function legacyMessages(r) {
  const ev = Array.isArray(r.eventos) ? r.eventos : [],
    used = new Set(),
    out = [];
  const take = (who, prefix) => {
    const k = ev.findIndex((e, i) => !used.has(i) && e.who === who && String(e.txt || '').startsWith(prefix));
    if (k < 0) return null;
    used.add(k);
    return Number(ev[k].t) || 0;
  };
  out.push({ t: 0, de: 'Humano', para: 'Capi', tipo: 'encargo', texto: r.texto || '' });
  for (const a of r.agentes || []) {
    const te = take('Capi', 'Le encargó a ' + a.who + ':') ?? 0;
    out.push({
      t: te,
      de: 'Capi',
      para: a.who,
      tipo: 'encargo',
      titulo: a.encargo,
      texto: a.prompt || a.encargo || '',
    });
    if (!a.resultado) continue;
    const tr = take(a.who, 'Entregó') ?? te,
      c = cleanResult(a.resultado);
    out.push(
      c.async
        ? { t: tr, de: a.who, para: null, tipo: 'nota', texto: 'Se puso a trabajar en segundo plano.' }
        : { t: tr, de: a.who, para: 'Capi', tipo: 'entrega', texto: c.text, tools: c.tools },
    );
  }
  ev.forEach((e, i) => {
    if (used.has(i)) return;
    const txt = String(e.txt || ''),
      p = /^Le pasó su trabajo a (\S+)/.exec(txt);
    if (p)
      out.push({
        t: Number(e.t) || 0,
        de: e.who,
        para: p[1],
        tipo: 'pase',
        texto: `Capi le pasó a ${p[1]} lo de ${e.who}`,
      });
    else if (!txt.startsWith('Entregó'))
      out.push({ t: Number(e.t) || 0, de: e.who, para: null, tipo: 'nota', texto: txt });
  });
  if (r.resumen) out.push({ t: endTime(r), de: 'Capi', para: 'Humano', tipo: 'entrega', texto: r.resumen });
  return out;
}

function agentSteps(r) {
  const out = [];
  for (const a of r.agentes || [])
    for (const p of Array.isArray(a.pasos) ? a.pasos : [])
      out.push({
        t: Number(p.t) || 0,
        de: a.who,
        para: null,
        tipo: 'paso',
        texto: String(p.etiqueta || '') + (p.detalle ? ': ' + p.detalle : ''),
      });
  return out;
}

function buildMessages(r) {
  let msgs =
    Array.isArray(r.mensajes) && r.mensajes.length
      ? r.mensajes.map(normMsg).filter(Boolean)
      : legacyMessages(r);
  if (!msgs.some((m) => m.tipo === 'paso')) msgs = msgs.concat(agentSteps(r));
  return msgs.sort((a, b) => a.t - b.t);
}

function nameEl(who) {
  const s = $('b', 'nm', whoName(who));
  if (COL[who]) s.style.color = COL[who];
  return s;
}

function collapsible(m, key) {
  const body = md(m.texto),
    long = m.texto.length > LONG_CHARS || m.texto.split('\n').length > LONG_LINES;
  if (!long) return body;
  const w = $('div', 'clip' + (expanded.has(key) ? ' open' : '')),
    btn = $('button', 'more', expanded.has(key) ? 'Ver menos' : 'Ver todo');
  btn.onclick = () => {
    const o = w.classList.toggle('open');
    if (o) expanded.add(key);
    else expanded.delete(key);
    btn.textContent = o ? 'Ver menos' : 'Ver todo';
  };
  w.append(body, btn);
  return w;
}

function bubble(m, key) {
  const row = $('div', 'msg' + (m.de === 'Humano' ? ' mine' : ''));
  row.style.setProperty('--c', COL[m.de] || '#8A8780');
  const b = $('div', 'bub'),
    h = $('div', 'bh');
  h.append(nameEl(m.de));
  if (m.para) h.append($('span', 'arrow', '→'), nameEl(m.para));
  h.append($('span', 'kind', KIND[m.tipo]), $('span', 'time', fmtSec(m.t)));
  b.append(h);
  if (m.titulo) b.append($('div', 'btitle', m.titulo));
  b.append(m.texto.trim() ? collapsible(m, key) : $('div', 'muted', '(sin texto)'));
  if (m.tools && m.tools.length) b.append($('div', 'used', 'Usó: ' + m.tools.map(toolLabel).join(' · ')));
  row.append(av(m.de), b);
  return row;
}

function smallRow(cls, m, text) {
  const d = $('div', cls);
  d.append($('span', 'time', fmtSec(m.t)), av(m.de, 'xs'), nameEl(m.de), $('span', null, text));
  return d;
}

function passRow(m) {
  const d = $('div', 'pase');
  d.append(
    av(m.de, 'xs'),
    $('span', 'arrow', '→'),
    av(m.para, 'xs'),
    $('span', null, m.texto),
    $('span', 'time', fmtSec(m.t)),
  );
  return d;
}

function messageEl(m, key) {
  if (m.tipo === 'paso') return smallRow('step', m, m.texto);
  if (m.tipo === 'nota') return smallRow('note', m, m.texto);
  if (m.tipo === 'pase') return passRow(m);
  return bubble(m, key);
}

function typingRows(r) {
  if (r.estado !== 'en curso') return [];
  const busy = [...new Set((r.agentes || []).filter((a) => a.estado === 'trabajando').map((a) => a.who))];
  return (busy.length ? busy : ['Capi']).map((w) => {
    const d = $('div', 'typing');
    d.style.setProperty('--c', COL[w] || '#8A8780');
    d.append(
      av(w, 'xs'),
      $('span', null, w === 'Capi' && !busy.length ? 'Capi está coordinando' : w + ' está trabajando'),
      $('i'),
      $('i'),
      $('i'),
    );
    return d;
  });
}

function stepsToggle(target) {
  const l = $('label', 'toggle'),
    cb = $('input');
  cb.type = 'checkbox';
  cb.checked = showSteps;
  cb.onchange = () => {
    showSteps = cb.checked;
    localStorage.setItem(STEPS_KEY, showSteps ? '1' : '0');
    target.classList.toggle('no-steps', !showSteps);
  };
  l.append(cb, document.createTextNode(' Mostrar pasos'));
  return l;
}

function renderConversation(r, box) {
  const msgs = buildMessages(r),
    list = $('div', 'chat' + (showSteps ? '' : ' no-steps'));
  const bar = $('div', 'conv-bar');
  bar.append(
    $('span', 'muted', msgs.filter((m) => m.tipo !== 'paso').length + ' mensajes'),
    stepsToggle(list),
  );
  msgs.forEach((m) => list.append(messageEl(m, `${r.ts}|${m.de}|${m.tipo}|${m.t}`)));
  list.append(...typingRows(r));
  box.append(bar, list);
}

function eventText(e) {
  const txt = String(e.txt || '');
  if (!txt.startsWith('Entregó:')) return txt;
  const c = cleanResult(txt.slice(8));
  if (c.async) return 'Se puso a trabajar en segundo plano';
  return 'Entregó' + (c.text ? ': ' + c.text.split('\n')[0] : ' su trabajo');
}

function timelineItems(r) {
  const base =
    Array.isArray(r.eventos) && r.eventos.length
      ? r.eventos.map((e) => ({ t: Number(e.t) || 0, de: e.who, tipo: 'nota', texto: eventText(e) }))
      : buildMessages(r)
          .filter((m) => m.tipo !== 'paso')
          .map((m) => ({
            ...m,
            texto: (m.para ? '→ ' + whoName(m.para) + ': ' : '') + m.texto.split('\n')[0].slice(0, 160),
          }));
  const steps = buildMessages(r).filter((m) => m.tipo === 'paso');
  return base.concat(steps).sort((a, b) => a.t - b.t);
}

function renderTimeline(r, box) {
  const items = timelineItems(r),
    tl = $('div', 'tl2' + (showSteps ? '' : ' no-steps')),
    bar = $('div', 'conv-bar');
  bar.append(
    $('span', 'muted', items.length ? 'Todo lo que pasó, en orden' : 'Sin eventos todavía.'),
    stepsToggle(tl),
  );
  items.forEach((m) => tl.append(smallRow(m.tipo === 'paso' ? 'step' : 'ev', m, m.texto)));
  box.append(bar, tl);
}
