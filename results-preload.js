const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hist', {
  list: () => ipcRenderer.invoke('hist-list'),
  stamp: () => ipcRenderer.invoke('hist-stamp'),
  openFile: (p) => ipcRenderer.invoke('open-file', String(p)),
  showFile: (p) => ipcRenderer.invoke('show-file', String(p)),
  openUrl: (u) => ipcRenderer.invoke('open-url', String(u)),
  seguir: (ts) => ipcRenderer.send('seguir', String(ts)),
  onSelect: (cb) => ipcRenderer.on('select', (_e, ts) => cb(ts)),
});
contextBridge.exposeInMainWorld('team', {
  load: () => ipcRenderer.invoke('team-load'),
  original: () => ipcRenderer.invoke('team-original'),
  save: (d) => ipcRenderer.invoke('team-save', d),
});
