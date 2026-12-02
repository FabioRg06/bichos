// Máquina de estados de cada bicho + narración en vivo + globito de hover.
// La alimentan los eventos {cmd:'status', who, text, busy} que manda el runner (corrida.py).
// Estados de fondo: libre (idle) → trabajando·pensando | trabajando·a tope. Las reacciones (feliz, error…) son temporales
// y al terminar vuelven al estado de fondo que devuelve base().

const ACTIVO =
  /^(Creando|Editando|Ejecutando|Escribiendo|Haciendo|Moviendo|Presionando|Desplazando|Abriendo|Encargando)/i;
const NARR_MIN_MS = 1500; // ritmo mínimo entre frases para que no parpadee
const NARR_FIN_MS = 4000; // cuánto se queda la última frase al terminar
let tipWho = null,
  tipT = null;
const tip = document.createElement('div');
tip.id = 'tip';
document.body.appendChild(tip);

function modoDe(texto) {
  return ACTIVO.test(texto || '') ? 'maximo' : 'pensando';
}

// Estado de fondo: lo que muestra el bicho cuando no está reaccionando a algo puntual.
function base(n) {
  const o = S[n];
  return o && o.busy ? o.modo || 'pensando' : 'normal';
}

function narrEl(n) {
  const o = S[n];
  if (!o.narr) {
    o.narr = document.createElement('div');
    o.narr.className = 'narr';
    o.el.appendChild(o.narr);
  }
  return o.narr;
}

function narrar(n, texto, fin) {
  const o = S[n],
    el = narrEl(n);
  clearTimeout(o.narrT);
  const mostrar = () => {
    o.narrAt = Date.now();
    el.replaceChildren();
    if (o.razon && !fin) {
      const r = document.createElement('i');
      r.textContent = o.razon;
      el.append(r);
    }
    const a = document.createElement('span');
    a.textContent = texto;
    el.append(a);
    el.classList.toggle('fin', !!fin);
    el.classList.add('on');
    if (fin) o.narrT = setTimeout(() => el.classList.remove('on'), NARR_FIN_MS);
  };
  const espera = NARR_MIN_MS - (Date.now() - (o.narrAt || 0));
  if (espera > 0) o.narrT = setTimeout(mostrar, espera);
  else mostrar();
}

function onStatus(d) {
  const o = S[d.who];
  if (!o) return;
  if (d.razon) {
    o.razon = d.razon;
    if (!d.text) {
      narrar(d.who, o.stat || 'Pensando…', false);
      if (tipWho === d.who) showTip(d.who);
      return;
    }
  }
  if (d.text) {
    o.stat = d.text;
    o.since = Date.now();
  }
  const antes = base(d.who);
  o.busy = d.busy === true;
  if (!o.busy) o.razon = '';
  if (o.busy) o.modo = modoDe(d.text);
  if (d.text) narrar(d.who, d.text, !o.busy);
  else if (!o.busy && o.narr) o.narr.classList.remove('on');
  if (!o.temp && base(d.who) !== antes)
    set(d.who, 'normal'); // 'normal' = su estado de fondo
  else if (!o.temp && o.busy && o.state !== o.modo) set(d.who, 'normal');
  if (tipWho === d.who) showTip(d.who);
}

function hace(ms) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `hace ${s} s` : `hace ${Math.round(s / 60)} min`;
}

function showTip(n) {
  const o = S[n];
  clearTimeout(tipT);
  tipWho = n;
  tip.replaceChildren();
  const b = document.createElement('b');
  b.textContent = n + (o.busy ? ' · trabajando' : ' · libre');
  b.style.color = mix(o.ch.col, '#000000', 0.25);
  const p = document.createElement('div');
  p.textContent = o.stat || (o.busy ? 'Trabajando…' : 'Sin encargo por ahora. Clic derecho: ver resultados.');
  tip.append(b);
  if (o.razon && o.busy) {
    const r = document.createElement('i');
    r.textContent = o.razon;
    tip.append(r);
  }
  tip.append(p);
  if (o.since) {
    const s = document.createElement('small');
    s.textContent = hace(Date.now() - o.since);
    tip.append(s);
  }
  tip.classList.add('on');
  if (o.narr) o.narr.classList.add('hush');
  posNear(tip, n);
}

function tipSoon(n) {
  clearTimeout(tipT);
  tipT = setTimeout(() => showTip(n), 350);
}

function hideTip() {
  clearTimeout(tipT);
  if (tipWho && S[tipWho].narr) S[tipWho].narr.classList.remove('hush');
  tipWho = null;
  tip.classList.remove('on');
}
