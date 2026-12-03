const {
  app,
  BrowserWindow,
  screen,
  globalShortcut,
  Tray,
  Menu,
  nativeImage,
  Notification,
  ipcMain,
  desktopCapturer,
  dialog,
  shell,
} = require('electron');
const fs = require('fs'),
  path = require('path'),
  { spawn } = require('child_process'),
  team = require('./team-store'),
  integ = require('./integraciones-store'),
  prov = require('./proveedores-store');
const { mouse, keyboard, Key, Button, Point, screen: nscreen } = require('@nut-tree-fork/nut-js');
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}
// Relanzar la app (acceso directo, exe, `bichos start`) es una vía de vuelta que no depende de hacer clic en la overlay.
app.on('second-instance', () => {
  if (win && tray) setVis(true);
});
const AUMID = 'ai.bichos.desktop';
app.setAppUserModelId(AUMID);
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
      args: '"' + __dirname + '"',
      cwd: __dirname,
      icon: path.join(__dirname, 'icon.ico'),
      iconIndex: 0,
      appUserModelId: AUMID,
      description: 'Bichos',
    });
  } catch {}
}
const BASE = path.join(app.getPath('appData'), 'bichos'),
  INBOX = path.join(BASE, 'inbox'),
  ANS = path.join(BASE, 'answers');
const POS = path.join(BASE, 'positions.json'),
  CFG = path.join(BASE, 'config.json'),
  SHOT = path.join(BASE, 'shot.png');
fs.mkdirSync(INBOX, { recursive: true });
fs.mkdirSync(ANS, { recursive: true });
const WHO = ['Capi', 'Bit', 'Bolo', 'Zapi', 'Luma', 'Glup', 'Champi', 'Nube'],
  ST = ['normal', 'pensando', 'error', 'maximo', 'descansando', 'feliz'];
const ITEMS = ['scroll', 'star', 'paper', 'bomb'],
  MODOS = ['apagado', 'solo-ver', 'aprobacion', 'total'];
const MLABEL = {
  apagado: 'Apagado',
  'solo-ver': 'Solo ver pantalla',
  aprobacion: 'Con aprobación',
  total: 'Control total',
};
const RID = /^[a-f0-9]{16}$/,
  TSID = /^\d{8}-\d{6}$/;
let win,
  tray,
  visible = true,
  atajoVis = 'Ctrl+Alt+B',
  scale = { sx: 1, sy: 1 },
  rwin = null;
const HIST = path.join(BASE, 'historial'),
  WS = '/home/fabio/bichos-workspace/',
  UNC = '\\\\wsl.localhost\\Ubuntu';
const toWin = (p) => UNC + p.replace(/\//g, '\\');
function wsPath(p) {
  if (typeof p !== 'string' || !p.startsWith(WS) || p.includes('..') || p.length > 1000) return null;
  return toWin(p);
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
function readHist() {
  let out = [];
  try {
    for (const f of fs
      .readdirSync(HIST)
      .filter((f) => /^\d{8}-\d{6}\.json$/.test(f))
      .sort()
      .reverse()
      .slice(0, 150)) {
      try {
        out.push(JSON.parse(fs.readFileSync(path.join(HIST, f), 'utf8')));
      } catch {}
    }
  } catch {}
  return out;
}
function histStamp() {
  try {
    return fs.readdirSync(HIST).reduce((a, f) => {
      try {
        return Math.max(a, fs.statSync(path.join(HIST, f)).mtimeMs);
      } catch {
        return a;
      }
    }, 0);
  } catch {
    return 0;
  }
}
// Una tarea "en curso" sin latido por más de 90 s murió sin cerrar: se marca interrumpida y se descongela a los bichos.
function vigilarTareas() {
  let files = [];
  try {
    files = fs
      .readdirSync(HIST)
      .filter((f) => /^\d{8}-\d{6}\.json$/.test(f))
      .sort()
      .slice(-5);
  } catch {
    return;
  }
  for (const f of files) {
    const p = path.join(HIST, f);
    let r;
    try {
      r = JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
      continue;
    }
    if (r.estado !== 'en curso') continue;
    const ultimo = Number(r.latido || r.inicio || 0) * 1000;
    if (Date.now() - ultimo < 90000) continue;
    r.estado = 'error';
    r.fin = Date.now() / 1000;
    r.duracion_s = Math.round(r.fin - r.inicio);
    r.resumen = r.resumen || 'La tarea se interrumpió sin terminar (el proceso dejó de responder).';
    (r.eventos = r.eventos || []).push({ t: r.duracion_s, who: 'Capi', txt: 'Se interrumpió sin terminar' });
    try {
      fs.writeFileSync(p + '.tmp', JSON.stringify(r));
      fs.renameSync(p + '.tmp', p);
    } catch {
      continue;
    }
    for (const w of WHO) {
      win.webContents.send('ev', { cmd: 'status', who: w, busy: false });
      win.webContents.send('ev', { who: w, state: 'normal' });
    }
    win.webContents.send('ev', {
      who: 'Capi',
      state: 'error',
      text: 'Una tarea se cortó sin terminar. Revisa Ctrl+Alt+R.',
      ms: 8000,
    });
  }
}
function openResults(ts) {
  if (rwin && !rwin.isDestroyed()) {
    if (rwin.isMinimized()) rwin.restore();
    rwin.show();
    rwin.focus();
    rwin.webContents.send('select', ts || null);
    return;
  }
  rwin = new BrowserWindow({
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
      preload: path.join(__dirname, 'results-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });
  rwin.setMenu(null);
  // Ícono de la barra de tareas para esta ventana, sin depender de la caché del acceso directo.
  if (process.platform === 'win32')
    rwin.setAppDetails({
      appId: AUMID,
      appIconPath: path.join(__dirname, 'icon.ico'),
      appIconIndex: 0,
      relaunchCommand: '"' + process.execPath + '" "' + __dirname + '"',
      relaunchDisplayName: 'Bichos',
    });
  rwin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  rwin.webContents.on('will-navigate', (e, url) => {
    e.preventDefault();
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  });
  rwin.loadFile('results.html');
  rwin.once('ready-to-show', () => {
    rwin.show();
    if (ts) rwin.webContents.send('select', ts);
  });
  rwin.on('closed', () => {
    rwin = null;
  });
}
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
mouse.config.mouseSpeed = 4000;
keyboard.config.autoDelayMs = 8;

function cfg() {
  try {
    const c = JSON.parse(fs.readFileSync(CFG, 'utf8'));
    return c && typeof c === 'object' ? c : {};
  } catch {
    return {};
  }
}
function setCfg(k, v) {
  const c = cfg();
  c[k] = v;
  fs.writeFileSync(CFG, JSON.stringify(c));
  refreshTray();
}
function modo() {
  const m = cfg().modo;
  return MODOS.includes(m) ? m : 'aprobacion';
}
function aprob() {
  return cfg().aprobacion === 'auto' ? 'auto' : 'manual';
}
function setAprob(v) {
  setCfg('aprobacion', v);
}
// Presencia en pantalla (la aplica vista.js): ocultos individuales, aparición siempre|tarea y acomodo fila|libre.
function vista() {
  const c = cfg();
  return {
    ocultos: Array.isArray(c.ocultos) ? c.ocultos.filter((n) => WHO.includes(n)) : [],
    aparicion: c.aparicion === 'tarea' ? 'tarea' : 'siempre',
    acomodo: c.acomodo === 'libre' ? 'libre' : 'fila',
  };
}
function pushVista() {
  refreshTray();
  if (win) win.webContents.send('ev', { cmd: 'vista', ...vista() });
}
function setVista(k, v) {
  setCfg(k, v);
  pushVista();
}
// Aviso corto en una burbuja del primer bicho visible (Capi si se puede); si todos están ocultos, notificación.
function aviso(text) {
  const o = vista().ocultos,
    who = ['Capi', ...WHO].find((n) => !o.includes(n));
  if (who && visible) return win.webContents.send('ev', { who, state: 'feliz', text, ms: 3500 });
  if (Notification.isSupported()) new Notification({ title: 'Bichos', body: text }).show();
}
// Organizar: vuelve a la formación por defecto y olvida las posiciones arrastradas.
function organizar() {
  try {
    fs.rmSync(POS, { force: true });
  } catch (e) {
    console.warn('No pude borrar positions.json:', e.message);
  }
  setVista('acomodo', 'fila');
}
function toggleAcomodo() {
  if (vista().acomodo === 'libre') {
    organizar();
    return aviso('Organizados en fila (esquina inferior derecha).');
  }
  setVista('acomodo', 'libre');
  aviso('Modo libre: arrástranos donde quieras (Ctrl+Alt+M nos organiza).');
}
// Abre la caja de tarea de Capi para continuar la conversación de una tarea terminada.
function seguirTarea(ts) {
  if (!TSID.test(ts)) return;
  let r;
  try {
    r = JSON.parse(fs.readFileSync(path.join(HIST, ts + '.json'), 'utf8'));
  } catch {
    return;
  }
  if (r.estado === 'en curso') return;
  setVis(true);
  win.webContents.send('ev', { cmd: 'input', sigue: ts, titulo: str(r.texto, 80) });
}
function toggleOculto(n) {
  const o = vista().ocultos;
  setVista('ocultos', o.includes(n) ? o.filter((x) => x !== n) : [...o, n]);
}
const DANGER =
  /\b(sudo|mkfs|shutdown|reboot|dd\s+if=|format\s+[a-z]:)|rm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\*|\$HOME)(\s|$)|git\s+push\s+.*(--force|-f\b)|git\s+reset\s+--hard|(curl|wget)[^|\n]*\|\s*(sh|bash|python)|chmod\s+-R\s+777|Remove-Item\s+.*-Recurse|del\s+\/s/i;
function setModo(m) {
  setCfg('modo', m);
}
function answer(id, obj) {
  if (!RID.test(id)) return;
  const p = path.join(ANS, id + '.json');
  fs.writeFileSync(p + '.tmp', JSON.stringify(obj));
  fs.renameSync(p + '.tmp', p);
}
let appIcon = null;
function icon() {
  if (appIcon) return appIcon;
  const f = nativeImage.createFromPath(
    path.join(__dirname, process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
  );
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
// Esconder/mostrar toda la overlay; `escondidos` en config.json hace que sobreviva a un reinicio.
function setVis(v) {
  visible = v;
  if (v) win.showInactive();
  else win.hide();
  if (cfg().escondidos !== !v) setCfg('escondidos', !v);
  else refreshTray();
}
function registrarAtajoVis() {
  for (const [acc, label] of [
    ['Control+Alt+B', 'Ctrl+Alt+B'],
    ['Control+Alt+Shift+B', 'Ctrl+Alt+Shift+B'],
  ])
    if (globalShortcut.register(acc, () => setVis(!visible))) return (atajoVis = label);
  atajoVis = '';
  console.warn('Ctrl+Alt+B y Ctrl+Alt+Shift+B están ocupados; usa la bandeja o «bichos aparecer».');
}
function refreshTray() {
  const m = modo(),
    vi = vista();
  tray.setToolTip(
    'Bichos' + (visible ? '' : ' (escondidos: clic aquí para mostrarlos)') + ' · Aprobaciones: ' + (aprob() === 'auto' ? 'automáticas' : 'manuales') + ' · PC: ' + MLABEL[m],
  );
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Nueva tarea para Capi…',
        click: () => {
          setVis(true);
          win.webContents.send('ev', { cmd: 'input' });
        },
      },
      { label: 'Ver al equipo: conversación y resultados (Ctrl+Alt+R)', click: () => openResults() },
      {
        label: (visible ? 'Ocultar todos' : 'Mostrar todos') + (atajoVis ? ` (${atajoVis})` : ''),
        click: () => setVis(!visible),
      },
      {
        label: 'En pantalla',
        submenu: [
          {
            label: 'Siempre visibles',
            type: 'radio',
            checked: vi.aparicion === 'siempre',
            click: () => setVista('aparicion', 'siempre'),
          },
          {
            label: 'Solo mientras trabajan',
            type: 'radio',
            checked: vi.aparicion === 'tarea',
            click: () => setVista('aparicion', 'tarea'),
          },
          { type: 'separator' },
          { label: 'Organizar en fila (olvida posiciones) · Ctrl+Alt+M', click: organizar },
          {
            label: 'Libres (donde los arrastres) · Ctrl+Alt+M alterna',
            type: 'checkbox',
            checked: vi.acomodo === 'libre',
            click: toggleAcomodo,
          },
          { type: 'separator' },
          ...WHO.map((n) => ({
            label: n,
            type: 'checkbox',
            checked: !vi.ocultos.includes(n),
            click: () => toggleOculto(n),
          })),
        ],
      },
      { type: 'separator' },
      {
        label: 'Aprobaciones',
        submenu: [
          {
            label: 'Manual (te pregunto cada cosa)',
            type: 'radio',
            checked: aprob() === 'manual',
            click: () => setAprob('manual'),
          },
          {
            label: 'Automático (solo pregunto lo peligroso)',
            type: 'radio',
            checked: aprob() === 'auto',
            click: () => setAprob('auto'),
          },
        ],
      },
      {
        label: 'Control de la PC',
        submenu: MODOS.map((k) => ({
          label: MLABEL[k],
          type: 'radio',
          checked: m === k,
          click: async () => {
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
            setModo(k);
          },
        })),
      },
      { type: 'separator' },
      { label: 'Salir', click: () => app.quit() },
    ]),
  );
}

function create() {
  const a = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({
    width: a.width,
    height: a.height,
    x: a.x,
    y: a.y,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    focusable: false,
    show: false,
    icon: icon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile('index.html');
  win.once('ready-to-show', () => {
    if (visible) win.showInactive();
  });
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
  win.webContents.send('ev', { cmd: 'ripple', x: px / d.scaleFactor - a.x, y: py / d.scaleFactor - a.y });
}

async function pc(action, a) {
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
  win.webContents.send('ev', { who: 'Bolo', state: 'maximo', ms: 1500 });
  if (action === 'capture') {
    const W = await nscreen.width(),
      H = await nscreen.height(),
      tw = Math.min(1366, W),
      th = Math.round((H * tw) / W);
    const d = screen.getPrimaryDisplay(),
      srcs = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: tw, height: th },
      });
    const src = srcs.find((s) => s.display_id === String(d.id)) || srcs[0];
    if (!src) throw new Error('No pude capturar la pantalla');
    fs.writeFileSync(SHOT, src.thumbnail.toPNG());
    const sz = src.thumbnail.getSize();
    scale = { sx: W / sz.width, sy: H / sz.height };
    return { w: sz.width, h: sz.height };
  }
  const num = (v) => {
    const n = Number(v);
    if (!isFinite(n)) throw new Error('Coordenada inválida');
    return n;
  };
  const P = () => new Point(Math.round(num(a.x) * scale.sx), Math.round(num(a.y) * scale.sy));
  if (action === 'move') {
    const p = P();
    await mouse.setPosition(p);
    return {};
  }
  if (action === 'click') {
    const p = P();
    await mouse.setPosition(p);
    ripple(p.x, p.y);
    const b = a.right ? Button.RIGHT : Button.LEFT;
    if (a.double) await mouse.doubleClick(b);
    else await mouse.click(b);
    return {};
  }
  if (action === 'type') {
    await keyboard.type(str(a.text, 2000));
    return {};
  }
  if (action === 'key') {
    const k = keysOf(str(a.combo, 60));
    await keyboard.pressKey(...k);
    await keyboard.releaseKey(...k.reverse());
    return {};
  }
  if (action === 'scroll') {
    const p = P();
    await mouse.setPosition(p);
    const n = Math.max(-20, Math.min(20, Math.trunc(Number(a.amount) || -3)));
    if (n < 0) await mouse.scrollDown(-n);
    else await mouse.scrollUp(n);
    return {};
  }
  throw new Error('Acción desconocida');
}

// Diagnóstico (bichos diag): estado de la ventana y de cada bicho + captura de la overlay, en %APPDATA%\bichos\diag.*
async function diag(panel) {
  const dir = app.getPath('userData');
  const out = { visible, ventana: win.isVisible(), bounds: win.getBounds(), cfg: cfg(), vista: vista() };
  try {
    out.pagina = await win.webContents.executeJavaScript(
      `({ancho: innerWidth, alto: innerHeight, V: typeof V === 'undefined' ? 'sin V' : V, bichos: Object.fromEntries(Object.entries(S).map(([n, o]) => [n, {x: o.x, y: o.y, visto: o.visto, clases: o.el.className, rect: o.el.getBoundingClientRect().toJSON()}]))})`,
    );
  } catch (e) {
    out.error = String(e && e.message);
  }
  try {
    fs.writeFileSync(path.join(dir, 'diag.png'), (await win.webContents.capturePage()).toPNG());
  } catch (e) {
    out.errorCaptura = String(e && e.message);
  }
  if (rwin && !rwin.isDestroyed()) {
    try {
      if (/^[a-z]+Btn$/i.test(panel)) {
        await rwin.webContents.executeJavaScript(`document.getElementById(${JSON.stringify(panel)})?.click()`);
        await new Promise((r) => setTimeout(r, 1500));
      }
      fs.writeFileSync(path.join(dir, 'diag-resultados.png'), (await rwin.webContents.capturePage()).toPNG());
    } catch (e) {
      out.errorResultados = String(e && e.message);
    }
  }
  fs.writeFileSync(path.join(dir, 'diag.json'), JSON.stringify(out, null, 1));
}

// «Probar conexión» del panel Proveedor: el lanzador hace una pregunta mínima con el proveedor activo.
function probarProveedor() {
  return new Promise((ok) => {
    const c = spawn('wsl.exe', ['-e', '/home/fabio/.local/bin/bichos', 'proveedor', 'probar'], { windowsHide: true });
    let out = '';
    const fin = (r) => {
      clearTimeout(t);
      ok(r);
    };
    const t = setTimeout(() => {
      c.kill();
      fin({ ok: false, error: 'No respondió en 2 minutos.' });
    }, 120000);
    c.stdout.on('data', (b) => (out += b));
    c.stderr.on('data', (b) => (out += b));
    c.on('error', (e) => fin({ ok: false, error: e.message }));
    c.on('close', (code) => fin(code === 0 ? { ok: true, texto: str(out, 400) } : { ok: false, error: str(out, 600) || 'Falló.' }));
  });
}

function handle(ev) {
  if (!ev || typeof ev !== 'object') return;
  const cmd = str(ev.cmd, 10);
  if (cmd === 'toggle') return setVis(!visible);
  if (cmd === 'show') return setVis(true);
  if (cmd === 'hide') return setVis(false);
  if (cmd === 'quit') return app.quit();
  if (cmd === 'modo' || cmd === 'aprob') return refreshTray();
  if (cmd === 'results') return openResults();
  if (cmd === 'vista') return pushVista();
  if (cmd === 'diag') return diag(str(ev.panel, 20));
  if (cmd === 'throw') {
    if (WHO.includes(ev.from) && WHO.includes(ev.to) && ITEMS.includes(ev.item))
      win.webContents.send('ev', {
        cmd: 'throw',
        from: ev.from,
        to: ev.to,
        item: ev.item,
        text: str(ev.text, 90),
      });
    return;
  }
  if (cmd === 'status') {
    if (WHO.includes(ev.who))
      win.webContents.send('ev', {
        cmd: 'status',
        who: ev.who,
        text: str(ev.text, 160),
        razon: str(ev.razon, 140),
        busy: ev.busy === true,
      });
    return;
  }
  if (cmd === 'ask') {
    const id = str(ev.id, 16);
    if (!RID.test(id)) return;
    const who = WHO.includes(ev.who) ? ev.who : 'Capi',
      text = str(ev.text, 300);
    if (aprob() === 'auto' && !DANGER.test(text)) {
      answer(id, { ok: true }); // silencioso: el comando queda en los pasos de la ventana de resultados (Ctrl+Alt+R)
      return;
    }
    setVis(true);
    win.webContents.send('ev', { cmd: 'ask', id, who, text });
    if (Notification.isSupported()) {
      const n = new Notification({ title: who + ' pide permiso', body: text });
      n.on('click', () => setVis(true));
      n.show();
    }
    return;
  }
  if (cmd === 'askclose') {
    const id = str(ev.id, 16);
    if (RID.test(id)) win.webContents.send('ev', { cmd: 'askclose', id });
    return;
  }
  if (cmd === 'pc') {
    const id = str(ev.id, 16);
    if (!RID.test(id)) return;
    const a = ev.args && typeof ev.args === 'object' ? ev.args : {};
    if (ev.action === 'open') {
      openTarget(a.target)
        .then(() => answer(id, { ok: true }))
        .catch((e) => answer(id, { ok: false, error: String((e && e.message) || e).slice(0, 300) }));
      return;
    }
    pc(str(ev.action, 10), a)
      .then((r) => answer(id, { ok: true, ...r }))
      .catch((e) => answer(id, { ok: false, error: String((e && e.message) || e).slice(0, 300) }));
    return;
  }
  const d = {
    who: WHO.includes(ev.who) ? ev.who : 'Bolo',
    state: ST.includes(ev.state) ? ev.state : 'normal',
    text: str(ev.text, 160),
    ms: Math.min(Math.max(Number(ev.ms) || 7000, 1000), 60000),
    stay: ev.stay === true,
    reset: ev.reset === true,
  };
  win.webContents.send('ev', d);
  const ts = /^\d{8}-\d{6}$/.test(ev.ts) ? ev.ts : null;
  if (ev.toast === true && Notification.isSupported()) {
    const n = new Notification({ title: str(ev.title, 60) || d.who, body: d.text || ' ' });
    n.on('click', () => {
      setVis(true);
      if (ts) openResults(ts);
    });
    n.show();
  }
}

function poll() {
  let files;
  try {
    files = fs
      .readdirSync(INBOX)
      .filter((f) => f.endsWith('.json'))
      .sort();
  } catch {
    return;
  }
  for (const f of files.slice(0, 30)) {
    const p = path.join(INBOX, f);
    let raw;
    try {
      const s = fs.statSync(p);
      if (s.size > 8192 || Date.now() - s.mtimeMs > 120000) {
        fs.unlinkSync(p);
        continue;
      }
      raw = fs.readFileSync(p, 'utf8');
      fs.unlinkSync(p);
    } catch {
      continue;
    }
    try {
      handle(JSON.parse(raw));
    } catch {}
  }
}

app.whenReady().then(() => {
  ensureShortcut();
  visible = cfg().escondidos !== true;
  create();
  tray = new Tray(icon());
  registrarAtajoVis();
  refreshTray();
  tray.on('click', () => setVis(!visible));
  if (!visible)
    aviso(`Estamos escondidos. ${atajoVis ? atajoVis + ', ' : ''}el ícono de la bandeja o «bichos aparecer» nos traen.`);
  if (!globalShortcut.register('Control+Alt+R', () => openResults()))
    console.warn('Ctrl+Alt+R ya lo usa otra aplicación; abre la ventana desde la bandeja.');
  if (!globalShortcut.register('Control+Alt+M', toggleAcomodo))
    console.warn('Ctrl+Alt+M ya lo usa otra aplicación; cambia el acomodo desde la bandeja (En pantalla).');
  const fromResults = (e) => rwin && !rwin.isDestroyed() && e.sender === rwin.webContents;
  ipcMain.handle('team-load', (e) => (fromResults(e) ? team.load() : { ok: false, error: 'No permitido' }));
  ipcMain.handle('team-original', (e) =>
    fromResults(e) ? team.loadOriginal() : { ok: false, error: 'No permitido' },
  );
  ipcMain.handle('team-save', (e, d) =>
    fromResults(e) ? team.save(d) : { ok: false, error: 'No permitido' },
  );
  ipcMain.handle('integ-load', (e) => (fromResults(e) ? integ.load() : { ok: false, error: 'No permitido' }));
  ipcMain.handle('integ-save', (e, d) => (fromResults(e) ? integ.save(d) : { ok: false, error: 'No permitido' }));
  ipcMain.handle('integ-remove', (e, id) =>
    fromResults(e) ? integ.remove(id) : { ok: false, error: 'No permitido' },
  );
  ipcMain.handle('prov-load', (e) => (fromResults(e) ? prov.load() : { ok: false, error: 'No permitido' }));
  ipcMain.handle('prov-save', (e, d) => (fromResults(e) ? prov.save(d) : { ok: false, error: 'No permitido' }));
  ipcMain.handle('prov-probar', (e) => (fromResults(e) ? probarProveedor() : { ok: false, error: 'No permitido' }));
  ipcMain.handle('hist-list', () => readHist());
  ipcMain.handle('hist-stamp', () => histStamp());
  ipcMain.handle('open-file', async (_e, p) => {
    try {
      const w = wsPath(p);
      if (!w) return 'Ruta no permitida';
      return await shell.openPath(w);
    } catch (e) {
      return String(e.message || e);
    }
  });
  ipcMain.handle('show-file', (_e, p) => {
    const w = wsPath(p);
    if (w) shell.showItemInFolder(w);
  });
  ipcMain.handle('open-url', (_e, u) => {
    if (typeof u === 'string' && /^https?:\/\//i.test(u)) shell.openExternal(u);
  });
  ipcMain.on('open-results', () => openResults());
  ipcMain.on('seguir', (e, ts) => {
    if (fromResults(e)) seguirTarea(str(ts, 20));
  });
  ipcMain.on('mouse', (_e, on) => win.setIgnoreMouseEvents(!on, { forward: true }));
  ipcMain.on('focus', (_e, on) => {
    win.setFocusable(!!on);
    if (on) {
      win.setIgnoreMouseEvents(false);
      win.focus();
    }
  });
  ipcMain.handle('vista-get', () => vista());
  ipcMain.on('acomodo-libre', () => {
    if (vista().acomodo !== 'libre') setVista('acomodo', 'libre');
  });
  ipcMain.handle('pos-get', () => {
    try {
      const p = JSON.parse(fs.readFileSync(POS, 'utf8'));
      const o = {};
      for (const n of WHO) {
        const v = p[n];
        if (v && isFinite(v.x) && isFinite(v.y)) o[n] = { x: +v.x, y: +v.y };
      }
      return o;
    } catch {
      return {};
    }
  });
  ipcMain.on('pos-save', (_e, p) => {
    if (!p || typeof p !== 'object') return;
    const o = {};
    for (const n of WHO) {
      const v = p[n];
      if (v && isFinite(v.x) && isFinite(v.y)) o[n] = { x: Math.round(v.x), y: Math.round(v.y) };
    }
    try {
      fs.writeFileSync(POS, JSON.stringify(o));
    } catch {}
  });
  ipcMain.on('hide', () => setVis(false));
  ipcMain.on('answer', (_e, d) => {
    if (d && typeof d.id === 'string') answer(d.id, { ok: d.ok === true });
  });
  ipcMain.on('task', (_e, d) => {
    const text = str(d && d.text, 2000)
      .replace(/[\x00-\x1f\x7f]/g, ' ')
      .trim();
    if (!text) return;
    // setsid -f + stdio a /dev/null: la tarea vive en su propia sesión de WSL y no muere si la app se cierra o se reinicia.
    // El texto va como argumento ("$@"), nunca interpolado en el comando.
    const sigue = TSID.test(d.sigue) ? d.sigue : null;
    const args = [
      '-e',
      'sh',
      '-c',
      'setsid -f "$0" "$@" </dev/null >/dev/null 2>&1',
      '/home/fabio/.local/bin/bichos',
      sigue ? 'seguir' : 'tarea',
    ];
    if (d.pantalla === true) args.push('--pantalla');
    if (sigue) args.push(sigue);
    args.push(text);
    const c = spawn('wsl.exe', args, { windowsHide: true, detached: true, stdio: 'ignore' });
    c.on('error', () => {});
    c.unref();
  });
  setInterval(poll, 300);
  setInterval(vigilarTareas, 30000);
  setTimeout(vigilarTareas, 5000);
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
