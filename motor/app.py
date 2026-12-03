"""Puente con la app de escritorio: eventos por archivos en %APPDATA%\\bichos (sin red)."""
import json
import os
import secrets
import time

from .paths import ANSWERS, APPDATA, HIST, INBOX


def escribir_json(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


def leer_json(path, defecto=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return defecto


def send(ev):
    try:
        escribir_json(INBOX / f"{time.time_ns()}-{os.getpid()}.json", ev)
    except OSError:
        pass


def pedir(ev, espera_s):
    """Envía un evento con id y espera la respuesta de la app. Devuelve (respuesta | None, id)."""
    rid = secrets.token_hex(8)
    send({**ev, "id": rid})
    path, limite = ANSWERS / f"{rid}.json", time.time() + espera_s
    while time.time() < limite:
        if path.exists():
            time.sleep(0.05)
            r = leer_json(path, {})
            path.unlink(missing_ok=True)
            return r, rid
        time.sleep(0.2)
    return None, rid


def activo(nombres):
    try:
        (APPDATA / "activo.txt").write_text(",".join(nombres), encoding="utf-8")
    except OSError:
        pass


def cfg():
    c = leer_json(APPDATA / "config.json", {})
    return c if isinstance(c, dict) else {}


def guardar_cfg(c):
    escribir_json(APPDATA / "config.json", c)


def guardar_rec(rec):
    try:
        escribir_json(HIST / f"{rec['ts']}.json", rec)
    except OSError:
        pass
