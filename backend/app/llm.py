"""Motor de IA intercambiable: Claude (API) o Llama local (Ollama). Sin ninguno, la carga usa lectura básica."""
from __future__ import annotations

import json
import os
from pathlib import Path

import httpx


def _settings_path() -> Path:
    """La clave guardada desde la herramienta vive junto a la base de datos, fuera de GitHub."""
    return Path(os.environ.get("RS_DB", "data/report_studio.db")).parent / ".rs_ai.json"


def load_settings() -> dict:
    try:
        return json.loads(_settings_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def save_settings(key: str = "", model: str = "", **extra: str) -> None:
    """Guarda lo que llegue sin borrar lo demás: la clave de Claude, su modelo y los datos de los otros motores."""
    p = _settings_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    cur = load_settings()
    if key.strip():
        cur["anthropic_key"] = key.strip()
    cur["model"] = model.strip()
    for k, v in extra.items():
        if k in _EXTRA and v is not None:
            if k.endswith("_key") and not str(v).strip():
                continue   # una clave vacía no borra la que ya hay
            cur[k] = str(v).strip()
    p.write_text(json.dumps(cur), encoding="utf-8")
    try:
        p.chmod(0o600)   # solo el dueño del computador puede leerla
    except OSError:
        pass


_EXTRA = ("engine", "openai_url", "openai_key", "openai_model", "ollama_url", "ollama_model")
ENGINES = {"anthropic": "Claude (API de Anthropic)", "openai": "Compatible con OpenAI (OpenAI, Gemini, Groq, LM Studio…)", "ollama": "Local con Ollama"}


def clear_settings() -> None:
    try:
        _settings_path().unlink()
    except OSError:
        pass


def api_key() -> tuple[str, str]:
    """(clave, origen): la variable de entorno manda sobre la guardada en la herramienta."""
    if os.environ.get("ANTHROPIC_API_KEY"):
        return os.environ["ANTHROPIC_API_KEY"], "entorno"
    k = load_settings().get("anthropic_key", "")
    return (k, "herramienta") if k else ("", "")


def model_name() -> str:
    return os.environ.get("RS_ANTHROPIC_MODEL") or load_settings().get("model") or "claude-sonnet-5-5"


def openai_cfg() -> dict:
    s = load_settings()
    return {"url": (os.environ.get("RS_OPENAI_URL") or s.get("openai_url") or "").rstrip("/"),
            "key": os.environ.get("RS_OPENAI_KEY") or s.get("openai_key", ""),
            "model": os.environ.get("RS_OPENAI_MODEL") or s.get("openai_model", "")}


def ollama_cfg() -> dict:
    s = load_settings()
    return {"url": (os.environ.get("RS_OLLAMA_URL") or s.get("ollama_url") or "").rstrip("/"),
            "model": os.environ.get("RS_OLLAMA_MODEL") or s.get("ollama_model") or "llama3.1:70b"}


def configured(e: str) -> bool:
    if e == "anthropic":
        return bool(api_key()[0])
    if e == "openai":
        c = openai_cfg()
        return bool(c["url"] and c["model"])
    if e == "ollama":
        return bool(ollama_cfg()["url"])
    return False


def engine() -> str | None:
    forced = os.environ.get("RS_LLM", "").lower()
    if forced == "none":
        return None
    if forced in ENGINES:
        return forced
    pick = load_settings().get("engine", "")
    if pick in ENGINES and configured(pick):
        return pick
    for e in ("anthropic", "openai", "ollama"):
        if configured(e):
            return e
    return None


def complete(system: str, user: str, max_tokens: int = 16000, images: list[dict] | None = None) -> str:   # holgado: un documento completo en casillas es largo y, si se corta, el JSON queda inválido
    e = engine()
    imgs = [i for i in (images or []) if i.get("data")][:3]   # {media_type, data(base64)}
    if e == "anthropic":
        contenido = ([{"type": "image", "source": {"type": "base64", "media_type": i.get("media_type") or "image/jpeg", "data": i["data"]}} for i in imgs]
                     + [{"type": "text", "text": user}]) if imgs else user
        mt = max_tokens
        for _ in range(4):
            r = httpx.post(
                "https://api.anthropic.com/v1/messages",
                headers={"x-api-key": api_key()[0], "anthropic-version": "2023-06-01", "content-type": "application/json"},
                json={"model": model_name(), "max_tokens": mt, "system": system,
                      "messages": [{"role": "user", "content": contenido}]},
                timeout=600)
            if r.status_code == 400 and "max_tokens" in r.text and mt > 2048:   # el modelo elegido admite menos salida: se baja al tope que indique o a la mitad
                import re as _re
                m = _re.search(r"(\d{4,6})\s*(?:output )?tokens", r.text) or _re.search(r"maximum[^0-9]{0,40}(\d{4,6})", r.text)
                nx = int(m.group(1)) if m and int(m.group(1)) < mt else mt // 2
                mt = max(2048, min(nx, mt - 1))
                continue
            break
        if r.status_code >= 400:   # el mensaje real de Anthropic, no solo «400 Bad Request»
            try:
                det = (r.json().get("error") or {}).get("message") or r.text[:300]
            except Exception:
                det = r.text[:300]
            raise RuntimeError(f"Anthropic respondió {r.status_code}: {det} (modelo: {model_name()})")
        j = r.json()
        if j.get("stop_reason") == "max_tokens":
            raise RuntimeError("La respuesta de la IA se cortó por ser muy larga: carga el documento por partes (por ejemplo, un tema a la vez).")
        return "".join(b.get("text", "") for b in j["content"])
    if e == "ollama":
        c = ollama_cfg()
        url = c["url"] or "http://localhost:11434"
        r = httpx.post(f"{url}/api/chat", json={
            "model": c["model"], "stream": False, "format": "json",
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user, **({"images": [i["data"] for i in imgs]} if imgs else {})}],
            "options": {"num_ctx": 32768, "temperature": 0.1}}, timeout=600)
        r.raise_for_status()
        return r.json()["message"]["content"]
    if e == "openai":
        c = openai_cfg()
        r = httpx.post(f"{c['url']}/chat/completions",
                       headers={"Authorization": f"Bearer {c['key']}", "content-type": "application/json"},
                       json={"model": c["model"], "max_tokens": max_tokens,
                             "messages": [{"role": "system", "content": system}, {"role": "user", "content": (
                                 [{"type": "text", "text": user}] + [{"type": "image_url", "image_url": {"url": f"data:{i.get('media_type') or 'image/jpeg'};base64,{i['data']}"}} for i in imgs]) if imgs else user}]},
                       timeout=600)
        r.raise_for_status()
        j = r.json()["choices"][0]
        if j.get("finish_reason") == "length":
            raise RuntimeError("La respuesta de la IA se cortó por ser muy larga: pide menos cosas a la vez.")
        return j["message"]["content"] or ""
    raise RuntimeError("No hay motor de IA configurado")
