'use strict';
// Panel «Integraciones»: activa servidores MCP para los bichos. Los secretos nunca vuelven del proceso principal.
let integView = null,
  integData = null;

function integStatus(msg, kind) {
  const s = integView && integView.querySelector('.tstatus');
  if (s) {
    s.textContent = msg || '';
    s.className = 'tstatus ' + (kind || '');
  }
}

async function integCall(p, okMsg) {
  integStatus('Guardando…');
  const d = await p;
  if (!d.ok) {
    integStatus(d.error, 'err');
    return false;
  }
  integData = d;
  renderInteg();
  integStatus(okMsg, 'ok');
  return true;
}

function input(value, ph, secreto) {
  const i = $('input');
  i.value = value || '';
  i.placeholder = ph || '';
  i.maxLength = 4000;
  if (secreto) i.type = 'password';
  return i;
}

function switchEl(on, onChange) {
  const lab = $('label', 'isw'),
    cb = $('input');
  cb.type = 'checkbox';
  cb.checked = on;
  cb.onchange = () => onChange(cb.checked, cb);
  lab.append(cb, $('span'));
  lab.title = on ? 'Desactivar' : 'Activar';
  return lab;
}

function catalogForm(c, it) {
  const f = $('div', 'iform'),
    inputs = {};
  if (c.nota) f.append($('p', 'fh', c.nota));
  for (const k of c.campos) {
    const v = it?.valores?.[k.k],
      guardado = k.secreto && v && v.guardado;
    const ph = guardado
      ? '•••••• guardado (vacío = conservar)'
      : k.ayuda || (k.requerido ? 'Obligatorio' : 'Opcional');
    inputs[k.k] = input(k.secreto ? '' : (v ?? k.valor), ph, k.secreto);
    f.append(field(k.label, inputs[k.k]));
  }
  const ok = $('button', 'pri', 'Guardar');
  ok.onclick = () => {
    const valores = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value]));
    integCall(window.integ.save({ id: c.id, valores }), 'Guardado.');
  };
  f.append(ok);
  return f;
}

function iconEl(src) {
  const i = $('img', 'iico');
  i.src = '../../' + src; // los íconos del catálogo son rutas desde la raíz de la app
  i.alt = '';
  return i;
}

function integCard({ id, icono, nombre, desc, it, form }) {
  const c = $('div', 'card icard' + (it?.activa ? ' on' : '')),
    head = $('div', 'ihead'),
    tt = $('div', 'itt');
  tt.append($('b', null, nombre));
  head.append(
    iconEl(icono),
    tt,
    switchEl(!!it?.activa, (on, cb) => toggle(id, on, cb)),
  );
  c.append(head, $('p', 'idesc', desc));
  if (it?.faltan?.length) c.append($('p', 'iwarn', 'Falta: ' + it.faltan.join(', ')));
  const row = $('div', 'irow');
  if (form) {
    const conf = $('button', null, 'Configurar');
    conf.onclick = () => {
      const f = c.querySelector('.iform');
      if (f) return f.remove();
      c.append(form());
    };
    row.append(conf);
  }
  if (it) {
    const quitar = $('button', 'danger', 'Quitar');
    quitar.onclick = () => {
      if (confirm(`¿Quitar «${nombre}» y borrar sus datos guardados?`))
        integCall(window.integ.remove(id), 'Quitada.');
    };
    row.append(quitar);
  }
  c.append(row);
  return c;
}

async function toggle(id, on, cb) {
  if (
    !(await integCall(
      window.integ.save({ id, activa: on }),
      on ? 'Activada para las próximas tareas.' : 'Desactivada.',
    ))
  )
    cb.checked = !on;
}

function renderInteg() {
  const body = integView.querySelector('.tbody');
  body.replaceChildren();
  if (!integData.ok) {
    body.append($('div', 'card err-card', 'No pude leer las integraciones: ' + integData.error));
    return;
  }
  const items = new Map(integData.items.map((i) => [i.id, i])),
    grid = $('div', 'igrid');
  for (const c of integData.catalogo) {
    const it = items.get(c.id);
    grid.append(integCard({ ...c, it, form: c.campos.length || c.nota ? () => catalogForm(c, it) : null }));
  }
  body.append(grid);
}

async function openInteg() {
  if (!integView) {
    integView = $('div', 'team integ');
    const bar = $('div', 'tbar');
    bar.append($('span', 'tstatus'));
    integView.append(
      $('h1', null, 'Integraciones'),
      $(
        'p',
        'sub',
        'Servidores MCP que los bichos pueden usar en las próximas tareas. Sus herramientas no piden permiso una por una.',
      ),
      bar,
      $('div', 'tbody'),
    );
  }
  document.getElementById('main').replaceChildren(integView);
  integStatus('Cargando…');
  integData = await window.integ.load();
  renderInteg();
  integStatus('');
}
