"""Plantilla «Presentación TH» y las diapositivas del tema Tricolor (cifras, canales, cambios, necesidades)."""
import html as _html
import json
import re

from app import ai_compose, templates_lib
from app.render import render
from app.slides import render_slides
from app.schema import SlidesBlock
from app.validate import load
from tests.test_banner import SEED


def _plantilla():
    return next(t for t in templates_lib.BUILTIN if t["id"] == "b:presentacion-th")


def _doc(h: str) -> str:
    m = re.search(r'<iframe class="efr-if"[^>]*srcdoc="([^"]*)"', h)
    assert m, "no se dibujó el iframe de la presentación"
    return _html.unescape(m.group(1))


def _informe(bloque):
    d = json.loads(json.dumps(SEED))
    d["sections"][0]["blocks"] = [bloque] + d["sections"][0].get("blocks", [])
    return d


def test_los_seis_grupos_estan_en_el_mapa_y_en_las_diapositivas():
    bloque = _plantilla()["section"]["blocks"][0]
    canales = next(s for s in bloque["slides"] if s["type"] == "canales")
    grupos = [i["nombre"] for i in canales["items"]]
    assert grupos == ["Gestión de Personal", "Nómina", "Bienestar y Desarrollo", "Comunicación Interna", "Historias Laborales", "Seguridad y Salud en el Trabajo"]
    kickers = {s["kicker"] for s in bloque["slides"] if s["type"] == "cifras"}
    assert len(kickers) == 6
    assert not any("Plan de Comunicación Interna 2027" in json.dumps(s, ensure_ascii=False) for s in bloque["slides"])


def test_plantilla_esta_primera_y_es_una_seccion_limpia():
    t = _plantilla()
    assert templates_lib.BUILTIN[0]["id"] == "b:presentacion-th"
    assert t["cat"] == "Presentación TH"
    bl = t["section"]["blocks"]
    assert len(bl) == 1 and bl[0]["type"] == "slides" and bl[0]["tema"] == "tricolor"


def test_plantilla_valida_y_dibuja_todo():
    bloque = _plantilla()["section"]["blocks"][0]
    rep, issues = load(_informe(bloque))
    assert not [i for i in issues if "diapositiva" in i.lower() or "slide" in i.lower()], issues
    doc = _doc(render(rep))
    tipos = [s["type"] for s in bloque["slides"]]
    assert {"portada", "cifras", "canales", "cambios", "cronologia", "necesidades"} <= set(tipos)
    assert tipos.count("cifras") == tipos.count("necesidades") == tipos.count("cronologia") == 6   # tres diapositivas por cada uno de los 6 grupos
    assert doc.count("<section class=\"s") == len(bloque["slides"])
    assert "font-family:'Anybody'" in doc and "font-family:'Public Sans'" in doc   # fuentes incrustadas
    assert "efr2 t-tricolor" in doc
    assert "t-tricolor .cv" in doc     # portada en franjas


def test_mapa_de_canales_tiene_un_detalle_por_nodo_y_el_primero_abierto():
    bloque = _plantilla()["section"]["blocks"][0]
    canales = next(s for s in bloque["slides"] if s["type"] == "canales")
    rep, _ = load(_informe(bloque))
    doc = _doc(render(rep))
    assert len(re.findall(r'<g class="hn( on)?" tabindex="0"', doc)) == len(canales["items"])
    assert len(re.findall(r'<div class="cn-d( on)?" data-i=', doc)) == len(canales["items"])
    assert doc.count('class="cn-d on"') == 1
    assert "closest('.hn')" in doc    # el clic cambia el detalle


def test_cifras_normaliza_barras_y_formatea_numeros():
    b = SlidesBlock(tema="tricolor", slides=[{"type": "cifras", "title": "T", "items": [{"valor": 2000, "label": "A"}, {"valor": 1000, "label": "B", "sufijo": " %"}, {"valor": 12.5, "label": "C", "barra": 40}]}])
    doc = _doc(render_slides(b, lambda x: x))
    assert "2.000" in doc and "1.000 %" in doc and "12,5" in doc
    assert "width:100.0%" in doc and "width:50.0%" in doc and "width:40.0%" in doc


def test_el_editor_marca_los_textos_de_las_diapositivas_nuevas():
    bloque = _plantilla()["section"]["blocks"][0]
    b = SlidesBlock(**bloque)
    doc = _doc(render_slides(b, lambda x: x, edit=True))
    tipos = [s["type"] for s in bloque["slides"]]
    ic, ica, icn, icr = tipos.index("cifras"), tipos.index("canales"), tipos.index("necesidades"), tipos.index("cambios")
    for ruta in (f"slides.{icr}.items.0.title", f"slides.{ica}.items.0.nombre", f"slides.{ica}.items.0.texto", f"slides.{icn}.items.0.title", f"slides.{icn}.pendientes.0.title", f"slides.{ic}.nota"):
        assert f'data-sp="{ruta}"' in doc, ruta


def test_los_demas_tipos_de_diapositiva_siguen_dibujando_en_tricolor():
    from app.templates_slides import _diapositivas
    b = SlidesBlock(tema="tricolor", slides=_diapositivas())
    doc = _doc(render_slides(b, lambda x: x))
    assert doc.count("<section class=\"s") >= 7


def test_los_otros_temas_no_cargan_las_fuentes_del_tricolor():
    b = SlidesBlock(tema="claro", slides=[{"type": "cambios", "title": "T", "items": [{"title": "A", "text": "x"}]}])
    doc = _doc(render_slides(b, lambda x: x))
    assert "font-family:'Anybody'" not in doc and "t-claro" in doc
    assert "cbx" in doc    # las diapositivas nuevas también sirven en los demás temas


def test_la_ia_conoce_las_diapositivas_nuevas():
    esq = ai_compose.esquemas()
    for t in ("SlCifras", "SlCanales", "SlCambios", "SlNecesidades"):
        assert t in esq
    assert "tricolor" in esq
