"""Identidad Tricolor, intro de puntos por sección, casillas MapaNodos/Acordeón y poderes nuevos del agente de IA."""
import json
from pathlib import Path

from app import ai_compose as ac, iconos
from app.render import render
from app.validate import load

ROOT = Path(__file__).resolve().parents[2]


def _seed():
    return json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))


def _con_bloques(d, th="tricolor"):
    d["meta"]["theme"]["identidad"] = th
    d["meta"]["theme"]["layout"] = "clasico"
    d["sections"][0]["blocks"] = [
        {"type": "mapa_nodos", "centro": "Información", "items": [
            {"nombre": "Correo institucional", "icono": "envelope", "color": "blue", "etiqueta": "Existe", "texto": "Formal"},
            {"nombre": "WhatsApp", "icono": "chat-circle-text", "color": "red", "etiqueta": "Nuevo", "texto": "Alertas", "punteada": True}]},
        {"type": "acordeon", "items": [{"titulo": "Línea uno", "texto": "**Resultado.** Algo"}, {"titulo": "Línea dos"}]},
    ]
    return d


def test_render_tricolor():
    h = render(load(_con_bloques(_seed()))[0])
    assert "data-mn" in h and "<details" in h and "data-sest=\"puntos\"" in h and "data-sfig=" in h
    assert "#CE1126" in h


def test_sin_tricolor_intro_foto():
    h = render(load(_con_bloques(_seed(), "piedra"))[0])
    assert "data-sest=\"puntos\"" not in h


def test_intro_estilo_manual():
    d = _con_bloques(_seed(), "piedra")
    d["sections"][0]["intro_estilo"] = "puntos"
    d["sections"][0]["intro_figura"] = "megaphone"
    assert "data-sest=\"puntos\"" in render(load(d)[0])


def test_iconos_del_catalogo_existen():
    cat = iconos.catalogo() if hasattr(iconos, "catalogo") else None
    if cat is None:
        return
    for n in ("envelope", "browser", "newspaper", "video-camera", "chat-circle-text", "monitor-play", "identification-card", "money", "heart", "folders", "shield-check"):
        assert n in cat, n


def test_ia_add_section_add_tab_move():
    d = _seed()
    n = len(d["sections"])
    ops = [
        {"op": "set", "path": "meta.theme.identidad", "value": "tricolor"},
        {"op": "add_section", "at": None, "section": {"label": "Plan CI", "title": "Plan CI 2027", "subtitle": "Del correo al ecosistema", "intro_figura": "megaphone",
            "blocks": [{"type": "acordeon", "items": [{"titulo": "a", "texto": "b"}]}]}},
        {"op": "add_section", "at": 0, "section": {"label": "Con botones", "title": "Con botones", "tabs": [{"label": "Uno", "blocks": []}]}},
        {"op": "add_tab", "container": "sections.0.tabs", "tab": {"label": "Dos", "blocks": []}},
        {"op": "move_nav", "path": "sections.0", "to": 2},
        {"op": "add_section", "at": None, "section": {"label": "Mala", "title": "Mala", "intro_estilo": "nada"}},
    ]
    rep, ok, fallos = ac.aplicar(d, ops)
    assert len(ok) == 5 and len(fallos) == 1
    assert len(rep["sections"]) == n + 2
    assert rep["sections"][-1]["id"] == "plan-ci" and rep["sections"][-1]["intro_figura"] == "megaphone"
    assert rep["sections"][2]["id"] == "con-botones" and [t["label"] for t in rep["sections"][2]["tabs"]] == ["Uno", "Dos"]
    render(load(rep)[0])


def test_ia_id_unico():
    d = _seed()
    ops = [{"op": "add_section", "section": {"label": "Plan", "title": "Plan"}}] * 2
    rep, ok, _ = ac.aplicar(d, ops)
    ids = [s["id"] for s in rep["sections"]]
    assert len(ids) == len(set(ids))


def test_ia_esquemas_y_indice():
    e = ac.esquemas()
    assert "mapa_nodos" in e and "acordeon" in e
    d = _con_bloques(_seed())
    d["sections"][0]["intro_figura"] = "heart"
    ix = ac.indice(d)
    assert "identidad=tricolor" in ix and "intro_figura=heart" in ix
