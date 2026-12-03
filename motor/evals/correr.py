"""Evals de los Bichos. `ruta`: ¿el portero elige bien? (barato). `completo`: corre tareas reales y las califica un juez."""
import asyncio
import json
import time
from pathlib import Path

from .. import portero
from ..paths import CFG
from . import juez

CASOS = json.loads((Path(__file__).parent / "casos.json").read_text(encoding="utf-8"))
SALIDA = CFG / "evals"


async def _ruta(caso):
    d = await portero.decidir(caso["texto"])
    if not d:
        return {"id": caso["id"], "ok": False, "obtenido": "error"}
    ok = d["ruta"] in caso["ruta"] and (d["ruta"] != "directa" or not caso.get("bicho") or d["bicho"] in caso["bicho"])
    return {"id": caso["id"], "ok": ok, "obtenido": f"{d['ruta']} {d['bicho']}".strip(), "esperado": caso["ruta"] + caso.get("bicho", []),
            "seg": d["segundos"], "costo": d["costo_usd"], "respuesta": d["respuesta"]}


async def _completo(caso):
    from .. import tarea
    t0 = time.time()
    respuesta = await tarea.ejecutar(caso["texto"])
    d, _ = await juez.calificar(caso["texto"], respuesta, caso["criterios"])
    notas = (d or {}).get("notas") or []
    return {"id": caso["id"], "nota": round(sum(notas) / len(notas), 2) if notas else None, "comentario": (d or {}).get("comentario", ""),
            "seg": round(time.time() - t0, 1)}


async def main(args):
    modo = "completo" if "completo" in args else "ruta"
    n = int(args[args.index("--n") + 1]) if "--n" in args else None
    casos = [c for c in CASOS if modo == "ruta" or c.get("criterios")][:n]
    if modo == "ruta":
        res = await asyncio.gather(*(_ruta(c) for c in casos))
        aciertos = sum(r["ok"] for r in res)
        for r in res:
            print(f"{'✓' if r['ok'] else '✗'} {r['id']:<22} {r['obtenido']:<16} esperado: {', '.join(r.get('esperado', []))}")
        resumen = {"aciertos": f"{aciertos}/{len(res)}", "costo_usd": round(sum(r.get("costo") or 0 for r in res), 4),
                   "seg_promedio": round(sum(r.get("seg") or 0 for r in res) / len(res), 1)}
    else:
        res = [await _completo(c) for c in casos]
        for r in res:
            print(f"{r['nota']}/5  {r['id']:<22} {r['seg']} s  {r['comentario'][:90]}")
        notas = [r["nota"] for r in res if r["nota"]]
        resumen = {"nota_promedio": round(sum(notas) / len(notas), 2) if notas else None}
    print(json.dumps(resumen, ensure_ascii=False))
    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / f"{time.strftime('%Y%m%d-%H%M%S')}-{modo}.json").write_text(json.dumps({"resumen": resumen, "casos": res}, ensure_ascii=False, indent=1), encoding="utf-8")
