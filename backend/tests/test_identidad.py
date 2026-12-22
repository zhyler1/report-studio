"""Identidades visuales (piedra, moderno) y layout ejecutivo: solo viajan si el informe las usa, y las fuentes van incrustadas."""
import json
from pathlib import Path

import pytest

from app.render import render
from app.validate import load

ROOT = Path(__file__).resolve().parents[2]
SEED = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))


def con(**theme):
    d = json.loads(json.dumps(SEED))
    d["meta"]["theme"].update(theme)
    return d


def test_por_defecto_no_trae_identidad_ni_fuentes():
    h = render(load(SEED)[0])
    assert "data-id=" not in h and 'id="rs-identidad"' not in h and "RS Display" not in h


@pytest.mark.parametrize("ident", ["piedra", "moderno"])
def test_identidad_incrusta_css_y_fuentes(ident):
    h = render(load(con(identidad=ident))[0])
    assert f'data-id="{ident}"' in h and 'id="rs-identidad"' in h
    assert "font-family:'RS Display'" in h and "font-family:'RS Cuerpo'" in h
    assert h.count("data:font/woff2;base64,") == 2          # solo las 2 fuentes de esa identidad
    assert f"html[data-id={ident}]" in h


def test_identidades_usan_fuentes_distintas():
    a = render(load(con(identidad="piedra"))[0])
    b = render(load(con(identidad="moderno"))[0])
    assert a != b and len(a) < len(render(load(SEED)[0])) + 400_000


def test_identidad_desconocida_se_rechaza():
    _, issues = load(con(identidad="otra"))
    assert issues


def test_layout_ejecutivo():
    h = render(load(con(layout="ejecutivo"))[0])
    assert 'data-layout="ejecutivo"' in h and "html[data-layout=ejecutivo] .hstat" in h
    assert "html[data-layout=ejecutivo]" not in render(load(SEED)[0])


def test_ejecutivo_ignora_identidad():
    h = render(load(con(layout="ejecutivo", identidad="piedra"))[0])
    assert 'data-layout="ejecutivo"' in h and 'id="rs-identidad"' not in h and "RS Display" not in h


@pytest.mark.parametrize("lay", ["libro", "cartilla", "resumen", "trend"])
def test_layouts_libro_y_cartilla(lay):
    h = render(load(con(layout=lay))[0])
    assert f'data-layout="{lay}"' in h and f"html[data-layout={lay}] .panel" in h
    _, issues = load(con(layout="inventado"))
    assert issues


def test_layout_superejecutivo_inyecta_volteo_y_barra():
    h = render(load(con(layout="superejecutivo"))[0])
    assert 'data-layout="superejecutivo"' in h and 'id="rs-superejecutivo"' in h and 'id="rvbar"' in h
    assert "@keyframes rvf" in h and "requestFullscreen" in h
    otro = render(load(con(layout="libro"))[0])
    assert 'id="rvbar"' not in otro and "@keyframes rvf" not in otro      # solo viaja con su layout
    assert 'id="rvbar"' not in render(load(SEED)[0])


from app.identidades_extra import FICHAS  # noqa: E402


@pytest.mark.parametrize("ident", list(FICHAS))
@pytest.mark.parametrize("modo", ["light", "dark"])
def test_identidades_de_plantilla(ident, modo):
    h = render(load(con(identidad=ident, default=modo))[0])
    assert f'data-id="{ident}"' in h and 'id="rs-identidad"' in h and f"html[data-id={ident}]" in h
    assert h.count("data:font/woff2;base64,") == 2


def test_portada_pixeles():
    h = render(load(con(cover="pixeles"))[0])
    assert 'data-bg="pixeles"' in h and "var PXM=[" in h and 'class="pxcasa"' in h and "function pxDraw" in h
