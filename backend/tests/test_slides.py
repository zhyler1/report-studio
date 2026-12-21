"""Bloque «slides»: presentación 16:9 con la apariencia «Modelo efr», editable por campos."""
import html as _html
import json
import re

from app.render import render
from app.validate import load
from app.slides import render_slides, mk
from app.schema import SlidesBlock
from tests.test_banner import SEED


def _bloque():
    return {"type": "slides", "slides": [
        {"type": "portada", "nombre": "Portada", "kicker": "Talento Humano", "title": "Modelo\n*efr* DAPRE", "text": "Subtítulo", "meta": "Equipo · fecha"},
        {"type": "contexto", "nombre": "Contexto", "title": "¿Qué es?", "text": "Uno **fuerte**.\n\nDos.", "niveles": [{"k": "D", "label": "Inicial"}],
         "pasos": [{"k": "P", "label": "Planificar", "text": "Texto P"}, {"k": "H", "label": "Hacer", "text": "Texto H"}], "pilares": [{"k": "🧭", "label": "Liderazgo"}]},
        {"type": "cronologia", "nombre": "Normas", "title": "Normas", "items": [{"date": "2023", "title": "Res 1", "text": "x"}, {"date": "2024", "title": "Res 2", "text": "y"}, {"date": "2025", "title": "Res 3", "text": "z"}],
         "tarjetas": [{"n": "01", "title": "A", "text": "a"}, {"n": "02", "title": "B", "text": "b"}]},
        {"type": "recursos", "nombre": "Recursos", "title": "Recursos · *total*",
         "items": [{"title": "Cuadro", "corto": "Cuadro", "abre": "detalle", "boton": "Ver detalle ▸"}, {"title": "OPS", "value": 1000000}],
         "detalle": {"title": "Detalle", "filas": [{"title": "Fila 1", "base": 100, "alto": 300, "nota": "supuesto"}, {"title": "Fila 2", "base": 50, "alto": 200}]}}]}


def _con(b):
    d = json.loads(json.dumps(SEED))
    d["sections"][0]["blocks"] = [b] + d["sections"][0].get("blocks", [])
    return d


def _doc(h: str) -> str:
    m = re.search(r'<iframe class="efr-if"[^>]*srcdoc="([^"]*)"', h)
    assert m, "no se dibujó el iframe de la presentación"
    return _html.unescape(m.group(1))


def test_slides_valida_y_dibuja():
    rep, issues = load(_con(_bloque()))
    assert not issues, issues
    doc = _doc(render(rep))
    assert doc.count('<section class="s') >= 4 and 'class="dn"' in doc and 'class="xdet"' in doc
    assert "<em>efr</em> DAPRE" in doc and "<b>fuerte</b>" in doc
    assert 'data-ph="1" data-t="Texto H"' in doc          # el texto de cada paso viaja con su botón
    assert 'style="grid-template-columns:repeat(3,1fr)"' in doc   # la cronología se ajusta al número de hitos


def test_slides_totales_calculados():
    b = SlidesBlock.model_validate(_bloque())
    doc = _html.unescape(render_slides(b, lambda v: v))
    assert 'data-a="500"' in doc and 'data-b="150"' in doc   # total simulado = suma de las filas
    assert "$ 1.000.500" in doc                                # dona: detalle (alto 500) + OPS 1.000.000


def test_slides_escapa_texto():
    b = SlidesBlock.model_validate({"type": "slides", "slides": [{"type": "portada", "title": "<script>alert(1)</script>"}]})
    doc = _html.unescape(render_slides(b, lambda v: v))
    assert "<script>alert(1)</script>" not in doc.split("<body>")[1].split("<script>")[0]
    assert mk("a<b") == "a&lt;b"


def test_slides_vacio_no_falla():
    rep, issues = load(_con({"type": "slides", "slides": []}))
    assert not issues
    render(rep)
