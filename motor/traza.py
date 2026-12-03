"""Traza de una tarea: cada turno de modelo, herramienta y subagente con tiempos y tokens (rec["traza"] + logs/<ts>.traza.jsonl)."""
import json
import time

from .paths import LOGS


class Traza:
    def __init__(self, ts, inicio):
        self.inicio, self.abiertos, self.spans = inicio, {}, []
        LOGS.mkdir(parents=True, exist_ok=True)
        self.archivo = (LOGS / f"{ts}.traza.jsonl").open("a", encoding="utf-8")

    def _t(self):
        return round(time.time() - self.inicio, 2)

    def _cerrar(self, span):
        self.spans.append(span)
        self.archivo.write(json.dumps(span, ensure_ascii=False) + "\n")
        self.archivo.flush()

    def abrir(self, clave, who, tipo, nombre, detalle=""):
        self.abiertos[clave] = {"t": self._t(), "who": who, "tipo": tipo, "nombre": nombre, "detalle": detalle[:160]}

    def cerrar(self, clave, ok=True, **extra):
        span = self.abiertos.pop(clave, None)
        if span:
            self._cerrar({**span, "dur": round(self._t() - span["t"], 2), "ok": ok, **extra})

    def modelo(self, who, modelo, usage):
        u = usage or {}
        self._cerrar({"t": self._t(), "who": who, "tipo": "modelo", "nombre": modelo or "?", "dur": 0, "ok": True,
                      "entrada": u.get("input_tokens", 0), "cache": u.get("cache_read_input_tokens", 0),
                      "salida": u.get("output_tokens", 0)})

    def resumen(self):
        por = {}
        for s in self.spans:
            r = por.setdefault(s["who"] or "?", {"herramientas": 0, "turnos": 0, "seg_herramientas": 0.0, "tokens_salida": 0, "tokens_entrada": 0})
            if s["tipo"] == "modelo":
                r["turnos"] += 1
                r["tokens_salida"] += s.get("salida", 0)
                r["tokens_entrada"] += s.get("entrada", 0) + s.get("cache", 0)
            elif s["tipo"] == "herramienta":
                r["herramientas"] += 1
                r["seg_herramientas"] = round(r["seg_herramientas"] + s["dur"], 1)
        return por

    def terminar(self):
        self.archivo.close()
