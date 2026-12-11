"""Formato puntual dentro de un texto: {{#hex|t}} (clásico) y {{c:#hex;s:130;i;u;bg:#hex;f:georgia;b;x;a:url|t}}."""
import json
import pathlib
import re

import pytest

from app.render import render
from app.validate import load

SEED = pathlib.Path(__file__).resolve().parents[2] / "seed/report.seed.json"
TEXTO = ("Uno {{#C62828|rojo}} dos {{c:#1F5FAF;s:140;i;u|grande}} tres {{bg:#FFF3A3;b|marca}} "
         "cuatro {{f:georgia;x|tachado}} cinco {{a:https://example.com/a%3Bb|enlace}} "
         "seis {{s:999|fuera de rango}} siete {{a:javascript:alert(1)|malo}} ocho {{zz:1|desconocido}}")


def _html():
    d = json.loads(SEED.read_text(encoding="utf-8"))
    d["sections"][1]["blocks"].insert(0, {"type": "text", "text": TEXTO})
    rep, issues = load(d)
    assert rep is not None, issues
    return render(rep)


def test_el_informe_trae_el_parser_de_formato():
    h = _html()
    assert "function specOf" in h and "{{#hex|texto}}" in h


def test_formato_inline_en_navegador_real(tmp_path):
    pw = pytest.importorskip("playwright.sync_api")
    f = tmp_path / "f.html"
    f.write_text(_html(), encoding="utf-8")
    with pw.sync_playwright() as p:
        try:
            b = p.chromium.launch()
        except Exception:
            pytest.skip("Chromium no instalado")
        pg = b.new_page(viewport={"width": 1300, "height": 900})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f.as_uri())
        pg.wait_for_timeout(1200)
        got = pg.evaluate("""()=>Object.fromEntries([...document.querySelectorAll('[data-rc]')].map(e=>{
            const s=getComputedStyle(e);
            return [e.textContent,{tag:e.tagName,color:s.color,size:e.style.fontSize,italic:s.fontStyle,
              under:s.textDecorationLine,strike:s.textDecorationLine,bg:s.backgroundColor,fam:s.fontFamily,
              weight:s.fontWeight,href:e.getAttribute('href')}]}))""")
        crudo = pg.evaluate("(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('script,style').forEach(x=>x.remove());return c.textContent})()")
        b.close()
    assert not errs, errs
    assert got["rojo"]["color"] == "rgb(198, 40, 40)"
    g = got["grande"]
    assert g["color"] == "rgb(31, 95, 175)" and g["size"] == "140%" and g["italic"] == "italic" and "underline" in g["under"]
    m = got["marca"]
    assert m["bg"] == "rgb(255, 243, 163)" and int(m["weight"]) >= 700
    assert "Georgia" in got["tachado"]["fam"] and "line-through" in got["tachado"]["strike"]
    assert got["enlace"]["tag"] == "A" and got["enlace"]["href"] == "https://example.com/a;b"
    assert got["fuera de rango"]["size"] == ""                 # 999 % no se acepta
    assert "malo" in crudo and got["malo"]["tag"] == "SPAN" and got["malo"]["href"] is None   # el enlace peligroso no se activa
    assert "desconocido" in crudo
    assert not re.search(r"\{\{(#|c:|bg:|f:|s:140|a:https)", crudo)


def test_pptx_quita_las_marcas_de_formato():
    from app.pptx_export import clean
    assert clean("a {{#C62828|rojo}} b {{c:#fff000;s:130;i|grande}} c {{a:https://x.co|link}} **neg**") == "a rojo b grande c link neg"
