const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('bichos', {
  on: (cb) => ipcRenderer.on('ev', (_e, d) => cb(d)),
  mouse: (on) => ipcRenderer.send('mouse', !!on),
  focus: (on) => ipcRenderer.send('focus', !!on),
  getPos: () => ipcRenderer.invoke('pos-get'),
  savePos: (p) => ipcRenderer.send('pos-save', p),
  getVista: () => ipcRenderer.invoke('vista-get'),
  soltarLibre: () => ipcRenderer.send('acomodo-libre'),
  answer: (id, ok) => ipcRenderer.send('answer', { id: String(id), ok: !!ok }),
  answerText: (id, texto) => ipcRenderer.send('answer-text', { id: String(id), texto: String(texto) }),
  voz: (wav) => ipcRenderer.invoke('voz', ArrayBuffer.isView(wav) ? wav : new Uint8Array(0)),
  task: (t, pantalla, sigue) =>
    ipcRenderer.send('task', { text: String(t), pantalla: pantalla === true, sigue: String(sigue || '') }),
  hide: () => ipcRenderer.send('hide'),
  results: () => ipcRenderer.send('open-results'),
});
