"""La plantilla del Plan de Comunicación Interna 2027 valida, usa solo íconos de la librería y se dibuja completa."""
import json
from pathlib import Path

from app import iconos
from app.render import render
from app.templates_lib import BUILTIN
from app.validate import load

ROOT = Path(__file__).resolve().parents[2]


def _tpl():
    return next(t for t in BUILTIN if t["id"] == "b:plan-ci-2027")


def _iconos(o, acc):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == "icon" and v:
                acc.add(v)
            _iconos(v, acc)
    elif isinstance(o, list):
        for v in o:
            _iconos(v, acc)
    return acc


def test_iconos_existen():
    usados = _iconos(_tpl()["section"]["tabs"], set())
    assert usados and usados <= set(iconos.nombres()), usados - set(iconos.nombres())


def test_valida_y_renderiza():
    d = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))
    d["sections"].append({"id": "plan", **json.loads(json.dumps(_tpl()["section"]))})
    rep, issues = load(d)
    html = render(rep)
    assert not [i for i in issues if "plan" in str(i)], issues
    assert "Plan de Comunicación Interna 2027" in html and "lz-flechas" in html and "ig-" in html
