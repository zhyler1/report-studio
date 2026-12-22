"""Lienzo libre: formas, flechas, íconos, textos, imágenes y elementos web."""
import json
from pathlib import Path

import pytest

from app.render import render
from app.schema import Report, LienzoForma
from app.validate import load
from typing import get_args

ROOT = Path(__file__).resolve().parents[2]
SEED = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))


def informe(items, **kw):
    d = json.loads(json.dumps(SEED))
    d["sections"][0]["blocks"].append({"id": "lz1", "type": "lienzo", "items": items, **kw})
    return d


def test_todas_las_formas_tienen_dibujo():
    from app.lienzo import FORMAS
    assert set(get_args(LienzoForma)) == set(FORMAS)


def test_renderiza_todo_tipo_de_elemento():
    items = [{"id": "a", "kind": "forma", "shape": "hexagono", "text": "Inicio", "icon": "flag"},
             {"id": "b", "kind": "icono", "icon": "users", "text": "Equipo", "x": 50},
             {"id": "c", "kind": "texto", "text": "**Hola**", "x": 5, "y": 80},
             {"id": "d", "kind": "web", "src": "https://www.presidencia.gov.co/x", "text": "Portal", "x": 60, "y": 60},
             {"id": "e", "kind": "flecha", "x": 30, "y": 20, "x2": 50, "y2": 40, "curve": "codo", "head": "ambos", "text": "pasa a"},
             {"id": "f", "kind": "imagen", "src": "javascript:alert(1)"}]
    h = render(load(informe(items, ratio="4:3", grid=True))[0])
    assert "lz-forma" in h and "<polygon" in h and "presidencia.gov.co" in h and "<b>Hola</b>" in h
    assert "lz-flechas" in h and "pasa a" in h and 'src="javascript:' not in h and 'href="javascript:' not in h and ".lz{" in h


def test_flecha_curva_y_recta():
    for c in ("recta", "curva", "codo"):
        h = render(load(informe([{"id": "e", "kind": "flecha", "curve": c, "dashed": True}]))[0])
        assert "stroke-dasharray" in h and "<path" in h


def test_css_solo_si_hay_lienzo():
    assert ".lz{" not in render(load(json.loads(json.dumps(SEED)))[0])


def test_valida_forma_invalida():
    with pytest.raises(Exception):
        Report.model_validate(informe([{"kind": "forma", "shape": "pentagono"}]))


def test_compose_conoce_el_lienzo(monkeypatch):
    from app import ai_compose as ac, llm
    rep = json.loads(Report.model_validate(SEED).model_dump_json(exclude_none=True))
    resp = {"resumen": "ok", "acciones": [{"op": "add_block", "container": "sections.0.blocks", "block": {"type": "lienzo", "items": [{"kind": "forma", "shape": "rombo", "x": 10, "y": 10, "w": 20, "h": 20}]}, "descr": "Diagrama"}], "dudas": []}
    seen = {}
    monkeypatch.setattr(llm, "engine", lambda: "prueba")
    monkeypatch.setattr(llm, "complete", lambda s, u, max_tokens=0: (seen.setdefault("s", s), json.dumps(resp))[1])
    r = ac.componer("haz un diagrama", rep, "")
    assert len(r["acciones"]) == 1 and "Lienzo" in seen["s"]
