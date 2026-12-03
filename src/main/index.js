'use strict';
const { app, globalShortcut, Tray } = require('electron');

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

const { state } = require('./state'),
  config = require('./config'),
  presence = require('./presence'),
  { AUMID, ensureShortcut, icon } = require('./app-icon'),
  { createOverlay } = require('./overlay'),
  { refreshTray } = require('./tray'),
  { openResults } = require('./results-window'),
  { poll } = require('./inbox'),
  { vigilarTareas } = require('./history'),
  { agendaTick } = require('./engine'),
  { registrarIpcOverlay } = require('./ipc-overlay'),
  { registrarIpcResults } = require('./ipc-results');

// Relanzar la app (acceso directo, exe, `bichos start`) es una vía de vuelta que no depende de hacer clic en la overlay.
app.on('second-instance', () => {
  if (state.win && state.tray) presence.setVis(true);
});
app.setAppUserModelId(AUMID);
config.onChange(refreshTray);

function atajo(acc, fn, aviso) {
  if (!globalShortcut.register(acc, fn)) console.warn(aviso);
}

app.whenReady().then(() => {
  ensureShortcut();
  state.visible = config.cfg().escondidos !== true;
  createOverlay();
  state.tray = new Tray(icon());
  presence.registrarAtajoVis();
  refreshTray();
  state.tray.on('click', () => presence.setVis(!state.visible));
  if (!state.visible)
    presence.aviso(
      `Estamos escondidos. ${state.atajoVis ? state.atajoVis + ', ' : ''}el ícono de la bandeja o «bichos aparecer» nos traen.`,
    );
  atajo(
    'Control+Alt+R',
    () => openResults(),
    'Ctrl+Alt+R ya lo usa otra aplicación; abre la ventana desde la bandeja.',
  );
  atajo(
    'Control+Alt+M',
    presence.toggleAcomodo,
    'Ctrl+Alt+M ya lo usa otra aplicación; cambia el acomodo desde la bandeja (En pantalla).',
  );
  registrarIpcResults();
  registrarIpcOverlay();
  setInterval(poll, 300);
  setInterval(vigilarTareas, 30000);
  setTimeout(vigilarTareas, 5000);
  setInterval(agendaTick, 60000);
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
