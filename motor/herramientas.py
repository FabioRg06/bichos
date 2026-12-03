"""Herramientas propias de los bichos, en proceso (servidor MCP 'bichos' del SDK)."""
import asyncio
import base64
import json
import os

from claude_agent_sdk import create_sdk_mcp_server, tool

from . import app
from .memoria import busqueda, notas
from .paths import APPDATA, WS


def _esquema(requeridos, **props):
    tipos = {str: "string", int: "integer", float: "number", bool: "boolean", list: "array"}
    return {"type": "object", "properties": {k: {"type": tipos[t]} for k, t in props.items()}, "required": requeridos}


def _ok(texto):
    return {"content": [{"type": "text", "text": texto}]}


def _error(texto):
    return {"content": [{"type": "text", "text": texto}], "is_error": True}


async def _pc(accion, **args):
    r, _ = await asyncio.to_thread(app.pedir, {"cmd": "pc", "action": accion, "args": args}, 30)
    if r is None:
        raise RuntimeError("La app de los Bichos no respondió (¿está abierta?).")
    if not r.get("ok"):
        raise RuntimeError(r.get("error", "La app rechazó la acción."))
    return r


def _seguro(f):
    async def envuelta(a):
        try:
            return await f(a)
        except (RuntimeError, ValueError, KeyError) as e:
            return _error(str(e))
    return envuelta


@tool("buscar_memoria", "Busca en la memoria (proyectos, decisiones, runbooks, lecciones, tareas). Entiende sinónimos; prueba otra formulación si no aparece.",
      _esquema(["consulta"], consulta=str, proyecto=str, maximo=int))
@_seguro
async def buscar_memoria(a):
    r = await asyncio.to_thread(busqueda.buscar, a["consulta"], a.get("proyecto") or None, int(a.get("maximo") or 8))
    return _ok(json.dumps(r, ensure_ascii=False) if r else "Sin resultados.")


@tool("estado_proyecto", "Ficha al día de un proyecto (estado, próximos pasos). Si no existe, lista los disponibles.", {"nombre": str})
@_seguro
async def estado_proyecto(a):
    return _ok(json.dumps(notas.estado(a["nombre"]), ensure_ascii=False))


@tool("registrar_memoria", "Guarda en la memoria. tipo: proyecto | decision | runbook | nota | leccion. Nunca secretos, solo dónde están.",
      _esquema(["tipo", "titulo", "contenido"], tipo=str, titulo=str, contenido=str, proyecto=str, estado=str))
@_seguro
async def registrar_memoria(a):
    ruta = notas.registrar(a["tipo"], a["titulo"], a["contenido"], a.get("proyecto") or "", estado_proy=a.get("estado") or "")
    return _ok("Guardado en memoria/" + ruta)


@tool("preguntar", "Hazle una pregunta corta al humano cuando de verdad no puedas decidir solo. Ofrece 2 a 4 opciones.",
      _esquema(["pregunta"], pregunta=str, opciones=list))
@_seguro
async def preguntar(a):
    opciones = [str(o)[:60] for o in (a.get("opciones") or [])][:4]
    r, rid = await asyncio.to_thread(app.pedir, {"cmd": "pregunta", "text": str(a["pregunta"])[:300], "opciones": opciones}, 900)
    if r is None:
        app.send({"cmd": "askclose", "id": rid})
        return _ok("El humano no respondió en 15 minutos: decide tú con lo más prudente y dilo en tu entrega.")
    return _ok("El humano respondió: " + str(r.get("texto", ""))[:1000])


@tool("abrir", "Abre al humano un archivo de ~/bichos-workspace o una URL http(s). Pide permiso. Úsalo solo al final y si aporta.", {"ruta_o_url": str})
@_seguro
async def abrir(a):
    t = a["ruta_o_url"].strip()
    if not t.startswith(("http://", "https://")):
        t = os.path.realpath(os.path.expanduser(t))
        if not t.startswith(str(WS) + "/") or not os.path.exists(t):
            raise ValueError("Solo puedo abrir archivos existentes dentro de ~/bichos-workspace.")
    await _pc("open", target=t)
    return _ok("Abierto para el humano.")


@tool("captura_pantalla", "Captura la pantalla principal de Windows. Las coordenadas de las demás herramientas son de esta imagen.", {})
@_seguro
async def captura_pantalla(a):
    r = await _pc("capture")
    data = base64.b64encode((APPDATA / "shot.png").read_bytes()).decode()
    return {"content": [{"type": "image", "data": data, "mimeType": "image/png"},
                        {"type": "text", "text": f"Captura de {r['w']}x{r['h']} px."}]}


@tool("clic", "Clic en (x, y) de la última captura.", _esquema(["x", "y"], x=float, y=float, boton=str, doble=bool))
@_seguro
async def clic(a):
    await _pc("click", x=a["x"], y=a["y"], right=a.get("boton") == "derecho", double=bool(a.get("doble")))
    return _ok("Clic hecho.")


@tool("mover_mouse", "Mueve el mouse a (x, y) de la última captura.", {"x": float, "y": float})
@_seguro
async def mover_mouse(a):
    await _pc("move", x=a["x"], y=a["y"])
    return _ok("Mouse movido.")


@tool("escribir", "Escribe texto con el teclado en la ventana activa.", {"texto": str})
@_seguro
async def escribir(a):
    await _pc("type", text=a["texto"][:2000])
    return _ok("Texto escrito.")


@tool("tecla", "Presiona una tecla o combinación: 'enter', 'ctrl+s', 'alt+tab'.", {"combo": str})
@_seguro
async def tecla(a):
    await _pc("key", combo=a["combo"][:60])
    return _ok("Tecla enviada.")


@tool("desplazar", "Rueda del mouse en (x, y). cantidad negativa = abajo.", _esquema(["x", "y"], x=float, y=float, cantidad=int))
@_seguro
async def desplazar(a):
    await _pc("scroll", x=a["x"], y=a["y"], amount=int(a.get("cantidad") or -3))
    return _ok("Desplazado.")


def servidor():
    return create_sdk_mcp_server("bichos", tools=[buscar_memoria, estado_proyecto, registrar_memoria, preguntar, abrir,
                                                  captura_pantalla, clic, mover_mouse, escribir, tecla, desplazar])
