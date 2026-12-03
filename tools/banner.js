// Genera docs/banner.svg y docs/banner.png con los personajes reales de src/overlay/personajes.js.
// Uso (desde la carpeta de la app): node_modules\electron\dist\electron.exe tools\banner.js
const { app, BrowserWindow } = require('electron'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..'),
  OVERLAY = path.join(ROOT, 'src', 'overlay'),
  OUT = path.join(ROOT, 'docs'),
  W = 1600,
  H = 560;

// Reutiliza las definiciones de personajes (el archivo no toca el DOM).
function personajes() {
  const src = fs.readFileSync(path.join(OVERLAY, 'personajes.js'), 'utf8');
  return new Function(src + '\nreturn {C, cell};')();
}

const SCROLL =
  '<rect x="8" y="10" width="24" height="20" rx="3" fill="#F3E6CC" stroke="#8a6a3a" stroke-width="2"/><circle cx="8" cy="20" r="5" fill="#E6D3A8" stroke="#8a6a3a" stroke-width="2"/><circle cx="32" cy="20" r="5" fill="#E6D3A8" stroke="#8a6a3a" stroke-width="2"/><path d="M13 16h14M13 20h14M13 24h9" stroke="#8a6a3a" stroke-width="1.6"/>';
const STAR =
  '<polygon points="20,3 25,15 38,15 27.5,23 31.5,36 20,28 8.5,36 12.5,23 2,15 15,15" fill="#F5B800" stroke="#a87b00" stroke-width="2" stroke-linejoin="round"/>';
const FONT = "'Segoe UI', 'Segoe UI Variable Display', system-ui, sans-serif";

// [nombre, estado, x, y, tamaño]
const ELENCO = [
  ['Glup', 'pensando', 930, 70, 125],
  ['Nube', 'descansando', 1430, 85, 130],
  ['Zapi', 'maximo', 1300, 40, 120],
  ['Bit', 'normal', 935, 262, 140],
  ['Capi', 'normal', 1085, 145, 215],
  ['Luma', 'feliz', 1395, 285, 145],
  ['Bolo', 'feliz', 1070, 385, 130],
  ['Champi', 'normal', 1245, 380, 130],
];

// Animaciones idle/expresiones de la app: GitHub muestra el SVG como <img>, donde el CSS interno sí se anima.
function css() {
  const leer = (f) => fs.readFileSync(path.join(OVERLAY, f), 'utf8');
  const reglas = ['style.css', 'animaciones.css', 'estado.css']
    .map(leer)
    .join('\n')
    .split('\n')
    .filter((l) => /^\.(b|ey|sp|orb|z|gl|tw|dt|a-|s-)|^@keyframes|keyframes/.test(l.trim()));
  return `<style>${reglas.join('\n')}</style>`;
}

function lanzamiento(trayecto, objeto, dur, inicio) {
  return (
    `<g opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.85;1" dur="${dur}s" begin="${inicio}s" repeatCount="indefinite"/>` +
    `<animateMotion path="${trayecto}" dur="${dur}s" begin="${inicio}s" repeatCount="indefinite"/><g transform="translate(-20 -20)">${objeto}</g></g>`
  );
}

function banner(animado) {
  const { C, cell } = personajes(),
    por = Object.fromEntries(C.map((c) => [c.n, c]));
  const estrellas = Array.from({ length: 46 }, (_, i) => {
    const x = (i * 137.5) % W,
      y = (i * 89.3 + 23) % H,
      r = 0.8 + (i % 3) * 0.6;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" fill="#fff" opacity="${0.12 + (i % 4) * 0.07}"/>`;
  }).join('');
  const figuras = ELENCO.map(([n, s, x, y, t]) =>
    cell(por[n], s).replace('<svg ', `<svg x="${x}" y="${y}" width="${t}" height="${t}" overflow="visible" `),
  ).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0E1128"/><stop offset=".55" stop-color="#1B1840"/><stop offset="1" stop-color="#2B1C52"/></linearGradient>
  <radialGradient id="luz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6F5CFF" stop-opacity=".38"/><stop offset="1" stop-color="#6F5CFF" stop-opacity="0"/></radialGradient>
  <linearGradient id="tit" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C9BFFF"/></linearGradient>
</defs>
${animado ? css() : ''}
<rect width="${W}" height="${H}" rx="28" fill="url(#bg)"/>
${estrellas}
<circle cx="1185" cy="280" r="330" fill="url(#luz)"/>
<circle cx="1185" cy="280" r="250" fill="none" stroke="#ffffff" stroke-opacity=".07" stroke-width="2" stroke-dasharray="4 10"/>
<g transform="translate(92 120)">
  <rect width="352" height="36" rx="18" fill="#2F6FDE" fill-opacity=".25" stroke="#6F9DF0" stroke-opacity=".6"/>
  <text x="176" y="24" text-anchor="middle" font-family="${FONT}" font-size="16" font-weight="700" fill="#BFD3FF" letter-spacing="1">AI AGENTS ON YOUR DESKTOP</text>
</g>
<text x="84" y="298" font-family="${FONT}" font-size="158" font-weight="900" fill="url(#tit)" letter-spacing="-4">Bichos</text>
<text x="92" y="364" font-family="${FONT}" font-size="31" font-weight="600" fill="#E3DEFF">An AI agent harness for beginners</text>
<text x="92" y="404" font-family="${FONT}" font-size="31" font-weight="600" fill="#E3DEFF">and non-developers.</text>
<path d="M1150 200 Q1080 110 1010 150" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
${animado ? lanzamiento('M1150 200 Q1080 110 1010 150', SCROLL, 2.6, 0) : `<svg x="1062" y="122" width="40" height="40" viewBox="0 0 40 40" overflow="visible"><g transform="rotate(-18 20 20)">${SCROLL}</g></svg>`}
<path d="M1440 330 Q1360 250 1290 260" fill="none" stroke="#F5B800" stroke-opacity=".55" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
${animado ? lanzamiento('M1440 330 Q1360 250 1290 260', STAR, 2.6, 1.3) : `<svg x="1348" y="252" width="34" height="34" viewBox="0 0 40 40">${STAR}</svg>`}
${figuras}
</svg>`;
}

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'banner.svg'), banner(true));
  const svg = banner(false); // el PNG es un cuadro fijo
  // Rasteriza el SVG en un <canvas> al tamaño exacto (no depende del tamaño de la ventana ni de la escala de pantalla).
  const win = new BrowserWindow({
    width: 400,
    height: 300,
    show: false,
    webPreferences: { offscreen: true, sandbox: true },
  });
  await win.loadURL('data:text/html;charset=utf-8,<html><body></body></html>');
  const b64 = Buffer.from(svg).toString('base64');
  const dataUrl = await win.webContents.executeJavaScript(`new Promise((ok, mal) => {
    const img = new Image(), c = document.createElement('canvas'); c.width = ${W * 2}; c.height = ${H * 2};
    img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/png')); };
    img.onerror = () => mal('no cargó el svg'); img.src = 'data:image/svg+xml;base64,${b64}'; })`);
  fs.writeFileSync(path.join(OUT, 'banner.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
  app.quit();
});
