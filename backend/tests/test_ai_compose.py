"""Asistente «Diseñar»: las acciones se validan contra el informe entero; las inválidas se descartan sin romper las demás."""
import copy
import json
from pathlib import Path

from app import ai_compose as ac
from app import llm
from app.schema import Report
from app.templates_lib import BUILTIN

ROOT = Path(__file__).resolve().parents[2]


def _informe() -> dict:
    seed = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))
    tpl = next(t for t in BUILTIN if t["id"] == "b:sl-beige")
    seed["sections"].append({"id": "pres", **copy.deepcopy(tpl["section"])})
    return json.loads(Report.model_validate(seed).model_dump_json(exclude_none=True))


def _idx(rep):
    i = len(rep["sections"]) - 1
    return i, f"sections.{i}.blocks.0"


def test_aplicar_acciones_de_diapositivas_y_diseno():
    rep = _informe(); i, blk = _idx(rep)
    ops = [
        {"op": "delete_slide", "target": blk, "index": 3, "descr": "quita recursos"},
        {"op": "add_slide", "target": blk, "at": 1, "slide": {"type": "factores", "title": "Nuevos", "items": [{"title": "A", "consideracion": "x", "respuesta": "SI"}]}},
        {"op": "set", "path": blk + ".tema", "value": "claro"},
        {"op": "add_block", "container": f"sections.{i}.blocks", "block": {"type": "stat_grid", "items": [{"value": 5, "label": "Cifra"}]}},
        {"op": "delete_slide", "target": blk, "index": 99},                       # índice fuera de rango: se descarta
        {"op": "set", "path": blk + ".tema", "value": "fucsia"},                  # valor no válido: se descarta
        {"op": "set", "path": f"sections.{i}.id", "value": "otro"},               # campo protegido
    ]
    nuevo, ok, fallos = ac.aplicar(rep, ops)
    assert len(ok) == 4 and len(fallos) == 3
    sl = nuevo["sections"][i]["blocks"][0]
    assert [s["type"] for s in sl["slides"]][:2] == ["portada", "factores"] and len(sl["slides"]) == 7 and sl["tema"] == "claro"
    assert nuevo["sections"][i]["blocks"][1]["type"] == "stat_grid"
    assert rep["sections"][i]["blocks"][0]["tema"] == "beige"                     # el original no se toca
    Report.model_validate(nuevo)


def test_delete_nav_y_bloqueadas():
    rep = _informe(); i, blk = _idx(rep)
    rep["sections"][i]["blocks"][0]["locked"] = True
    _n, ok, fallos = ac.aplicar(rep, [{"op": "delete_slide", "target": blk, "index": 0}, {"op": "replace_block", "path": blk, "block": {"type": "callout", "text": "x"}}])
    assert not ok and len(fallos) == 2
    rep["sections"][i]["blocks"][0]["locked"] = False
    n2, ok2, _f = ac.aplicar(rep, [{"op": "delete_nav", "path": f"sections.{i}"}])
    assert len(ok2) == 1 and len(n2["sections"]) == len(rep["sections"]) - 1


def test_componer_con_ia_simulada(monkeypatch):
    rep = _informe(); i, blk = _idx(rep)
    resp = {"resumen": "Listo", "acciones": [
        {"op": "add_slide", "target": blk, "slide": {"type": "presupuesto", "title": "Costos", "items": [{"title": "Uno", "value": 10}]}, "descr": "Agrega presupuesto"},
        {"op": "add_slide", "target": "sections.0.blocks.99", "slide": {"type": "portada"}, "descr": "ruta mala"}], "dudas": ["Falta la fecha"]}
    monkeypatch.setattr(llm, "engine", lambda: "prueba")
    monkeypatch.setattr(llm, "complete", lambda s, u, max_tokens=0: json.dumps(resp))
    r = ac.componer("agrega un presupuesto", rep, "Uno 10")
    assert len(r["acciones"]) == 1 and r["acciones"][0]["descr"] == "Agrega presupuesto"
    assert any("Falta la fecha" in x for x in r["issues"]) and any("descartaron" in x for x in r["issues"])
    assert "sections.%d.blocks.0" % i in ac.indice(rep) and "7 " not in ""


def test_indice_y_esquemas():
    rep = _informe()
    assert "slides" in ac.indice(rep) and "factores" in ac.indice(rep)
    assert "StatGrid" in ac.esquemas() or "stat_grid" in ac.esquemas()
