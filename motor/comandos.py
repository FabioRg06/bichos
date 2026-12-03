"""Explica en palabras qué hace un comando de terminal, para las burbujas y la línea de tiempo.

Usa la descripción que dio el bicho (sus prompts la exigen en español); si falta, la deduce del comando con reglas simples.
"""
import os, re, shlex

RUIDO = {"cd", "set", "export", "echo", "true", "false", "sleep", "printf", "source", "exit", "trap", "local", "read"}
PREFIJO = {"time", "sudo", "env", "nohup", "timeout", "command", "exec"}
OPER = {"&&", "||", ";", "|", "&", ";;", "\n", "(", ")"}
VERBO = {
    "ls": "revisar qué archivos hay", "find": "buscar archivos", "tree": "revisar la estructura de carpetas",
    "du": "medir el tamaño de carpetas", "stat": "ver los datos de un archivo", "file": "ver qué tipo de archivo es",
    "cat": "leer {a}", "head": "leer el inicio de {a}", "tail": "leer el final de {a}", "less": "leer {a}", "wc": "contar líneas de {a}",
    "diff": "comparar archivos", "cp": "copiar {a}", "mv": "mover o renombrar {a}", "mkdir": "crear una carpeta",
    "rm": "borrar {a}", "touch": "crear un archivo vacío", "chmod": "cambiar permisos de {a}", "ln": "crear un acceso directo",
    "tar": "empaquetar o desempaquetar archivos", "unzip": "descomprimir {a}", "zip": "comprimir archivos",
    "curl": "consultar una dirección web", "wget": "descargar un archivo", "ps": "ver qué programas están corriendo",
    "pgrep": "ver si un programa está corriendo", "kill": "detener un programa", "pkill": "detener un programa",
    "which": "ver si está instalado {a}", "date": "ver la fecha y hora", "whoami": "ver el usuario actual",
    "jq": "leer un JSON", "npm": "usar npm", "npx": "correr una herramienta de Node", "pip": "manejar paquetes de Python",
    "make": "compilar el proyecto", "docker": "manejar contenedores Docker", "gcloud": "consultar Google Cloud",
    "gh": "consultar GitHub", "ssh": "conectarse a otra máquina", "claude": "consultar a Claude",
    "convert": "convertir una imagen", "magick": "convertir una imagen", "bichos": "usar el comando de los Bichos",
}


def _archivo(args):
    for a in reversed(args):
        if not a.startswith("-") and ("/" in a or "." in a) and not a.startswith(("http", "$")):
            return os.path.basename(a.rstrip("/")) or a
    return ""


def _frase(tokens):
    while tokens and (tokens[0] in PREFIJO or re.match(r"^\w+=", tokens[0]) or (tokens[0].isdigit() and len(tokens) > 1)): tokens = tokens[1:]
    if not tokens or tokens[0] in RUIDO or tokens[0].startswith("-"): return ""
    cmd, args = os.path.basename(tokens[0]), tokens[1:]
    a = _archivo(args)
    if cmd == "sed": return "leer parte de " + (a or "un archivo") if "-n" in args else "modificar " + (a or "un archivo")
    if cmd in ("grep", "rg", "ag"):
        patron = next((x for x in args if not x.startswith("-")), "")
        return f"buscar «{patron[:30]}» en " + (a or "los archivos") if patron else "buscar texto en los archivos"
    if cmd in ("python", "python3", "node", "electron.exe", "electron"):
        if "-c" in args or "-e" in args or "--check" in args: return "hacer una prueba rápida" if "--check" not in args else "revisar que el código no tenga errores"
        return "correr " + (a or "un script")
    if cmd in ("pytest", "jest", "vitest") or (cmd == "npm" and "test" in args): return "correr las pruebas"
    if cmd in ("npm", "pip", "pip3") and "install" in args: return "instalar dependencias"
    if cmd == "git":
        sub = args[0] if args else ""
        return {"status": "revisar qué cambió en git", "diff": "ver los cambios en git", "log": "ver el historial de git",
                "commit": "guardar los cambios en git", "push": "subir los cambios", "pull": "traer cambios"}.get(sub, "usar git")
    if cmd in ("powershell.exe", "cmd.exe", "pwsh"): return "ejecutar algo en Windows"
    if cmd == "cp" and any("backup" in x for x in args): return "hacer una copia de seguridad"
    if cmd in VERBO: return VERBO[cmd].replace("{a}", a or "un archivo").replace("instalado un archivo", "instalado")
    return "ejecutar " + cmd


def _segmentos(cmd):
    """Parte el comando en sub-comandos respetando comillas (&&, ;, |, saltos de línea)."""
    try:
        lex = shlex.shlex(cmd.replace("\n", " ; "), posix=True, punctuation_chars=True); lex.whitespace_split = True
        tokens = list(lex)
    except ValueError:
        tokens = cmd.replace("\n", " ; ").split()
    seg, saltar = [], False
    for t in tokens:
        if saltar: saltar = False; continue
        if t in (">", ">>", "<", "2>", "&>", ">&", "2>&1") or (t.endswith(">") and t[:-1].isdigit()):
            saltar = t != "2>&1"; continue
        if t in OPER or set(t) <= set("&|;()"):
            if seg: yield seg
            seg = []
        else: seg.append(t)
    if seg: yield seg


def explicar(inp):
    """«Revisar qué archivos hay y leer main.js». Nunca devuelve el comando crudo."""
    desc = str(inp.get("description") or "").strip()
    if desc: return desc[0].upper() + desc[1:]
    cmd = str(inp.get("command") or "")
    frases = []
    for tokens in _segmentos(cmd):
        f = _frase(tokens)
        if f and f not in frases: frases.append(f)
    if not frases: return "Ejecutar un comando"
    texto = " y ".join(frases[:2]) + (" (y más)" if len(frases) > 2 else "")
    return texto[0].upper() + texto[1:]
