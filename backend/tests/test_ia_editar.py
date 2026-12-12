"""Chat de IA: propone el cambio de una casilla; lo inválido se descarta y lo que identifica la casilla no se toca."""
import json

import pytest
from fastapi.testclient import TestClient

from app import llm

BLOQUE = {"type": "callout", "id": "logro1", "locked": False, "heading": "Logro destacado:", "text": "Se gestionaron 121 procesos."}


@pytest.fixture
def cli(tmp_path, monkeypatch):
    monkeypatch.setenv("RS_DB", str(tmp_path / "t.db")); monkeypatch.setenv("RS_MEDIA", str(tmp_path / "m"))
    for v in ("ANTHROPIC_API_KEY", "RS_LLM", "RS_OLLAMA_URL", "RS_OPENAI_URL"):
        monkeypatch.delenv(v, raising=False)
    from app.api import create_app, get_store
    from app.store import Store
    st = Store(str(tmp_path / "t.db"))
    app = create_app()
    app.dependency_overrides[get_store] = lambda: st
    return TestClient(app)


def falso(monkeypatch, respuesta, visto=None):
    monkeypatch.setattr(llm, "engine", lambda: "anthropic")
    def comp(system, user, max_tokens=0):
        if visto is not None:
            visto.update(system=system, user=user)
        return respuesta if isinstance(respuesta, str) else json.dumps(respuesta)
    monkeypatch.setattr(llm, "complete", comp)


def test_sin_motor_avisa_y_no_falla(cli):
    r = cli.post("/api/ai/edit", json={"instruction": "ponlo en rojo", "block": BLOQUE}).json()
    assert r["block"] is None and "Motor de IA" in r["issues"][0]


def test_propone_la_casilla_cambiada_y_conserva_id(cli, monkeypatch):
    visto = {}
    falso(monkeypatch, {"bloque": {**BLOQUE, "id": "otro", "locked": True, "bg": "#FFE5E5", "text": "Se gestionaron {{#C62828|121}} procesos."}, "resumen": "Fondo suave y 121 en rojo"}, visto)
    r = cli.post("/api/ai/edit", json={"instruction": "fondo rosado y el 121 en rojo", "block": BLOQUE, "history": [{"role": "user", "text": "hola"}]}).json()
    b = r["block"]
    assert b["bg"] == "#FFE5E5" and "{{#C62828|121}}" in b["text"] and r["resumen"] == "Fondo suave y 121 en rojo"
    assert b["id"] == "logro1" and b["locked"] is False and b["type"] == "callout"
    assert "CASILLA ACTUAL" in visto["user"] and "fondo rosado" in visto["user"] and "Usuario: hola" in visto["user"]
    assert len(visto["user"]) < 20000                                   # el esquema va resumido, no el catálogo entero


def test_descarta_lo_invalido_y_el_json_roto(cli, monkeypatch):
    falso(monkeypatch, {"bloque": {**BLOQUE, "span": "mitad-y-mitad"}, "resumen": "x"})
    r = cli.post("/api/ai/edit", json={"instruction": "cámbialo", "block": BLOQUE}).json()
    assert r["block"] is None and "no es válida" in r["issues"][0]
    falso(monkeypatch, "lo siento, no puedo")
    r = cli.post("/api/ai/edit", json={"instruction": "cámbialo", "block": BLOQUE}).json()
    assert r["block"] is None and r["issues"]


def test_error_del_motor_no_filtra_la_clave(cli, monkeypatch):
    monkeypatch.setattr(llm, "engine", lambda: "anthropic")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-ant-SECRETA-123456789012")
    def boom(*a, **k): raise RuntimeError("401 con sk-ant-SECRETA-123456789012")
    monkeypatch.setattr(llm, "complete", boom)
    r = cli.post("/api/ai/edit", json={"instruction": "x", "block": BLOQUE})
    assert r.status_code == 502 and "SECRETA" not in r.text


def test_instruccion_vacia(cli):
    assert cli.post("/api/ai/edit", json={"instruction": "  ", "block": BLOQUE}).status_code == 422


def test_plan_propone_indice_y_limpia(cli, monkeypatch):
    visto = {}
    falso(monkeypatch, {"secciones": [{"label": "Estado", "title": "Estado general", "purpose": "cifras"}, {"title": ""}, {"label": "Riesgos", "title": "Alertas y riesgos"}], "dudas": ["Falta fecha de cierre"]}, visto)
    r = cli.post("/api/ai/plan", json={"text": "Material del grupo", "answers": {"periodo": "octubre", "publico": ""}}).json()
    assert [s["title"] for s in r["sections"]] == ["Estado general", "Alertas y riesgos"]
    assert r["issues"] == ["Revisar: Falta fecha de cierre"]
    assert "periodo: octubre" in visto["user"] and "publico" not in visto["user"]


def test_plan_sin_motor_y_sin_texto(cli):
    assert "Motor de IA" in cli.post("/api/ai/plan", json={"text": "x"}).json()["issues"][0]
    assert cli.post("/api/ai/plan", json={"text": " "}).status_code == 422
