"""Búsqueda por significado: embeddings locales (multilingüe, sin API) con índice incremental por fecha de archivo."""
import json
import os
import warnings

warnings.filterwarnings("ignore", module="huggingface_hub")
os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")

from ..paths import CFG, MEMORIA
from .notas import frontmatter

MODELO = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
INDICE = CFG / "indice-semantico.json"
_modelo = None


def _embed(textos):
    global _modelo
    if _modelo is None:
        from fastembed import TextEmbedding
        _modelo = TextEmbedding(MODELO, cache_dir=os.path.expanduser("~/.cache/bichos/fastembed"))
    return [v.tolist() for v in _modelo.embed(textos)]


def _notas():
    for p in MEMORIA.rglob("*.md"):
        if not any(part.startswith("_") for part in p.relative_to(MEMORIA).parts) and p.name != "INDICE.md":
            yield p


def _texto(p):
    meta, cuerpo = frontmatter(p.read_text(encoding="utf-8"))
    return f"{p.stem}\n{' '.join(meta.get('tags') or [])}\n{cuerpo[:1500]}"


def actualizar():
    try:
        idx = json.loads(INDICE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        idx = {}
    vivas = {str(p.relative_to(MEMORIA)): p for p in _notas()}
    idx = {k: v for k, v in idx.items() if k in vivas}
    nuevas = [k for k, p in vivas.items() if idx.get(k, {}).get("mtime") != p.stat().st_mtime]
    if nuevas:
        for k, v in zip(nuevas, _embed([_texto(vivas[k]) for k in nuevas])):
            idx[k] = {"mtime": vivas[k].stat().st_mtime, "v": v}
        INDICE.write_text(json.dumps(idx), encoding="utf-8")
    return idx


def similares(consulta, maximo=8):
    """[(ruta relativa, similitud 0..1)] de las notas más parecidas en significado."""
    idx = actualizar()
    if not idx:
        return []
    q = _embed([consulta])[0]
    nq = sum(x * x for x in q) ** 0.5 or 1.0
    puntajes = []
    for k, d in idx.items():
        v = d["v"]
        nv = sum(x * x for x in v) ** 0.5 or 1.0
        puntajes.append((k, sum(a * b for a, b in zip(q, v)) / (nq * nv)))
    return sorted(puntajes, key=lambda x: x[1], reverse=True)[:maximo]
