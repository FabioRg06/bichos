import re


def primera_linea(t, n=150):
    for linea in str(t).splitlines():
        linea = linea.strip().strip("*#> ").strip()
        if linea:
            return linea[:n]
    return ""


def texto_de(c):
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(b.get("text", "") for b in c if isinstance(b, dict) and b.get("type") == "text")
    return ""


def limpiar_entrega(txt):
    """Quita el marco que Claude Code pone alrededor del informe de un subagente."""
    m = re.search(r"The report follows:\n", txt)
    if not m:
        return txt.strip()
    out = []
    for linea in txt[m.end():].split("\n"):
        if linea.startswith(("agentId:", "<usage>")):
            break
        out.append(linea[2:] if linea.startswith("  ") else linea)
    return "\n".join(out).strip()
