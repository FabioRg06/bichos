// Quién está en pantalla y dónde. La config viene de main.js (config.json):
//   ocultos: bichos escondidos a mano · aparicion: 'siempre' | 'tarea' · acomodo: 'fila' | 'libre'.
// Reglas de presencia:
//   1. Si un bicho te pide permiso, aparece aunque esté oculto (si no, no podrías responderle).
//   2. Un bicho ocultado a mano no aparece nunca, ni trabajando.
//   3. En modo 'tarea' aparece mientras trabaja o habla, y se queda MARGEN_MS extra para que se lea su última burbuja.
//      Capi además aparece mientras cualquiera del equipo trabaje o mientras le escribes una tarea.
// En 'fila' los visibles se alinean en la esquina inferior derecha y se reacomodan al entrar/salir alguien.
// Arrastrar uno pasa a 'libre' (cada uno donde lo sueltes); "Organizar" vuelve a 'fila'.

const PASO = 92,
  BORDE = 16,
  MARGEN_MS = 2500;
let V = null; // null hasta recibir la config: nadie aparece antes, para que no parpadeen
let guardados = {}; // posiciones arrastradas (modo libre)

function trabajando() {
  return Object.values(S).some((o) => o.busy);
}

function enEscena(n) {
  const o = S[n];
  if (askEl && askEl._who === n) return true;
  if (V.ocultos.includes(n)) return false;
  if (V.aparicion === 'siempre') return true;
  if (o.busy || (o.hasta || 0) > Date.now()) return true;
  return n === 'Capi' && (!!inputEl || trabajando());
}

function salir(n) {
  const o = S[n];
  hovered.delete(o.el);
  if (tipWho === n) hideTip();
  if (bubWho === n) {
    bub.classList.remove('on');
    bubWho = null;
  }
}

function presencia() {
  if (!V) return;
  let cambio = false;
  for (const n in S) {
    const o = S[n],
      ver = enEscena(n);
    if (o.visto === ver) continue;
    o.visto = ver;
    cambio = true;
    o.el.classList.toggle('out', !ver);
    if (!ver) salir(n);
  }
  if (cambio) {
    mouse();
    acomodar();
  }
}

// Lo llama say(): el bicho que habla se asoma (modo tarea). Devuelve si quedó visible.
function asomar(n, ms) {
  const o = S[n];
  o.hasta = Math.max(o.hasta || 0, Date.now() + ms + MARGEN_MS);
  presencia();
  return o.visto === true;
}

function statusVisto(d) {
  const o = S[d.who];
  if (!o) return;
  const antes = o.busy;
  onStatus(d);
  if (antes && !o.busy) o.hasta = Math.max(o.hasta || 0, Date.now() + NARR_FIN_MS + MARGEN_MS);
  presencia();
}

function acomodar() {
  if (!V || V.acomodo !== 'fila') return;
  const fila = Object.keys(S).filter((n) => S[n].visto); // orden de C: Capi a la izquierda
  fila.forEach((n, i) => {
    const o = S[n];
    o.x = innerWidth - BORDE - SZ - (fila.length - 1 - i) * PASO;
    o.y = innerHeight - SZ - 4;
    o.el.classList.toggle('alto', i % 2 === 1); // alterna la altura de la narración para que no se encimen
    place(n);
  });
}

function restaurarLibres() {
  for (const n in guardados)
    if (S[n]) {
      S[n].x = guardados[n].x;
      S[n].y = guardados[n].y;
      S[n].el.classList.remove('alto');
      place(n);
    }
}

// Al soltar un arrastre el bicho se queda donde quedó: si estaba en fila, pasa todo a modo libre.
// Para volver a alinearlos está "Organizar" (bandeja o Ctrl+Alt+M), que borra las posiciones.
function soltar() {
  if (V && V.acomodo === 'fila') pasarALibre();
  save();
  for (const n in S) guardados[n] = { x: S[n].x, y: S[n].y };
}

function pasarALibre() {
  V.acomodo = 'libre'; // local ya, para que presencia() no lo devuelva a la fila antes de que main confirme
  document.body.classList.remove('fila');
  window.bichos.soltarLibre();
}

function aplicarVista(d) {
  V = {
    ocultos: Array.isArray(d.ocultos) ? d.ocultos : [],
    aparicion: d.aparicion === 'tarea' ? 'tarea' : 'siempre',
    acomodo: d.acomodo === 'libre' ? 'libre' : 'fila',
  };
  document.body.classList.toggle('fila', V.acomodo === 'fila');
  if (V.acomodo === 'libre') restaurarLibres();
  else guardados = {}; // organizar = volver a la fila y olvidar posiciones (main borra positions.json)
  for (const n in S) S[n].visto = null; // fuerza a recalcular y reacomodar a todos
  presencia();
}

window.bichos.getPos().then((p) => {
  guardados = p;
  if (V && V.acomodo === 'libre') restaurarLibres();
});
window.bichos.getVista().then(aplicarVista);
setInterval(presencia, 500);
