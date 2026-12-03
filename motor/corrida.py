"""Una tarea en curso: traduce los mensajes del SDK en animaciones para la app y en el registro que lee la ventana."""
import re
import threading
import time

from claude_agent_sdk import AssistantMessage, ResultMessage, SystemMessage, TaskNotificationMessage, TextBlock, ToolResultBlock, ToolUseBlock, UserMessage

from . import app, etiquetas
from .nombres import nombre
from .texto import limpiar_entrega, primera_linea, texto_de
from .traza import Traza

ARCHIVOS = ("Write", "Edit", "MultiEdit", "NotebookEdit")


class Corrida:
    def __init__(self, rec, lider="Capi"):
        self.rec, self.ts, self.lider = rec, rec["ts"], lider
        self.tasks, self.ags, self.done, self.agentes = {}, {}, [], {}
        self.activos, self.final, self.err, self.resultado = [lider], "", False, None
        self.lock, self.ultimo, self.timer = threading.RLock(), 0.0, None
        self.traza = Traza(self.ts, rec["inicio"])
        self.vivo = threading.Event()
        threading.Thread(target=self._latir, daemon=True).start()

    def _latir(self):
        while not self.vivo.wait(10):
            with self.lock:
                self.rec["latido"] = time.time()
                self.guardar(ya=True)

    def t(self):
        return round(time.time() - self.rec["inicio"], 1)

    def guardar(self, ya=False):
        if ya or time.time() - self.ultimo >= 1.0:
            self.rec["traza"] = self.traza.spans[-400:]
            app.guardar_rec(self.rec)
            self.ultimo = time.time()

    def ev(self, who, txt):
        self.rec["eventos"].append({"t": self.t(), "who": who, "txt": txt[:200]})
        self.guardar()

    def msg(self, de, para, tipo, texto, n=20000):
        self.rec["mensajes"].append({"t": self.t(), "de": de, "para": para, "tipo": tipo, "texto": str(texto)[:n]})

    def quien(self, agent_type=None, agent_id=None):
        if agent_type:
            self.agentes[agent_id] = nombre(agent_type) or self.lider
        return self.agentes.get(agent_id) or nombre(agent_type) or self.lider

    def alerta(self, who, texto):
        app.send({"who": who, "state": "error", "text": texto, "ms": 6000})
        self.ev(who, texto)

    def plan(self, texto):
        self.msg(self.lider, "Humano", "plan", texto)
        self.ev(self.lider, "Presentó un plan")
        self.rec["plan"] = texto[:8000]
        self.guardar(ya=True)

    def _activar(self, who):
        self.activos = [who] + [w for w in self.activos if w != who]
        app.activo(self.activos)

    def _desactivar(self, who):
        self.activos = [w for w in self.activos if w != who]
        app.activo(self.activos)

    def procesar(self, m):
        with self.lock:
            if isinstance(m, AssistantMessage):
                self._asistente(m)
            elif isinstance(m, UserMessage) and m.parent_tool_use_id is None and isinstance(m.content, list):
                self._resultados(m.content)
            elif isinstance(m, TaskNotificationMessage):
                if m.tool_use_id in self.tasks and m.status not in ("running", "pending"):
                    self._entrega(m.tool_use_id, m.summary or "", m.status != "completed")
            elif isinstance(m, SystemMessage) and m.subtype == "init":
                self.rec["session_id"] = str(m.data.get("session_id") or "")
                self.guardar()
            elif isinstance(m, ResultMessage):
                self.resultado = m
                self.final, self.err = str(m.result or ""), bool(m.is_error)
                self.rec["costo_usd"] = round((self.rec.get("costo_extra") or 0) + (m.total_cost_usd or 0), 4)
                self.rec["session_id"] = m.session_id

    def _asistente(self, m):
        who = self.lider if m.parent_tool_use_id is None else self.tasks.get(m.parent_tool_use_id)
        if who:
            self.traza.modelo(who, m.model, m.usage)
        for b in m.content:
            if isinstance(b, ToolUseBlock):
                self._herramienta(b, m.parent_tool_use_id)
            elif isinstance(b, TextBlock):
                self._nota(who, b.text)

    def _herramienta(self, b, parent):
        inp = b.input or {}
        fp = inp.get("file_path") or inp.get("notebook_path")
        if b.name in ARCHIVOS and fp and fp not in self.rec["archivos"] and "/.claude/" not in fp:
            self.rec["archivos"].append(fp)
        if parent is None and b.name in ("Agent", "Task") and self._encargo(b, inp):
            return
        who = self.lider if parent is None else self.tasks.get(parent)
        if not who:
            return
        etq = etiquetas.detalle(b.name, inp) if b.name == "Bash" else etiquetas.etiqueta(b.name)
        det = "" if b.name == "Bash" else etiquetas.detalle(b.name, inp)
        self.msg(who, None, "paso", etq + (": " + det if det else ""), 200)
        if parent in self.ags:
            self.ags[parent]["pasos"].append({"t": self.t(), "etiqueta": etq, "detalle": det})
        app.send({"cmd": "status", "who": who, "text": etiquetas.haciendo(b.name, inp), "busy": True})
        app.send({"who": who, "state": "maximo", "stay": True})
        self._activar(who)
        self.guardar()

    def _encargo(self, b, inp):
        who = nombre(inp.get("subagent_type"))
        if not who or who == "Capi":
            return False
        desc, prompt = str(inp.get("description", "")), str(inp.get("prompt", ""))
        self.tasks[b.id] = who
        ag = {"id": b.id, "who": who, "encargo": desc[:120], "prompt": prompt[:1500], "resultado": "", "estado": "trabajando", "pasos": []}
        self.rec["agentes"].append(ag)
        self.ags[b.id] = ag
        for prev in self.done:
            if prev != who and re.search(r"\b" + prev + r"\b", prompt, re.I):
                app.send({"cmd": "throw", "from": prev, "to": who, "item": "paper"})
                self.msg(prev, who, "pase", f"{self.lider} le pasa el trabajo de {prev} a {who}")
        self.msg(self.lider, who, "encargo", prompt)
        app.send({"cmd": "throw", "from": self.lider, "to": who, "item": "scroll"})
        app.send({"who": self.lider, "state": "maximo", "text": f"¡{who}, te toca! " + desc[:90], "ms": 4000})
        app.send({"cmd": "status", "who": self.lider, "text": f"Encargando a {who}: {desc}"[:160], "busy": True})
        app.send({"cmd": "status", "who": who, "text": ("Recibió el encargo: " + desc)[:160], "busy": True})
        app.send({"who": who, "state": "pensando", "stay": True})
        self.ev(self.lider, f"Le encargó a {who}: " + desc)
        self._activar(who)
        return True

    def _nota(self, who, text):
        if not (who and text.strip()):
            return
        self.msg(who, None, "nota", text.strip())
        self.guardar()
        if len(text) < 400:
            app.send({"cmd": "status", "who": who, "razon": primera_linea(text, 140), "busy": True})

    def _resultados(self, content):
        for b in content:
            if isinstance(b, ToolResultBlock) and b.tool_use_id in self.tasks:
                txt = texto_de(b.content)
                if not re.match(r"\s*Async agent launched", txt, re.I):
                    self._entrega(b.tool_use_id, txt, bool(b.is_error))
        if not self.tasks:
            app.send({"who": self.lider, "state": "pensando", "stay": True})
            self._activar(self.lider)

    def _entrega(self, tid, txt, bad):
        who, txt = self.tasks.pop(tid), limpiar_entrega(txt)
        linea = primera_linea(txt)
        self.ags[tid].update(resultado=txt[:20000], estado="error" if bad else "listo")
        self._quitar_nota(who, txt)
        self.msg(who, self.lider, "entrega", txt)
        app.send({"cmd": "status", "who": who, "text": (("Falló: " if bad else "Entregó: ") + (linea or "listo"))[:160], "busy": False})
        app.send({"cmd": "throw", "from": who, "to": self.lider, "item": "bomb" if bad else "star"})
        app.send({"who": who, "state": "error" if bad else "feliz", "text": linea or "¡Listo!", "ms": 7000})
        app.send({"cmd": "status", "who": self.lider, "text": f"Revisando la entrega de {who}", "busy": True})
        self.ev(who, ("Falló: " if bad else "Entregó: ") + (linea or ""))
        self.done.append(who)
        self._desactivar(who)
        self.guardar(ya=True)

    def _quitar_nota(self, de, texto):
        limpio = " ".join(texto.split())
        for i in range(len(self.rec["mensajes"]) - 1, -1, -1):
            m = self.rec["mensajes"][i]
            if m["de"] == de and m["tipo"] == "nota":
                if " ".join(m["texto"].split()) == limpio:
                    del self.rec["mensajes"][i]
                return

    def cerrar(self, bad):
        with self.lock:
            self.vivo.set()
            for tid in list(self.tasks):
                self.ags[tid]["estado"] = "sin entrega"
            self.tasks.clear()
            self._quitar_nota(self.lider, self.final)
            self.msg(self.lider, "Humano", "entrega", self.final)
            self.rec.update(estado="error" if bad else "listo", fin=time.time(), resumen=self.final)
            self.rec["duracion_s"] = round(self.rec["fin"] - self.rec["inicio"])
            self.rec["consumo"] = self.traza.resumen()
            if self.resultado:
                self.rec["costo_usd"] = round((self.rec.get("costo_extra") or 0) + (self.resultado.total_cost_usd or 0), 4)
            self.ev(self.lider, "La tarea falló" if bad else "Terminó la tarea")
            self.guardar(ya=True)
            self.traza.terminar()
            app.activo([])
