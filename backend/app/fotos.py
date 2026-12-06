"""Fotos de la Casa de Nariño incluidas en la herramienta. En el JSON se guardan como «@palacio:clave» y al exportar el HTML se incrustan,
así el informe sigue siendo un solo archivo y no depende de ningún enlace."""
import base64
from functools import lru_cache
from pathlib import Path

DIR = Path(__file__).parent / "assets" / "palacio"
PREFIJO = "@palacio:"
FOTOS = {"costado": "Costado (foto original del informe)", "fachada": "Fachada completa", "fronton": "Frontón", "columnas": "Columnas", "escalinata": "Escalinata"}
# «costado» es la foto original de los informes (Wikimedia Commons, «Costado2 Casa de Nariño», CC BY-SA 2.0), ahora incluida en vez de enlazada.


@lru_cache(maxsize=None)
def _datauri(clave: str) -> str:
    if clave not in FOTOS:   # la clave viene del JSON: solo las fotos conocidas, nunca una ruta
        return ""
    f = DIR / f"{clave}.jpg"
    return "data:image/jpeg;base64," + base64.b64encode(f.read_bytes()).decode() if f.is_file() else ""


def resolver(v: str) -> str:
    """«@palacio:clave» → foto incrustada; cualquier otro valor (enlace, data:, vacío) queda igual."""
    v = (v or "").strip()
    if v.startswith(PREFIJO):
        clave = v[len(PREFIJO):]
        return _datauri(clave)
    return v
