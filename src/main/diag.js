'use strict';
// Diagnóstico (bichos diag): estado de la ventana y de cada bicho + captura de la overlay, en %APPDATA%\bichos\diag.*
const { app } = require('electron'),
  fs = require('fs'),
  path = require('path'),
  { state } = require('./state'),
  { cfg } = require('./config'),
  { vista } = require('./presence');

const PAGINA = `({ancho: innerWidth, alto: innerHeight, V: typeof V === 'undefined' ? 'sin V' : V, bichos: Object.fromEntries(Object.entries(S).map(([n, o]) => [n, {x: o.x, y: o.y, visto: o.visto, clases: o.el.className, rect: o.el.getBoundingClientRect().toJSON()}]))})`;

async function diag(panel) {
  const dir = app.getPath('userData'),
    { win, rwin } = state;
  const out = {
    visible: state.visible,
    ventana: win.isVisible(),
    bounds: win.getBounds(),
    cfg: cfg(),
    vista: vista(),
  };
  try {
    out.pagina = await win.webContents.executeJavaScript(PAGINA);
  } catch (e) {
    out.error = String(e && e.message);
  }
  try {
    fs.writeFileSync(path.join(dir, 'diag.png'), (await win.webContents.capturePage()).toPNG());
  } catch (e) {
    out.errorCaptura = String(e && e.message);
  }
  if (rwin && !rwin.isDestroyed()) {
    try {
      if (/^[a-z]+Btn$/i.test(panel)) {
        await rwin.webContents.executeJavaScript(
          `document.getElementById(${JSON.stringify(panel)})?.click()`,
        );
        await new Promise((r) => setTimeout(r, 1500));
      }
      fs.writeFileSync(path.join(dir, 'diag-resultados.png'), (await rwin.webContents.capturePage()).toPNG());
    } catch (e) {
      out.errorResultados = String(e && e.message);
    }
  }
  fs.writeFileSync(path.join(dir, 'diag.json'), JSON.stringify(out, null, 1));
}

module.exports = { diag };
