'use strict';
// Control de la PC (computer use) con nut-js, según el modo elegido en la bandeja.
const { screen, desktopCapturer, shell } = require('electron'),
  fs = require('fs'),
  path = require('path'),
  { mouse, keyboard, Key, Button, Point, screen: nscreen } = require('@nut-tree-fork/nut-js'),
  { BASE, SHOT, WS, UNC, str } = require('./paths'),
  { send } = require('./state'),
  { modo } = require('./config');

mouse.config.mouseSpeed = 4000;
keyboard.config.autoDelayMs = 8;
let scale = { sx: 1, sy: 1 };

function wsPath(p) {
  if (typeof p !== 'string' || !p.startsWith(WS) || p.includes('..') || p.length > 1000) return null;
  return UNC + p.replace(/\//g, '\\');
}
async function openTarget(t) {
  t = str(t, 2000);
  if (/^https?:\/\//i.test(t)) {
    await shell.openExternal(t);
    return;
  }
  const w = wsPath(t);
  if (!w) throw new Error('Solo puedo abrir archivos dentro de ~/bichos-workspace');
  const e = await shell.openPath(w);
  if (e) throw new Error(e);
}

const KEYMAP = {
  ctrl: Key.LeftControl,
  control: Key.LeftControl,
  alt: Key.LeftAlt,
  shift: Key.LeftShift,
  win: Key.LeftSuper,
  enter: Key.Enter,
  tab: Key.Tab,
  esc: Key.Escape,
  escape: Key.Escape,
  backspace: Key.Backspace,
  delete: Key.Delete,
  up: Key.Up,
  down: Key.Down,
  left: Key.Left,
  right: Key.Right,
  home: Key.Home,
  end: Key.End,
  pgup: Key.PageUp,
  pgdn: Key.PageDown,
  space: Key.Space,
};
function keysOf(combo) {
  return combo
    .toLowerCase()
    .split('+')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((k) => {
      if (KEYMAP[k] !== undefined) return KEYMAP[k];
      if (/^f([1-9]|1[0-2])$/.test(k)) return Key['F' + k.slice(1)];
      if (/^[a-z]$/.test(k)) return Key[k.toUpperCase()];
      if (/^[0-9]$/.test(k)) return Key['Num' + k];
      throw new Error('Tecla no soportada: ' + k);
    });
}
function ripple(px, py) {
  const d = screen.getPrimaryDisplay(),
    a = d.workArea;
  send({ cmd: 'ripple', x: px / d.scaleFactor - a.x, y: py / d.scaleFactor - a.y });
}

function permitido(action) {
  const m = modo();
  if (m === 'apagado')
    throw new Error('El control de la PC está apagado (cámbialo desde el ícono de la bandeja).');
  let ok = false;
  try {
    ok = Date.now() - fs.statSync(path.join(BASE, 'pantalla_ok')).mtimeMs < 6 * 3600 * 1000;
  } catch {}
  if (!ok)
    throw new Error(
      'El uso de la pantalla no está activado para esta tarea. El humano debe marcar «Puede usar mi pantalla» al darla.',
    );
  if (m === 'solo-ver' && action !== 'capture')
    throw new Error('Modo "solo ver": puedo mirar la pantalla pero no tocar mouse ni teclado.');
}

async function capture() {
  const W = await nscreen.width(),
    H = await nscreen.height(),
    tw = Math.min(1366, W),
    th = Math.round((H * tw) / W);
  const d = screen.getPrimaryDisplay(),
    srcs = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: tw, height: th } });
  const src = srcs.find((s) => s.display_id === String(d.id)) || srcs[0];
  if (!src) throw new Error('No pude capturar la pantalla');
  fs.writeFileSync(SHOT, src.thumbnail.toPNG());
  const sz = src.thumbnail.getSize();
  scale = { sx: W / sz.width, sy: H / sz.height };
  return { w: sz.width, h: sz.height };
}

async function pc(action, a) {
  permitido(action);
  send({ who: 'Bolo', state: 'maximo', ms: 1500 });
  if (action === 'capture') return capture();
  const num = (v) => {
    const n = Number(v);
    if (!isFinite(n)) throw new Error('Coordenada inválida');
    return n;
  };
  const P = () => new Point(Math.round(num(a.x) * scale.sx), Math.round(num(a.y) * scale.sy));
  if (action === 'move') {
    await mouse.setPosition(P());
  } else if (action === 'click') {
    const p = P();
    await mouse.setPosition(p);
    ripple(p.x, p.y);
    const b = a.right ? Button.RIGHT : Button.LEFT;
    if (a.double) await mouse.doubleClick(b);
    else await mouse.click(b);
  } else if (action === 'type') {
    await keyboard.type(str(a.text, 2000));
  } else if (action === 'key') {
    const k = keysOf(str(a.combo, 60));
    await keyboard.pressKey(...k);
    await keyboard.releaseKey(...k.reverse());
  } else if (action === 'scroll') {
    await mouse.setPosition(P());
    const n = Math.max(-20, Math.min(20, Math.trunc(Number(a.amount) || -3)));
    if (n < 0) await mouse.scrollDown(-n);
    else await mouse.scrollUp(n);
  } else throw new Error('Acción desconocida');
  return {};
}

module.exports = { pc, openTarget, wsPath };
