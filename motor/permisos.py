"""Aprobaciones: la app decide (automático con freno para lo peligroso, o tarjeta al humano)."""
import asyncio

from claude_agent_sdk import PermissionResultAllow, PermissionResultDeny, PermissionUpdate

from . import app, etiquetas


def crear(sesion):
    async def puede_usar(tool, inp, ctx):
        if tool == "ExitPlanMode":
            return await _plan(sesion, inp)
        who = sesion.quien(None, getattr(ctx, "agent_id", None))
        r, rid = await asyncio.to_thread(app.pedir, {"cmd": "ask", "who": who, "text": etiquetas.pregunta(tool, inp)}, 600)
        if r is None:
            app.send({"cmd": "askclose", "id": rid})
            return PermissionResultDeny(message="Nadie respondió la aprobación en 10 minutos.")
        if r.get("ok"):
            return PermissionResultAllow(updated_input=inp)
        return PermissionResultDeny(message="El humano no lo aprobó. No insistas: explica qué ibas a hacer y sigue con otra cosa.")
    return puede_usar


async def _plan(sesion, inp):
    plan = str(inp.get("plan") or "")
    sesion.plan(plan)
    r, rid = await asyncio.to_thread(app.pedir, {"cmd": "ask", "who": "Capi", "text": "¿Apruebas este plan?\n\n" + plan[:1500], "plan": True}, 900)
    if r is None:
        app.send({"cmd": "askclose", "id": rid})
    if r is None or r.get("ok"):
        return PermissionResultAllow(updated_input=inp, updated_permissions=[PermissionUpdate(type="setMode", mode="acceptEdits", destination="session")])
    return PermissionResultDeny(message="El humano no aprobó el plan. Pregúntale qué cambiar con mcp__bichos__preguntar y propón otro.", interrupt=False)
