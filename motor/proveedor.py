"""Proveedor de IA elegido en Configuración: variables de entorno para Claude Code."""
import os

from .app import leer_json
from .paths import CONF

PERMITIDAS = {
    "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_BASE_URL", "ANTHROPIC_MODEL",
    "ANTHROPIC_DEFAULT_OPUS_MODEL", "ANTHROPIC_DEFAULT_SONNET_MODEL", "ANTHROPIC_DEFAULT_HAIKU_MODEL",
    "CLAUDE_CODE_USE_VERTEX", "ANTHROPIC_VERTEX_PROJECT_ID", "CLOUD_ML_REGION",
    "CLAUDE_CODE_USE_BEDROCK", "AWS_REGION", "AWS_BEARER_TOKEN_BEDROCK",
}


def actual():
    """(nombre, env). Sin archivo: la cuenta de Claude del usuario."""
    ruta = CONF / "proveedor.json"
    d = leer_json(ruta)
    if not isinstance(d, dict):
        return "Claude (tu cuenta)", {}
    for f in (ruta, CONF / "proveedor-panel.json"):
        if f.exists():
            os.chmod(f, 0o600)
    env = {k: v for k, v in (d.get("env") or {}).items() if k in PERMITIDAS and isinstance(v, str)}
    return str(d.get("nombre") or "Claude"), env


def entorno():
    """Entorno para cada sesión: proveedor + marcas que apagan hooks del usuario y tareas en segundo plano."""
    return {**actual()[1], "BICHOS_RUN": "1", "CLAUDE_CODE_DISABLE_BACKGROUND_TASKS": "1"}
