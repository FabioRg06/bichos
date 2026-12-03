'use strict';
const { app, Menu, dialog } = require('electron'),
  { WHO } = require('./paths'),
  { state, send } = require('./state'),
  { MODOS, MLABEL, cfg, setCfg, modo, aprob } = require('./config'),
  P = require('./presence'),
  { openResults } = require('./results-window');

async function elegirModo(k) {
  if (k === 'total') {
    const r = await dialog.showMessageBox({
      type: 'warning',
      buttons: ['Cancelar', 'Activar control total'],
      defaultId: 0,
      cancelId: 0,
      title: 'Bichos',
      message: '¿Activar control total?',
      detail:
        'Bolo podrá mover el mouse y teclear sin pedirte permiso. Los comandos de terminal siguen pidiendo aprobación.',
    });
    if (r.response !== 1) return refreshTray();
  }
  setCfg('modo', k);
}

function enPantalla(vi) {
  return [
    {
      label: 'Siempre visibles',
      type: 'radio',
      checked: vi.aparicion === 'siempre',
      click: () => P.setVista('aparicion', 'siempre'),
    },
    {
      label: 'Solo mientras trabajan',
      type: 'radio',
      checked: vi.aparicion === 'tarea',
      click: () => P.setVista('aparicion', 'tarea'),
    },
    { type: 'separator' },
    { label: 'Organizar en fila (olvida posiciones) · Ctrl+Alt+M', click: P.organizar },
    {
      label: 'Libres (donde los arrastres) · Ctrl+Alt+M alterna',
      type: 'checkbox',
      checked: vi.acomodo === 'libre',
      click: P.toggleAcomodo,
    },
    { type: 'separator' },
    ...WHO.map((n) => ({
      label: n,
      type: 'checkbox',
      checked: !vi.ocultos.includes(n),
      click: () => P.toggleOculto(n),
    })),
  ];
}

function refreshTray() {
  const { tray, visible, atajoVis } = state;
  if (!tray) return;
  const m = modo(),
    a = aprob();
  tray.setToolTip(
    'Bichos' +
      (visible ? '' : ' (escondidos: clic aquí para mostrarlos)') +
      ' · Aprobaciones: ' +
      (a === 'auto' ? 'automáticas' : 'manuales') +
      ' · PC: ' +
      MLABEL[m],
  );
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Nueva tarea para Capi…',
        click: () => {
          P.setVis(true);
          send({ cmd: 'input' });
        },
      },
      { label: 'Ver al equipo: conversación y resultados (Ctrl+Alt+R)', click: () => openResults() },
      {
        label: (visible ? 'Ocultar todos' : 'Mostrar todos') + (atajoVis ? ` (${atajoVis})` : ''),
        click: () => P.setVis(!state.visible),
      },
      { label: 'En pantalla', submenu: enPantalla(P.vista()) },
      {
        label: 'Leer respuestas en voz alta',
        type: 'checkbox',
        checked: cfg().voz_respuestas === true,
        click: (it) => setCfg('voz_respuestas', it.checked),
      },
      { type: 'separator' },
      {
        label: 'Aprobaciones',
        submenu: [
          {
            label: 'Manual (te pregunto cada cosa)',
            type: 'radio',
            checked: a === 'manual',
            click: () => setCfg('aprobacion', 'manual'),
          },
          {
            label: 'Automático (solo pregunto lo peligroso)',
            type: 'radio',
            checked: a === 'auto',
            click: () => setCfg('aprobacion', 'auto'),
          },
        ],
      },
      {
        label: 'Control de la PC',
        submenu: MODOS.map((k) => ({
          label: MLABEL[k],
          type: 'radio',
          checked: m === k,
          click: () => elegirModo(k),
        })),
      },
      { type: 'separator' },
      { label: 'Salir', click: () => app.quit() },
    ]),
  );
}

module.exports = { refreshTray };
