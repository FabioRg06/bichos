'use strict';
// Eventos del motor: archivos JSON en %APPDATA%\bichos\inbox que se leen cada 300 ms y se borran.
const { app, Notification } = require('electron'),
  fs = require('fs'),
  path = require('path'),
  { INBOX, WHO, ST, ITEMS, RID, TSID, str } = require('./paths'),
  { state, send } = require('./state'),
  { cfg, changed } = require('./config'),
  { setVis, pushVista } = require('./presence'),
  { openResults } = require('./results-window'),
  { diag } = require('./diag'),
  { pc, openTarget } = require('./pc'),
  approvals = require('./approvals');

const errText = (e) => String((e && e.message) || e).slice(0, 300);

function pcEvent(ev) {
  const id = str(ev.id, 16);
  if (!RID.test(id)) return;
  const a = ev.args && typeof ev.args === 'object' ? ev.args : {};
  const job = ev.action === 'open' ? openTarget(a.target).then(() => ({})) : pc(str(ev.action, 10), a);
  job
    .then((r) => approvals.answer(id, { ok: true, ...r }))
    .catch((e) => approvals.answer(id, { ok: false, error: errText(e) }));
}

// Reacción de un bicho (estado + burbuja), con notificación opcional y lectura en voz alta.
function reaccion(ev) {
  const d = {
    who: WHO.includes(ev.who) ? ev.who : 'Bolo',
    state: ST.includes(ev.state) ? ev.state : 'normal',
    text: str(ev.text, 160),
    ms: Math.min(Math.max(Number(ev.ms) || 7000, 1000), 60000),
    stay: ev.stay === true,
    reset: ev.reset === true,
  };
  if (ev.toast === true && d.state === 'feliz' && cfg().voz_respuestas === true) d.hablar = str(ev.text, 600);
  send(d);
  const ts = TSID.test(ev.ts) ? ev.ts : null;
  if (ev.toast === true && Notification.isSupported()) {
    const n = new Notification({ title: str(ev.title, 60) || d.who, body: d.text || ' ' });
    n.on('click', () => {
      setVis(true);
      if (ts) openResults(ts);
    });
    n.show();
  }
}

function handle(ev) {
  if (!ev || typeof ev !== 'object') return;
  const cmd = str(ev.cmd, 10);
  if (cmd === 'toggle') return setVis(!state.visible);
  if (cmd === 'show') return setVis(true);
  if (cmd === 'hide') return setVis(false);
  if (cmd === 'quit') return app.quit();
  if (cmd === 'modo' || cmd === 'aprob') return changed();
  if (cmd === 'results') return openResults(TSID.test(str(ev.ts, 20)) ? str(ev.ts, 20) : undefined);
  if (cmd === 'vista') return pushVista();
  if (cmd === 'diag') return diag(str(ev.panel, 20));
  if (cmd === 'ask') return approvals.ask(ev);
  if (cmd === 'pregunta') return approvals.pregunta(ev);
  if (cmd === 'askclose') return approvals.close(str(ev.id, 16));
  if (cmd === 'pc') return pcEvent(ev);
  if (cmd === 'throw') {
    if (WHO.includes(ev.from) && WHO.includes(ev.to) && ITEMS.includes(ev.item))
      send({ cmd: 'throw', from: ev.from, to: ev.to, item: ev.item, text: str(ev.text, 90) });
    return;
  }
  if (cmd === 'status') {
    if (WHO.includes(ev.who))
      send({
        cmd: 'status',
        who: ev.who,
        text: str(ev.text, 160),
        razon: str(ev.razon, 140),
        busy: ev.busy === true,
      });
    return;
  }
  reaccion(ev);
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

module.exports = { poll };
