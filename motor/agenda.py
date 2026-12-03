"""Tareas programadas: «diario 08:00», «lunes 09:30», «cada 2h» o una fecha «2026-12-24 10:00». La app llama a `tick` cada minuto."""
import re
import subprocess
import sys
import time
from datetime import datetime, timedelta

from .app import escribir_json, leer_json
from .paths import APPDATA

ARCHIVO = APPDATA / "agenda.json"
DIAS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"]


def cargar():
    d = leer_json(ARCHIVO, [])
    return d if isinstance(d, list) else []


def guardar(items):
    escribir_json(ARCHIVO, items)


def proxima(cuando, desde):
    c = cuando.lower().replace("é", "e").replace("á", "a").strip()
    if m := re.fullmatch(r"cada (\d+) ?(m|min|h|horas?)", c):
        n = int(m.group(1))
        return desde + (timedelta(hours=n) if m.group(2).startswith("h") else timedelta(minutes=n))
    if m := re.fullmatch(r"(\d{4}-\d{2}-\d{2}) (\d{1,2}):(\d{2})", c):
        f = datetime.strptime(f"{m.group(1)} {m.group(2)}:{m.group(3)}", "%Y-%m-%d %H:%M")
        return f if f > desde else None
    if m := re.fullmatch(r"(diario|\w+) (\d{1,2}):(\d{2})", c):
        base = desde.replace(hour=int(m.group(2)), minute=int(m.group(3)), second=0, microsecond=0)
        for i in range(8):
            f = base + timedelta(days=i)
            if f > desde and (m.group(1) == "diario" or (m.group(1) in DIAS and f.weekday() == DIAS.index(m.group(1)))):
                return f
    raise ValueError("Formato: «diario 08:00», «lunes 09:30», «cada 2h», «cada 30m» o «2026-12-24 10:00».")


def agregar(cuando, texto):
    proxima(cuando, datetime.now())
    items = cargar()
    items.append({"id": str(int(time.time())), "cuando": cuando, "texto": texto, "ultimo": None, "activa": True})
    guardar(items)
    return items[-1]


def quitar(id_):
    guardar([i for i in cargar() if i["id"] != id_])


def tick():
    """Lanza (desacopladas) las tareas que ya tocan."""
    items, ahora, cambio = cargar(), datetime.now(), False
    for i in items:
        if not i.get("activa"):
            continue
        desde = datetime.fromisoformat(i["ultimo"]) if i.get("ultimo") else datetime.fromtimestamp(int(i["id"]))
        f = proxima(i["cuando"], desde)
        if f is None:
            i["activa"], cambio = False, True
        elif f <= ahora:
            subprocess.Popen([sys.executable, "-m", "motor", "tarea", i["texto"]], start_new_session=True,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            i["ultimo"], cambio = ahora.isoformat(timespec="minutes"), True
    if cambio:
        guardar(items)
