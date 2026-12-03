"""Al terminar una tarea: lecciones para el equipo y preferencias del humano (llamada barata, sin herramientas)."""
from ..consulta import estructurada
from . import notas, preferencias

ESQUEMA = {
    "type": "object",
    "properties": {
        "lecciones": {"type": "array", "items": {"type": "object", "properties": {"titulo": {"type": "string"}, "contenido": {"type": "string"}},
                                                 "required": ["titulo", "contenido"]}},
        "preferencias": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["lecciones", "preferencias"],
}
PROMPT = """Analiza esta tarea terminada de un equipo de agentes.

Pedido del humano:
<pedido>{pedido}</pedido>

Resultado:
<resultado>{resultado}</resultado>

Problemas que encontró la revisión: {problemas}

Extrae solo lo que valga la pena recordar para futuras tareas:
- "lecciones": 0 a 2, técnicas y reutilizables (qué funcionó, qué falló y cómo evitarlo). Vacío si no hay nada nuevo.
- "preferencias": 0 a 3 gustos o reglas del humano que se deducen CLARAMENTE del pedido (estilo, idioma, lo que no quiere). Frases cortas.
Nada obvio ni genérico. Nunca secretos. En español."""


async def aprender(rec, problemas):
    d, costo, _ = await estructurada(PROMPT.format(pedido=rec["texto"][:4000], resultado=str(rec.get("resumen", ""))[:4000],
                                                   problemas="; ".join(problemas) or "ninguno"), ESQUEMA)
    if not isinstance(d, dict):
        return costo
    for l in d["lecciones"][:2]:
        try:
            notas.registrar("leccion", l["titulo"], l["contenido"], tags=["leccion"])
        except ValueError:
            pass
    preferencias.agregar(d["preferencias"][:3])
    return costo
