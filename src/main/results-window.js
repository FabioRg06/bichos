'use strict';
const { BrowserWindow, shell } = require('electron'),
  { RESULTS_HTML, RESULTS_PRELOAD } = require('./paths'),
  { state } = require('./state'),
  { icon, setAppDetails } = require('./app-icon');

const isWeb = (u) => /^https?:\/\//i.test(u);

function openResults(ts) {
  const rw = state.rwin;
  if (rw && !rw.isDestroyed()) {
    if (rw.isMinimized()) rw.restore();
    rw.show();
    rw.focus();
    rw.webContents.send('select', ts || null);
    return;
  }
  const w = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 760,
    minHeight: 500,
    title: 'Bichos · Conversación y resultados',
    icon: icon(),
    autoHideMenuBar: true,
    backgroundColor: '#1e1e1e',
    show: false,
    webPreferences: {
      preload: RESULTS_PRELOAD,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });
  state.rwin = w;
  w.setMenu(null);
  setAppDetails(w);
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (isWeb(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  w.webContents.on('will-navigate', (e, url) => {
    e.preventDefault();
    if (isWeb(url)) shell.openExternal(url);
  });
  w.loadFile(RESULTS_HTML);
  w.once('ready-to-show', () => {
    w.show();
    if (ts) w.webContents.send('select', ts);
  });
  w.on('closed', () => {
    state.rwin = null;
  });
}

module.exports = { openResults };
