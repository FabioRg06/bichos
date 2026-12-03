'use strict';
const MODELOS = [
  ['haiku', 'Haiku · rápido y económico'],
  ['sonnet', 'Sonnet · equilibrado'],
  ['opus', 'Opus · el más capaz'],
];
const TOOL_ORDER = Object.keys(TOOL_LABEL);
const ABOUT = [
  ['nombre', 'Nombre', 'Cómo te llamas', 'Cómo se llama', false],
  [
    'trato',
    'Cómo te gusta que te hablen',
    'Ej.: de tú, directo, con humor, sin tecnicismos…',
    'Cómo le gusta que le hablen',
    false,
  ],
  [
    'oficio',
    'A qué te dedicas',
    'Ej.: contador, estudiante de diseño, dueño de una panadería…',
    'A qué se dedica',
    false,
  ],
  [
    'prefs',
    'Preferencias',
    'Formato de las entregas, nivel de detalle, cosas a evitar, horarios…',
    'Preferencias',
    true,
  ],
];
const ABOUT_FOOTER =
  'Adapta a esta persona tu trato y tus entregas, y pásale a cada bicho lo que le sirva en su encargo.';
let teamView = null,
  teamForm = null;

function aboutToMd(v) {
  const lines = ABOUT.filter(([k]) => v[k].trim()).map(
    ([k, , , label]) =>
      `- **${label}:** ` +
      v[k]
        .trim()
        .split(/\r?\n/)
        .map((s) => s.trimEnd())
        .join('\n  '),
  );
  return lines.length ? lines.join('\n') + '\n\n' + ABOUT_FOOTER : '';
}

function mdToAbout(text) {
  const v = Object.fromEntries(ABOUT.map(([k]) => [k, ''])),
    byLabel = Object.fromEntries(ABOUT.map(([k, , , label]) => [label, k]));
  let cur = null,
    found = false;
  for (const line of String(text || '').split('\n')) {
    const m = /^- \*\*(.+?):\*\* ?(.*)$/.exec(line);
    if (m && byLabel[m[1]]) {
      cur = byLabel[m[1]];
      v[cur] = m[2];
      found = true;
    } else if (cur && line.startsWith('  ')) v[cur] += '\n' + line.slice(2);
    else cur = null;
  }
  if (!found)
    v.prefs = String(text || '')
      .replace(ABOUT_FOOTER, '')
      .trim();
  return v;
}

function field(label, input, hint) {
  const f = $('div', 'field');
  f.append($('span', 'fl', label));
  if (hint) f.append($('span', 'fh', hint));
  f.append(input);
  return f;
}
function area(value, rows, ph) {
  const t = $('textarea');
  t.value = value || '';
  t.rows = rows;
  if (ph) t.placeholder = ph;
  return t;
}

function aboutCard(sobre) {
  const v = mdToAbout(sobre),
    c = $('div', 'card tcard tm-card'),
    inputs = {};
  c.append(cardHead('Humano', 'Sobre ti', 'Capi lo lee antes de cada tarea para adaptarse a ti'));
  for (const [k, label, ph, , multi] of ABOUT) {
    const i = multi ? area(v[k], 3, ph) : $('input');
    if (!multi) {
      i.value = v[k];
      i.placeholder = ph;
      i.maxLength = 200;
    }
    inputs[k] = i;
    c.append(field(label, i));
  }
  return { el: c, read: () => aboutToMd(Object.fromEntries(ABOUT.map(([k]) => [k, inputs[k].value]))) };
}

function cardHead(who, title, sub) {
  const w = $('div', 'who'),
    tt = $('div');
  tt.append($('b', null, title), document.createElement('br'), $('span', null, sub));
  w.append(av(who), tt);
  return w;
}

function capiCard(text) {
  const c = $('div', 'card tcard capi tm-card'),
    t = area(text, 14);
  t.classList.add('mono');
  c.append(
    cardHead('Capi', 'Capi · instrucciones del líder', 'Cómo reparte el trabajo y cómo te responde'),
    field('Instrucciones de Capi', t),
  );
  return {
    el: c,
    read: () => t.value,
    check: () =>
      t.value.trim() ? null : { el: t, msg: 'Las instrucciones de Capi no pueden quedar vacías.' },
  };
}

function toolsBox(selected) {
  const box = $('div', 'tools'),
    names = [...TOOL_ORDER, ...selected.filter((n) => !TOOL_ORDER.includes(n))],
    cbs = [];
  for (const n of names) {
    const l = $('label', 'tool'),
      cb = $('input');
    cb.type = 'checkbox';
    cb.value = n;
    cb.checked = selected.includes(n);
    l.title = n;
    l.append(cb, document.createTextNode(' ' + toolLabel(n)));
    box.append(l);
    cbs.push(cb);
  }
  return { box, read: () => cbs.filter((c) => c.checked).map((c) => c.value) };
}

function agentCard(key, a) {
  const who = capName(key),
    c = $('div', 'card tcard');
  c.style.setProperty('--c', COL[who] || '#8A8780');
  c.classList.add('tinted');
  const desc = area(a.description, 3),
    prompt = area(a.prompt, 7),
    model = $('select'),
    tools = toolsBox(Array.isArray(a.tools) ? a.tools : []);
  const opts = MODELOS.some(([v]) => v === a.model) || !a.model ? MODELOS : [...MODELOS, [a.model, a.model]];
  for (const [v, l] of opts) {
    const o = $('option', null, l);
    o.value = v;
    model.append(o);
  }
  model.value = a.model || 'sonnet';
  const chip = $('span', 'tm-chip', model.value),
    head = $('div', 'tm-head'),
    tt = $('div', 'tm-id');
  model.addEventListener('change', () => (chip.textContent = model.value));
  tt.append($('b', null, who), $('span', null, ROLE[who] || 'Bicho'));
  head.append(av(who), tt, chip);
  c.classList.add('tm-agent');
  c.append(
    head,
    field('Cuándo usarlo', desc, 'Capi lee esto para decidir a quién le encarga cada cosa'),
    field('Personalidad e instrucciones', prompt),
    field('Modelo', model),
    field('Herramientas', tools.box, 'Lo que este bicho puede hacer'),
  );
  const read = () => ({
    description: desc.value,
    prompt: prompt.value,
    model: model.value,
    tools: tools.read(),
  });
  const check = () =>
    !desc.value.trim()
      ? { el: desc, msg: `Falta la descripción de ${who}.` }
      : !prompt.value.trim()
        ? { el: prompt, msg: `Faltan las instrucciones de ${who}.` }
        : !tools.read().length
          ? { el: tools.box, msg: `${who} necesita al menos una herramienta.` }
          : null;
  return { key, el: c, read, check };
}

function setStatus(msg, kind) {
  const s = teamView && teamView.querySelector('.tstatus');
  if (s) {
    s.textContent = msg || '';
    s.className = 'tstatus ' + (kind || '');
  }
}

function collectTeam() {
  const parts = [teamForm.capi, ...teamForm.agents];
  for (const p of parts) {
    const e = p.check();
    if (e) {
      e.el.classList.add('bad');
      e.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return { error: e.msg };
    }
  }
  return {
    data: {
      agents: Object.fromEntries(teamForm.agents.map((p) => [p.key, p.read()])),
      capi: teamForm.capi.read(),
      sobre: teamForm.about.read(),
    },
  };
}

async function saveTeam(btn) {
  const { error, data } = collectTeam();
  if (error) return setStatus(error, 'err');
  btn.disabled = true;
  setStatus('Guardando…');
  try {
    const r = await window.team.save(data);
    if (!r.ok) return setStatus('No se guardó: ' + r.error, 'err');
    teamView.classList.remove('dirty');
    setStatus('Guardado: se aplica en la próxima tarea.', 'ok');
  } catch (e) {
    setStatus('No se guardó: ' + (e.message || e), 'err');
  } finally {
    btn.disabled = false;
  }
}

function teamBar() {
  const bar = $('div', 'tbar'),
    save = $('button', 'pri', 'Guardar'),
    reload = $('button', null, 'Descartar cambios'),
    orig = $('button', null, 'Restaurar original');
  save.onclick = () => saveTeam(save);
  reload.onclick = () => {
    if (!teamView.classList.contains('dirty') || confirm('¿Descartar los cambios sin guardar?'))
      openTeam(true);
  };
  orig.onclick = async () => {
    if (!confirm('¿Cargar la configuración original del equipo? No se aplica hasta que pulses Guardar.'))
      return;
    const d = await window.team.original();
    if (!d.ok) return setStatus('No pude leer el original: ' + d.error, 'err');
    fillTeam(d);
    teamView.classList.add('dirty');
    setStatus('Original cargado. Pulsa Guardar para aplicarlo.', 'warn');
  };
  bar.append(save, reload, orig, $('span', 'tstatus'), $('span', 'tdirty', 'Cambios sin guardar'));
  return bar;
}

function fillTeam(d) {
  const body = teamView.querySelector('.tbody');
  body.replaceChildren();
  if (!d.ok) {
    body.append($('div', 'card err-card', 'No pude leer la configuración del equipo: ' + d.error));
    teamForm = null;
    return;
  }
  teamForm = {
    about: aboutCard(d.sobre),
    capi: capiCard(d.capi),
    agents: Object.entries(d.agents || {})
      .filter(([, a]) => a && typeof a === 'object')
      .map(([k, a]) => agentCard(k, a)),
  };
  const grid = $('div', 'agents tm-grid');
  teamForm.agents.forEach((p) => grid.append(p.el));
  body.append(teamForm.about.el, teamForm.capi.el, $('h2', 'tm-h2', 'Los bichos'), grid);
}

async function openTeam(reload) {
  const M = document.getElementById('main');
  if (!teamView) {
    teamView = $('div', 'team tm-view');
    teamView.append(
      $('h1', null, 'Equipo'),
      $(
        'p',
        'sub',
        'Adapta a los bichos a ti: cuándo usar a cada uno, cómo hablan, qué modelo usan y qué pueden hacer.',
      ),
      teamBar(),
      $('div', 'tbody'),
    );
    teamView.addEventListener('input', (e) => {
      teamView.classList.add('dirty');
      const bad = e.target.closest('.bad');
      if (bad) bad.classList.remove('bad');
      setStatus('');
    });
    reload = true;
  }
  M.replaceChildren(teamView);
  if (reload) {
    setStatus('Cargando…');
    fillTeam(await window.team.load());
    teamView.classList.remove('dirty');
    setStatus('');
  }
}
