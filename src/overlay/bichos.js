// Crea a cada bicho en pantalla (arrastre y clics) y despacha los eventos que llegan del proceso principal.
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

window.bichos.on((d) => {
  wake();
  if (d.cmd === 'throw') return throwIt(d.from, d.to, d.item, d.text);
  if (d.cmd === 'ask' || d.cmd === 'pregunta') {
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
  if (d.hablar) hablar(d.hablar);
});
wake();
setTimeout(() => {
  set('Capi', 'feliz', 3000);
  say('Capi', '¡Escuadrón listo! Hazme clic para darnos una tarea.', 6000);
}, 800);
