"""Retomar la conversación de una tarea anterior."""
import re

from .app import leer_json
from .paths import HIST

TS = re.compile(r"^\d{8}-\d{6}$")
SID = re.compile(r"^[0-9a-f-]{8,64}$")


def anterior(ts):
    """(session_id, registro) o ValueError con un mensaje para el humano."""
    if not TS.match(ts or ""):
        raise ValueError(f"«{ts}» no es un id de tarea (AAAAMMDD-HHMMSS).")
    rec = leer_json(HIST / f"{ts}.json")
    if not isinstance(rec, dict):
        raise ValueError(f"No encuentro la tarea {ts}.")
    if rec.get("estado") == "en curso":
        raise ValueError(f"La tarea {ts} sigue en curso; espera a que termine.")
    sid = str(rec.get("session_id") or "")
    if not SID.match(sid):
        raise ValueError(f"La tarea {ts} no tiene una sesión que se pueda retomar.")
    return sid, rec
