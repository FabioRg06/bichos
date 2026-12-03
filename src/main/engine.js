'use strict';
// Llamadas al motor `bichos` dentro de WSL. Los argumentos van siempre como arreglo (nunca por una shell de Windows).
const { spawn } = require('child_process'),
  fs = require('fs'),
  { BICHOS, AGENDA } = require('./paths');

// Corre `bichos <args>` y espera: { ok, out, err } con la salida (recortada) y el código de salida 0 como ok.
function run(args, timeoutMs) {
  return new Promise((done) => {
    const c = spawn('wsl.exe', ['-e', BICHOS, ...args], { windowsHide: true });
    let out = '',
      err = '',
      fin = false;
    const end = (r) => {
      if (fin) return;
      fin = true;
      clearTimeout(t);
      done(r);
    };
    const t = setTimeout(() => {
      c.kill();
      end({ ok: false, out, err: `No respondió en ${Math.max(1, Math.round(timeoutMs / 60000))} minutos.` });
    }, timeoutMs);
    c.stdout.on('data', (b) => (out = (out + b).slice(-20000)));
    c.stderr.on('data', (b) => (err = (err + b).slice(-20000)));
    c.on('error', (e) => end({ ok: false, out, err: e.message }));
    c.on('close', (code) => end({ ok: code === 0, out, err }));
  });
}

// La tarea vive en su propia sesión de WSL (setsid -f + stdio a /dev/null) y no muere si la app se cierra.
// El texto va como argumento ("$@"), nunca interpolado en el comando.
function launchDetached(args) {
  const c = spawn(
    'wsl.exe',
    ['-e', 'sh', '-c', 'setsid -f "$0" "$@" </dev/null >/dev/null 2>&1', BICHOS, ...args],
    {
      windowsHide: true,
      detached: true,
      stdio: 'ignore',
    },
  );
  c.on('error', () => {});
  c.unref();
}

function launchTask(text, pantalla, sigue) {
  const args = [sigue ? 'seguir' : 'tarea'];
  if (pantalla) args.push('--pantalla');
  if (sigue) args.push(sigue);
  args.push(text);
  launchDetached(args);
}

// `agenda tick` es rápido y lanza él mismo sus tareas desacopladas. Solo corre si hay algo agendado y activo.
let ticking = false;
function agendaTick() {
  if (ticking || !agenda().some((i) => i.activa)) return;
  ticking = true;
  const c = spawn('wsl.exe', ['-e', BICHOS, 'agenda', 'tick'], {
    windowsHide: true,
    detached: true,
    stdio: 'ignore',
  });
  const libre = () => (ticking = false);
  c.on('error', libre);
  c.on('close', libre);
  c.unref();
}

function agenda() {
  try {
    const d = JSON.parse(fs.readFileSync(AGENDA, 'utf8'));
    return Array.isArray(d) ? d.filter((i) => i && typeof i === 'object') : [];
  } catch {
    return [];
  }
}

module.exports = { run, launchTask, agendaTick, agenda };
