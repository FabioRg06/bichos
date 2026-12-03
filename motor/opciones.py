"""Arma las opciones del SDK para una corrida según la ruta (equipo, directa) y la configuración."""
import shutil
from dataclasses import dataclass, field

from claude_agent_sdk import ClaudeAgentOptions, SandboxSettings

from . import app, equipo, herramientas, navegador, proveedor
from .paths import APP, CONF, WS

LECTURA = ["Read", "Glob", "Grep", "WebSearch", "WebFetch", "TodoWrite", "Skill"]
MEMORIA = ["mcp__bichos__buscar_memoria", "mcp__bichos__estado_proyecto", "mcp__bichos__registrar_memoria", "mcp__bichos__preguntar"]


@dataclass
class Plan:
    lider: str = "Capi"
    clave: str = "capi"
    modelo: str = "opus"
    effort: str | None = None
    planificar: bool = False
    pantalla: str = "apagado"
    resume: str | None = None
    nota: str = ""
    extra_prompt: list = field(default_factory=list)


def integraciones():
    srv = app.leer_json(CONF / "integraciones.json", {}).get("mcpServers") or {}
    return {k: v for k, v in srv.items() if isinstance(v, dict) and k != "bichos"}


def _prompt(plan):
    if plan.clave == "capi":
        base = equipo.capi()
    else:
        a = equipo.crudos()[plan.clave]
        base = (a["prompt"] + equipo.contexto() + "\n\n## Trabajas solo\n\nNadie te coordina: el pedido te llega directo del humano "
                "y tu respuesta final es la que él lee. Hazlo completo, pruébalo si aplica y termina con un resumen claro "
                "(qué hiciste, dónde quedó, qué falta).")
    return base + "\n\n## Esta tarea\n\n" + plan.nota


def construir(plan, sesion, ganchos, puede_usar):
    integ = integraciones()
    permitidas = LECTURA + MEMORIA + ["mcp__" + n for n in integ]
    prohibidas = []
    pc = equipo.PC_TOOLS
    if plan.pantalla == "apagado":
        prohibidas += pc
    elif plan.pantalla == "solo-ver":
        permitidas.append("mcp__bichos__captura_pantalla")
        prohibidas += pc[1:]
    elif plan.pantalla == "total":
        permitidas += pc
    if plan.clave == "capi":
        permitidas += ["Agent", "Task"]
    nav = navegador.activo(plan.clave)
    if nav:
        integ["navegador"] = navegador.servidor()
        permitidas += navegador.TOOLS
        prohibidas += navegador.PROHIBIDAS
    tope = float(app.cfg().get("presupuesto_usd", 2.0) or 0)
    return ClaudeAgentOptions(
        model=plan.modelo,
        fallback_model="sonnet" if plan.modelo == "opus" else None,
        effort=plan.effort,
        system_prompt={"type": "preset", "preset": "claude_code", "append": _prompt(plan) + (navegador.NOTA if nav else "")},
        agents=equipo.definiciones(sin_pc=plan.pantalla == "apagado", nav=nav) if plan.clave == "capi" else None,
        mcp_servers={"bichos": herramientas.servidor(), **integ},
        strict_mcp_config=True,
        allowed_tools=permitidas,
        disallowed_tools=prohibidas,
        permission_mode="plan" if plan.planificar else "acceptEdits",
        can_use_tool=puede_usar,
        hooks=ganchos.config(),
        cwd=str(WS),
        add_dirs=[str(APP)],
        setting_sources=["project"],
        skills="all",
        env=proveedor.entorno(),
        resume=plan.resume,
        max_budget_usd=tope or None,
        sandbox=SandboxSettings(enabled=True, autoAllowBashIfSandboxed=False) if shutil.which("bwrap") else None,
    )
