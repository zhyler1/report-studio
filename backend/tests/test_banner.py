"""Bloque «banner» (cenefa de la Casa de Nariño): se valida, se dibuja y solo trae su CSS/JS si se usa."""
import json
import re
from pathlib import Path

from app.render import render
from app.validate import load

ROOT = Path(__file__).resolve().parents[2]
SEED = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))


def con_banner(**kw):
    d = json.loads(json.dumps(SEED))
    b = {"type": "banner", "title": "Planta actual", "accent": "y propuesta", "kicker": "Talento Humano", "subtitle": "Estado actual",
         "counters": [{"value": 44, "label": "Empleos"}, {"value": "75 %", "label": "Provisión"}], **kw}
    d["sections"][0]["blocks"] = [b] + d["sections"][0].get("blocks", [])
    return d


def test_banner_valida_y_dibuja():
    rep, issues = load(con_banner())
    assert not issues, issues
    h = render(rep)
    assert 'class="rs-bn has-c"' in h and "rs-bn-key" in h and "rs-bn-tri" in h
    assert '<h2 class="rs-bn-h">Planta actual <em>y propuesta</em></h2>' in h
    assert '<b data-n="44">44</b>' in h          # cifra numérica: cuenta hacia arriba
    assert "<b>75 %</b>" in h                      # texto: se deja tal cual
    assert "@@" not in h


def bn_img(h):
    return re.search(r'--bn-img:([^"]*)"', h).group(1)


def sin_palacio(**kw):
    d = con_banner(**kw)
    d["meta"]["theme"]["palace_url"] = ""
    return d


def test_banner_foto_propia_o_la_del_palacio():
    assert 'url(&quot;https://x.test/a.jpg&quot;)' in render(load(con_banner(image="https://x.test/a.jpg"))[0])
    d = con_banner()                                           # sin foto propia: la del informe
    d["meta"]["theme"]["palace_url"] = "https://x.test/p.jpg"
    assert "https://x.test/p.jpg" in bn_img(render(load(d)[0]))
    assert "data:image/jpeg;base64," in bn_img(render(load(sin_palacio())[0]))   # ninguna: la incluida, nunca un banner vacío


def test_fotos_incluidas_se_incrustan():
    h = render(load(con_banner(image="@palacio:escalinata"))[0])
    assert "data:image/jpeg;base64," in bn_img(h) and "@palacio" not in bn_img(h)
    d = sin_palacio()
    d["meta"]["theme"]["palace_url"] = "@palacio:fachada"
    h = render(load(d)[0])
    assert "--palacio-url:url('data:image/jpeg;base64," in h


def test_foto_desconocida_no_rompe():
    h = render(load(sin_palacio(image="@palacio:no-existe"))[0])
    assert "data:image/jpeg;base64," in bn_img(h)               # cae a la incluida


def test_banner_opciones_apagadas():
    h = render(load(con_banner(greca=False, tricolor=False, counters=[]))[0])
    assert '<div class="rs-bn-key">' not in h and '<div class="rs-bn-tri">' not in h and 'class="rs-bn has-c"' not in h


def test_banner_css_js_solo_si_se_usa():
    assert ".rs-bn-ph{" in render(load(con_banner())[0])
    assert ".rs-bn-ph{" not in render(load(SEED)[0])


def test_banner_escapa_html():
    h = render(load(con_banner(title="<script>x</script>"))[0])
    assert "<script>x</script>" not in h


def test_banner_en_pptx():
    from app.pptx_export import to_pptx
    rep, _ = load(con_banner())
    assert to_pptx(rep)


def test_foto_original_costado_va_incrustada():
    assert "data:image/jpeg;base64," in bn_img(render(load(sin_palacio(image="@palacio:costado"))[0]))
    d = sin_palacio()
    d["meta"]["theme"]["palace_url"] = "@palacio:costado"
    h = render(load(d)[0])
    assert "--palacio-url:url('data:image/jpeg;base64," in h and "wikimedia" not in h.split("--palacio-url")[1][:200]


def test_clave_con_ruta_no_lee_archivos():
    from app.fotos import resolver
    assert resolver("@palacio:../templates/banner") == "" and resolver("@palacio:../../../etc/passwd") == ""
