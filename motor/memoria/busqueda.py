"""Búsqueda híbrida: palabras (tolerante a tildes) + significado (embeddings). Si el modelo no está, solo palabras."""
from ..paths import MEMORIA
from . import notas, semantica

UMBRAL = 0.35


def buscar(consulta, proyecto=None, maximo=8):
    por_ruta = {r["ruta"]: dict(r, puntaje=r["puntaje"] / 10) for r in notas.buscar(consulta, proyecto, maximo * 2)}
    try:
        cercanas = semantica.similares(consulta, maximo * 2)
    except Exception:
        cercanas = []
    for ruta, sim in cercanas:
        if sim < UMBRAL:
            continue
        if ruta in por_ruta:
            por_ruta[ruta]["puntaje"] += sim * 2
            continue
        texto = (MEMORIA / ruta).read_text(encoding="utf-8")
        meta, cuerpo = notas.frontmatter(texto)
        if proyecto and notas.slug(proyecto) not in notas.slug(str(meta.get("proyecto", "")) + " " + ruta):
            continue
        titulo = next((l[2:].strip() for l in cuerpo.splitlines() if l.startswith("# ")), ruta)
        por_ruta[ruta] = {"ruta": ruta, "titulo": titulo, "fecha": meta.get("actualizado") or meta.get("fecha", ""),
                          "puntaje": sim * 2, "fragmentos": [cuerpo.strip()[:220]]}
    res = sorted(por_ruta.values(), key=lambda r: r["puntaje"], reverse=True)[:maximo]
    for r in res:
        r["puntaje"] = round(r["puntaje"], 2)
    return res
