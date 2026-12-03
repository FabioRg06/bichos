'use strict';
// Ventana transparente a pantalla completa donde viven los bichos.
const { BrowserWindow, screen, session } = require('electron'),
  { pathToFileURL } = require('url'),
  { OVERLAY_HTML, OVERLAY_PRELOAD } = require('./paths'),
  { state } = require('./state'),
  { icon } = require('./app-icon');

const OVERLAY_URL = pathToFileURL(OVERLAY_HTML).href.toLowerCase();

// Solo la página de la overlay (dictado por voz) puede usar el micrófono; ningún otro permiso se concede.
function permisos() {
  const propia = (wc) =>
    !!wc && !!state.win && wc === state.win.webContents && wc.getURL().toLowerCase().startsWith(OVERLAY_URL);
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, details) => {
    const audio = (details.mediaTypes || []).every((t) => t === 'audio');
    cb(perm === 'media' && audio && propia(wc));
  });
  session.defaultSession.setPermissionCheckHandler((wc, perm) => perm === 'media' && propia(wc));
}

function createOverlay() {
  const a = screen.getPrimaryDisplay().workArea;
  const win = new BrowserWindow({
    width: a.width,
    height: a.height,
    x: a.x,
    y: a.y,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    focusable: false,
    show: false,
    icon: icon(),
    webPreferences: {
      preload: OVERLAY_PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });
  state.win = win;
  permisos();
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(OVERLAY_HTML);
  win.once('ready-to-show', () => {
    if (state.visible) win.showInactive();
  });
}

module.exports = { createOverlay };
