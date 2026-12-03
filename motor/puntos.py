"""Puntos de control: foto de git antes y después de cada tarea, sin tocar el índice ni el historial del humano."""
import os
import subprocess
import tempfile

from .paths import APP, WS

REPOS = {"app": APP, "workspace": WS}
IGNORAR_WS = ".bichos/logs/\n.bichos/indice-semantico.json\n__pycache__/\n*.pyc\n"


def _git(repo, *args, env=None):
    r = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True, env={**os.environ, **(env or {})})
    return r.stdout.strip() if r.returncode == 0 else None


def preparar():
    if not (WS / ".git").exists():
        _git(WS, "init", "-q")
        (WS / ".gitignore").write_text(IGNORAR_WS, encoding="utf-8")


def foto(ts, cuando):
    """Guarda el estado de cada repo en refs/bichos/<ts>/<cuando>. Devuelve {repo: commit}."""
    preparar()
    out = {}
    for nombre, repo in REPOS.items():
        with tempfile.TemporaryDirectory() as tmp:
            env = {"GIT_INDEX_FILE": os.path.join(tmp, "index")}
            _git(repo, "add", "-A", env=env)
            arbol = _git(repo, "write-tree", env=env)
        if not arbol:
            continue
        padre = _git(repo, "rev-parse", "-q", "--verify", "HEAD")
        commit = _git(repo, "commit-tree", arbol, *(["-p", padre] if padre else []), "-m", f"bichos {ts} {cuando}",
                      env={"GIT_AUTHOR_NAME": "Bichos", "GIT_AUTHOR_EMAIL": "bichos@local", "GIT_COMMITTER_NAME": "Bichos", "GIT_COMMITTER_EMAIL": "bichos@local"})
        if commit:
            _git(repo, "update-ref", f"refs/bichos/{ts}/{cuando}", commit)
            out[nombre] = commit
    return out


def cambios(ts):
    """{repo: [archivos que la tarea cambió]}."""
    out = {}
    for nombre, repo in REPOS.items():
        d = _git(repo, "diff", "--name-status", f"refs/bichos/{ts}/antes", f"refs/bichos/{ts}/despues")
        if d:
            out[nombre] = d.splitlines()
    return out


def deshacer(ts):
    """Revierte solo los archivos que tocó la tarea (lo demás, incluidos cambios posteriores ajenos, queda igual)."""
    hecho = {}
    for nombre, repo in REPOS.items():
        antes, despues = f"refs/bichos/{ts}/antes", f"refs/bichos/{ts}/despues"
        if not _git(repo, "rev-parse", "-q", "--verify", despues):
            continue
        filas = (_git(repo, "diff", "--name-status", "--no-renames", antes, despues) or "").splitlines()
        for fila in filas:
            estado, ruta = fila.split("\t", 1)
            if estado == "A":
                (repo / ruta).unlink(missing_ok=True)
            else:
                _git(repo, "restore", f"--source={antes}", "--worktree", "--", ruta)
        hecho[nombre] = len(filas)
    return hecho
