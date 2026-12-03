'use strict';
// Panel «Configuración → Proveedor de IA»: elige con qué modelos piensan los bichos.
// Reutiliza $, field (results-team.js) e input, iconEl (results-integ.js). Los secretos nunca vuelven del proceso principal.
let provView = null,
  provData = null;

function provStatus(msg, kind) {
  const s = provView && provView.querySelector('.tstatus');
  if (s) {
    s.textContent = msg || '';
    s.className = 'tstatus ' + (kind || '');
  }
}

async function provCall(p, okMsg) {
  provStatus('Guardando…');
  const d = await p;
  if (!d.ok) return (provStatus(d.error, 'err'), false);
  provData = d;
  renderProv();
  provStatus(okMsg, 'ok');
  return true;
}

function provForm(p) {
  const f = $('div', 'iform'),
    it = provData.items[p.id],
    inputs = {};
  if (p.nota) f.append($('p', 'fh', p.nota));
  for (const c of p.campos) {
    const v = it.valores[c.k],
      guardado = c.secreto && v && v.guardado;
    const ph = guardado
      ? '•••••• guardada (vacío = conservar)'
      : c.ayuda || (c.requerido ? 'Obligatorio' : 'Opcional');
    inputs[c.k] = input(c.secreto ? '' : v || c.valor || '', ph, c.secreto);
    f.append(field(c.label, inputs[c.k]));
  }
  const row = $('div', 'irow'),
    guardar = $('button', null, 'Guardar'),
    usar = $('button', 'pri', 'Guardar y usar');
  const enviar = (activar) => {
    const valores = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value]));
    provCall(
      window.prov.save({ id: p.id, valores, activar }),
      activar ? `Ahora los bichos usan ${p.nombre}.` : 'Guardado.',
    );
  };
  guardar.onclick = () => enviar(false);
  usar.onclick = () => enviar(true);
  row.append(guardar, usar);
  f.append(row);
  return f;
}

function provCard(p) {
  const activo = provData.activo === p.id,
    it = provData.items[p.id],
    c = $('div', 'card icard pcard' + (activo ? ' on' : '')),
    head = $('div', 'ihead'),
    tt = $('div', 'itt');
  tt.append($('b', null, p.nombre));
  if (activo) tt.append($('span', 'ptag', 'En uso'));
  head.append(iconEl(p.icono), tt);
  c.append(head, $('p', 'idesc', p.desc));
  if (it.faltan.length && !activo) c.append($('p', 'iwarn', 'Falta: ' + it.faltan.join(', ')));
  const row = $('div', 'irow');
  if (p.campos.length) {
    const conf = $('button', null, 'Configurar');
    conf.onclick = () => {
      const f = c.querySelector('.iform');
      if (f) return f.remove();
      c.append(provForm(p));
    };
    row.append(conf);
  }
  if (!activo && !it.faltan.length) {
    const usar = $('button', 'pri', 'Usar este');
    usar.onclick = () =>
      provCall(window.prov.save({ id: p.id, activar: true }), `Ahora los bichos usan ${p.nombre}.`);
    row.append(usar);
  }
  c.append(row);
  return c;
}

function renderProv() {
  const body = provView.querySelector('.tbody');
  body.replaceChildren();
  if (!provData.ok) {
    body.append($('div', 'card err-card', 'No pude leer la configuración: ' + provData.error));
    return;
  }
  const actual = provData.catalogo.find((p) => p.id === provData.activo);
  provView.querySelector('.pnow').textContent = 'Proveedor actual: ' + (actual ? actual.nombre : 'Claude');
  const grid = $('div', 'igrid');
  for (const p of provData.catalogo) grid.append(provCard(p));
  body.append(
    grid,
    $(
      'p',
      'fh',
      'Con otro proveedor, cada bicho sigue usando su nivel: los de Opus toman el modelo principal, los de Sonnet el medio y los de Haiku el rápido. ' +
        'Algunas funciones propias de Claude (como la búsqueda web) pueden no estar disponibles con otros modelos.',
    ),
  );
}

async function probarProv(btn) {
  btn.disabled = true;
  provStatus('Probando con una pregunta corta…');
  const r = await window.prov.probar();
  btn.disabled = false;
  provStatus(r.ok ? 'Conecta bien: ' + r.texto : 'No conectó: ' + r.error, r.ok ? 'ok' : 'err');
}

async function openProv() {
  if (!provView) {
    provView = $('div', 'team integ prov');
    const bar = $('div', 'tbar'),
      probar = $('button', null, 'Probar conexión');
    probar.onclick = () => probarProv(probar);
    bar.append($('span', 'pnow'), probar, $('span', 'tstatus'));
    provView.append(
      $('h1', null, 'Configuración'),
      $('p', 'sub', 'Proveedor de IA: con qué modelos piensan los bichos. Aplica desde la próxima tarea.'),
      bar,
      $('div', 'tbody'),
      $('div', 'ajustes'),
    );
  }
  document.getElementById('main').replaceChildren(provView);
  provStatus('Cargando…');
  openAjustes(provView.querySelector('.ajustes'));
  provData = await window.prov.load();
  renderProv();
  provStatus('');
}
