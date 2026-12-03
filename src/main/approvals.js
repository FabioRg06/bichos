'use strict';
// Pedidos del motor que esperan respuesta del humano: permisos (ask), planes (ask + plan) y preguntas (pregunta).
// La respuesta se escribe en answers/<id>.json, que el motor está esperando.
const { Notification } = require('electron'),
  fs = require('fs'),
  path = require('path'),
  { ANS, WHO, RID, str } = require('./paths'),
  { send } = require('./state'),
  { aprob } = require('./config'),
  { setVis } = require('./presence');

const DANGER =
  /\b(sudo|mkfs|shutdown|reboot|dd\s+if=|format\s+[a-z]:)|rm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\*|\$HOME)(\s|$)|git\s+push\s+.*(--force|-f\b)|git\s+reset\s+--hard|(curl|wget)[^|\n]*\|\s*(sh|bash|python)|chmod\s+-R\s+777|Remove-Item\s+.*-Recurse|del\s+\/s/i;
const preguntas = new Set(); // ids de preguntas abiertas: solo esas aceptan respuesta con texto

function answer(id, obj) {
  if (!RID.test(id)) return;
  const p = path.join(ANS, id + '.json');
  fs.writeFileSync(p + '.tmp', JSON.stringify(obj));
  fs.renameSync(p + '.tmp', p);
}

function notificar(title, body) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body });
  n.on('click', () => setVis(true));
  n.show();
}

function ask(ev) {
  const id = str(ev.id, 16);
  if (!RID.test(id)) return;
  const plan = ev.plan === true,
    who = WHO.includes(ev.who) ? ev.who : 'Capi',
    text = str(ev.text, plan ? 2000 : 300);
  if (aprob() === 'auto' && !DANGER.test(text)) {
    answer(id, { ok: true }); // silencioso: queda en los pasos de la ventana de resultados (Ctrl+Alt+R)
    return;
  }
  setVis(true);
  send({ cmd: 'ask', id, who, text, plan });
  notificar(who + (plan ? ' propone un plan' : ' pide permiso'), plan ? str(text, 240) : text);
}

function pregunta(ev) {
  const id = str(ev.id, 16);
  if (!RID.test(id)) return;
  const who = WHO.includes(ev.who) ? ev.who : 'Capi',
    text = str(ev.text, 300),
    opciones = (Array.isArray(ev.opciones) ? ev.opciones : [])
      .map((o) => str(o, 60).trim())
      .filter(Boolean)
      .slice(0, 6);
  preguntas.add(id);
  setVis(true);
  send({ cmd: 'pregunta', id, who, text, opciones });
  notificar(who + ' te pregunta', text);
}

function close(id) {
  if (!RID.test(id)) return;
  preguntas.delete(id);
  send({ cmd: 'askclose', id });
}

// Respuestas que llegan desde la tarjeta de la overlay.
function answerOk(id, ok) {
  if (typeof id === 'string') answer(id, { ok: ok === true });
}
function answerText(id, texto) {
  const t = str(texto, 1000).trim();
  if (typeof id === 'string' && t && preguntas.delete(id)) answer(id, { ok: true, texto: t });
}

module.exports = { answer, ask, pregunta, close, answerOk, answerText };
