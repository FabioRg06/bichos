const H = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
const mix = (a, b, t) => {
  const A = H(a),
    B = H(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};
const st = (x, y, r) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
let lp = [];
for (let i = 0; i < 28; i++) {
  const a = (i / 28) * Math.PI * 2 - Math.PI / 2,
    j = [0, 12, -6, 9, -3, 14, 2, -8, 7, 0, 11, -6, 4, 9][i >> 1],
    r = i % 2 ? 50 : 72 + j;
  lp.push((100 + r * Math.cos(a)).toFixed(1) + ',' + (108 + r * Math.sin(a)).toFixed(1));
}
const hx = (cx, cy, r) =>
  [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = (i * Math.PI) / 3;
      return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1);
    })
    .join(' ');
const sw = (x, k) =>
  `<circle cx="${x}" cy="0" r="12" fill="#fff" stroke="${k}" stroke-width="2"/><g class="sp"><path d="M${x} -7A7 7 0 1 1 ${x - 7} 0A4 4 0 1 1 ${x} 4" stroke="${k}" stroke-width="2.2" fill="none" stroke-linecap="round"/></g><circle cx="${x}" cy="0" r="2" fill="${k}"/>`;
const FONT = 'font-family:Segoe UI,sans-serif;font-weight:600';
const C = [
  {
    n: 'Capi',
    col: '#2F6FDE',
    idle: 'a-proud',
    f: [100, 114, 1],
    say: [
      '¡Equipo, a sus puestos!',
      'Yo coordino, ustedes brillan.',
      'Reporte: todo bajo control.',
      'Nadie se queda atrás en este sprint.',
    ],
    b: (c) =>
      `<polygon points="100,38 168.5,87.8 142.3,168.2 57.7,168.2 31.5,87.8" fill="${c.m}" stroke="${c.m}" stroke-width="12" stroke-linejoin="round"/><path d="M44 92L100 52" stroke="${c.l}" stroke-width="5" stroke-linecap="round"/><polygon points="72,46 72,20 86,33 100,12 114,33 128,20 128,46" fill="#F5B800" stroke="#F5B800" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="36" r="4.5" fill="#E24B4A"/><circle cx="86" cy="40" r="3" fill="#fff"/><circle cx="114" cy="40" r="3" fill="#fff"/><path d="${st(146, 150, 10)}" fill="#F5B800"/>`,
    nf: (c) =>
      `<path d="M-30 -14L-8 -12M10 -18L30 -12" stroke="${c.k}" stroke-width="4" stroke-linecap="round"/><g class="ey"><path d="M-27 -4A8.5 9 0 0 0 -10 -4Z" fill="${c.k}"/><path d="M10 -4A8.5 9 0 0 0 27 -4Z" fill="${c.k}"/></g><path d="M0 14C-8 8 -22 10 -27 20C-18 16 -8 20 0 17C8 20 18 16 27 20C22 10 8 8 0 14Z" fill="${c.k}"/><path d="M-8 26Q0 31 8 26" stroke="${c.k}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  },
  {
    n: 'Bit',
    col: '#0EA5B7',
    idle: 'a-nod',
    f: [100, 128, 0.85],
    say: [
      'Primero que funcione, luego que se entienda.',
      '¿Quién escribió esta función de 400 líneas?',
      'Menos código, menos bugs.',
      'Dame el repo y te lo dejo limpio.',
    ],
    b: (c) =>
      `<polygon points="100,26 176,168 24,168" fill="${c.m}" stroke="${c.m}" stroke-width="12" stroke-linejoin="round"/><path d="M93 42L46 130" stroke="${c.l}" stroke-width="5" stroke-linecap="round"/><path d="M62 146l-8 7l8 7M80 146l8 7l-8 7M75 142l-8 22" stroke="${c.d}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    nf: (c) =>
      `<path d="M-30 -19L-10 -19M10 -19L30 -16" stroke="${c.k}" stroke-width="3.5" stroke-linecap="round"/><rect x="-31" y="-10" width="23" height="17" rx="4" fill="#fff" stroke="${c.k}" stroke-width="3"/><rect x="8" y="-10" width="23" height="17" rx="4" fill="#fff" stroke="${c.k}" stroke-width="3"/><path d="M-8 -3L8 -3" stroke="${c.k}" stroke-width="3"/><g class="ey"><circle cx="-18" cy="-1" r="3.8" fill="${c.k}"/><circle cx="20" cy="-1" r="3.8" fill="${c.k}"/></g><path d="M-8 23L5 23Q10 23 12 19" stroke="${c.k}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  },
  {
    n: 'Bolo',
    col: '#F26B3A',
    idle: 'a-bounce',
    f: [92, 118, 1],
    say: ['¡¿Qué hacemos?! ¡¿Qué hacemos?!', '¡Boing! Estoy listo.', '¡Otra vez, otra vez!'],
    b: (c) =>
      `<circle cx="100" cy="105" r="60" fill="${c.m}"/><path d="M42 86Q100 64 158 86" stroke="${c.d}" stroke-width="5" fill="none"/><path d="M130 50Q154 105 130 160" stroke="${c.d}" stroke-width="5" fill="none"/><ellipse cx="70" cy="70" rx="15" ry="8" fill="#fff" opacity=".35" transform="rotate(-35 70 70)"/>`,
    nf: (c) =>
      `<g class="ey"><circle cx="-20" cy="-2" r="13" fill="#fff" stroke="${c.k}" stroke-width="2"/><circle cx="20" cy="-2" r="13" fill="#fff" stroke="${c.k}" stroke-width="2"/><circle cx="-15" cy="1" r="6" fill="${c.k}"/><circle cx="24" cy="-6" r="6" fill="${c.k}"/></g><path d="M-18 18Q0 44 18 18Z" fill="${c.k}"/><ellipse cx="2" cy="30" rx="7" ry="4" fill="#F0997B"/>`,
  },
  {
    n: 'Zapi',
    col: '#F5B800',
    idle: 'a-twitch',
    f: [104, 95, 0.75],
    say: ['¿Ya? ¿Ya terminamos?', 'Rápido, que se enfría.', 'No me hagas esperar.'],
    b: (c) =>
      `<polygon points="118,18 52,112 94,112 72,184 152,82 110,82 134,18" fill="${c.m}" stroke="${c.m}" stroke-width="10" stroke-linejoin="round"/><path d="M120 30L72 98" stroke="${c.l}" stroke-width="4" stroke-linecap="round"/><path class="tw" d="M164 120l10 -5l-4 10z" fill="${c.d}"/><path class="tw" d="M36 60l10 -3l-5 9z" fill="${c.d}" style="animation-delay:.5s"/>`,
    nf: (c) =>
      `<path d="M-30 -14L-10 -6M30 -14L10 -6" stroke="${c.k}" stroke-width="4.5" stroke-linecap="round"/><g class="ey"><ellipse cx="-19" cy="2" rx="7" ry="5" fill="${c.k}"/><ellipse cx="19" cy="2" rx="7" ry="5" fill="${c.k}"/></g><path d="M-12 20Q4 26 16 14" stroke="${c.k}" stroke-width="3.5" fill="none" stroke-linecap="round"/><rect x="1" y="20" width="5" height="5" fill="#fff"/>`,
  },
  {
    n: 'Luma',
    col: '#9B6BF2',
    idle: 'a-wob',
    f: [100, 110, 0.9],
    say: ['Tengo una idea rarísima…', 'Esto pide más color.', '¿Y si lo ponemos al revés?'],
    b: (c) =>
      `<polygon points="${lp.join(' ')}" fill="${c.m}" stroke="${c.m}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="94" cy="50" rx="30" ry="10" fill="${c.d}" transform="rotate(-12 94 50)"/><circle cx="92" cy="39" r="4" fill="${c.d}"/>`,
    nf: (c) =>
      `<g class="ey"><circle cx="-18" cy="0" r="14" fill="#fff" stroke="${c.k}" stroke-width="2"/><circle cx="-14" cy="2" r="6" fill="${c.k}"/><circle cx="20" cy="2" r="5" fill="${c.k}"/></g><path d="M12 -12Q20 -20 30 -10" stroke="${c.k}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-14 24q7 -7 14 0q7 7 14 0" stroke="${c.k}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  },
  {
    n: 'Glup',
    col: '#2BB673',
    idle: 'a-lean',
    f: [100, 102, 1],
    say: ['Psst… ¿supiste lo último?', 'Yo no escuché nada… o sí.', 'Cuéntame, no le digo a nadie.'],
    b: (c) =>
      `<polygon points="100,24 172,104 100,184 28,104" fill="${c.m}" stroke="${c.m}" stroke-width="14" stroke-linejoin="round"/><path d="M92 34L46 86" stroke="${c.l}" stroke-width="5" stroke-linecap="round"/><polygon points="100,46 150,104 100,162 50,104" fill="none" stroke="${c.d}" stroke-width="2" stroke-dasharray="4 6" opacity=".6"/>`,
    nf: (c) =>
      `<g class="ey"><circle cx="-18" cy="0" r="11" fill="#fff"/><circle cx="18" cy="0" r="11" fill="#fff"/><circle cx="-12" cy="0" r="5.5" fill="${c.k}"/><circle cx="24" cy="0" r="5.5" fill="${c.k}"/></g><path d="M8 -18Q18 -24 28 -16" stroke="${c.k}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="2" cy="22" rx="5" ry="7" fill="${c.k}"/>`,
  },
  {
    n: 'Champi',
    col: '#E2483D',
    idle: 'a-sway',
    f: [100, 108, 0.95],
    say: [
      'Siento buenas vibras en este código.',
      'Todo está conectado.',
      'Respira… el bug también es parte del viaje.',
    ],
    b: (c) =>
      `<g class="orb"><ellipse cx="100" cy="106" rx="90" ry="24" fill="none" stroke="${c.d}" stroke-width="2.5" stroke-dasharray="3 7" transform="rotate(-18 100 106)"/><circle cx="186" cy="80" r="6" fill="${c.l}"/></g><polygon points="${hx(100, 106, 68)}" fill="${c.m}" stroke="${c.m}" stroke-width="12" stroke-linejoin="round"/><polygon points="${hx(100, 106, 52)}" fill="none" stroke="${c.l}" stroke-width="2.5" stroke-linejoin="round" opacity=".7"/>`,
    nf: (c) =>
      `${sw(-18, c.k)}${sw(18, c.k)}<path d="M0 -34L6 -26L0 -18L-6 -26Z" fill="${c.l}"/><path d="M-10 22Q0 31 10 22" stroke="${c.k}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  },
  {
    n: 'Nube',
    col: '#F48FB1',
    idle: 'a-float',
    f: [110, 126, 1],
    say: ['Cinco minutitos más…', 'Sin afán, todo llega.', 'Mmm… ¿ya es de noche?'],
    b: (c) =>
      `<rect x="26" y="84" width="148" height="84" rx="42" fill="${c.m}"/><path d="M40 112Q40 96 58 92" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".4"/><path d="M42 98Q72 66 116 86Q94 44 34 48Z" fill="${c.d}"/><circle cx="34" cy="48" r="7" fill="${c.l}"/>`,
    nf: (c) =>
      `<path d="M-28 0A8 8 0 0 0 -12 0ZM12 0A8 8 0 0 0 28 0Z" fill="${c.k}"/><path d="M-30 0L-10 0M10 0L30 0" stroke="${c.k}" stroke-width="3" stroke-linecap="round"/><ellipse cx="0" cy="20" rx="5" ry="6" fill="${c.k}"/><ellipse cx="-30" cy="13" rx="7" ry="4" fill="#fff" opacity=".45"/><ellipse cx="30" cy="13" rx="7" ry="4" fill="#fff" opacity=".45"/>`,
  },
];
const SL = (d, k, w) =>
  `<path d="${d}" stroke="${k}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const E = {
  pensando: {
    a: 's-think',
    f: (c) =>
      `<circle cx="-18" cy="0" r="11" fill="#fff" stroke="${c.k}" stroke-width="2"/><circle cx="18" cy="0" r="11" fill="#fff" stroke="${c.k}" stroke-width="2"/><circle cx="-14" cy="-5" r="5" fill="${c.k}"/><circle cx="22" cy="-5" r="5" fill="${c.k}"/>${SL('M-28 -16L-10 -14', c.k, 3)}${SL('M8 -20Q18 -28 28 -20', c.k, 3)}${SL('M-6 24L12 19', c.k, 3.5)}`,
    x: (c) =>
      `<circle cx="140" cy="62" r="3" fill="${c.k}"/><circle cx="150" cy="50" r="5" fill="#fff" stroke="${c.k}" stroke-width="2"/><ellipse cx="170" cy="28" rx="22" ry="15" fill="#fff" stroke="${c.k}" stroke-width="2"/><circle class="dt" cx="161" cy="28" r="2.8" fill="${c.k}"/><circle class="dt" style="animation-delay:.2s" cx="170" cy="28" r="2.8" fill="${c.k}"/><circle class="dt" style="animation-delay:.4s" cx="179" cy="28" r="2.8" fill="${c.k}"/>`,
  },
  error: {
    a: 's-err',
    f: (c) =>
      `${SL('M-25 -7L-11 7M-11 -7L-25 7', c.k, 4)}<circle cx="18" cy="0" r="10" fill="#fff" stroke="${c.k}" stroke-width="3"/><circle cx="18" cy="0" r="2.5" fill="${c.k}"/>${SL('M-14 24l7 -5l7 5l7 -5l7 5', c.k, 3.5)}`,
    x: (c) =>
      `<rect class="gl" x="30" y="78" width="70" height="7" fill="#E24B4A" opacity=".75"/><rect class="gl" style="animation-delay:.15s" x="96" y="124" width="64" height="6" fill="#1D9E75" opacity=".75"/><rect class="gl" x="50" y="152" width="40" height="5" fill="#378ADD" opacity=".75"/><polygon class="tw" points="172,14 192,46 152,46" fill="#E24B4A" stroke="#E24B4A" stroke-width="4" stroke-linejoin="round"/><text x="172" y="42" text-anchor="middle" style="fill:#fff;${FONT};font-size:22px">!</text>`,
  },
  maximo: {
    a: 's-max',
    f: (c) =>
      `${SL('M-30 -16L-10 -7M30 -16L10 -7', c.k, 4.5)}<ellipse cx="-18" cy="2" rx="7" ry="8" fill="${c.k}"/><ellipse cx="18" cy="2" rx="7" ry="8" fill="${c.k}"/><circle cx="-20" cy="0" r="2.4" fill="#fff"/><circle cx="16" cy="0" r="2.4" fill="#fff"/><path d="M-15 16Q0 12 15 16Q13 38 0 38Q-13 38 -15 16Z" fill="${c.k}"/><rect x="-11" y="15" width="22" height="5" rx="1" fill="#fff"/>`,
    x: (c) =>
      `${SL('M22 70L6 62M18 104L2 104M22 140L8 148M178 70L194 62M182 104L198 104M178 140L192 148', c.d, 4.5)}<path class="tw" d="M154 40q-6 10 0 14q6 -4 0 -14Z" fill="#85B7EB"/><path class="tw" style="animation-delay:.6s" d="M46 36q-5 8 0 11q5 -3 0 -11Z" fill="#85B7EB"/>`,
  },
  descansando: {
    a: 's-rest',
    f: (c) =>
      `${SL('M-28 0Q-20 7 -12 0M12 0Q20 7 28 0', c.k, 3.5)}<ellipse cx="0" cy="20" rx="3.5" ry="4.5" fill="${c.k}"/><ellipse cx="-30" cy="12" rx="7" ry="4" fill="#fff" opacity=".4"/><ellipse cx="30" cy="12" rx="7" ry="4" fill="#fff" opacity=".4"/>`,
    x: (c) =>
      `<text class="z" x="150" y="56" style="fill:${c.d};${FONT};font-size:18px">z</text><text class="z" style="animation-delay:1.2s;fill:${c.d};${FONT};font-size:24px" x="166" y="36">Z</text>`,
  },
  feliz: {
    a: 's-happy',
    f: (c) =>
      `${SL('M-28 4Q-20 -10 -12 4M12 4Q20 -10 28 4', c.k, 4)}<path d="M-16 15Q0 40 16 15Z" fill="${c.k}"/><ellipse cx="0" cy="27" rx="6" ry="4" fill="#F0997B"/><ellipse cx="-31" cy="14" rx="7" ry="4" fill="#ED93B1" opacity=".8"/><ellipse cx="31" cy="14" rx="7" ry="4" fill="#ED93B1" opacity=".8"/>`,
    x: (c) =>
      `<path class="tw" d="${st(30, 46, 9)}" fill="#EF9F27"/><path class="tw" style="animation-delay:.4s" d="${st(172, 38, 11)}" fill="#EF9F27"/><path class="tw" style="animation-delay:.8s" d="${st(174, 152, 7)}" fill="#EF9F27"/><path class="tw" style="animation-delay:.2s" d="${st(24, 142, 6)}" fill="#EF9F27"/>`,
  },
};
function cell(ch, s) {
  const m = ch.col,
    c = { m, d: mix(m, '#000000', 0.35), l: mix(m, '#ffffff', 0.5), k: mix(m, '#000000', 0.72) },
    [fx, fy, sc] = ch.f,
    e = E[s];
  return `<svg viewBox="0 0 200 200"><ellipse cx="100" cy="190" rx="46" ry="6" fill="#000" opacity=".18"/><g class="b ${e ? e.a : ch.idle}">${ch.b(c)}<g transform="translate(${fx} ${fy}) scale(${sc})">${e ? e.f(c) : ch.nf(c)}</g></g>${e ? e.x(c) : ''}</svg>`;
}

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
C.forEach((ch, i) => {
  const el = document.createElement('div'),
    fig = document.createElement('div');
  el.className = 'slot out';
  fig.className = 'fig';
  el.style.setProperty('--c', ch.col);
  el.appendChild(fig);
  document.body.appendChild(el);
  S[ch.n] = {
    el,
    fig,
    ch,
    state: 'normal',
    t: null,
    temp: false,
    busy: false,
    visto: false,
    since: 0,
    stat: null,
    x: innerWidth - 16 - (C.length - i) * (SZ + 2),
    y: innerHeight - SZ - 4,
  };
  draw(ch.n);
  place(ch.n);
  hoverable(el);
  let sx,
    sy,
    ox,
    oy,
    moved = false;
  el.addEventListener('mouseenter', () => tipSoon(ch.n));
  el.addEventListener('mouseleave', hideTip);
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    hideTip();
    window.bichos.results();
  });
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    hideTip();
    el.setPointerCapture(e.pointerId);
    sx = e.clientX;
    sy = e.clientY;
    ox = S[ch.n].x;
    oy = S[ch.n].y;
    moved = false;
    dragging = true;
    mouse();
  });
  el.addEventListener('pointermove', (e) => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    el.classList.add('drag');
    S[ch.n].x = ox + dx;
    S[ch.n].y = oy + dy;
    place(ch.n);
  });
  el.addEventListener('pointerup', (e) => {
    if (e.button !== 0) return;
    dragging = false;
    el.classList.remove('drag');
    // si está trabajando, el clic solo muestra qué hace: no cambia su animación
    if (moved) soltar();
    else if (ch.n === 'Capi') openInput();
    else if (S[ch.n].busy) showTip(ch.n);
    else {
      wake();
      set(ch.n, 'feliz', 1800);
      say(ch.n, ch.say[Math.floor(Math.random() * ch.say.length)], 3500);
    }
    mouse();
  });
});
addEventListener('resize', () => {
  for (const n in S) place(n);
  acomodar();
});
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

const PROJ = {
  scroll:
    '<svg viewBox="0 0 40 40"><rect x="8" y="10" width="24" height="20" rx="3" fill="#F3E6CC" stroke="#8a6a3a" stroke-width="2"/><circle cx="8" cy="20" r="5" fill="#E6D3A8" stroke="#8a6a3a" stroke-width="2"/><circle cx="32" cy="20" r="5" fill="#E6D3A8" stroke="#8a6a3a" stroke-width="2"/><path d="M13 16h14M13 20h14M13 24h9" stroke="#8a6a3a" stroke-width="1.6"/><path d="M20 30v6" stroke="#E2483D" stroke-width="3"/></svg>',
  star: '<svg viewBox="0 0 40 40"><polygon points="20,3 25,15 38,15 27.5,23 31.5,36 20,28 8.5,36 12.5,23 2,15 15,15" fill="#F5B800" stroke="#a87b00" stroke-width="2" stroke-linejoin="round"/></svg>',
  paper:
    '<svg viewBox="0 0 40 40"><polygon points="3,20 37,5 27,35 19,24" fill="#fff" stroke="#1f1f1f" stroke-width="2" stroke-linejoin="round"/><path d="M19 24L37 5" stroke="#1f1f1f" stroke-width="1.6"/></svg>',
  bomb: '<svg viewBox="0 0 40 40"><circle cx="18" cy="23" r="13" fill="#2C2C2A"/><circle cx="13" cy="18" r="3" fill="#fff" opacity=".4"/><path d="M26 12q4 -6 9 -5" stroke="#8a6a3a" stroke-width="2.5" fill="none"/><circle cx="35" cy="7" r="3.5" fill="#EF9F27"/></svg>',
};
function center(n) {
  const o = S[n];
  return { x: o.x + SZ / 2, y: o.y + SZ / 2 };
}
function throwIt(from, to, item, text) {
  if (!S[from].visto || !S[to].visto) return;
  const a = center(from),
    b = center(to),
    el = document.createElement('div');
  el.className = 'proj';
  el.innerHTML = PROJ[item];
  document.body.appendChild(el);
  const dist = Math.hypot(b.x - a.x, b.y - a.y),
    h = Math.min(240, 70 + dist * 0.35),
    N = 30,
    fr = [],
    spin = item === 'paper' ? 0 : 540;
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      x = a.x + (b.x - a.x) * t - 18,
      y = a.y + (b.y - a.y) * t - h * 4 * t * (1 - t) - 18;
    fr.push({
      transform: `translate(${x}px,${y}px) rotate(${spin * t}deg) scale(${0.8 + 0.5 * Math.sin(Math.PI * t)})`,
    });
  }
  anim(S[from].el, 'kick', 350);
  el.animate(fr, {
    duration: Math.min(1500, 550 + dist * 0.6),
    easing: 'cubic-bezier(.3,.1,.7,.9)',
  }).onfinish = () => {
    el.remove();
    anim(S[to].el, item === 'bomb' ? 'boom' : 'hit', 500);
  };
}
function ripple(x, y) {
  const el = document.createElement('div');
  el.className = 'rip';
  el.style.left = x - 22 + 'px';
  el.style.top = y - 22 + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 700);
}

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
function nextAsk() {
  if (askEl || !askQ.length) return;
  const q = askQ.shift(),
    el = mkCard(q.who);
  askEl = el;
  el._id = q.id;
  const t = document.createElement('div');
  t.className = 'q';
  t.textContent = q.text;
  el.appendChild(t);
  const row = document.createElement('div');
  row.className = 'row';
  const no = document.createElement('button');
  no.textContent = 'No';
  no.className = 'no';
  const yes = document.createElement('button');
  yes.textContent = 'Sí, dale';
  yes.className = 'yes';
  row.append(no, yes);
  el.appendChild(row);
  const done = (ok) => {
    window.bichos.answer(q.id, ok);
    drop(el);
    askEl = null;
    set(q.who, ok ? 'maximo' : 'error', 1500);
    nextAsk();
  };
  yes.onclick = () => done(true);
  no.onclick = () => done(false);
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
    drop(askEl);
    askEl = null;
    nextAsk();
  } else askQ = askQ.filter((q) => q.id !== id);
}
// sigue: ts de una tarea terminada cuya conversación se continúa (claude --resume).
function openInput(sigue = null, titulo) {
  if (inputEl && inputEl._sigue === sigue) {
    inputEl.querySelector('textarea').focus();
    return;
  }
  if (inputEl) drop(inputEl);
  const el = mkCard('Capi');
  inputEl = el;
  el._sigue = sigue;
  const ta = document.createElement('textarea');
  ta.rows = 3;
  ta.maxLength = 2000;
  ta.placeholder = (sigue ? '¿Cómo seguimos?' : '¿Qué hacemos, equipo?') + ' (Enter envía, Esc cancela)';
  if (sigue) {
    const h = document.createElement('div');
    h.className = 'chk';
    h.textContent = 'Siguiendo: «' + (titulo || sigue) + '»';
    el.append(h);
  }
  const row = document.createElement('div');
  row.className = 'row';
  const cancel = document.createElement('button');
  cancel.textContent = 'Cancelar';
  cancel.className = 'no';
  const ok = document.createElement('button');
  ok.textContent = '¡A trabajar!';
  ok.className = 'yes';
  const lab = document.createElement('label');
  lab.className = 'chk';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = false;
  lab.append(cb, document.createTextNode(' Puede usar mi pantalla (computer use)'));
  row.append(cancel, ok);
  el.append(ta, lab, row);
  presencia();
  posNear(el, 'Capi');
  set('Capi', 'pensando', 0, true);
  window.bichos.focus(true);
  setTimeout(() => ta.focus(), 50);
  const close = () => {
    drop(el);
    inputEl = null;
    window.bichos.focus(false);
    set('Capi', 'normal');
    mouse();
  };
  const send = () => {
    const v = ta.value.trim();
    if (!v) {
      ta.classList.add('err');
      ta.placeholder = 'Escribe una tarea primero';
      return;
    }
    window.bichos.task(v, cb.checked, sigue);
    close();
    set('Capi', 'feliz', 2000);
    say(
      'Capi',
      sigue
        ? '¡Seguimos donde quedamos!'
        : cb.checked
          ? '¡Entendido! Con permiso de pantalla, reuniendo al equipo…'
          : '¡Entendido! Reuniendo al equipo…',
      4000,
    );
  };
  ok.onclick = send;
  cancel.onclick = close;
  ta.addEventListener('input', () => ta.classList.remove('err'));
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    } else if (e.key === 'Escape') close();
  });
}

window.bichos.on((d) => {
  wake();
  if (d.cmd === 'throw') return throwIt(d.from, d.to, d.item, d.text);
  if (d.cmd === 'ask') {
    askQ.push(d);
    return nextAsk();
  }
  if (d.cmd === 'askclose') return closeAsk(d.id);
  if (d.cmd === 'ripple') return ripple(d.x, d.y);
  if (d.cmd === 'input') return openInput(d.sigue || null, d.titulo);
  if (d.cmd === 'status') return statusVisto(d);
  if (d.cmd === 'vista') return aplicarVista(d);
  if (d.reset)
    Object.keys(S).forEach((n) => {
      if (S[n].state !== base(n) && !(askEl && askEl._who === n)) set(n, 'normal');
    });
  set(d.who, d.state, d.ms, d.stay);
  if (d.text) say(d.who, d.text, d.ms);
});
wake();
setTimeout(() => {
  set('Capi', 'feliz', 3000);
  say('Capi', '¡Escuadrón listo! Hazme clic para darnos una tarea.', 6000);
}, 800);
