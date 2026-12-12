"""Varios motores de IA: Claude, compatible con OpenAI y Ollama; el elegido manda y las claves no se filtran."""
import pytest
from fastapi.testclient import TestClient

from app import llm


@pytest.fixture
def cli(tmp_path, monkeypatch):
    monkeypatch.setenv("RS_DB", str(tmp_path / "t.db")); monkeypatch.setenv("RS_MEDIA", str(tmp_path / "m"))
    for v in ("ANTHROPIC_API_KEY", "RS_LLM", "RS_OLLAMA_URL", "RS_OPENAI_URL", "RS_OPENAI_KEY", "RS_OPENAI_MODEL"):
        monkeypatch.delenv(v, raising=False)
    from app.api import create_app, get_store
    from app.store import Store
    st = Store(str(tmp_path / "t.db"))
    app = create_app()
    app.dependency_overrides[get_store] = lambda: st
    return TestClient(app)


def test_sin_nada_no_hay_motor(cli):
    assert llm.engine() is None
    assert cli.get("/api/ai").json()["ready"] == {"anthropic": False, "openai": False, "ollama": False}


def test_openai_compatible_se_configura_y_llama(cli, monkeypatch):
    r = cli.put("/api/ai", json={"engine": "openai", "openai_url": "https://api.ejemplo.com/v1/", "openai_key": "k-secreta-123", "openai_model": "modelo-x"})
    assert r.status_code == 200 and r.json()["engine"] == "openai"
    assert "k-secreta-123" not in r.text and r.json()["openai"]["url"] == "https://api.ejemplo.com/v1"
    vistas = {}

    class R:
        def raise_for_status(self): pass
        def json(self): return {"choices": [{"message": {"content": "hola"}, "finish_reason": "stop"}]}
    def post(url, headers=None, json=None, timeout=None):
        vistas.update(url=url, auth=headers["Authorization"], model=json["model"], msgs=json["messages"]); return R()
    monkeypatch.setattr(llm.httpx, "post", post)
    assert llm.complete("sistema", "usuario") == "hola"
    assert vistas["url"] == "https://api.ejemplo.com/v1/chat/completions" and vistas["auth"] == "Bearer k-secreta-123"
    assert vistas["model"] == "modelo-x" and vistas["msgs"][0]["role"] == "system"


def test_la_eleccion_manda_si_esta_lista_y_si_no_se_usa_otra(cli):
    cli.put("/api/ai", json={"key": "sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ-1234"})
    assert llm.engine() == "anthropic"
    cli.put("/api/ai", json={"engine": "ollama", "ollama_url": "http://localhost:11434", "ollama_model": "llama3.1:8b",
                             "key": ""})
    assert llm.engine() == "ollama"                                 # lo elegido y listo gana a lo automático
    cli.put("/api/ai", json={"engine": "openai"})                    # elegido pero sin configurar: cae a otro que sí está
    assert llm.engine() == "anthropic"


def test_validaciones_y_clave_no_se_pierde_al_guardar_otro_motor(cli):
    assert cli.put("/api/ai", json={"engine": "nada"}).status_code == 422
    assert cli.put("/api/ai", json={"ollama_url": "localhost:11434"}).status_code == 422
    cli.put("/api/ai", json={"openai_url": "https://x.com/v1", "openai_key": "abc", "openai_model": "m"})
    cli.put("/api/ai", json={"openai_url": "https://x.com/v1", "openai_key": "", "openai_model": "m2"})
    assert llm.openai_cfg()["key"] == "abc" and llm.openai_cfg()["model"] == "m2"   # clave vacía = conservar la anterior
