from . import comandos
import os, re
from urllib.parse import urlparse

BICHOS = {"capi": "Capi", "zapi": "Zapi", "nube": "Nube", "glup": "Glup", "luma": "Luma", "champi": "Champi", "bolo": "Bolo", "bit": "Bit"}

# herramienta: (qué es, qué está haciendo)
TOOLS = {
    "Bash": ("Ejecutar un comando", "Ejecutando un comando"),
    "BashOutput": ("Revisar un comando en curso", "Revisando un comando en curso"),
    "KillShell": ("Detener un comando", "Deteniendo un comando"),
    "KillBash": ("Detener un comando", "Deteniendo un comando"),
    "Read": ("Leer un archivo", "Leyendo un archivo"),
    "Write": ("Crear un archivo", "Creando un archivo"),
    "Edit": ("Editar un archivo", "Editando un archivo"),
    "MultiEdit": ("Editar un archivo", "Editando un archivo"),
    "NotebookEdit": ("Editar un cuaderno", "Editando un cuaderno"),
    "Glob": ("Buscar archivos", "Buscando archivos"),
    "Grep": ("Buscar dentro de archivos", "Buscando dentro de archivos"),
    "LS": ("Ver una carpeta", "Mirando una carpeta"),
    "WebSearch": ("Buscar en internet", "Buscando en internet"),
    "WebFetch": ("Leer una página web", "Leyendo una página web"),
    "Skill": ("Usar una habilidad", "Usando una habilidad"),
    "Agent": ("Encargar a un bicho", "Encargando a un bicho"),
    "Task": ("Encargar a un bicho", "Encargando a un bicho"),
    "SendMessage": ("Escribirle a un bicho", "Escribiéndole a un bicho"),
    "TodoWrite": ("Anotar pendientes", "Ordenando su lista de pendientes"),
    "ExitPlanMode": ("Presentar un plan", "Presentando un plan"),
    "mcp__bichos__captura_pantalla": ("Mirar tu pantalla", "Mirando tu pantalla"),
    "mcp__bichos__clic": ("Hacer clic en tu pantalla", "Haciendo clic en tu pantalla"),
    "mcp__bichos__mover_mouse": ("Mover el mouse", "Moviendo el mouse"),
    "mcp__bichos__escribir": ("Escribir con tu teclado", "Escribiendo con tu teclado"),
    "mcp__bichos__tecla": ("Presionar una tecla", "Presionando una tecla"),
    "mcp__bichos__desplazar": ("Desplazar la pantalla", "Desplazando la pantalla"),
    "mcp__bichos__abrir": ("Abrirte algo para que lo veas", "Abriéndote algo para que lo veas"),
    "mcp__bichos__aprobar": ("Pedir tu permiso", "Pidiendo tu permiso"),
    "mcp__navegador__browser_navigate": ("Abrir una página web", "Abriendo una página web"),
    "mcp__navegador__browser_navigate_back": ("Volver a la página anterior", "Volviendo a la página anterior"),
    "mcp__navegador__browser_snapshot": ("Leer la página web", "Leyendo la página web"),
    "mcp__navegador__browser_take_screenshot": ("Capturar la página web", "Capturando la página web"),
    "mcp__navegador__browser_click": ("Hacer clic en la página", "Haciendo clic en la página"),
    "mcp__navegador__browser_type": ("Escribir en la página", "Escribiendo en la página"),
    "mcp__navegador__browser_fill_form": ("Llenar un formulario web", "Llenando un formulario web"),
    "mcp__navegador__browser_close": ("Cerrar el navegador", "Cerrando el navegador"),
}
FILE_TOOLS = ("Read", "Write", "Edit", "MultiEdit", "NotebookEdit")
HOME = os.path.expanduser("~")


def _legible(name):
    """Etiqueta para herramientas que no están en TOOLS."""
    if name.startswith("mcp__"):
        parts = name.split("__")
        server, tool = parts[1] if len(parts) > 1 else "?", " ".join(parts[2:]).replace("_", " ") or "?"
        return f"Usar «{tool}» de {server}", f"Usando «{tool}» de {server}"
    words = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", name).replace("_", " ").strip() or "desconocida"
    return f"Usar la herramienta «{words}»", f"Usando la herramienta «{words}»"


def _par(name):
    return TOOLS.get(name) or _legible(str(name or ""))


def etiqueta(name):
    return _par(name)[0]


def _corta(s, n):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s if len(s) <= n else s[: n - 1] + "…"


def _ruta(p, largo):
    p = str(p or "")
    if not p: return ""
    return p.replace(HOME, "~", 1) if largo else os.path.basename(p.rstrip("/")) or p


def _web(url, largo):
    if largo: return url
    u = urlparse(url)
    return (u.netloc + u.path).rstrip("/") or url


def _todo(todos):
    if not isinstance(todos, list): return ""
    for t in todos:
        if isinstance(t, dict) and t.get("status") == "in_progress":
            return t.get("activeForm") or t.get("content") or ""
    return f"{len(todos)} pendiente" + ("" if len(todos) == 1 else "s")


def _pc(short, inp):
    if short == "clic":
        return f"{'doble ' if inp.get('doble') else ''}clic {'derecho ' if inp.get('boton') == 'derecho' else ''}en ({inp.get('x')}, {inp.get('y')})"
    if short == "mover_mouse": return f"a ({inp.get('x')}, {inp.get('y')})"
    if short == "escribir": return "«" + str(inp.get("texto", "")) + "»"
    if short == "tecla": return str(inp.get("combo", ""))
    if short == "desplazar": return "hacia arriba" if (inp.get("cantidad") or -1) > 0 else "hacia abajo"
    return None


def _crudo(name, inp, largo):
    """Detalle sin recortar: lo más útil del input para entender qué hace."""
    if name in FILE_TOOLS: return _ruta(inp.get("file_path") or inp.get("notebook_path"), largo)
    if name == "LS": return _ruta(inp.get("path"), largo)
    if name == "Bash": return str(inp.get("command", "")) if largo else comandos.explicar(inp)
    if name == "Glob": return str(inp.get("pattern", ""))
    if name == "Grep":
        donde = _ruta(inp.get("path"), largo)
        return "«" + str(inp.get("pattern", "")) + "»" + (" en " + donde if donde else "")
    if name == "WebSearch": return str(inp.get("query", ""))
    if name == "WebFetch": return _web(str(inp.get("url", "")), largo)
    if name == "Skill": return str(inp.get("skill") or inp.get("command") or inp.get("name") or "")
    if name in ("Agent", "Task"):
        quien = BICHOS.get(str(inp.get("subagent_type", "")).lower()) or str(inp.get("subagent_type", ""))
        return ": ".join(x for x in (quien, str(inp.get("description", ""))) if x)
    if name == "SendMessage": return str(inp.get("summary", ""))
    if name == "TodoWrite": return _todo(inp.get("todos"))
    if name.startswith("mcp__bichos__"):
        short = name[len("mcp__bichos__"):]
        if short == "abrir":
            t = str(inp.get("ruta_o_url", ""))
            return t if t.startswith(("http://", "https://")) else _ruta(t, largo)
        return _pc(short, inp) or ""
    if name in TOOLS: return ""
    return next((v for v in inp.values() if isinstance(v, str) and v.strip()), "")


def detalle(name, inp, largo=False):
    """Detalle corto (para burbujas y pasos) o largo (para pedir permiso: ruta y comando completos)."""
    inp = inp if isinstance(inp, dict) else {}
    try: d = _crudo(str(name or ""), inp, largo)
    except Exception: d = ""
    if largo: return str(d or "").strip()[:220]
    return _corta(d, 80)


def haciendo(name, inp):
    """Frase para el globito de hover: «Editando un archivo: renderer.js»."""
    d = detalle(name, inp)
    if name == "Bash": return d
    return _par(name)[1] + (": " + d if d else "")


def pregunta(name, inp):
    """Texto del diálogo de permiso: «¿Me dejas ejecutar un comando:\\nnpm test»."""
    e = etiqueta(name)
    d = detalle(name, inp, largo=True)
    return "¿Me dejas " + e[0].lower() + e[1:] + (":\n" + d if d else "?")
