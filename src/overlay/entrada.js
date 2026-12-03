// Caja de tarea de Capi (clic en Capi o bandeja), con dictado por voz.
// sigue: ts de una tarea terminada cuya conversación se continúa (claude --resume).
function openInput(sigue = null, titulo) {
  if (inputEl && inputEl._sigue === sigue) {
    inputEl.querySelector('textarea').focus();
    return;
  }
  if (inputEl) {
    inputEl.querySelector('.mic')._stop();
    drop(inputEl);
  }
  const el = mkCard('Capi');
  inputEl = el;
  el._sigue = sigue;
  const ta = document.createElement('textarea');
  ta.rows = 3;
  ta.maxLength = 2000;
  ta.placeholder = (sigue ? '¿Cómo seguimos?' : '¿Qué hacemos, equipo?') + ' (Enter envía, Esc cancela)';
  if (sigue) {
    const h = document.createElement('div');
    h.className = 'chk';
    h.textContent = 'Siguiendo: «' + (titulo || sigue) + '»';
    el.append(h);
  }
  const row = document.createElement('div');
  row.className = 'row';
  const cancel = document.createElement('button');
  cancel.textContent = 'Cancelar';
  cancel.className = 'no';
  const ok = document.createElement('button');
  ok.textContent = '¡A trabajar!';
  ok.className = 'yes';
  const lab = document.createElement('label');
  lab.className = 'chk';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = false;
  lab.append(cb, document.createTextNode(' Puede usar mi pantalla (computer use)'));
  const hint = document.createElement('div');
  hint.className = 'voz-hint';
  const mic = micButton(ta, hint);
  row.append(mic, cancel, ok);
  el.append(ta, lab, hint, row);
  presencia();
  posNear(el, 'Capi');
  set('Capi', 'pensando', 0, true);
  window.bichos.focus(true);
  setTimeout(() => ta.focus(), 50);
  const close = () => {
    mic._stop();
    drop(el);
    inputEl = null;
    window.bichos.focus(false);
    set('Capi', 'normal');
    mouse();
  };
  const send = () => {
    const v = ta.value.trim();
    if (!v) {
      ta.classList.add('err');
      ta.placeholder = 'Escribe una tarea primero';
      return;
    }
    window.bichos.task(v, cb.checked, sigue);
    close();
    set('Capi', 'feliz', 2000);
    say(
      'Capi',
      sigue
        ? '¡Seguimos donde quedamos!'
        : cb.checked
          ? '¡Entendido! Con permiso de pantalla, reuniendo al equipo…'
          : '¡Entendido! Reuniendo al equipo…',
      4000,
    );
  };
  ok.onclick = send;
  cancel.onclick = close;
  ta.addEventListener('input', () => ta.classList.remove('err'));
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    } else if (e.key === 'Escape') close();
  });
}
