import json
from app.render import render
from app.validate import load


def _rep(hero):
    d = json.load(open("seed/report.seed.json"))
    if hero is not None:
        d["meta"]["hero_stats"] = hero
    rep, issues = load(d)
    assert rep is not None, issues
    return render(rep)


def test_cifras_del_inicio_automaticas_por_defecto():
    assert '/*@HERO*/null/*@/HERO*/' in _rep(None)


def test_cifras_del_inicio_a_mano():
    h = _rep([{"value": 869, "label": "Planta permanente"}, {"value": "$ 59.808.760", "label": "Cartera de incapacidades"}])
    assert '"v":869' in h and "Cartera de incapacidades" in h and '/*@HERO*/null' not in h


def test_cifras_del_inicio_por_grupos():
    d = json.load(open("seed/report.seed.json"))
    d["meta"]["hero_mode"] = "grupos"
    rep, issues = load(d)
    assert rep is not None, issues
    h = render(rep)
    assert '/*@HERO*/null' not in h and "Actos" in h or "actos" in h
    assert h.count('"v":') >= 4


def test_ocultar_tarjetas_de_inicio():
    import json, pathlib
    from app.render import render
    from app.validate import load
    seed = json.loads((pathlib.Path(__file__).resolve().parents[2] / "seed/report.seed.json").read_text(encoding="utf-8"))
    rep, _ = load(seed)
    full = render(rep)
    assert 'id="homePT"' in full and 'id="homePRES"' in full
    rep.sections[0].home.hidden = True
    rep.meta.home_hide = ["pt", "pres"]
    html = render(rep)
    assert 'id="homePT"' not in html and 'id="homePRES"' not in html
    assert html.count('class="card gcard" data-go=') == full.count('class="card gcard" data-go=') - 1


def test_orden_de_tarjetas_de_inicio():
    import re
    d = json.load(open("seed/report.seed.json"))
    d["meta"]["home_extra"] = [{"id": "zz", "title": "Mi tarjeta libre", "text": "hola", "go": ""}]
    rep, _ = load(d)
    base = render(rep)

    def titulos(h):
        i = h.index('id="homeCards"')
        return [re.sub("<[^>]+>", "", t) for t in re.findall(r"<h3>(.*?)</h3>", h[i:])]
    t0 = titulos(base)
    assert t0.index("Mi tarjeta libre") > 0
    d["meta"]["home_order"] = ["zz", "alertas", "clave-que-no-existe"]
    rep, _ = load(d)
    t1 = titulos(render(rep))
    assert t1[0] == "Mi tarjeta libre"            # la libre pasa al principio
    assert t1[1] == "Alertas de todos los grupos"  # y la fija de alertas va segunda
    assert sorted(t1) == sorted(t0)                # no se pierde ni se repite ninguna


def test_alertas_como_franja_bajo_el_titulo():
    d = json.load(open("seed/report.seed.json"))
    d["meta"]["show_alerts"] = True
    rep, _ = load(d)
    h = render(rep)
    def cuadricula(x):
        i = x.index('id="homeCards"')
        return x[i:x.index("</section>", i)]
    assert 'class="alstrip"' not in h and "Alertas de todos los grupos" in cuadricula(h)     # por defecto: tarjeta
    d["meta"]["alertas_bajo_titulo"] = True
    rep, _ = load(d)
    h = render(rep)
    assert h.count('id="h-alto"') == 1 and 'class="alstrip"' in h and "Alertas de todos los grupos" not in cuadricula(h)
    assert h.index('class="alstrip"') > h.index('<h2 data-fp="meta.hero_title">') and h.index('class="alstrip"') < h.index('id="heroStats"')   # bajo el título
    d["meta"]["show_alerts"] = False
    rep, _ = load(d)
    assert 'class="alstrip"' not in render(rep)                                  # sin alertas activas no hay franja
