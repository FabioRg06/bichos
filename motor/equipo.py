"""Los bichos: definiciones de agentes (agents.json), el prompt de Capi y las preferencias aprendidas."""
from claude_agent_sdk import AgentDefinition

from . import navegador
from .app import leer_json
from .memoria import preferencias
from .nombres import NOMBRES, nombre
from .paths import CFG

MEMORIA_TOOLS = ["mcp__bichos__buscar_memoria", "mcp__bichos__estado_proyecto", "mcp__bichos__registrar_memoria", "mcp__bichos__preguntar"]
PC_TOOLS = ["mcp__bichos__" + t for t in ("captura_pantalla", "clic", "mover_mouse", "escribir", "tecla", "desplazar")]


def crudos():
    d = leer_json(CFG / "agents.json", {})
    return d if isinstance(d, dict) else {}


def definiciones(sin_pc=True, nav=False):
    out = {}
    for k, a in crudos().items():
        tools = [t for t in a.get("tools") or [] if not (sin_pc and t in PC_TOOLS)]
        con = nav and k in navegador.QUIENES
        tools += navegador.TOOLS if con else []
        out[k] = AgentDefinition(description=a["description"], prompt=a["prompt"] + contexto() + (navegador.NOTA if con else ""),
                                 tools=tools + MEMORIA_TOOLS, model=a.get("model"))
    return out


def contexto():
    p = preferencias.texto()
    return f"\n\n## Lo que ya sabemos del humano\n\n{p}" if p else ""


def capi():
    return (CFG / "capi.md").read_text(encoding="utf-8") + contexto()

