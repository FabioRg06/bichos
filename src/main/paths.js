'use strict';
const { app } = require('electron'),
  fs = require('fs'),
  path = require('path');

const ROOT = path.join(__dirname, '..', '..'),
  BASE = path.join(app.getPath('appData'), 'bichos');
const P = {
  ROOT,
  BASE,
  INBOX: path.join(BASE, 'inbox'),
  ANS: path.join(BASE, 'answers'),
  HIST: path.join(BASE, 'historial'),
  VOZ: path.join(BASE, 'voz'),
  POS: path.join(BASE, 'positions.json'),
  CFG: path.join(BASE, 'config.json'),
  SHOT: path.join(BASE, 'shot.png'),
  AGENDA: path.join(BASE, 'agenda.json'),
  OVERLAY_HTML: path.join(ROOT, 'src', 'overlay', 'index.html'),
  RESULTS_HTML: path.join(ROOT, 'src', 'results', 'index.html'),
  OVERLAY_PRELOAD: path.join(ROOT, 'src', 'overlay', 'preload.js'),
  RESULTS_PRELOAD: path.join(ROOT, 'src', 'results', 'preload.js'),
  WS: '/home/fabio/bichos-workspace/',
  UNC: '\\\\wsl.localhost\\Ubuntu',
  BICHOS: '/home/fabio/.local/bin/bichos',
};
fs.mkdirSync(P.INBOX, { recursive: true });
fs.mkdirSync(P.ANS, { recursive: true });

const WHO = ['Capi', 'Bit', 'Bolo', 'Zapi', 'Luma', 'Glup', 'Champi', 'Nube'],
  ST = ['normal', 'pensando', 'error', 'maximo', 'descansando', 'feliz'],
  ITEMS = ['scroll', 'star', 'paper', 'bomb'],
  RID = /^[a-f0-9]{16}$/,
  TSID = /^\d{8}-\d{6}$/;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

module.exports = { ...P, WHO, ST, ITEMS, RID, TSID, str };
