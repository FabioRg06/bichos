const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hist', {
  list: () => ipcRenderer.invoke('hist-list'),
  stamp: () => ipcRenderer.invoke('hist-stamp'),
  openFile: (p) => ipcRenderer.invoke('open-file', String(p)),
  showFile: (p) => ipcRenderer.invoke('show-file', String(p)),
  openUrl: (u) => ipcRenderer.invoke('open-url', String(u)),
  seguir: (ts) => ipcRenderer.send('seguir', String(ts)),
  deshacer: (ts) => ipcRenderer.invoke('deshacer', String(ts)),
  onSelect: (cb) => ipcRenderer.on('select', (_e, ts) => cb(ts)),
});
contextBridge.exposeInMainWorld('team', {
  load: () => ipcRenderer.invoke('team-load'),
  original: () => ipcRenderer.invoke('team-original'),
  save: (d) => ipcRenderer.invoke('team-save', d),
});
contextBridge.exposeInMainWorld('integ', {
  load: () => ipcRenderer.invoke('integ-load'),
  save: (d) => ipcRenderer.invoke('integ-save', d),
  remove: (id) => ipcRenderer.invoke('integ-remove', String(id)),
});
contextBridge.exposeInMainWorld('prov', {
  load: () => ipcRenderer.invoke('prov-load'),
  save: (d) => ipcRenderer.invoke('prov-save', d),
  probar: () => ipcRenderer.invoke('prov-probar'),
});
contextBridge.exposeInMainWorld('ajustes', {
  opciones: () => ipcRenderer.invoke('opciones-get'),
  setOpcion: (k, v) => ipcRenderer.invoke('opcion-set', String(k), v === true),
  evalsRuta: () => ipcRenderer.invoke('evals-ruta'),
  agenda: () => ipcRenderer.invoke('agenda-list'),
  agendar: (cuando, pedido) =>
    ipcRenderer.invoke('agenda-add', { cuando: String(cuando), pedido: String(pedido) }),
  quitarAgenda: (id) => ipcRenderer.invoke('agenda-remove', String(id)),
});
