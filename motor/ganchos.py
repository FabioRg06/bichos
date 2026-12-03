"""Hooks del SDK: seguridad antes de cada herramienta, traza, auditoría y defensa contra inyección después."""
import json
import time

from claude_agent_sdk import HookMatcher

from . import seguridad
from .paths import LOGS


class Ganchos:
    def __init__(self, sesion):
        self.s = sesion
        LOGS.mkdir(parents=True, exist_ok=True)
        self.auditoria = (LOGS / "auditoria.jsonl").open("a", encoding="utf-8")

    def _who(self, d):
        return self.s.quien(d.get("agent_type"), d.get("agent_id"))

    def _auditar(self, d, resultado):
        fila = {"ts": self.s.ts, "hora": time.strftime("%H:%M:%S"), "who": self._who(d), "tool": d.get("tool_name"),
                "input": json.dumps(d.get("tool_input"), ensure_ascii=False)[:300], "resultado": resultado}
        self.auditoria.write(json.dumps(fila, ensure_ascii=False) + "\n")
        self.auditoria.flush()

    async def antes(self, d, tool_use_id, ctx):
        motivo = seguridad.bloqueo(d.get("tool_name"), d.get("tool_input") or {})
        if motivo:
            self._auditar(d, "bloqueado: " + motivo)
            return {"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": motivo}}
        self.s.traza.abrir(tool_use_id, self._who(d), "herramienta", d.get("tool_name"), json.dumps(d.get("tool_input"), ensure_ascii=False))
        return {}

    async def despues(self, d, tool_use_id, ctx):
        self.s.traza.cerrar(tool_use_id)
        if seguridad.sospechoso(d.get("tool_name"), d.get("tool_response")):
            self._auditar(d, "posible inyección de instrucciones")
            self.s.alerta(self._who(d), "Encontré instrucciones sospechosas en contenido externo: las ignoro.")
            return {"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": seguridad.AVISO}}
        self._auditar(d, "ok")
        return {}

    async def fallo(self, d, tool_use_id, ctx):
        self.s.traza.cerrar(tool_use_id, ok=False, error=str(d.get("error"))[:200])
        self._auditar(d, "error: " + str(d.get("error"))[:200])
        return {}

    async def sub_inicio(self, d, tool_use_id, ctx):
        self.s.traza.abrir("agente:" + str(d.get("agent_id")), self._who(d), "subagente", d.get("agent_type") or "?")
        return {}

    async def sub_fin(self, d, tool_use_id, ctx):
        self.s.traza.cerrar("agente:" + str(d.get("agent_id")))
        return {}

    def config(self):
        return {
            "PreToolUse": [HookMatcher(hooks=[self.antes])],
            "PostToolUse": [HookMatcher(hooks=[self.despues])],
            "PostToolUseFailure": [HookMatcher(hooks=[self.fallo])],
            "SubagentStart": [HookMatcher(hooks=[self.sub_inicio])],
            "SubagentStop": [HookMatcher(hooks=[self.sub_fin])],
        }

    def cerrar(self):
        self.auditoria.close()
