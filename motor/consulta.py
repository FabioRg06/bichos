"""Llamadas cortas con salida estructurada (JSON garantizado por el SDK)."""
import time

from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, query

from . import proveedor


async def estructurada(prompt, schema, modelo="haiku", tools=None, cwd="/tmp", system=None, effort=None, max_turns=None, **extra):
    """(dict | None, costo_usd, segundos)."""
    opts = ClaudeAgentOptions(model=modelo, tools=tools or [], allowed_tools=tools or [], cwd=cwd, env=proveedor.entorno(),
                              setting_sources=[], output_format={"type": "json_schema", "schema": schema},
                              system_prompt=system, effort=effort, max_turns=max_turns, **extra)
    t0, final = time.time(), None
    async for m in query(prompt=prompt, options=opts):
        if isinstance(m, ResultMessage):
            final = m
    if not final or final.is_error:
        return None, (final.total_cost_usd if final else 0) or 0, round(time.time() - t0, 1)
    return final.structured_output, final.total_cost_usd or 0, round(time.time() - t0, 1)
