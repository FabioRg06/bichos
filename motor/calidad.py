"""Verificación antes de entregar: Champi revisa la entrega contra el pedido; si falla, vuelve a quien la hizo."""
from .consulta import estructurada
from .paths import WS

ESQUEMA = {
    "type": "object",
    "properties": {
        "aprobado": {"type": "boolean"},
        "nota": {"type": "integer", "minimum": 1, "maximum": 5},
        "problemas": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["aprobado", "nota", "problemas"],
}
SISTEMA = ("Eres Champi, el revisor del equipo de Bichos. Revisas con rigor pero sin perfeccionismo: apruebas si la entrega "
           "cumple lo que el humano pidió y no tiene errores reales. Lee los archivos que haga falta para comprobarlo. "
           "Solo reprueba por problemas concretos y verificables (algo pedido que falta, un error, un archivo roto, datos falsos). "
           "Cada problema en una frase accionable. Responde en español.")
PROMPT = """Pedido del humano:
<pedido>
{pedido}
</pedido>

Entrega del equipo:
<entrega>
{entrega}
</entrega>

Archivos que crearon o cambiaron:
{archivos}

¿La entrega cumple el pedido? Nota de 1 (mala) a 5 (excelente)."""


async def verificar(pedido, entrega, archivos):
    lista = "\n".join(f"- {a}" for a in archivos[:40]) or "(ninguno)"
    d, costo, seg = await estructurada(PROMPT.format(pedido=pedido[:6000], entrega=entrega[:12000], archivos=lista), ESQUEMA,
                                       modelo="sonnet", tools=["Read", "Glob", "Grep"], cwd=str(WS), system=SISTEMA,
                                       effort="medium", add_dirs=["/mnt/c/Users/fabio.romero/bichos"])
    return d, costo, seg


def necesita(ruta, lider, archivos, entrega):
    if ruta == "rapida" or lider == "Champi":
        return False
    return bool(archivos) or ruta == "equipo"


def correccion(problemas):
    lista = "\n".join(f"- {p}" for p in problemas)
    return ("Champi revisó tu entrega y encontró esto. Corrígelo (solo esto, sin rehacer lo que está bien) y vuelve a entregar "
            "el resumen final completo:\n\n" + lista)
