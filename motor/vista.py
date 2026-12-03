"""Cómo aparecen los bichos en pantalla: todos escondidos, ocultos uno a uno, aparición (siempre|tarea) y acomodo (fila|libre).
Se guarda en config.json; la app lo relee al recibir {"cmd": "vista"} (reglas de presencia en vista.js)."""
from .app import cfg as leer_cfg, guardar_cfg, send
from .nombres import NOMBRES

TODOS = NOMBRES
OPCIONES = {"aparicion": ("siempre", "tarea"), "acomodo": ("fila", "libre")}
COMANDOS = ("esconder", "aparecer", "ocultar", "mostrar", "visibles", "aparicion", "aparición", "acomodo")
VOLVER = "bichos aparecer, Ctrl+Alt+B (o Ctrl+Alt+Shift+B), clic en el ícono de la bandeja o volver a abrir la app"


def _ocultos(c):
    o = c.get("ocultos")
    return [n for n in o if n in TODOS.values()] if isinstance(o, list) else []


def _valor(c, clave):
    v = c.get(clave)
    return v if v in OPCIONES[clave] else OPCIONES[clave][0]


def _guardar(c):
    guardar_cfg(c)
    send({"cmd": "vista"})


def _ocultar(args, ocultar):
    nombres = list(TODOS.values()) if [x.lower() for x in args] == ["todos"] else [TODOS.get(x.lower()) for x in args]
    if not nombres or None in nombres:
        print("Uso: bichos", "ocultar" if ocultar else "mostrar", "<bicho…|todos>   Bichos:", ", ".join(TODOS)); return
    c = leer_cfg()
    quedan = set(_ocultos(c)) | set(nombres) if ocultar else set(_ocultos(c)) - set(nombres)
    c["ocultos"] = [n for n in TODOS.values() if n in quedan]
    _guardar(c); visibles()


def _esconder(si):
    """Esconde/muestra toda la overlay (la app sigue viva). Se guarda para que valga también al reiniciar."""
    c = leer_cfg(); c["escondidos"] = si; guardar_cfg(c)
    send({"cmd": "hide" if si else "show"})
    if si: print("Bichos escondidos. Para volver:", VOLVER)
    else: print("Bichos en pantalla.")


def _opcion(clave, args):
    c = leer_cfg()
    if args:
        v = args[0].lower()
        if v not in OPCIONES[clave]: print(f"Valores para {clave}:", ", ".join(OPCIONES[clave])); return
        c[clave] = v; _guardar(c)
    print(f"{clave.capitalize()}:", _valor(c, clave))


def visibles():
    c = leer_cfg(); oc = _ocultos(c)
    if c.get("escondidos") is True: print("TODOS ESCONDIDOS. Para volver:", VOLVER)
    for n in TODOS.values(): print(f"  {n:<7} {'oculto' if n in oc else 'visible'}")
    print("Aparición:", _valor(c, "aparicion"), "· Acomodo:", _valor(c, "acomodo"))


def comando(cmd, args):
    if cmd in ("esconder", "aparecer"): _esconder(cmd == "esconder")
    elif cmd in ("ocultar", "mostrar"): _ocultar(args, cmd == "ocultar")
    elif cmd == "visibles": visibles()
    else: _opcion("aparicion" if cmd.startswith("aparici") else cmd, args)
