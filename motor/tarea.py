"""Una tarea de punta a punta: portero → corrida (equipo o un bicho) → verificación → cierre, memoria y aprendizaje."""
import time
import warnings

from claude_agent_sdk import ClaudeSDKClient

from . import app, calidad, equipo, permisos, portero, puntos, seguir
from .corrida import Corrida
from .ganchos import Ganchos
from .memoria import aprendizaje, notas
from .opciones import Plan, construir
from .paths import APPDATA, RESULTADOS
from .texto import primera_linea

warnings.filterwarnings("ignore", category=UserWarning, module="claude_agent_sdk")

NOTA_PANTALLA = {
    True: "El humano ACTIVÓ el uso de su pantalla (modo: {modo}). Bolo puede usar las herramientas de PC solo para lo que de verdad requiere operar Windows.",
    False: "El uso de la pantalla del humano está DESACTIVADO. Resuelve con terminal, archivos y web; si hiciera falta la pantalla, dilo al final.",
}


def _rec(ts, texto, **extra):
    return {"ts": ts, "texto": texto, "estado": "en curso", "inicio": time.time(), "fin": None, "duracion_s": None,
            "costo_usd": None, "resumen": "", "carpeta": "", "agentes": [], "archivos": [], "eventos": [], "mensajes": [], **extra}


def _avisar(who, ok, texto, ts):
    if ok:
        app.send({"reset": True, "who": who, "state": "feliz", "text": (primera_linea(texto) or "¡Listo!") + " (clic para ver)",
                  "toast": True, "title": f"{who}: tarea terminada", "ms": 12000, "ts": ts})
    else:
        msg = primera_linea(texto) or "Algo falló. Revisa el detalle."
        if "login" in texto.lower() or "authenticate" in texto.lower():
            msg = "Necesito que inicies sesión: corre «claude auth login» en WSL."
        app.send({"reset": True, "who": who, "state": "error", "text": msg, "toast": True, "title": "Los Bichos tuvieron un problema", "ms": 12000, "ts": ts})


def _rapida(texto, d):
    ts = time.strftime("%Y%m%d-%H%M%S")
    rec = _rec(ts, texto, ruta="rapida", lider="Zapi", titulo=d["titulo"] or texto[:60], puntos=d["puntos"], costo_usd=round(d["costo_usd"], 4))
    rec["inicio"] -= d["segundos"]
    run = Corrida(rec, "Zapi")
    run.msg("Humano", "Zapi", "encargo", texto)
    run.ev("Zapi", "Respondió al momento (ruta rápida)")
    run.final = d["respuesta"]
    run.cerrar(False)
    _avisar("Zapi", True, run.final, ts)
    return run.final


async def _plan(texto, pantalla, sigue):
    """(Plan, decisión del portero | None, registro previo | None)."""
    plan, d, previa = Plan(), None, None
    if sigue:
        plan.resume, previa = seguir.anterior(sigue)
        plan.lider = previa.get("lider") or "Capi"
        plan.clave = plan.lider.lower()
        plan.modelo = previa.get("modelo") or "opus"
        return plan, None, previa
    if not pantalla:
        app.send({"reset": True, "who": "Zapi", "state": "pensando", "stay": True, "text": "Viendo quién lo resuelve más rápido…", "ms": 8000})
        d = await portero.decidir(texto)
        app.send({"who": "Zapi", "state": "normal"})
    if d and d["ruta"] == "directa":
        a = equipo.crudos().get(d["bicho"])
        if a:
            plan.clave, plan.lider = d["bicho"], equipo.nombre(d["bicho"])
            plan.modelo = {"haiku": "sonnet"}.get(a.get("model"), a.get("model") or "sonnet")
    if d:
        plan.effort = d["esfuerzo"]
    plan.planificar = plan.clave == "capi" and not pantalla and app.cfg().get("planificar", True) is not False
    return plan, d, previa


async def _correr(cliente, run, texto):
    await cliente.query(texto)
    async for m in cliente.receive_response():
        run.procesar(m)


async def ejecutar(texto, pantalla=False, sigue=None):
    try:
        plan, d, previa = await _plan(texto, pantalla, sigue)
    except ValueError as e:
        app.send({"who": "Capi", "state": "error", "text": str(e), "toast": True, "title": "No pude seguir la conversación", "ms": 10000})
        return str(e)
    if d and d["ruta"] == "rapida":
        return _rapida(texto, d)

    ts = time.strftime("%Y%m%d-%H%M%S")
    carpeta = RESULTADOS / ts
    carpeta.mkdir(parents=True, exist_ok=True)
    plan.pantalla = app.cfg().get("modo", "aprobacion") if pantalla else "apagado"
    if plan.pantalla != "apagado":
        (APPDATA / "pantalla_ok").write_text(ts)
    plan.nota = (NOTA_PANTALLA[plan.pantalla != "apagado"].format(modo=plan.pantalla)
                 + f"\n\nCarpeta de entregables de ESTA tarea: {carpeta}/ (díselo a cada bicho que vaya a crear archivos)."
                 + (f"\n\nContinúa la conversación de la tarea {sigue} (carpeta {previa.get('carpeta')})." if previa else ""))

    rec = _rec(ts, texto, ruta=d["ruta"] if d else ("seguir" if sigue else "equipo"), lider=plan.lider, modelo=plan.modelo,
               carpeta=str(carpeta), pantalla=plan.pantalla != "apagado", costo_extra=d["costo_usd"] if d else 0)
    if d:
        rec.update(titulo=d["titulo"], puntos=d["puntos"])
    if sigue:
        rec["sigue_a"] = sigue
    run = Corrida(rec, plan.lider)
    ganchos = Ganchos(run)
    rec["puntos_control"] = {"antes": puntos.foto(ts, "antes")}
    app.send({"reset": True, "who": plan.lider, "state": "pensando", "stay": True,
              "text": ("Recibido: " if plan.lider == "Capi" else "¡Yo me encargo! ") + texto[:110], "ms": 6000})
    app.send({"cmd": "status", "who": plan.lider, "text": "Armando el plan" if plan.planificar else "Trabajando en tu pedido", "busy": True})
    run.msg("Humano", plan.lider, "encargo", texto)
    run.ev(plan.lider, "Recibió la tarea" + ("" if plan.lider == "Capi" else " directo (sin pasar por Capi)"))

    problemas = []
    try:
        async with ClaudeSDKClient(construir(plan, run, ganchos, permisos.crear(run))) as cliente:
            await _correr(cliente, run, texto)
            if not run.err and calidad.necesita(rec["ruta"], plan.lider, rec["archivos"], run.final):
                problemas = await _verificar(cliente, run, texto)
    except Exception as e:
        run.final, run.err = f"El motor falló: {e}", True
    finally:
        ganchos.cerrar()

    rec["puntos_control"]["despues"] = puntos.foto(ts, "despues")
    (carpeta / "resumen.md").write_text(f"# Tarea\n\n{texto}\n\n# Resultado\n\n{run.final}\n", encoding="utf-8")
    run.cerrar(run.err)
    app.send({"cmd": "status", "who": plan.lider, "busy": False})
    _avisar(plan.lider, not run.err, run.final, ts)
    (APPDATA / "pantalla_ok").unlink(missing_ok=True)
    await _recordar(rec, problemas)
    return run.final


async def _verificar(cliente, run, texto):
    app.send({"cmd": "throw", "from": run.lider, "to": "Champi", "item": "scroll"})
    app.send({"cmd": "status", "who": "Champi", "text": "Revisando la entrega antes de mostrártela", "busy": True})
    v, costo, _ = await calidad.verificar(texto, run.final, run.rec["archivos"])
    run.rec["costo_extra"] = (run.rec.get("costo_extra") or 0) + costo
    if not v:
        app.send({"cmd": "status", "who": "Champi", "busy": False})
        return []
    run.rec["revision"] = v
    run.msg("Champi", run.lider, "revision", f"Nota {v['nota']}/5" + "".join(f"\n- {p}" for p in v["problemas"]))
    app.send({"cmd": "status", "who": "Champi", "text": f"Nota {v['nota']}/5", "busy": False})
    if v["aprobado"] or not v["problemas"]:
        app.send({"who": "Champi", "state": "feliz", "text": f"Aprobado ({v['nota']}/5)", "ms": 5000})
        return []
    app.send({"cmd": "throw", "from": "Champi", "to": run.lider, "item": "bomb"})
    app.send({"who": "Champi", "state": "error", "text": "Hay cosas por corregir", "ms": 5000})
    run.ev("Champi", f"Pidió correcciones ({len(v['problemas'])})")
    await _correr(cliente, run, calidad.correccion(v["problemas"]))
    return v["problemas"]


async def _recordar(rec, problemas):
    try:
        rec["memoria"] = notas.registrar_tarea(rec)
        await aprendizaje.aprender(rec, problemas)
    except Exception:
        pass
    app.guardar_rec(rec)
