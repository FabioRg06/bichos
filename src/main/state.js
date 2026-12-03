'use strict';
// Estado compartido del proceso principal (ventanas, bandeja y visibilidad de la overlay).
const state = {
  win: null,
  rwin: null,
  tray: null,
  visible: true,
  atajoVis: 'Ctrl+Alt+B',
};

const send = (ev) => state.win && state.win.webContents.send('ev', ev);
const fromOverlay = (e) => !!state.win && e.sender === state.win.webContents;
const fromResults = (e) => !!state.rwin && !state.rwin.isDestroyed() && e.sender === state.rwin.webContents;

module.exports = { state, send, fromOverlay, fromResults };
