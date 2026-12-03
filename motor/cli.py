"""bichos — los agentes de escritorio.

  bichos start | toggle | show | hide | quit | resultados [id] | diag [panel]
  bichos tarea [--pantalla] "pedido"        bichos seguir <id> "pedido"
  bichos deshacer <id>                      bichos memoria "consulta"
  bichos agenda [lista | "diario 08:00" "pedido" | quitar <id> | tick]
  bichos evals [ruta | completo] [--n N]    bichos proveedor [probar]
  bichos modo [apagado|solo-ver|aprobacion|total]   bichos aprobacion [auto|manual]   bichos presupuesto [usd]
  bichos esconder | aparecer | ocultar <bicho> | mostrar <bicho> | visibles | aparicion | acomodo
  bichos avisa "texto" [--quien X] [--estado E] [--toast]
"""
import asyncio
import json
import os
import subprocess
import sys

from . import app, vista

MODOS = ("apagado", "solo-ver", "aprobacion", "total")


def _opcion(clave, valores, args, titulo, conv=str):
    c = app.cfg()
    if args:
        try:
            v = conv(args[0])
        except ValueError:
            return print("Valor no válido.")
        if valores and v not in valores:
            return print(titulo + ":", ", ".join(valores))
        c[clave] = v
        app.guardar_cfg(c)
        app.send({"cmd": "modo" if clave == "modo" else "aprob"})
    print(f"{titulo}:", c.get(clave, "—"))


def _hook(evt):
    if os.environ.get("BICHOS_RUN"):
        return
    try:
        data = json.load(sys.stdin)
    except ValueError:
        data = {}
    proyecto = os.path.basename(data.get("cwd") or os.getcwd()) or "~"
    if evt == "prompt":
        app.send({"reset": True, "who": "Luma", "state": "pensando", "stay": True})
    elif evt == "stop":
        app.send({"reset": True, "who": "Bolo", "state": "feliz", "text": f"¡Listo! Terminé en {proyecto}.", "toast": True, "title": "Claude terminó", "ms": 8000})
    elif evt == "notification":
        msg = str(data.get("message") or "")
        if "idle" in str(data.get("notification_type") or "") or "waiting for your input" in msg.lower():
            app.send({"reset": True, "who": "Nube", "state": "descansando", "text": "Te espero cuando quieras…", "ms": 8000})
        else:
            app.send({"reset": True, "who": "Zapi", "state": "maximo", "text": "¡Te necesito! " + msg, "toast": True, "title": "Claude necesita tu permiso", "ms": 12000})


def _avisa(a):
    ev, i = {"text": a[0], "who": "Bolo", "state": "feliz", "ms": 8000}, 1
    while i < len(a):
        if a[i] in ("--quien", "--estado") and i + 1 < len(a):
            ev["who" if a[i] == "--quien" else "state"] = a[i + 1].capitalize() if a[i] == "--quien" else a[i + 1].lower()
            i += 2
        else:
            ev["toast"] = ev.get("toast") or a[i] == "--toast"
            i += 1
    app.send(ev)


def _tarea(a, sigue=None):
    from . import tarea
    pantalla = "--pantalla" in a
    texto = " ".join(x for x in a if x != "--pantalla").strip()
    if texto:
        print(asyncio.run(tarea.ejecutar(texto, pantalla, sigue)))


def _agenda(a):
    from . import agenda
    if a[:1] == ["tick"]:
        return agenda.tick()
    if a[:1] == ["quitar"] and len(a) > 1:
        agenda.quitar(a[1])
    elif len(a) >= 2 and a[0] != "lista":
        try:
            agenda.agregar(a[0], " ".join(a[1:]))
        except ValueError as e:
            return print(e)
    for i in agenda.cargar():
        print(f"{i['id']}  {i['cuando']:<18} {'activa' if i.get('activa') else 'pausada'}  {i['texto'][:60]}")


def _proveedor(a):
    from . import proveedor
    nombre, env = proveedor.actual()
    if a[:1] != ["probar"]:
        return print("Proveedor de IA:", nombre)
    from .consulta import estructurada
    d, _, seg = asyncio.run(estructurada("Responde con ok=true.", {"type": "object", "properties": {"ok": {"type": "boolean"}}, "required": ["ok"]}))
    print(f"{nombre} respondió en {seg} s" if d else f"{nombre}: no respondió bien")
    sys.exit(0 if d else 1)


def main(a=None):
    a = sys.argv[1:] if a is None else a
    if not a or a[0] in ("-h", "--help"):
        return print(__doc__)
    cmd, resto = a[0], a[1:]
    if cmd == "start":
        subprocess.run(["cscript.exe", "//nologo", r"C:\Users\fabio.romero\bichos\start.vbs"], cwd="/mnt/c",
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=30)
    elif cmd in ("toggle", "show", "hide", "quit"):
        app.send({"cmd": cmd})
    elif cmd == "diag":
        app.send({"cmd": "diag", "panel": resto[0] if resto else ""})
    elif cmd == "resultados":
        app.send({"cmd": "results", "ts": resto[0] if resto else ""})
    elif cmd in vista.COMANDOS:
        vista.comando(cmd, resto)
    elif cmd == "hook" and resto:
        _hook(resto[0])
    elif cmd == "tarea":
        _tarea(resto)
    elif cmd == "seguir" and len(resto) > 1:
        _tarea(resto[1:], sigue=resto[0])
    elif cmd == "deshacer" and resto:
        from . import puntos
        print("Restaurado:", puntos.deshacer(resto[0]) or "no había punto de control para esa tarea")
    elif cmd == "memoria" and resto:
        from .memoria import busqueda
        for r in busqueda.buscar(" ".join(resto)):
            print(f"{r['puntaje']:>5}  {r['ruta']}\n       {r['titulo']}")
    elif cmd == "agenda":
        _agenda(resto)
    elif cmd == "voz" and resto:
        from . import voz
        print(voz.transcribir(resto[0]))
    elif cmd == "evals":
        from .evals import correr
        asyncio.run(correr.main(resto))
    elif cmd == "proveedor":
        _proveedor(resto)
    elif cmd == "modo":
        _opcion("modo", MODOS, [x.lower().replace("ó", "o") for x in resto], "Control de PC")
    elif cmd == "aprobacion":
        _opcion("aprobacion", ("auto", "manual"), resto, "Aprobaciones")
    elif cmd == "presupuesto":
        _opcion("presupuesto_usd", None, [x.replace(",", ".") for x in resto], "Tope por tarea (USD, 0 = sin tope)", lambda v: max(0.0, float(v)))
    elif cmd == "avisa" and resto:
        _avisa(resto)
    else:
        print(__doc__)
