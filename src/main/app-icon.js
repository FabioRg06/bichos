'use strict';
const { app, nativeImage, shell } = require('electron'),
  fs = require('fs'),
  path = require('path'),
  { ROOT } = require('./paths');

const AUMID = 'ai.bichos.desktop',
  ICO = path.join(ROOT, 'icon.ico');

// Windows toma el ícono de la barra de tareas y de las notificaciones del acceso directo con este AUMID;
// sin él usa el del ejecutable (Electron). Lo crea/actualiza en el menú Inicio en cada arranque.
function ensureShortcut() {
  if (process.platform !== 'win32') return;
  try {
    const lnk = path.join(
      app.getPath('appData'),
      'Microsoft',
      'Windows',
      'Start Menu',
      'Programs',
      'Bichos.lnk',
    );
    shell.writeShortcutLink(lnk, fs.existsSync(lnk) ? 'replace' : 'create', {
      target: process.execPath,
      args: '"' + ROOT + '"',
      cwd: ROOT,
      icon: ICO,
      iconIndex: 0,
      appUserModelId: AUMID,
      description: 'Bichos',
    });
  } catch {}
}

// Ícono de la barra de tareas de una ventana, sin depender de la caché del acceso directo.
function setAppDetails(w) {
  if (process.platform !== 'win32') return;
  w.setAppDetails({
    appId: AUMID,
    appIconPath: ICO,
    appIconIndex: 0,
    relaunchCommand: '"' + process.execPath + '" "' + ROOT + '"',
    relaunchDisplayName: 'Bichos',
  });
}

let appIcon = null;
function icon() {
  if (appIcon) return appIcon;
  const f = nativeImage.createFromPath(process.platform === 'win32' ? ICO : path.join(ROOT, 'icon.png'));
  if (!f.isEmpty()) return (appIcon = f);
  return circleIcon();
}
function circleIcon() {
  const s = 16,
    b = Buffer.alloc(s * s * 4);
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const i = (y * s + x) * 4;
      if (Math.hypot(x - 7.5, y - 7.5) < 7.5) {
        b[i] = 0xde;
        b[i + 1] = 0x6f;
        b[i + 2] = 0x2f;
        b[i + 3] = 255;
      }
    }
  return nativeImage.createFromBitmap(b, { width: s, height: s });
}

module.exports = { AUMID, ensureShortcut, setAppDetails, icon };
