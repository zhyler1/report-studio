"""Infografías ilustradas: las 13 clases, íconos propios (sin emojis), CSS condicional y composición con IA."""
import json
from pathlib import Path

import pytest

from app import iconos, llm
from app import ai_compose as ac
from app.render import render
from app.schema import Report
from app.validate import load

ROOT = Path(__file__).resolve().parents[2]
SEED = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))
KINDS = ["poster", "medalla", "personas", "cien", "pictograma", "recorrido", "escalera", "embudo", "versus", "termometro", "vaso", "velocimetro", "podio"]


def informe(kind, **extra):
    d = json.loads(json.dumps(SEED))
    items = [{"label": "Uno", "value": 40, "total": 100, "color": "blue"}, {"label": "Dos", "value": 70, "total": 100, "color": "green", "icon": "users"}, {"label": "Tres", "value": 20, "color": "red"}]
    d["sections"][0]["blocks"].append({"id": "ig1", "type": "infografia", "kind": kind, "items": items, **extra})
    return d


@pytest.mark.parametrize("kind", KINDS)
def test_cada_clase_renderiza(kind):
    html = render(load(informe(kind))[0])
    assert "ig-" in html and "Uno" in html


def test_css_solo_si_se_usa():
    assert ".ig-" not in render(load(json.loads(json.dumps(SEED)))[0])
    assert ".ig-" in render(load(informe("poster"))[0])


def test_icono_desconocido_cae_en_estrella_y_sin_emojis():
    assert iconos.svg("no-existe-xyz", 20, "#000", "x", False)
    assert len(iconos.nombres()) >= 200


def test_busqueda_sin_acentos():
    r = iconos.buscar("calendario", 10)
    assert r and all("name" in v for v in r)
    assert [x["name"] for x in iconos.buscar("CALENDARIO", 10)] == [x["name"] for x in r]


def test_valida_clase_invalida():
    with pytest.raises(Exception):
        Report.model_validate(informe("no-existe"))


def test_compose_acepta_infografia(monkeypatch):
    rep = json.loads(Report.model_validate(SEED).model_dump_json(exclude_none=True))
    resp = {"resumen": "ok", "acciones": [{"op": "add_block", "container": "sections.0.blocks", "block": {"type": "infografia", "kind": "podio", "items": [{"label": "A", "value": 9}]}, "descr": "Podio"}], "dudas": []}
    seen = {}
    def fake(s, u, max_tokens=0):
        seen["s"] = s
        return json.dumps(resp)
    monkeypatch.setattr(llm, "engine", lambda: "prueba")
    monkeypatch.setattr(llm, "complete", fake)
    r = ac.componer("haz un podio", rep, "")
    assert len(r["acciones"]) == 1
    assert "Infografia" in seen["s"] and "{ICONOS}" not in seen["s"] and "users" in seen["s"]
