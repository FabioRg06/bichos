'use strict';
// Forma PROVISIONAL de Bit: el otro Bit la está rediseñando en src/overlay/personajes.js. Para sincronizar, cambia solo esto
// (el color sale de COL.Bit en app.js). eyes = [x, y, separación, escala] dentro del viewBox 0 0 200 200.
const BIT_AVATAR = {
  eyes: [100, 124, 20, 1],
  body: (
    c,
  ) => `<polygon points="100,30 172,164 28,164" fill="${c.m}" stroke="${c.m}" stroke-width="12" stroke-linejoin="round"/>
  <path d="M70 146l-9 7l9 7M130 146l9 7l-9 7" stroke="${c.d}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
};

const avHex = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
const avMix = (a, b, t) => {
  const A = avHex(a),
    B = avHex(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};
const avPoly = (n, cx, cy, r, rot) =>
  Array.from({ length: n }, (_, i) => {
    const a = rot + (i * 2 * Math.PI) / n;
    return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1);
  }).join(' ');
const AV_STAR = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2 - Math.PI / 2,
    j = [0, 12, -6, 9, -3, 14, 2, -8, 7, 0, 11, -6, 4, 9][i >> 1],
    r = i % 2 ? 50 : 72 + j;
  return (100 + r * Math.cos(a)).toFixed(1) + ',' + (108 + r * Math.sin(a)).toFixed(1);
}).join(' ');

const AV_SHAPES = {
  Capi: {
    eyes: [100, 112, 22, 1],
    body: (
      c,
    ) => `<polygon points="${avPoly(5, 100, 108, 70, -Math.PI / 2)}" fill="${c.m}" stroke="${c.m}" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="72,46 72,20 86,33 100,12 114,33 128,20 128,46" fill="#F5B800" stroke="#F5B800" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="36" r="5" fill="#E24B4A"/>`,
  },
  Bit: BIT_AVATAR,
  Bolo: {
    eyes: [100, 102, 22, 1.1],
    body: (
      c,
    ) => `<circle cx="100" cy="105" r="66" fill="${c.m}"/><path d="M36 86Q100 62 164 86" stroke="${c.d}" stroke-width="6" fill="none"/>
    <ellipse cx="68" cy="66" rx="15" ry="8" fill="#fff" opacity=".35" transform="rotate(-35 68 66)"/>`,
  },
  Zapi: {
    eyes: [104, 92, 14, 0.8],
    body: (c) =>
      `<polygon points="118,14 48,114 92,114 70,188 156,80 112,80 136,14" fill="${c.m}" stroke="${c.m}" stroke-width="10" stroke-linejoin="round"/>`,
  },
  Luma: {
    eyes: [100, 110, 20, 1],
    body: (c) =>
      `<polygon points="${AV_STAR}" fill="${c.m}" stroke="${c.m}" stroke-width="6" stroke-linejoin="round"/>`,
  },
  Glup: {
    eyes: [100, 102, 22, 1],
    body: (c) =>
      `<polygon points="100,20 176,104 100,188 24,104" fill="${c.m}" stroke="${c.m}" stroke-width="14" stroke-linejoin="round"/>`,
  },
  Champi: {
    eyes: [100, 106, 22, 1],
    body: (
      c,
    ) => `<polygon points="${avPoly(6, 100, 106, 72, 0)}" fill="${c.m}" stroke="${c.m}" stroke-width="12" stroke-linejoin="round"/>
    <polygon points="${avPoly(6, 100, 106, 54, 0)}" fill="none" stroke="${c.l}" stroke-width="3" stroke-linejoin="round" opacity=".7"/>`,
  },
  Nube: {
    eyes: [106, 124, 24, 1],
    body: (c) =>
      `<rect x="20" y="78" width="160" height="94" rx="47" fill="${c.m}"/><path d="M38 94Q70 58 118 80Q94 34 28 40Z" fill="${c.d}"/><circle cx="28" cy="40" r="8" fill="${c.l}"/>`,
  },
  Humano: {
    eyes: null,
    body: (c) =>
      `<circle cx="100" cy="72" r="38" fill="${c.m}"/><path d="M30 186Q30 120 100 120Q170 120 170 186Z" fill="${c.m}"/>`,
  },
};

function avEyes([x, y, d, s], k) {
  const eye = (cx) =>
    `<circle cx="${cx}" cy="${y}" r="${15 * s}" fill="#fff"/><circle cx="${cx + 3 * s}" cy="${y + 2 * s}" r="${7.5 * s}" fill="${k}"/>`;
  return eye(x - d) + eye(x + d);
}

function avatarSVG(who) {
  const sh = AV_SHAPES[who] || AV_SHAPES.Humano,
    m = who === 'Humano' ? '#8A8780' : COL[who] || '#8A8780';
  const c = { m, d: avMix(m, '#000000', 0.35), l: avMix(m, '#ffffff', 0.5), k: avMix(m, '#000000', 0.72) };
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${sh.body(c)}${sh.eyes ? avEyes(sh.eyes, c.k) : ''}</svg>`;
}

function av(who, cls) {
  const a = $('div', 'av' + (cls ? ' ' + cls : ''));
  a.innerHTML = avatarSVG(who);
  a.title = who === 'Humano' ? 'Tú' : who;
  return a;
}
