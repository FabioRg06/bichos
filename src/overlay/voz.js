// Voz: dictado en la caja de tarea (micrófono → WAV 16 kHz mono → `bichos voz`) y lectura en voz alta de respuestas.
const VOZ_HZ = 16000;

async function aWav(blob) {
  const ctx = new AudioContext();
  let audio;
  try {
    audio = await ctx.decodeAudioData(await blob.arrayBuffer());
  } finally {
    ctx.close();
  }
  const off = new OfflineAudioContext(1, Math.ceil(audio.duration * VOZ_HZ), VOZ_HZ),
    src = off.createBufferSource();
  src.buffer = audio;
  src.connect(off.destination);
  src.start();
  const pcm = (await off.startRendering()).getChannelData(0),
    buf = new ArrayBuffer(44 + pcm.length * 2),
    v = new DataView(buf),
    txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF');
  v.setUint32(4, 36 + pcm.length * 2, true);
  txt(8, 'WAVE');
  txt(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, VOZ_HZ, true);
  v.setUint32(28, VOZ_HZ * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  txt(36, 'data');
  v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((s, i) => {
    const x = Math.max(-1, Math.min(1, s));
    v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  });
  return new Uint8Array(buf);
}

// Botón de micrófono: clic graba, otro clic detiene y transcribe; el texto se agrega al textarea.
function micButton(ta, hint) {
  const b = document.createElement('button');
  b.className = 'mic';
  b.title = 'Dictar por voz';
  b.innerHTML =
    '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5"/><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5V15" fill="none" stroke-width="1.6" stroke-linecap="round"/></svg>';
  let rec = null;
  const estado = (cls, txt) => {
    b.classList.toggle('rec', cls === 'rec');
    b.disabled = cls === 'busy';
    hint.textContent = txt || '';
  };
  b._stop = () => rec && rec.state !== 'inactive' && rec.stop();
  b.onclick = async () => {
    if (rec && rec.state === 'recording') return rec.stop();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return estado('', 'No pude usar el micrófono.');
    }
    const tipo = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
    const partes = [];
    rec = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
    rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (!b.isConnected) return;
      estado('busy', 'Transcribiendo…');
      try {
        const r = await window.bichos.voz(await aWav(new Blob(partes, { type: rec.mimeType })));
        if (!b.isConnected) return;
        if (!r.ok) return estado('', r.error || 'No pude transcribir.');
        ta.value = (ta.value.trim() ? ta.value.trimEnd() + ' ' : '') + r.texto;
        ta.classList.remove('err');
        estado('', '');
        ta.focus();
      } catch {
        estado('', 'No pude procesar el audio.');
      }
    };
    rec.start();
    estado('rec', 'Grabando… clic en el micrófono para terminar.');
  };
  return b;
}

// Lectura en voz alta (opción de la bandeja): prefiere una voz en español.
function hablar(texto) {
  if (!texto || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(texto),
    voces = speechSynthesis.getVoices();
  u.lang = 'es-ES';
  u.voice = voces.find((v) => /^es[-_]/i.test(v.lang)) || null;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
if (window.speechSynthesis) speechSynthesis.getVoices(); // las voces cargan en diferido
