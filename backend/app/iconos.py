"""Librería propia de íconos vectoriales de dos tonos (Phosphor Icons, licencia MIT; ver assets/ICONOS_LICENCIA.txt). Sin emojis ni internet."""
from __future__ import annotations

import json
import unicodedata
from functools import lru_cache
from pathlib import Path

_F = Path(__file__).parent / "assets" / "iconos.json"


@lru_cache(maxsize=1)
def catalogo() -> dict:
    return json.loads(_F.read_text(encoding="utf-8"))


def nombres() -> list[str]:
    return sorted(catalogo())


def _plano(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def buscar(q: str, n: int = 40) -> list[dict]:
    q = _plano(q).strip()
    out = []
    for k, v in catalogo().items():
        if not q or q in _plano(k) or q in _plano(v["k"]):
            out.append({"name": k, "cat": v["c"], "k": v["k"]})
    return out[:n]


def svg(nombre: str, size: int | str = 48, color: str = "currentColor", clase: str = "", relleno: float = 1.0) -> str:
    """Ícono en línea. `relleno` < 1 lo dibuja apagado (para figuras sin llenar). Un nombre desconocido da una figura neutra, nunca un error."""
    it = catalogo().get(nombre) or catalogo()["star"]
    st = f"color:{color};" if color != "currentColor" else ""
    if relleno < 1:
        st += f"opacity:{relleno:g};"
    c = f' class="{clase}"' if clase else ""
    return f'<svg{c} viewBox="0 0 256 256" width="{size}" height="{size}" fill="currentColor" aria-hidden="true" style="{st}">{it["d"]}</svg>'
