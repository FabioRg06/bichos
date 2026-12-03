// Estado compartido de la escena y primitivas: posición, dibujo, estados temporales y burbuja.
const bub = document.getElementById('bubble'),
  bw = document.getElementById('bw'),
  bt = document.getElementById('bt');
const S = {},
  hovered = new Set();
let bubT,
  idleT,
  bubWho = null,
  dragging = false,
  inputEl = null,
  askQ = [],
  askEl = null;
const SZ = 80,
  clamp = (v, a, b) => Math.min(Math.max(v, a), b);
function mouse() {
  window.bichos.mouse(hovered.size > 0 || dragging);
}
function hoverable(el) {
  el.addEventListener('mouseenter', () => {
    hovered.add(el);
    mouse();
  });
  el.addEventListener('mouseleave', () => {
    hovered.delete(el);
    mouse();
  });
}
function drop(el) {
  if (!el) return;
  hovered.delete(el);
  el.remove();
  mouse();
}
function place(n) {
  const o = S[n];
  o.x = clamp(o.x, 0, innerWidth - SZ);
  o.y = clamp(o.y, 0, innerHeight - SZ);
  o.el.style.left = o.x + 'px';
  o.el.style.top = o.y + 'px';
  if (bubWho === n) posNear(bub, n, true);
  if (askEl && askEl._who === n) posNear(askEl, n);
  if (inputEl && n === 'Capi') posNear(inputEl, n);
  if (tipWho === n) posNear(tip, n);
}
function save() {
  const p = {};
  for (const n in S) p[n] = { x: S[n].x, y: S[n].y };
  window.bichos.savePos(p);
}
function posNear(el, n, tail) {
  const o = S[n],
    w = el.offsetWidth,
    h = el.offsetHeight,
    cx = o.x + SZ / 2,
    left = clamp(cx - w / 2, 4, innerWidth - w - 4),
    below = o.y - h - 16 < 0;
  el.classList.toggle('below', below);
  el.style.left = left + 'px';
  el.style.top = (below ? o.y + SZ + 16 : o.y - h - 16) + 'px';
  if (tail) el.style.setProperty('--tail', cx - left - 8 + 'px');
}
function draw(n) {
  const o = S[n];
  o.fig.innerHTML = cell(o.ch, o.state);
}
// 'normal' significa "su estado de fondo": trabajando si tiene una tarea abierta (ver base() en estado.js)
function set(n, s, ms, stay) {
  const o = S[n];
  clearTimeout(o.t);
  if (s === 'normal') s = base(n);
  o.state = s;
  o.temp = !stay && s !== base(n);
  draw(n);
  if (o.temp)
    o.t = setTimeout(() => {
      o.temp = false;
      o.state = base(n);
      draw(n);
    }, ms);
}
function say(n, text, ms) {
  if (askEl && askEl._who === n) return;
  if (!asomar(n, ms)) return;
  bubWho = n;
  bw.textContent = n;
  bw.style.color = mix(S[n].ch.col, '#000000', 0.25);
  bt.textContent = text;
  bub.classList.add('on');
  bub.classList.toggle('hush', tipWho === n);
  posNear(bub, n, true);
  clearTimeout(bubT);
  bubT = setTimeout(() => {
    bub.classList.remove('on');
    bubWho = null;
  }, ms);
}
function wake() {
  clearTimeout(idleT);
  idleT = setTimeout(
    () =>
      Object.keys(S).forEach((n) => {
        if (!S[n].busy) set(n, 'descansando', 0, true);
      }),
    15 * 60 * 1000,
  );
}
function anim(el, cls, ms) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}
