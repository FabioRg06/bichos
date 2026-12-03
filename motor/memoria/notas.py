"""Memoria de los Bichos: notas Markdown en ~/bichos-workspace/memoria con búsqueda por texto tolerante.

Sin embeddings: la búsqueda ignora mayúsculas y tildes, puntúa por palabras (pesa más título, etiquetas,
sinónimos y proyecto) y devuelve fragmentos. El "entender" lo hace el modelo que llama a buscar() con
varias formulaciones. Solo se escribe dentro de MEM y nunca se guardan secretos.
"""
import os, re, time, unicodedata

from ..paths import MEMORIA

MEM = str(MEMORIA)
TIPOS = {"proyecto": "proyectos", "decision": "decisiones", "runbook": "runbooks", "nota": "notas", "tarea": "tareas", "leccion": "lecciones"}
STOP = set("de la el los las un una unos unas y o a en que por para con sin del al se es lo como mas pero su sus le les ya "
           "the of and to in is for on".split())
SECRETOS = [r"AKIA[0-9A-Z]{16}", r"AIza[0-9A-Za-z_\-]{35}", r"\bsk-[A-Za-z0-9_\-]{20,}", r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
            r"\bgh[pousr]_[A-Za-z0-9]{30,}", r"xox[abpr]-[A-Za-z0-9\-]{10,}", r"\b(?:password|passwd|contrase(?:ñ|n)a|api[_-]?key|secret|token)\s*[:=]\s*\S{6,}"]
SECRETO_RE = re.compile("|".join(SECRETOS), re.I)


def norm(s):
    s = unicodedata.normalize("NFKD", str(s).lower())
    return "".join(c for c in s if not unicodedata.combining(c))


def palabras(s):
    return [w for w in re.findall(r"[a-z0-9]+", norm(s)) if len(w) > 1 and w not in STOP]


def slug(s, n=60):
    return "-".join(palabras(s))[:n].strip("-") or "sin-titulo"


def hoy():
    return time.strftime("%Y-%m-%d")


def frontmatter(texto):
    """Lee el bloque --- clave: valor --- del inicio (valores simples o listas [a, b])."""
    m = re.match(r"---\n(.*?)\n---\n?", texto, re.S)
    if not m: return {}, texto
    meta = {}
    for linea in m.group(1).splitlines():
        if ":" not in linea: continue
        k, v = linea.split(":", 1)
        v = v.strip()
        meta[k.strip()] = [x.strip() for x in v[1:-1].split(",") if x.strip()] if v.startswith("[") and v.endswith("]") else v
    return meta, texto[m.end():]


def tiene_secreto(texto):
    return SECRETO_RE.search(texto or "") is not None


def ocultar_secretos(texto):
    return SECRETO_RE.sub("[SECRETO OMITIDO]", texto or "")


def _archivos():
    for raiz, dirs, files in os.walk(MEM):
        dirs[:] = [d for d in dirs if not d.startswith("_")]
        for f in files:
            if f.endswith(".md") and f != "INDICE.md": yield os.path.join(raiz, f)


def _leer(p):
    try:
        with open(p, encoding="utf-8") as f: return f.read()
    except OSError: return ""


def _lista(v):
    return v if isinstance(v, list) else [v] if v else []


def _puntaje(terminos, titulo, meta, cuerpo, nombre):
    claves = palabras(" ".join(_lista(meta.get("tags")) + _lista(meta.get("sinonimos")) + [str(meta.get("proyecto", "")), nombre]))
    tit, cue = palabras(titulo), palabras(cuerpo)
    total, encontrados = 0.0, 0
    for t in terminos:
        exacto = 4 * tit.count(t) + 4 * claves.count(t) + min(cue.count(t), 5)
        parcial = 0.5 * sum(1 for w in tit + claves + cue if len(t) >= 4 and w != t and w.startswith(t))
        if exacto or parcial: encontrados += 1
        total += exacto + min(parcial, 3)
    if not total: return 0.0
    return total * (1.5 if encontrados == len(terminos) else encontrados / len(terminos))


def buscar(consulta, proyecto=None, maximo=8):
    """Devuelve las notas más relevantes con fragmentos de las líneas que coinciden."""
    terminos = palabras(consulta)
    if not terminos: return []
    out = []
    for p in _archivos():
        texto = _leer(p)
        meta, cuerpo = frontmatter(texto)
        if proyecto and slug(proyecto) not in slug(str(meta.get("proyecto", "")) + " " + os.path.basename(p)): continue
        titulo = next((l[2:].strip() for l in cuerpo.splitlines() if l.startswith("# ")), os.path.basename(p))
        pts = _puntaje(terminos, titulo, meta, cuerpo, os.path.basename(p)[:-3])
        if not pts: continue
        lineas = [l.strip() for l in cuerpo.splitlines() if l.strip() and any(t in norm(l) for t in terminos)][:3]
        out.append({"ruta": os.path.relpath(p, MEM), "titulo": titulo, "fecha": meta.get("actualizado") or meta.get("fecha", ""),
                    "puntaje": round(pts, 1), "fragmentos": [l[:220] for l in lineas]})
    return sorted(out, key=lambda r: (r["puntaje"], r["fecha"]), reverse=True)[:maximo]


def estado(nombre):
    """Ficha completa del proyecto que mejor coincide con `nombre`, o la lista de proyectos si no hay ninguno."""
    terminos, mejor = palabras(nombre), (0, None)
    for p in sorted(os.listdir(os.path.join(MEM, "proyectos"))) if os.path.isdir(os.path.join(MEM, "proyectos")) else []:
        if not p.endswith(".md"): continue
        meta, _ = frontmatter(_leer(os.path.join(MEM, "proyectos", p)))
        claves = palabras(" ".join([p[:-3], str(meta.get("proyecto", ""))] + _lista(meta.get("sinonimos")) + _lista(meta.get("tags"))))
        n = sum(1 for t in terminos if t in claves or any(len(t) >= 4 and c.startswith(t) for c in claves))
        if n > mejor[0]: mejor = (n, p)
    if mejor[1]: return {"ruta": "proyectos/" + mejor[1], "contenido": _leer(os.path.join(MEM, "proyectos", mejor[1]))}
    disponibles = [p[:-3] for p in os.listdir(os.path.join(MEM, "proyectos")) if p.endswith(".md")]
    return {"ruta": None, "contenido": "", "proyectos_disponibles": disponibles}


def _ruta_nueva(carpeta, nombre):
    p = os.path.join(carpeta, nombre + ".md"); i = 2
    while os.path.exists(p): p = os.path.join(carpeta, f"{nombre}-{i}.md"); i += 1
    return p


def _yaml(meta):
    filas = []
    for k, v in meta.items():
        if v in (None, "", []): continue
        filas.append(f"{k}: [{', '.join(map(str, v))}]" if isinstance(v, list) else f"{k}: {v}")
    return "---\n" + "\n".join(filas) + "\n---\n"


def registrar(tipo, titulo, contenido, proyecto="", tags=None, sinonimos=None, estado_proy=""):
    """Escribe una nota. 'proyecto' y 'runbook' reescriben su archivo; el resto crea uno nuevo. Rechaza secretos."""
    if tipo not in TIPOS: raise ValueError("tipo debe ser: " + ", ".join(TIPOS))
    titulo, contenido = str(titulo).strip()[:120], str(contenido).strip()[:20000]
    if not titulo or not contenido: raise ValueError("faltan título o contenido")
    if tiene_secreto(titulo + "\n" + contenido): raise ValueError("parece contener un secreto (llave, token o contraseña); guarda solo DÓNDE está, nunca el valor")
    carpeta = os.path.join(MEM, TIPOS[tipo])
    if tipo == "tarea": carpeta = os.path.join(carpeta, time.strftime("%Y-%m"))
    os.makedirs(carpeta, exist_ok=True)
    proy = slug(proyecto) if proyecto else ""
    if tipo == "proyecto": ruta = os.path.join(carpeta, (proy or slug(titulo)) + ".md")
    elif tipo == "runbook": ruta = os.path.join(carpeta, slug(titulo) + ".md")
    else: ruta = _ruta_nueva(carpeta, hoy() + "-" + slug(titulo, 50))
    meta = {"proyecto": proy or (slug(titulo) if tipo == "proyecto" else ""), "tipo": tipo,
            "actualizado" if tipo in ("proyecto", "runbook") else "fecha": hoy(),
            "estado": estado_proy if tipo == "proyecto" else "", "tags": [slug(t, 30) for t in (tags or [])][:10],
            "sinonimos": [str(s).strip()[:40] for s in (sinonimos or [])][:10]}
    cuerpo = contenido if contenido.lstrip().startswith("# ") else f"# {titulo}\n\n{contenido}"
    with open(ruta + ".tmp", "w", encoding="utf-8") as f: f.write(_yaml(meta) + cuerpo + "\n")
    os.replace(ruta + ".tmp", ruta)
    if tipo == "proyecto": _indexar(meta["proyecto"], titulo, estado_proy)
    return os.path.relpath(ruta, MEM)


def _indexar(proy, titulo, est):
    p = os.path.join(MEM, "INDICE.md"); texto = _leer(p)
    a, b = texto.find("<!-- proyectos -->"), texto.find("<!-- /proyectos -->")
    if a < 0 or b < 0: return
    filas = [l for l in texto[a + len("<!-- proyectos -->"):b].strip().splitlines() if l.strip() and f"(proyectos/{proy}.md)" not in l]
    filas.append(f"- [{titulo}](proyectos/{proy}.md) — {est or 'activo'} · {hoy()}")
    nuevo = texto[:a] + "<!-- proyectos -->\n" + "\n".join(sorted(filas)) + "\n" + texto[b:]
    with open(p + ".tmp", "w", encoding="utf-8") as f: f.write(nuevo)
    os.replace(p + ".tmp", p)


def registrar_tarea(rec):
    """Resumen automático de una tarea terminada (lo llama el runner, sin gastar tokens). Oculta secretos en vez de fallar."""
    bichos = sorted({a["who"] for a in rec.get("agentes", [])})
    cuerpo = (f"## Pedido\n\n{ocultar_secretos(rec.get('texto', ''))[:2000]}\n\n## Resultado ({rec.get('estado')})\n\n"
              f"{ocultar_secretos(rec.get('resumen', ''))[:3000]}\n\n## Datos\n\n- Bichos: {', '.join(bichos) or 'solo Capi'}\n"
              f"- Carpeta: {rec.get('carpeta', '')}\n- Duración: {rec.get('duracion_s')} s\n")
    return registrar("tarea", ocultar_secretos(rec.get("texto") or "tarea")[:80], cuerpo, tags=[b.lower() for b in bichos])
