'use strict';
// Configuración → «Calidad y velocidad» (opciones del motor, evals del portero) y «Agenda» (tareas programadas).
// Reutiliza $ (util.js), field (team.js), input y switchEl (integ.js).

function ajusteStatus(box, msg, kind) {
  const s = box.querySelector('.tstatus');
  s.textContent = msg || '';
  s.className = 'tstatus ' + (kind || '');
}

function opcionRow(k, label, hint, on, box) {
  const row = $('div', 'aj-op'),
    tt = $('div');
  tt.append($('b', null, label), $('div', 'fh', hint));
  row.append(
    tt,
    switchEl(on, async (v, cb) => {
      const r = await window.ajustes.setOpcion(k, v);
      if (!r.ok) cb.checked = !v;
      ajusteStatus(box, r.ok ? 'Guardado.' : r.error, r.ok ? 'ok' : 'err');
    }),
  );
  return row;
}

function evalsCard(box) {
  const c = $('div', 'card aj-card'),
    btn = $('button', null, 'Probar el portero'),
    out = $('pre', 'aj-out');
  out.hidden = true;
  btn.onclick = async () => {
    btn.disabled = true;
    ajusteStatus(box, 'Corriendo los casos del portero (puede tardar hasta 3 minutos)…');
    const r = await window.ajustes.evalsRuta();
    btn.disabled = false;
    out.hidden = false;
    out.textContent = r.texto || '(sin salida)';
    ajusteStatus(box, r.ok ? 'Listo.' : 'Falló la prueba.', r.ok ? 'ok' : 'err');
  };
  c.append(
    $('b', null, 'Evals'),
    $(
      'div',
      'fh',
      'Comprueba que el portero elige bien la ruta (rápida, directa o equipo) con casos de ejemplo.',
    ),
    $('div', 'irow', null),
    out,
  );
  c.querySelector('.irow').append(btn);
  return c;
}

function agendaItem(i, box, lista) {
  const row = $('div', 'aj-item'),
    tt = $('div', 'aj-txt'),
    quitar = $('button', null, 'Quitar');
  tt.append($('b', null, i.cuando + (i.activa ? '' : ' · pausada')), $('div', null, i.texto));
  if (i.ultimo) tt.append($('div', 'fh', 'Última vez: ' + i.ultimo.replace('T', ' ')));
  quitar.onclick = async () => {
    if (!confirm('¿Quitar esta tarea de la agenda?')) return;
    const r = await window.ajustes.quitarAgenda(i.id);
    ajusteStatus(box, r.ok ? 'Quitada.' : r.error, r.ok ? 'ok' : 'err');
    renderAgendaLista(lista, r.items || [], box);
  };
  row.append(tt, quitar);
  return row;
}

function renderAgendaLista(lista, items, box) {
  lista.replaceChildren(...items.map((i) => agendaItem(i, box, lista)));
  if (!items.length) lista.append($('div', 'fh', 'No hay tareas programadas.'));
}

function agendaCard(items, box) {
  const c = $('div', 'card aj-card'),
    lista = $('div', 'aj-lista'),
    cuando = input('', 'diario 08:00'),
    pedido = input('', 'Qué deben hacer los bichos'),
    add = $('button', 'pri', 'Agendar');
  cuando.maxLength = 40;
  pedido.maxLength = 2000;
  add.onclick = async () => {
    add.disabled = true;
    ajusteStatus(box, 'Agendando…');
    const r = await window.ajustes.agendar(cuando.value, pedido.value);
    add.disabled = false;
    ajusteStatus(box, r.ok ? 'Agendada.' : r.error, r.ok ? 'ok' : 'err');
    if (r.items) renderAgendaLista(lista, r.items, box);
    if (r.ok) cuando.value = pedido.value = '';
  };
  renderAgendaLista(lista, items, box);
  const form = $('div', 'aj-form'),
    row = $('div', 'irow');
  row.append(add);
  form.append(
    field('Cuándo', cuando, '«diario 08:00», «lunes 09:30», «cada 2h», «cada 30m» o «2026-12-24 10:00»'),
    field('Pedido', pedido),
    row,
  );
  c.append(lista, form);
  return c;
}

async function openAjustes(box) {
  box.replaceChildren($('h2', null, 'Calidad y velocidad'), $('span', 'tstatus'));
  const [op, ag] = await Promise.all([window.ajustes.opciones(), window.ajustes.agenda()]);
  if (!op.ok) return ajusteStatus(box, op.error, 'err');
  const card = $('div', 'card aj-card');
  card.append(
    opcionRow(
      'planificar',
      'Planificar',
      'Capi presenta un plan antes de tareas grandes',
      op.planificar,
      box,
    ),
  );
  box.append(card, evalsCard(box), $('h2', null, 'Agenda'), agendaCard(ag.ok ? ag.items : [], box));
}
