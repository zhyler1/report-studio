"""Flipbook en cualquier layout, fondos por página (foto + degradado), animaciones de entrada y video incrustado de YouTube/Vimeo."""
import json
from pathlib import Path

import pytest

from app.render import render
from app.validate import load

ROOT = Path(__file__).resolve().parents[2]
SEED = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))


def dato(**theme):
    d = json.loads(json.dumps(SEED))
    d["meta"]["theme"].update(theme)
    return d


def cargar(d):
    rep, iss = load(d)
    assert not iss, iss
    return rep


def test_sin_flipbook_no_viaja_nada():
    h = render(cargar(dato()))
    assert 'data-flip="1"' not in h and 'id="rs-flipbook"' not in h and 'id="rvbar"' not in h


@pytest.mark.parametrize("layout", ["clasico", "lateral", "editorial", "tablero", "continuo", "ejecutivo", "libro", "cartilla", "resumen", "trend"])
def test_flipbook_funciona_en_cualquier_layout(layout):
    h = render(cargar(dato(layout=layout, flipbook=True)))
    assert 'data-flip="1"' in h and 'id="rs-flipbook"' in h and 'id="rvbar"' in h


def test_superejecutivo_trae_su_volteo_y_no_duplica():
    h = render(cargar(dato(layout="superejecutivo", flipbook=True)))
    assert 'id="rs-superejecutivo"' in h and 'id="rvbar"' in h
    assert 'id="rs-flipbook"' not in h and 'data-flip="1"' not in h


def con_seccion(**extra):
    d = json.loads(json.dumps(SEED))
    d["sections"][0].update(extra)
    return d


def test_fondo_de_pagina_foto_opacidad_y_degradado():
    d = con_seccion(fondo={"src": "@palacio:fronton", "opacidad": 35, "desenfoque": 4, "color1": "#102A5C", "color2": "#000000", "angulo": 90, "opacidad_degradado": 60})
    h = render(cargar(d))
    sid = d["sections"][0]["id"]
    assert f'class="panel has-bg" id="p-{sid}"' in h
    assert 'class="pgi"' in h and "opacity:0.35" in h and "blur(4px)" in h and "data:image" in h
    assert "linear-gradient(90deg,#102A5C,#000000)" in h and "opacity:0.6" in h


def test_fondo_solo_degradado_y_sin_fondo():
    d = con_seccion(fondo={"color1": "#112233"})
    h = render(cargar(d))
    assert 'class="pgg"' in h and 'class="pgi"' not in h and "#11223300" in h
    assert "has-bg" not in render(cargar(dato())).split("</style>")[-1]


def test_animacion_de_entrada_de_casilla():
    d = json.loads(json.dumps(SEED))
    bloques = d["sections"][0].get("blocks") or d["sections"][0]["tabs"][0]["blocks"]
    bloques.insert(0, {"type": "text", "text": "hola", "anim": "zoom"})
    h = render(cargar(d))
    assert 'class="rs-an rs-an-zoom"' in h


@pytest.mark.parametrize("url,esperado", [
    ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube-nocookie.com/embed/dQw4w9WgXcQ"),
    ("https://youtu.be/dQw4w9WgXcQ", "youtube-nocookie.com/embed/dQw4w9WgXcQ"),
    ("https://vimeo.com/76979871", "player.vimeo.com/video/76979871"),
])
def test_video_de_youtube_o_vimeo_se_incrusta(url, esperado):
    d = json.loads(json.dumps(SEED))
    bloques = d["sections"][0].get("blocks") or d["sections"][0]["tabs"][0]["blocks"]
    bloques.insert(0, {"type": "media", "media": {"kind": "video", "src": url, "autoplay": True, "loop": True}})
    h = render(cargar(d))
    assert esperado in h and 'class="vembed"' in h and "autoplay=1" in h


def test_video_normal_sigue_siendo_video():
    d = json.loads(json.dumps(SEED))
    bloques = d["sections"][0].get("blocks") or d["sections"][0]["tabs"][0]["blocks"]
    bloques.insert(0, {"type": "media", "media": {"kind": "video", "src": "https://x.test/a.mp4"}})
    assert "<video" in render(cargar(d))


@pytest.mark.parametrize("layout", ["ejecutivo", "libro", "cartilla", "resumen", "trend", "superejecutivo"])
def test_cada_estructura_trae_sus_formas_propias(layout):
    h = render(cargar(dato(layout=layout)))
    assert f"html[data-layout={layout}] .card.win" in h and f"html[data-layout={layout}] h3.st" in h


def test_pagina_del_titulo_lleva_las_cifras_clave_solo_si_se_piden():
    d = dato(layout="superejecutivo")
    assert 'class="ptk"' not in render(cargar(d)).split("<main")[-1]   # por defecto no se repiten: viven en Inicio
    for s in d["sections"]:
        s["cifras_titulo"] = True
    h = render(cargar(d))
    assert 'class="ptk"' in h and "html[data-layout=superejecutivo] .ptk" in h


def test_tamano_de_texto_en_zona_y_marcas_de_formato():
    from app.slides import mk, _zs
    from app.schema import SlZona
    assert 'font-size:150%' in mk("a {{s:150|grande}} b") and 'color:#ff0000' in mk("{{#ff0000|rojo}}")
    assert _zs(SlZona(tam=130)) == ";--zs:1.3" and _zs(SlZona()) == ""


def test_superejecutivo_pagina_izquierda_y_foto():
    from app.render import render as render_report
    from app.schema import Report
    import json, pathlib
    d = json.loads(pathlib.Path("seed/report.seed.json").read_text(encoding="utf-8"))
    d["meta"]["theme"]["layout"] = "superejecutivo"
    d["sections"][0]["blocks"].insert(0, {"type": "callout", "heading": "Izq", "text": "x", "pagina": "izquierda"})
    d["sections"][0]["cifras_titulo"] = True
    h = render_report(Report.model_validate(d))
    assert 'class="ptl"' in h and "--pgphoto" in h and 'pgdef' in h
    d["meta"]["theme"]["titulo_foto"] = "ninguna"
    d["sections"][0]["cifras_titulo"] = None
    h2 = render_report(Report.model_validate(d))
    assert 'pgdef' not in h2.split('id="p-' + d["sections"][0]["id"])[1][:400]
    d["meta"]["theme"]["layout"] = "clasico"
    assert 'class="ptl"' not in render_report(Report.model_validate(d)).split("<main")[-1]


def test_variantes_para_otros_layouts():
    from app.render import render
    from app.schema import Report
    import json, pathlib
    d = json.loads(pathlib.Path("seed/report.seed.json").read_text(encoding="utf-8"))
    assert 'id="rs-variantes"' not in render(Report.model_validate(d))
    for lay in ("clasico", "libro"):
        d["meta"]["theme"].update(layout=lay, variante="v4")
        h = render(Report.model_validate(d))
        assert 'data-var="v4"' in h and 'id="rs-variantes"' in h
    d["meta"]["theme"].update(layout="superejecutivo", variante="v4")
    assert 'id="rs-variantes"' not in render(Report.model_validate(d))


def test_gama_recolorea_layouts_con_paleta_propia():
    from app.render import render
    from app.schema import Report
    import json, pathlib
    d = json.loads(pathlib.Path("seed/report.seed.json").read_text(encoding="utf-8"))
    d["meta"]["theme"].update(layout="libro")
    assert "#3B2FD0" in render(Report.model_validate(d))
    d["meta"]["theme"].update(primary="#6D1F3A", accent="#D9A441")
    h = render(Report.model_validate(d))
    assert "#3B2FD0" not in h.split('id="rs-layout"')[1].split("</style>")[0]
    assert "#6D1F3A" in h and "#D9A441" in h


def test_pieles_del_super_ejecutivo():
    from app.render import render
    from app.schema import Report
    import json, pathlib
    d = json.loads(pathlib.Path("seed/report.seed.json").read_text(encoding="utf-8"))
    for lay, skin in (("superejecutivo2", "corp"), ("superejecutivo3", "duo"), ("superejecutivo4", "prop")):
        d["meta"]["theme"].update(layout=lay, variante="v4")
        d["sections"][0]["blocks"].insert(0, {"type": "callout", "heading": "Izq", "text": "x", "pagina": "izquierda"})
        h = render(Report.model_validate(d))
        assert f'data-skin="{skin}"' in h and 'data-layout="superejecutivo"' in h
        assert 'id="rs-variantes"' not in h and 'class="ptl"' in h and "rvbar" in h
        assert f"[data-skin={skin}]" in h
    d["meta"]["theme"].update(layout="superejecutivo")
    assert "data-skin" not in render(Report.model_validate(d)).split("<body")[0].split("<html")[1][:200]


def test_intros_de_seccion():
    from app.render import render
    from app.schema import Report
    import json, pathlib
    d = json.loads(pathlib.Path("seed/report.seed.json").read_text(encoding="utf-8"))
    h = render(Report.model_validate(d))
    assert h.count("data-sint=") == 6 and 'id="rs-sint"' in h and "sintBtn" in h
    d["sections"][1]["intro_corta"] = False
    d["sections"][2]["intro_foto"] = "ninguna"
    h = render(Report.model_validate(d))
    assert h.count("data-sint=") == 5 and 'id="p-bienestar" data-sint="bienestar" data-sfoto="none"' in h
    d["meta"]["theme"]["intros_seccion"] = False
    h = render(Report.model_validate(d))
    assert "data-sint=" not in h and 'id="rs-sint"' not in h
