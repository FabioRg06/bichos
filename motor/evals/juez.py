"""Juez de calidad: califica una entrega contra los criterios del caso (1 a 5 cada uno)."""
from ..consulta import estructurada

ESQUEMA = {
    "type": "object",
    "properties": {"notas": {"type": "array", "items": {"type": "integer", "minimum": 1, "maximum": 5}}, "comentario": {"type": "string"}},
    "required": ["notas", "comentario"],
}
PROMPT = """Califica la respuesta de un agente. Sé estricto y justo.

Pedido: {pedido}

Respuesta:
<respuesta>{respuesta}</respuesta>

Criterios (una nota de 1 a 5 por criterio, en el mismo orden):
{criterios}"""


async def calificar(pedido, respuesta, criterios):
    lista = "\n".join(f"{i + 1}. {c}" for i, c in enumerate(criterios))
    d, costo, _ = await estructurada(PROMPT.format(pedido=pedido, respuesta=respuesta[:12000], criterios=lista), ESQUEMA, modelo="sonnet")
    return d, costo
