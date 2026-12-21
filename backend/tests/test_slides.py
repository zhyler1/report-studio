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


# ───────── diapositivas con botones y ventanas modales ─────────
def _bloque_modales():
    from app.schema import Report
    d = {
        "type": "slides",
        "slides": [
            {"type": "dimensiones", "title": "Dims", "text": "Toca una", "items": [
                {"n": "1", "title": "Talento", "criterios": [
                    {"title": "Cultura", "relevante": False, "objetivo": "Obj <b>", "porque": "Por qué", "rutas": "Ruta A"},
                    {"title": "Imagen", "relevante": True, "objetivo": "O2", "porque": "P2"}]},
                {"n": "3", "title": "Vacía", "criterios": []}]},
            {"type": "factores", "title": "Factores", "items": [
                {"title": "F1", "consideracion": "¿Uno?", "respuesta": "NO"},
                {"title": "F2", "consideracion": "¿Dos?", "respuesta": "SI", "notas": "Primera\nSegunda"},
                {"title": "F3", "consideracion": "¿Tres?", "respuesta": "SI/NO"}]},
            {"type": "presupuesto", "title": "Plata", "items": [
                {"title": "A", "value": 1000000}, {"title": "B", "value": 3000000, "notas": "Nota B"}]},
        ],
    }
    return d


def test_modales_se_dibujan_con_totales_calculados():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    b = SlidesBlock.model_validate(_bloque_modales())
    h = render_slides(b, lambda x: x)
    assert h.count("&lt;section") == 3 or "data-m=" in h
    import html as H
    doc = H.unescape(h)
    assert doc.count('class="mo"') == 2 + 3 + 2          # 2 dimensiones + 3 factores + 2 rubros
    assert "$ 4.000.000" in doc                           # total del presupuesto = suma de los rubros
    assert "25,0 %" in doc and "75,0 %" in doc            # participación de cada rubro
    assert "Relevante (1)" in doc and "No es relevante (1)" in doc
    assert "NO (1)" in doc and "SI (1)" in doc and "SI/NO (1)" in doc
    assert "Obj &lt;b&gt;" in doc                         # el texto se escapa
    assert "Ninguno de los criterios" in doc              # dimensión sin criterios
    assert "Segunda" in doc                               # viñeta extra


def test_modo_editor_marca_los_textos_editables():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    import html as H
    b = SlidesBlock.model_validate(_bloque_modales())
    ed = H.unescape(render_slides(b, lambda x: x, edit=True))
    nor = H.unescape(render_slides(b, lambda x: x, edit=False))
    assert 'data-sp="slides.0.items.0.criterios.0.objetivo"' in ed
    assert 'data-sp="slides.1.items.1.notas"' in ed and 'data-pi="1"' in ed
    assert 'data-sp="slides.2.items.1.title"' in ed
    assert 'data-sp="' not in nor and "sl-hint" not in nor
    assert "slides_edit" not in nor and "rsSlides" not in nor      # el script del editor no sale en el informe exportado


def test_inicio_y_portada_opcionales():
    import json
    from app.schema import Report
    from app.render import render
    rep = Report.model_validate(json.load(open("/home/claude/efr/Informe-efr-completo-editable.json")))
    h = render(rep)
    assert 'data-t="inicio" type="button">' in h and 'data-off="0"' in h
    rep.meta.show_home = False
    rep.meta.theme.portada_entrada = False
    h = render(rep)
    assert 'data-t="inicio" type="button" hidden>' in h and 'data-off="1"' in h


def test_tema_beige_en_diapositivas():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    b = SlidesBlock(slides=[{"type": "portada", "title": "Hola"}])
    assert "--n1:#0b1e45" in render_slides(b, None) and "FBF6EA" not in render_slides(b, None)
    b.tema = "beige"
    h = render_slides(b, None)
    assert "--n1:#FBF6EA" in h and "--n1:#0b1e45" not in h


def test_tema_claro_en_diapositivas():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    b = SlidesBlock(slides=[{"type": "portada", "title": "Hola"}], tema="claro")
    h = render_slides(b, None)
    assert "--n1:#FFFFFF" in h and "--n1:#0b1e45" not in h and "lgtop&quot;&gt;&lt;img" in h and "class=&quot;lg&quot;" not in h
