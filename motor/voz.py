"""Voz a texto, local y gratis (faster-whisper). La app graba el micrófono y deja un WAV 16 kHz en %APPDATA%\\bichos\\voz."""
import os
import wave

import numpy as np

from .paths import APPDATA

MODELO = os.environ.get("BICHOS_WHISPER", "small")
TASA = 16000


def _leer_wav(ruta):
    with wave.open(str(ruta), "rb") as w:
        if w.getsampwidth() != 2:
            raise ValueError("El audio debe ser WAV PCM de 16 bits.")
        datos = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768
        canales, tasa = w.getnchannels(), w.getframerate()
    if canales > 1:
        datos = datos.reshape(-1, canales).mean(axis=1)
    if tasa != TASA:
        x = np.linspace(0, len(datos), int(len(datos) * TASA / tasa), endpoint=False)
        datos = np.interp(x, np.arange(len(datos)), datos).astype(np.float32)
    return datos


def transcribir(nombre):
    carpeta = (APPDATA / "voz").resolve()
    ruta = (carpeta / os.path.basename(nombre)).resolve()
    if ruta.parent != carpeta or ruta.suffix != ".wav" or not ruta.exists():
        raise ValueError("Audio no encontrado.")
    try:
        from faster_whisper import WhisperModel
        modelo = WhisperModel(MODELO, device="cpu", compute_type="int8", download_root=os.path.expanduser("~/.cache/bichos/whisper"))
        segmentos, _ = modelo.transcribe(_leer_wav(ruta), language="es", vad_filter=True)
        return " ".join(s.text.strip() for s in segmentos).strip()
    finally:
        ruta.unlink(missing_ok=True)
