"""Skills de la herramienta: guías de trabajo (en app/skills/*.md) que se suman al prompt de la IA según lo que se pide.
Cada archivo trae un encabezado con «nombre», «claves» (palabras que lo activan) o «siempre: true»."""
from __future__ import annotations

import re
import unicodedata
from functools import lru_cache
from pathlib import Path

_DIR = Path(__file__).parent / "skills"


def _norm(s: str) -> str:
    return unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode()


@lru_cache(maxsize=1)
def cargar() -> dict[str, dict]:
    out = {}
    for p in sorted(_DIR.glob("*.md")):
        txt = p.read_text(encoding="utf-8")
        m = re.match(r"---\n(.*?)\n---\n(.*)", txt, re.S)
        if not m:
            continue
        meta = {}
        for ln in m.group(1).splitlines():
            if ":" in ln:
                k, v = ln.split(":", 1)
                meta[k.strip()] = v.strip()
        out[p.stem] = {
            "id": p.stem,
            "nombre": meta.get("nombre", p.stem),
            "siempre": meta.get("siempre", "").lower() == "true",
            "claves": [_norm(c.strip()) for c in meta.get("claves", "").split(",") if c.strip()],
            "texto": m.group(2).strip(),
        }
    return out


def elegir(instruccion: str, material: str = "") -> list[dict]:
    """Skills que aplican: las «siempre», las que la instrucción nombra o cuyas claves aparecen en ella.
    (El material se recibe por si luego se usa; hoy solo decide la instrucción.)"""
    ins = _norm(instruccion)
    elegidas = []
    for s in cargar().values():
        nombrada = _norm(s["nombre"]) in ins or s["id"] in ins
        if s["siempre"] or nombrada or any(c in ins for c in s["claves"]):
            elegidas.append(s)
    return elegidas


def prompt(instruccion: str, material: str = "") -> tuple[str, list[str]]:
    sel = elegir(instruccion, material)
    if not sel:
        return "", []
    bloques = "\n\n".join(f"SKILL «{s['nombre']}»:\n{s['texto']}" for s in sel)
    return "SKILLS ACTIVAS (guías de trabajo; síguelas junto con las reglas de arriba):\n\n" + bloques, [s["nombre"] for s in sel]
