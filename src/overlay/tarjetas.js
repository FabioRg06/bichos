// Tarjetas que esperan al humano, de a una: permisos (ask), planes (ask + plan) y preguntas con opciones.
function mkCard(who) {
  const el = document.createElement('div');
  el.className = 'card';
  const b = document.createElement('b');
  b.textContent = who;
  b.style.color = mix(S[who].ch.col, '#000000', 0.25);
  el.appendChild(b);
  document.body.appendChild(el);
  hoverable(el);
  el._who = who;
  return el;
}
function btn(text, cls, onclick) {
  const b = document.createElement('button');
  b.textContent = text;
  if (cls) b.className = cls;
  b.onclick = onclick;
  return b;
}

function askButtons(q, done) {
  const row = document.createElement('div');
  row.className = 'row';
  const [no, yes] = q.plan ? ['Cambiar', 'Aprobar plan'] : ['No', 'Sí, dale'];
  row.append(
    btn(no, 'no', () => done(false, () => window.bichos.answer(q.id, false))),
    btn(yes, 'yes', () => done(true, () => window.bichos.answer(q.id, true))),
  );
  return row;
}

function preguntaBody(q, done) {
  const frag = document.createDocumentFragment(),
    responder = (texto) => done(true, () => window.bichos.answerText(q.id, texto));
  if (q.opciones.length) {
    const ops = document.createElement('div');
    ops.className = 'ops';
    for (const o of q.opciones) ops.append(btn(o, null, () => responder(o)));
    frag.append(ops);
  }
  const row = document.createElement('div');
  row.className = 'row libre';
  const inp = document.createElement('input');
  inp.type = 'text';
  inp.maxLength = 1000;
  inp.placeholder = q.opciones.length ? 'U otra respuesta…' : 'Tu respuesta…';
  const enviar = () => {
    const v = inp.value.trim();
    if (v) responder(v);
    else inp.focus();
  };
  // La overlay no toma el foco por defecto: se pide al tocar el campo para poder escribir.
  inp.addEventListener('pointerdown', () => {
    window.bichos.focus(true);
    setTimeout(() => inp.focus(), 50);
  });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') enviar();
  });
  row.append(inp, btn('Enviar', 'yes', enviar));
  frag.append(row);
  return frag;
}

function nextAsk() {
  if (askEl || !askQ.length) return;
  const q = askQ.shift(),
    el = mkCard(q.who);
  askEl = el;
  el._id = q.id;
  if (q.plan) el.classList.add('plan');
  const t = document.createElement('div');
  t.className = 'q';
  t.textContent = q.text;
  el.appendChild(t);
  const done = (ok, responder) => {
    responder();
    drop(el);
    askEl = null;
    if (q.cmd === 'pregunta' && !inputEl) window.bichos.focus(false);
    set(q.who, ok ? 'maximo' : 'error', 1500);
    nextAsk();
  };
  el.appendChild(q.cmd === 'pregunta' ? preguntaBody(q, done) : askButtons(q, done));
  if (bubWho === q.who) {
    bub.classList.remove('on');
    bubWho = null;
  }
  if (tipWho === q.who) hideTip();
  set(q.who, 'pensando', 0, true);
  presencia();
  posNear(el, q.who);
}
function closeAsk(id) {
  if (askEl && askEl._id === id) {
    if (askEl.querySelector('.libre') && !inputEl) window.bichos.focus(false);
    drop(askEl);
    askEl = null;
    nextAsk();
  } else askQ = askQ.filter((q) => q.id !== id);
}
