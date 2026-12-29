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
    assert {"portada", "cifras", "canales", "cambios", "cronologia", "grafico", "alertas"} <= set(tipos)
    assert tipos.count("cifras") == tipos.count("grafico") == tipos.count("alertas") == tipos.count("cronologia") == 6   # cuatro diapositivas por cada uno de los 6 grupos
    assert {s["tipo"] for s in bloque["slides"] if s["type"] == "grafico"} == {"barras", "dona", "medidor", "linea", "horizontal", "radar"}
    assert doc.count("<section class=\"s") == len(bloque["slides"])
    assert "font-family:'Anybody'" in doc and "font-family:'Public Sans'" in doc   # fuentes incrustadas
    assert "efr2 t-tricolor v-papel" in doc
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
    ic, ica, ial, icr = tipos.index("cifras"), tipos.index("canales"), tipos.index("alertas"), tipos.index("cambios")
    for ruta in (f"slides.{icr}.items.0.title", f"slides.{ica}.items.0.nombre", f"slides.{ica}.items.0.texto", f"slides.{ial}.items.0.titulo", f"slides.{ial}.items.0.situacion", f"slides.{ial}.items.0.cierre", f"slides.{ic}.nota"):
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


def _una(slide, tema="tricolor"):
    return _doc(render_slides(SlidesBlock(tema=tema, slides=[slide]), lambda x: x))


def test_las_cifras_cuentan_al_entrar():
    doc = _una({"type": "cifras", "title": "T", "items": [{"valor": 12.5, "label": "A", "sufijo": " %"}]})
    assert 'data-to="12.5" data-dec="1" data-suf=" %"' in doc
    assert "12,5 %" in doc                      # el valor final ya está escrito (impresión y sin JavaScript)
    assert "MutationObserver" in doc            # y se reanima cada vez que se abre la diapositiva


def test_graficos_de_los_cuatro_tipos():
    base = {"type": "grafico", "title": "G", "items": [{"label": "A", "valor": 60}, {"label": "B", "valor": 40, "color": "red"}], "unidad": " %"}
    assert 'class="gb"' in _una({**base, "tipo": "barras", "meta": 50}) and 'class="gm"' in _una({**base, "tipo": "barras", "meta": 50})
    dona = _una({**base, "tipo": "dona"})
    assert dona.count('class="ga2 gk"') == 2 and "60,0 %" in dona
    med = _una({**base, "tipo": "medidor", "maximo": 200})
    assert med.count('class="gmed gk"') == 2 and "--pc:30.00" in med
    lin = _una({**base, "tipo": "linea"})
    assert 'class="gline"' in lin and lin.count('class="gp"') == 2


def test_alertas_con_filtro_avance_y_detalle():
    its = [{"titulo": "A1", "nivel": "alto", "avance": 40, "cierre": "15 ene"}, {"titulo": "A2", "nivel": "medio", "avance": 70}, {"titulo": "A3", "nivel": "medio"}]
    doc = _una({"type": "alertas", "title": "Alertas", "items": its})
    assert doc.count('type="button" class="al-row') == 3 and doc.count('<div class="al-d') == 3 and doc.count('class="al-d on"') == 1
    assert 'data-n="alto"' in doc and 'data-n="medio"' in doc and 'data-n="bajo"' not in doc     # solo hay chips de los niveles que existen
    assert "Medio <b>2</b>" in doc and "Todas <b>3</b>" in doc
    assert "--p:40.0" in doc and "Por definir" in doc


def test_los_graficos_y_alertas_sirven_en_los_otros_temas():
    doc = _una({"type": "grafico", "title": "G", "tipo": "barras", "items": [{"label": "A", "valor": 1}]}, "claro")
    assert "t-claro" in doc and 'class="gb"' in doc


ESTILOS = ["papel", "noche", "amarillo", "azul", "suave", "moderno", "editorial", "afiche"]


def _doc_estilo(estilo):
    import copy
    sec = copy.deepcopy([x for x in templates_lib.BUILTIN if x["id"] == "b:presentacion-th"][0]["section"])
    sec["id"] = "presentacion-th"
    for b in sec["blocks"]:
        if b["type"] == "slides":
            b["estilo"] = estilo
    d = copy.deepcopy(SEED)
    d["sections"] = [sec]
    rep, _ = load(d)
    return _doc(render(rep))


def test_ocho_estilos_validan_y_llevan_su_clase_y_letra():
    letras = {"suave": "Montserrat", "moderno": "Bricolage Grotesque", "editorial": "Fraunces", "afiche": "Bebas Neue"}
    for e in ESTILOS:
        doc = _doc_estilo(e)
        assert f"t-tricolor v-{e}" in doc
        if e in letras:
            assert f"font-family:'{letras[e]}'" in doc


def test_estilo_no_afecta_otros_temas():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    out = render_slides(SlidesBlock(tema="claro", estilo="afiche", slides=[]), "x")
    assert "v-afiche" not in out.replace("&quot;", '"')


def test_graficos_nuevos_renderizan():
    items = [{"label": l, "valor": v} for l, v in [("A", 120), ("B", 84), ("C", 51), ("D", 30)]]
    marcas = {"horizontal": 'class="hzs"', "apilada": 'class="aps"', "embudo": 'class="ems"', "waffle": 'class="wfg"', "radar": 'class="gr rd"'}
    for tipo, marca in marcas.items():
        b = SlidesBlock(tema="tricolor", slides=[{"type": "grafico", "tipo": tipo, "items": items, "meta": 60 if tipo == "horizontal" else None}])
        doc = _doc(render_slides(b, "x"))
        assert marca in doc, tipo
        assert "data-to=" in doc or tipo in ("apilada", "waffle")


def test_waffle_siempre_100_cuadros():
    items = [{"label": l, "valor": v} for l, v in [("A", 1), ("B", 1), ("C", 1)]]
    doc = _doc(render_slides(SlidesBlock(tema="tricolor", slides=[{"type": "grafico", "tipo": "waffle", "items": items}]), "x"))
    assert doc.count('class="gk wf"') == 100


def _slides(*sl):
    return _doc(render_slides(SlidesBlock(tema="tricolor", slides=list(sl)), "x"))


def test_tabla_ordena_busca_y_marca_niveles():
    doc = _slides({"type": "tabla", "columnas": ["Contrato", "Valor", "Riesgo"], "filas": [["a", "10", "Alto"], ["b", "2,5", "Bajo"]]})
    assert 'class="tb-t"' in doc and 'type="search"' in doc
    assert doc.count('<th scope="col"') == 3 and 'class=nm' in doc    # la columna de números se ordena como número
    assert ">Alto</span>" in doc and ">Bajo</span>" in doc
    sin = _slides({"type": "tabla", "columnas": ["A"], "filas": [["x"]], "buscar": False})
    assert 'type="search"' not in sin


def test_tablero_cuenta_tarjetas_por_columna():
    doc = _slides({"type": "tablero", "columnas": [{"titulo": "Por hacer", "tarjetas": [{"titulo": "x"}, {"titulo": "y"}]}, {"titulo": "Hecho", "tarjetas": [{"titulo": "z"}]}]})
    assert doc.count('class="tk-c"') == 3 and doc.count('class="tk-go"') == 3
    assert '<b class="tk-n">2</b>' in doc and '<b class="tk-n">1</b>' in doc


def test_pestanas_una_activa_y_checklist_calcula_avance():
    doc = _slides({"type": "pestanas", "items": [{"titulo": "A", "icon": "star", "texto": "t"}, {"titulo": "B", "texto": "u"}]},
                  {"type": "checklist", "items": [{"texto": "a", "hecho": True}, {"texto": "b"}, {"texto": "c"}, {"texto": "d"}]})
    assert doc.count('class="pt-b on') == 1 and doc.count('class="pt-d on"') == 1
    assert '<b class="ck-n">1 de 4</b>' in doc and 'class="ck-pc">25<' in doc
    assert doc.count('role="checkbox"') == 4


def test_ia_conoce_las_piezas_nuevas():
    for n in ("SlTabla", "SlTablero", "SlPestanas", "SlChecklist"):
        assert n in ai_compose.SLIDES


def test_gantt_calor_semaforo_y_graficos_cascada_bullet():
    doc = _slides(
        {"type": "gantt", "periodos": ["Oct", "Nov", "Dic"], "hoy": 2, "items": [{"label": "a", "desde": 1, "hasta": 2, "avance": 50}, {"label": "b", "desde": 2, "hasta": 9, "avance": 10}]},
        {"type": "calor", "filas": ["x", "y"], "columnas": ["1", "2"], "valores": [[1, 2], [3, 4]]},
        {"type": "semaforo", "items": [{"titulo": "p", "nivel": "alto"}, {"titulo": "q", "nivel": "bajo"}]},
        {"type": "grafico", "tipo": "cascada", "items": [{"label": "i", "valor": 100}, {"label": "r", "valor": -8}]},
        {"type": "grafico", "tipo": "bullet", "items": [{"label": "a", "valor": 80, "meta": 90}, {"label": "b", "valor": 95, "meta": 90}]})
    assert doc.count('class="gt-r gk"') == 2 and 'class="gt-hw"' in doc
    assert 'width:66.67%' in doc          # «hasta» se recorta al último periodo: la barra b va del periodo 2 al 3
    assert doc.count("<td style=") == 4 and 'class="hi"' in doc
    assert doc.count('class="sm-k a"') == 2
    assert ">101<" not in doc and ">92<" in doc and ">Total<" in doc   # cascada: 100 - 8 = 92
    assert doc.count('class="gk bu"') == 2 and ">Cumple<" in doc


def test_ia_conoce_gantt_calor_semaforo():
    for n in ("SlGantt", "SlCalor", "SlSemaforos"):
        assert n in ai_compose.SLIDES


def test_antes_despues_y_hitos_con_filtro():
    doc = _slides(
        {"type": "antesdespues", "mejor_es_menor": True, "items": [{"titulo": "t", "antes": "a", "despues": "b", "valor_antes": 9, "valor_despues": 5, "unidad": " días"}]},
        {"type": "hitos", "items": [{"fecha": "1", "titulo": "x", "grupo": "A"}, {"fecha": "2", "titulo": "y", "grupo": "B"}, {"fecha": "3", "titulo": "z", "grupo": "A"}]})
    assert 'data-v="ab"' in doc and 'class="ad-d ok"' in doc and "▼ 4" in doc       # bajar de 9 a 5 es mejora si «mejor_es_menor»
    assert doc.count('data-g="A"') == 3 and doc.count('data-g="B"') == 2             # botones Todos + A + B y los hitos de cada grupo
    assert doc.count('class="ht-i a"') == 3
    assert 'class="ht-f' in doc and '<button type="button" class="on" data-g="">Todos</button>' in doc
    sin = _slides({"type": "hitos", "items": [{"fecha": "1", "titulo": "x"}]})
    assert 'class="ht-f' not in sin


def test_ia_conoce_antes_despues_y_hitos():
    assert "SlAntesDespues" in ai_compose.SLIDES and "SlHitos" in ai_compose.SLIDES


def test_disenos_libres_15():
    from app.slides import DISENOS, render_slides
    from app.schema import SlidesBlock, SlDiseno
    assert len(DISENOS) == 15
    Z = [{"tipo": t} for t in ("cifra", "lista", "tarjeta", "barras", "cita", "pasos")]
    for k, v in DISENOS.items():
        areas = " ".join(v[2])
        for i in range(1, v[3] + 1):
            assert f"z{i}" in areas, (k, i)
        sl = SlDiseno(disposicion=k, zonas=Z[:v[3]], title="T")
        out = render_slides(SlidesBlock(tema="tricolor", slides=[sl]), "x")
        assert out.count("dz-") >= v[3]
    sin = render_slides(SlidesBlock(tema="tricolor", slides=[SlDiseno(zonas=[{"tipo": "texto", "texto": "a"}])]), "x")
    assert "sin-t" in sin


def test_disenos_front_coinciden():
    import re, pathlib
    from app.slides import DISENOS
    ts = (pathlib.Path(__file__).resolve().parents[2] / "frontend/src/piezasTH.ts").read_text(encoding="utf-8")
    assert re.findall(r"\{ k: '([a-z-]+)', n:", ts) == list(DISENOS)


def test_slide_doc_miniatura():
    from fastapi.testclient import TestClient
    from app.api import app
    r = TestClient(app).post("/api/slide-doc", json={"estilo": "noche", "slide": {"type": "diseno", "disposicion": "dos-columnas", "title": "Hola", "zonas": [{"tipo": "cifra", "valor": 5}]}})
    assert r.status_code == 200 and "dz-cifra" in r.text and "animation:none" in r.text
    assert TestClient(app).post("/api/slide-doc", json={"slide": {"type": "nada"}}).status_code == 422


def test_pieza_suelta_en_pagina():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    b = SlidesBlock(tema="tricolor", solo=True, slides=[{"type": "grafico", "tipo": "dona", "title": "H", "items": [{"label": "A", "valor": 60}]}])
    out = render_slides(b, "x")
    assert "rs-solo" in out and "aspect-ratio:16/9" in out
    assert "rs-solo" not in render_slides(SlidesBlock(tema="tricolor", slides=b.slides), "x")


def test_grafico_dentro_de_zona():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    P = [{"label": "A", "valor": 60}, {"label": "B", "valor": 40}]
    for g in ("barras", "horizontal", "apilada", "dona", "waffle", "embudo", "linea", "cascada", "radar", "bullet", "medidor"):
        out = render_slides(SlidesBlock(tema="tricolor", slides=[{"type": "diseno", "zonas": [{"tipo": "grafico", "grafico": g, "puntos": P}]}]), "x")
        assert "dz-gf" in out and f'data-g=&quot;{g}&quot;' in out or f'data-g="{g}"' in out, g


def test_proponer_varias_organizaciones(monkeypatch):
    import json
    from app import ai_edit, llm
    fake = {"propuestas": [
        {"nombre": "Resumen", "piezas": [{"title": "Gestión", "disposicion": "destacado-izquierda", "zonas": [
            {"tipo": "cifra", "valor": 12, "title": "Vacantes"}, {"tipo": "lista", "title": "Puntos", "items": ["a", "b"]},
            {"tipo": "tarjeta", "title": "x", "text": "y"}, {"tipo": "texto", "text": "sobra"}]}]},
        {"nombre": "Otra", "piezas": [{"title": "t", "disposicion": "inventada", "zonas": [{"tipo": "barras", "puntos": [{"label": "a", "valor": 3}]}]}]},
    ]}
    monkeypatch.setattr(llm, "engine", lambda: "mock")
    monkeypatch.setattr(llm, "complete", lambda *a, **k: json.dumps(fake))
    r = ai_edit.proponer("texto", "Gestión de Personal", 3)
    assert len(r["propuestas"]) == 2 and not r["issues"]
    b = r["propuestas"][0]["bloques"][0]
    assert b["solo"] is True and b["tema"] == "tricolor" and b["slides"][0]["type"] == "diseno"
    assert len(b["slides"][0]["zonas"]) == 3          # las zonas de más se recortan a las de la disposición
    assert b["slides"][0]["zonas"][0]["titulo"] == "Vacantes"   # title → titulo
    assert r["propuestas"][1]["bloques"][0]["slides"][0]["disposicion"] == "dos-columnas"   # disposición inventada → la de por defecto


def test_proponer_sin_motor(monkeypatch):
    from app import ai_edit, llm
    monkeypatch.setattr(llm, "engine", lambda: None)
    r = ai_edit.proponer("texto")
    assert r["propuestas"] == [] and r["issues"]


def test_zona_vacia_cuadros_solo_en_editor():
    import html
    from app.slides import render_slides
    from app.schema import SlidesBlock
    b = SlidesBlock.model_validate({"type": "slides", "tema": "tricolor", "estilo": "papel", "solo": True, "slides": [{"type": "diseno", "title": "", "disposicion": "cuatro-cuadros", "nombre": "x", "zonas": [{"tipo": "texto"}, {"tipo": "lista"}, {"tipo": "cita"}, {"tipo": "cifra", "titulo": "Lleno", "valor": 4}]}]})
    ed = html.unescape(render_slides(b, None, edit=True)); pub = html.unescape(render_slides(b, None, edit=False))
    assert 'class="ph"' in ed and 'data-set=' in ed and 'items.0' in ed
    assert 'class="ph"' not in pub and 'data-set=' not in pub and 'Escribe' not in pub   # lo publicado no lleva los cuadros


def test_mosaico_de_casillas_en_zonas():
    from app import ingest
    bl = {"type": "grid", "disposicion": "cabecera-y-tres", "fondos": ["azul", "tarjeta", "amarillo"],
          "columns": [[{"type": "text", "text": "Hola mosaico"}], [{"type": "stat_grid", "items": [{"value": "4", "label": "x"}]}]]}
    ok, bad = ingest._validate([bl])
    assert not bad and len(ok[0]["columns"]) == 4          # se completan las zonas que faltan
    assert ok[0]["fondos"] == ["azul", "tarjeta", "amarillo"]
    # un grid normal no cambia (sin disposición no se agregan campos)
    ok2, _ = ingest._validate([{"type": "grid", "columns": [[], []]}])
    assert not ok2[0].get("disposicion") and not ok2[0].get("fondos") and ok2[0].get("espacio") is None


def test_cifras_dos_columnas_porcentajes():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    sl = {"type": "cifras", "title": "Mucha producción", "izq_titulo": "Lo que opinan", "porcentajes": [{"label": "Claridad", "valor": 97}, {"label": "Oportunidad", "valor": 98, "color": "yellow"}],
          "der_titulo": "Lo que se produjo", "items": [{"valor": 166, "label": "Boletines"}], "nota": "Ojo"}
    b = SlidesBlock.model_validate({"type": "slides", "tema": "tricolor", "solo": True, "slides": [sl]})
    h = render_slides(b, "", edit=False, titulo="x")
    assert "&quot;med&quot;" in h and "97 %" in h and "Boletines" in h
    sl2 = dict(sl, porcentajes=[])   # sin porcentajes se ve como antes
    h2 = render_slides(SlidesBlock.model_validate({"type": "slides", "tema": "tricolor", "solo": True, "slides": [sl2]}), "", edit=False, titulo="x")
    assert "&quot;med&quot;" not in h2


def test_nodos_linea_color_y_icono_suelto():
    from app.schema import Icono, MapaNodos, SlidesBlock
    from app.bloques_tri import r_icono, r_mapa_nodos
    m = MapaNodos(centro="X", items=[{"nombre": "A", "linea": "trazos", "grosor": "gruesa", "color_propio": "#118844"}, {"nombre": "B", "linea": "ninguna"}, {"nombre": "C", "punteada": True}])
    h = r_mapa_nodos(m)
    assert h.count("<line") == 2 and 'stroke-dasharray="16 6 3 6"' in h and "#118844" in h and "stroke-width:5" in h
    assert "#12" not in r_icono(Icono(icono="star")) and "ico-f" in r_icono(Icono(icono="users-three", texto="Equipo", color_propio="#FF8800", forma="cuadrado"))
    from app.slides import render_slides
    b = SlidesBlock.model_validate({"type": "slides", "tema": "tricolor", "solo": True, "slides": [{"type": "canales", "items": [{"nombre": "Uno", "linea": "ninguna"}, {"nombre": "Dos", "color": "red"}, {"nombre": "Tres", "color_propio": "#aa22cc"}]}]})
    s = render_slides(b, "", edit=False, titulo="x")
    assert s.count("hn-ln") >= 2 and "#aa22cc" in s


def test_zona_libre_apila_varias_cosas():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    z = {"tipo": "texto", "fondo": "azul", "titulo": "Hola", "texto": "uno",
         "extras": [{"tipo": "cifra", "fondo": "amarillo", "valor": 42, "sufijo": "%"}, {"tipo": "lista", "items": ["a", "b"]}]}
    b = SlidesBlock.model_validate({"type": "slides", "tema": "tricolor", "slides": [{"type": "diseno", "nombre": "t", "disposicion": "dos-columnas", "zonas": [z, {"tipo": "texto", "titulo": "b"}]}]})
    h = render_slides(b, None)
    assert h.count("dz-x") >= 2 and "42" in h and "extras" not in h.split("<style")[0][:0]
    assert "extras.2.tipo" in render_slides(b, None, edit=True)   # en el editor siempre se puede agregar otra cosa
    assert "extras.2.tipo" not in h                                # lo publicado no lleva botones


def test_zona_con_bloque_dibuja_el_podio_y_los_graficos_sin_tocar_las_demas():
    from app.schema import SlidesBlock
    from app.slides import render_slides
    b = SlidesBlock.model_validate({"type": "slides", "tema": "tricolor", "solo": True, "slides": [{"type": "diseno", "disposicion": "seis-mosaico", "title": "t", "zonas": [
        {"tipo": "texto", "titulo": "uno"},
        {"tipo": "bloque", "bloque": {"type": "infografia", "kind": "podio", "items": [{"label": "A", "value": 3}, {"label": "B", "value": 2}, {"label": "C", "value": 1}]}},
        {"tipo": "texto", "titulo": "dos", "extras": [{"tipo": "bloque", "bloque": {"type": "chart", "kind": "donut", "labels": ["x", "y"], "series": [{"name": "s", "values": [3, 4]}]}}]}]}]})
    h = render_slides(b, lambda *a, **k: "")
    assert "ig-podium" in h and "rs-chart" in h
    # una pieza mal armada no tumba la lámina
    b2 = SlidesBlock.model_validate({"type": "slides", "solo": True, "slides": [{"type": "diseno", "zonas": [{"tipo": "bloque", "bloque": {"type": "no-existe"}}]}]})
    assert "No se pudo dibujar" in render_slides(b2, lambda *a, **k: "")


def test_ventana_de_tarjeta_de_inicio_lleva_su_codigo_en_el_export():
    """La ventana de una tarjeta de Inicio (botón «Ver presentación») también necesita el CSS/JS de ventanas, aunque ninguna sección tenga una."""
    import json
    from app.schema import Report
    import app.render as r
    d = {"meta": {"title": "T", "subtitle": "", "org": "", "home_extra": [{"id": "h1", "title": "Modelo efr", "text": "x", "go": "", "hidden": False,
         "modal": {"type": "popup", "label": "Ver presentación", "variant": "boton", "size": "completa", "modal_title": "Modelo efr",
                   "blocks": [{"type": "html", "html": "<p>hola</p>"}]}}]}, "sections": [], "alerts": []}
    rep = Report.model_validate(d)
    assert r._has_popup(rep)
    out = r.render(rep)
    assert "pp-box" in out and "rs-pp-go" in out
