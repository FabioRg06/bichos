"""Preferencias del humano aprendidas tarea a tarea (memoria/preferencias.md, una por línea)."""
from ..paths import MEMORIA
from .notas import norm, tiene_secreto

ARCHIVO = MEMORIA / "preferencias.md"
TOPE = 40


def lista():
    try:
        lineas = ARCHIVO.read_text(encoding="utf-8").splitlines()
    except OSError:
        return []
    return [l[2:].strip() for l in lineas if l.startswith("- ")]


def agregar(nuevas):
    actuales = lista()
    vistas = {norm(p) for p in actuales}
    for p in nuevas:
        p = str(p).strip()[:200]
        if p and norm(p) not in vistas and not tiene_secreto(p):
            actuales.append(p)
            vistas.add(norm(p))
    actuales = actuales[-TOPE:]
    ARCHIVO.parent.mkdir(parents=True, exist_ok=True)
    ARCHIVO.write_text("# Preferencias del humano\n\n" + "".join(f"- {p}\n" for p in actuales), encoding="utf-8")


def texto():
    return "\n".join(f"- {p}" for p in lista())
