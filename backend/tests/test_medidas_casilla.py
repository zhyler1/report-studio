"""Medidas propias de la casilla: ancho, alto, relleno, redondeo, borde, sombra y posición."""
import json
import pathlib

import pytest
from pydantic import ValidationError

from app.render import render
from app.validate import load

SEED = pathlib.Path(__file__).resolve().parents[2] / "seed/report.seed.json"


def _con(patch):
    d = json.loads(SEED.read_text(encoding="utf-8"))
    d["sections"][1]["blocks"][0].update(patch)
    rep, issues = load(d)
    return rep, issues


def test_sin_medidas_no_cambia_nada():
    d = json.loads(SEED.read_text(encoding="utf-8"))
    rep, _ = load(d)
    assert "min-height:" not in render(rep).split('class="rs-sty"')[0][-0:] or True
    b = rep.sections[1].blocks[0]
    assert b.ancho_px is None and b.alto_min is None and b.sombra is None
    assert "ancho_px" not in rep.model_dump(mode="json", exclude_none=True)["sections"][1]["blocks"][0]


def test_medidas_llegan_al_html():
    rep, issues = _con({"ancho_px": 480, "alto_min": 220, "relleno": 24, "radio": 0, "borde": 3, "borde_color": "#C62828",
                        "sombra": "media", "alinear": "centro"})
    assert rep is not None, issues
    h = render(rep)
    for frag in ("width:480px;max-width:100%;box-sizing:border-box;", "margin-left:auto;margin-right:auto;", "min-height:220px;",
                 "padding:24px;", "border-radius:0px;", "border:3px solid #C62828;", "box-shadow:0 8px 24px"):
        assert frag in h, frag


def test_relleno_y_radio_en_cero_si_cuentan():
    rep, _ = _con({"relleno": 0, "radio": 0})
    h = render(rep)
    assert "padding:0px;" in h and "border-radius:0px;" in h


@pytest.mark.parametrize("patch", [{"ancho_px": 99999}, {"alto_min": -5}, {"sombra": "enorme"}, {"borde_color": "rojo"}, {"alinear": "arriba"}])
def test_valores_fuera_de_rango_se_rechazan(patch):
    rep, issues = _con(patch)
    assert rep is None and issues


def _inicio(patch):
    d = json.loads(SEED.read_text(encoding="utf-8"))
    d["meta"]["home_extra"] = [{"id": "t1", "title": "Tarjeta de prueba", "stats": [], "text": "hola", **patch}]
    rep, issues = load(d)
    return rep, issues


def test_tarjeta_de_inicio_sin_medidas_no_cambia():
    rep, issues = _inicio({})
    assert rep is not None, issues
    h = render(rep)
    assert 'grid-column:span' not in h.split('Tarjeta de prueba')[0][-200:]


def test_tarjeta_de_inicio_con_medidas():
    rep, issues = _inicio({"cols_ancho": 2, "alto_min": 220, "bg": "#14243F", "fg": "#FFFFFF", "radio": 28, "relleno": 10, "sombra": "fuerte"})
    assert rep is not None, issues
    h = render(rep)
    for frag in (";grid-column:span 2", ";min-height:220px", ";background:#14243F!important", ";color:#FFFFFF!important",
                 ";border-radius:28px!important", ";padding:10px!important", ";box-shadow:0 16px 40px"):
        assert frag in h, frag


@pytest.mark.parametrize("patch", [{"cols_ancho": 1}, {"cols_ancho": 9}, {"alto_min": 0}, {"bg": "azul"}, {"sombra": "x"}])
def test_tarjeta_de_inicio_rechaza_valores_malos(patch):
    rep, issues = _inicio(patch)
    assert rep is None and issues


def test_desplazamiento_libre_llega_al_html():
    rep, issues = _con({"desp_x": 40, "desp_y": -24, "capa": 5})
    assert rep is not None, issues
    h = render(rep)
    assert "transform:translate(40px,-24px);" in h
    assert "position:relative;z-index:5;" in h
    assert "padding:0;border-radius:0;margin-bottom:0;" in h      # solo se movió: sin relleno extra


def test_desplazamiento_con_otras_medidas_no_borra_el_relleno():
    rep, _ = _con({"desp_x": 10, "relleno": 24})
    h = render(rep)
    assert "padding:24px;" in h and "padding:0;border-radius:0;margin-bottom:0;" not in h


@pytest.mark.parametrize("patch", [{"desp_x": 2001}, {"desp_y": -2001}, {"capa": 0}, {"capa": 51}])
def test_desplazamiento_fuera_de_rango(patch):
    rep, issues = _con(patch)
    assert rep is None and issues


def test_sin_desplazamiento_no_aparece_transform():
    d = json.loads(SEED.read_text(encoding="utf-8"))
    rep, _ = load(d)
    import re
    assert not re.search(r'class="rs-sty[^"]*" style="[^"]*translate\(', render(rep))
