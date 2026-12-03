// Objetos que se lanzan entre bichos y el aviso visual de clic de Bolo.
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
