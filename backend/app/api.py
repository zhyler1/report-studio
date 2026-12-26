"""API REST de Report Studio.

`router` se monta tal cual dentro de Nexus (app.include_router(router, prefix="/report-studio")).
`app` es la aplicación independiente para desarrollo y pruebas.
"""
from __future__ import annotations

import io
import json
import zipfile
import os
import mimetypes
import base64
import re
import uuid
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, Body, Depends, FastAPI, File, HTTPException, Query, Request, UploadFile
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse, Response
from pydantic import BaseModel

from .render import render
from . import auth, ingest, llm
from .schema import json_schema
from .store import Store
from .validate import load

_store: Store | None = None


def get_store() -> Store:
    global _store
    if _store is None:
        _store = Store()
    return _store


def guard(request: Request, s: Store = Depends(get_store)):
    """Exige sesión en toda la API cuando ya existen usuarios (login, sesión y estado quedan abiertos)."""
    if request.url.path.endswith(("/login", "/logout", "/me")):
        return None
    return auth.current(request, s)


router = APIRouter(prefix="/api", tags=["report-studio"], dependencies=[Depends(guard)])


class Login(BaseModel):
    name: str
    password: str


class NewUser(BaseModel):
    name: str
    password: str
    role: str = "lider"
    sections: list[str] = []


@router.post("/login")
def login(body: Login, s: Store = Depends(get_store)):
    u = s.get_user(body.name.strip())
    if not u or not auth.check_pw(body.password, u["pw"]):
        raise HTTPException(401, "Usuario o contraseña incorrectos")
    r = JSONResponse({"name": u["name"], "role": u["role"], "sections": u["sections"]})
    r.set_cookie("rs_token", auth.make_token(u["name"]), max_age=auth.TTL, httponly=True, samesite="lax")
    return r


@router.post("/logout")
def logout():
    r = JSONResponse({"ok": True})
    r.delete_cookie("rs_token")
    return r


@router.get("/me")
def me(request: Request, s: Store = Depends(get_store)):
    if s.count_users() == 0:
        return {"open": True, "name": "", "role": "admin", "sections": [], "modo": MODO}
    u = s.get_user(auth.read_token(request.cookies.get("rs_token")) or "")
    if not u:
        raise HTTPException(401, "Ingresa con tu usuario")
    return {"open": False, "name": u["name"], "role": u["role"], "sections": u["sections"], "modo": MODO}


@router.get("/users")
def users(user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    return s.list_users()


@router.post("/users", status_code=201)
def add_user(body: NewUser, user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    if body.role not in ("admin", "lider") or len(body.password) < 6 or not body.name.strip():
        raise HTTPException(422, "Nombre, rol (admin o lider) y contraseña de mínimo 6 caracteres")
    if s.count_users() == 0:
        body.role = "admin"  # el primero siempre es administrador
    s.put_user(body.name.strip(), auth.hash_pw(body.password), body.role, body.sections)
    return {"ok": True}


@router.delete("/users/{name}", status_code=204)
def del_user(name: str, user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    if user and user["name"] == name:
        raise HTTPException(422, "No puedes borrarte a ti mismo")
    s.del_user(name)
    return Response(status_code=204)


class TplIn(BaseModel):
    name: str
    section: dict[str, Any]


def _tpl_section(sec: dict) -> dict:
    from .schema import Section
    try:
        m = Section.model_validate({"id": "plantilla", **{k: v for k, v in sec.items() if k not in ("id", "home")}})
    except Exception as e:  # noqa: BLE001
        raise HTTPException(422, {"message": "La plantilla no es válida", "issues": [str(e)[:400]]})
    return m.model_dump(mode="json", exclude_none=True, exclude={"id", "home"})


@router.get("/iconos")
def iconos_lista(q: str = ""):
    """Librería de íconos de dos tonos: con `q` busca por nombre o palabras clave; sin `q` devuelve todo (nombre, categoría, palabras y dibujo)."""
    from . import iconos
    if q.strip():
        return iconos.buscar(q, 60)
    return iconos.catalogo()


@router.get("/templates")
def templates(user=Depends(guard), s: Store = Depends(get_store)):
    from .templates_lib import BUILTIN
    return [{**b, "builtin": True} for b in BUILTIN] + [{**t, "builtin": False} for t in s.list_templates()]


@router.post("/templates", status_code=201)
def add_template(body: TplIn, user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    if not body.name.strip():
        raise HTTPException(422, "Ponle nombre a la plantilla")
    return {"id": s.put_template(body.name.strip(), _tpl_section(body.section))}


@router.delete("/templates/{tid}", status_code=204)
def del_template(tid: int, user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    s.del_template(tid)
    return Response(status_code=204)


class Save(BaseModel):
    data: dict[str, Any]
    note: str = ""


def _valid(data: dict):
    rep, issues = load(data)
    if issues or rep is None:
        raise HTTPException(422, {"message": "El informe tiene errores", "issues": issues})
    return rep


@router.get("/looks")
def looks():
    """Catálogo de estilos de casilla y su CSS (el editor lo usa para dibujar las vistas previas del selector)."""
    from .looks import LOOKS
    css = (Path(__file__).parent / "templates" / "looks.css").read_text(encoding="utf-8")
    return {"css": css, "looks": [{"key": k, "label": n, "group": g, "fam": f} for k, n, g, f in LOOKS]}


@router.get("/schema")
def schema():
    return json_schema()


@router.post("/validate")
def validate(body: dict[str, Any] = Body(...)):
    _, issues = load(body)
    return {"ok": not issues, "issues": issues}


@router.get("/reports")
def list_reports(s: Store = Depends(get_store)):
    if MODO == "personal" and not s.list():   # la herramienta personal siempre arranca con una presentación en blanco
        from .starters import STARTERS
        s.create(_valid(STARTERS[0]["data"]).model_dump(mode="json"), "Versión inicial")
    return s.list()


_MEDIA_ANY = re.compile(r'/media/([A-Za-z0-9_.-]+)')


@router.get("/starters")
def starters():
    from .starters import STARTERS
    return [{"id": x["id"], "name": x["name"], "desc": x["desc"]} for x in STARTERS]


@router.post("/reports/from-starter/{sid}", status_code=201)
def report_from_starter(sid: str, user=Depends(guard), s: Store = Depends(get_store)):
    """Crea un informe nuevo desde un punto de partida en blanco (sin textos de ninguna área)."""
    from .starters import STARTERS
    auth.require_admin(user)
    st = next((x for x in STARTERS if x["id"] == sid), None)
    if not st:
        raise HTTPException(404, "No existe ese punto de partida")
    rep = _valid(st["data"])
    rid = s.create(rep.model_dump(mode="json"), "Versión inicial")
    return s.get(rid)


@router.get("/reports/{rid}/export.rsz")
def export_pack(rid: int, s: Store = Depends(get_store)):
    """Paquete para llevar el informe a otro computador: el JSON y las imágenes/videos que usa."""
    r = _get(s, rid)
    txt = json.dumps(r["data"], ensure_ascii=False, indent=1)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("report.json", txt)
        for n in sorted(set(_MEDIA_ANY.findall(txt))):
            f = MEDIA_DIR / n
            if f.is_file():
                z.write(f, "media/" + n)
    return Response(buf.getvalue(), media_type="application/zip", headers={"Content-Disposition": f'attachment; filename="informe-{rid}.rsz"'})


@router.post("/reports/import", status_code=201)
async def import_pack(file: UploadFile = File(...), user=Depends(guard), s: Store = Depends(get_store)):
    """Acepta un .rsz (paquete) o un .json suelto. Copia los medios y crea el informe como uno nuevo."""
    auth.require_admin(user)
    raw = await file.read()
    if raw[:2] == b"PK":
        try:
            z = zipfile.ZipFile(io.BytesIO(raw))
            data = json.loads(z.read("report.json"))
        except Exception:
            raise HTTPException(400, "El paquete no es válido: falta report.json")
        MEDIA_DIR.mkdir(parents=True, exist_ok=True)
        for n in z.namelist():
            base = Path(n).name
            if n.startswith("media/") and Path(base).suffix.lower() in OK_EXT and re.fullmatch(r"[A-Za-z0-9_.-]+", base) and not (MEDIA_DIR / base).exists():
                (MEDIA_DIR / base).write_bytes(z.read(n))
    else:
        try:
            data = json.loads(raw.decode("utf-8"))
        except Exception:
            raise HTTPException(400, "El archivo no es un JSON ni un paquete .rsz")
    rep = _valid(data)
    rid = s.create(rep.model_dump(mode="json"), "Importado")
    return s.get(rid)


@router.post("/reports", status_code=201)
def create_report(body: Save, user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    rep = _valid(body.data)
    rid = s.create(rep.model_dump(mode="json"), body.note or "Versión inicial")
    return s.get(rid)


def _get(s: Store, rid: int) -> dict:
    r = s.get(rid)
    if not r:
        raise HTTPException(404, "Informe no encontrado")
    return r


@router.get("/reports/{rid}")
def get_report(rid: int, s: Store = Depends(get_store)):
    return _get(s, rid)


@router.put("/reports/{rid}")
def update_report(rid: int, body: Save, user=Depends(guard), s: Store = Depends(get_store)):
    old = _get(s, rid)
    rep = _valid(body.data)
    auth.check_leader_edit(user, old["data"], rep.model_dump(mode="json"))
    s.update(rid, rep.model_dump(mode="json"), body.note)
    return s.get(rid)


class NameBody(BaseModel):
    name: str = ""


@router.patch("/reports/{rid}/name")
def rename_report(rid: int, body: NameBody, user=Depends(guard), s: Store = Depends(get_store)):
    """Cambia el nombre con el que aparece en la barra lateral, sin tocar la portada. Vacío = vuelve a «título · subtítulo»."""
    auth.require_admin(user)
    data = _get(s, rid)["data"]
    name = " ".join(body.name.split())[:120]
    if name:
        data["meta"]["name"] = name
    else:
        data["meta"].pop("name", None)
    s.update(rid, _valid(data).model_dump(mode="json"), "Renombrado")
    return s.get(rid)


@router.delete("/reports/{rid}", status_code=204)
def delete_report(rid: int, user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    _get(s, rid)
    s.delete(rid)
    return Response(status_code=204)


@router.get("/reports/{rid}/versions")
def versions(rid: int, s: Store = Depends(get_store)):
    _get(s, rid)
    return s.versions(rid)


@router.get("/reports/{rid}/versions/{n}")
def version(rid: int, n: int, s: Store = Depends(get_store)):
    d = s.version_data(rid, n)
    if d is None:
        raise HTTPException(404, "Versión no encontrada")
    return d


@router.post("/reports/{rid}/versions/{n}/restore")
def restore(rid: int, n: int, user=Depends(guard), s: Store = Depends(get_store)):
    auth.require_admin(user)
    d = s.version_data(rid, n)
    if d is None:
        raise HTTPException(404, "Versión no encontrada")
    s.update(rid, d, f"Restaurada la versión {n}")
    return s.get(rid)


def _html(s: Store, rid: int, embed: bool = False, portada: Optional[int] = None) -> str:
    rep = _valid(_get(s, rid)["data"])
    if portada is not None:   # al exportar se puede decidir: 1 = con portada animada, 0 = sin ella (abre directo); vacío = como está en el informe
        rep.meta.theme.portada_entrada = bool(portada)
    h = render(rep)
    return embed_media(h) if embed else h


class UrlBody(BaseModel):
    url: str


_MIME_EXT = {"image/png": ".png", "image/jpeg": ".jpg", "image/gif": ".gif", "image/webp": ".webp", "image/svg+xml": ".svg",
             "video/mp4": ".mp4", "video/webm": ".webm", "audio/mpeg": ".mp3", "audio/wav": ".wav", "audio/ogg": ".ogg", "audio/mp4": ".m4a"}


def _public_host(host: str) -> bool:
    import ipaddress, socket
    try:
        infos = socket.getaddrinfo(host, None)
    except OSError:
        return False
    for i in infos:
        ip = ipaddress.ip_address(i[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            return False
    return True


def _optimizar_imagen(data: bytes, ext: str, lado: int = 1920) -> tuple[bytes, str]:
    """Reduce el peso de las fotos al subirlas: lado mayor ≤ 1920 px, JPEG con calidad 80, orientación corregida.
    Si no está Pillow, o no es una foto (gif, svg, video, audio), devuelve el archivo tal cual. Nunca devuelve algo más pesado que el original."""
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        return data, ext
    try:
        from PIL import Image, ImageOps
        im = Image.open(io.BytesIO(data))
        im = ImageOps.exif_transpose(im)
        redim = max(im.size) > lado
        if redim:
            im.thumbnail((lado, lado), Image.LANCZOS)
        alfa = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
        out = io.BytesIO()
        if alfa and ext != ".jpg" and ext != ".jpeg":
            im.save(out, "PNG", optimize=True) if ext == ".png" else im.save(out, "WEBP", quality=80)
            nuevo = ext
        else:
            im.convert("RGB").save(out, "JPEG", quality=80, optimize=True, progressive=True)
            nuevo = ".jpg"
        if len(out.getvalue()) < len(data) or redim:
            return out.getvalue(), nuevo
    except Exception:
        pass
    return data, ext


@router.post("/media/url")
def media_from_url(body: UrlBody):
    """Descarga una imagen/video/audio de internet y la guarda en el servidor, para que el informe no dependa del enlace."""
    import urllib.request, urllib.error
    from urllib.parse import urlparse
    u = body.url.strip()
    pu = urlparse(u)
    if pu.scheme not in ("http", "https") or not pu.hostname:
        raise HTTPException(400, "El enlace debe empezar por http:// o https://")
    if not _public_host(pu.hostname):
        raise HTTPException(400, "Ese enlace apunta a una dirección interna y no se puede descargar")

    class Safe(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            h = urlparse(newurl).hostname
            if not h or not _public_host(h):
                raise urllib.error.URLError("redirección a una dirección interna")
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    op = urllib.request.build_opener(Safe)
    try:
        with op.open(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 ReportStudio"}), timeout=25) as r:
            ct = (r.headers.get_content_type() or "").lower()
            data = r.read(100 * 1024 * 1024 + 1)
    except Exception as e:
        raise HTTPException(502, f"No pude descargar el enlace: {str(e)[:120]}")
    if len(data) > 100 * 1024 * 1024:
        raise HTTPException(413, "El archivo supera 100 MB")
    ext = _MIME_EXT.get(ct) or Path(pu.path).suffix.lower()
    if ext not in OK_EXT:
        raise HTTPException(415, f"El enlace no es una imagen, video o audio permitido ({ct or 'tipo desconocido'})")
    data, ext = _optimizar_imagen(data, ext)
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex[:12]}{ext}"
    (MEDIA_DIR / name).write_bytes(data)
    return {"url": f"/media/{name}", "name": name, "size": len(data)}


_MEDIA_RE = re.compile(r'(?<=["\'(])/media/([A-Za-z0-9_.-]+)(?=["\')])')


def _lighten(f: Path) -> tuple[str, bytes]:
    """Imagen liviana para el HTML exportado: máx. 1280 px de lado y JPEG de buena calidad (PNG solo si tiene transparencia).
    Si no se puede reducir (GIF, SVG, ya es pequeña…), se deja tal cual."""
    mime = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
    raw = f.read_bytes()
    if mime not in ("image/png", "image/jpeg", "image/webp") or len(raw) < 250_000:
        return mime, raw
    try:
        from io import BytesIO
        from PIL import Image, ImageOps
        im = ImageOps.exif_transpose(Image.open(BytesIO(raw)))
        im.thumbnail((1280, 1280))
        out = BytesIO()
        if im.mode in ("RGBA", "LA", "P") and "transparency" in im.info or im.mode in ("RGBA", "LA"):
            im.save(out, "PNG", optimize=True); new = "image/png"
        else:
            im.convert("RGB").save(out, "JPEG", quality=74, optimize=True, progressive=True); new = "image/jpeg"
        return (new, out.getvalue()) if len(out.getvalue()) < len(raw) else (mime, raw)
    except Exception:
        return mime, raw


def embed_media(html: str) -> str:
    """Reemplaza /media/<archivo> por data URI (en atributos, estilos y datos) para que el HTML exportado sea un solo archivo."""
    cache: dict[str, str] = {}

    def sub(m):
        n = m.group(1)
        if n not in cache:
            f = MEDIA_DIR / n
            if not f.is_file():
                cache[n] = m.group(0)
            else:
                mime, raw = _lighten(f)
                cache[n] = f"data:{mime};base64,{base64.b64encode(raw).decode()}"
        return cache[n]
    # La copia de datos que viaja al final del HTML no lleva imágenes incrustadas (duplicaría el peso): ahí quedan como /media/…
    cut = html.find('id="rs-report"')
    if cut < 0:
        return _MEDIA_RE.sub(sub, html)
    return _MEDIA_RE.sub(sub, html[:cut]) + html[cut:]


def externalize_media(html: str, base: str = "imagenes") -> tuple[str, dict[str, bytes]]:
    """Como embed_media, pero las imágenes quedan como archivos aparte: devuelve el HTML apuntando a <base>/<archivo> y {archivo: bytes}."""
    base = (base or "imagenes").strip().rstrip("/")
    files: dict[str, bytes] = {}
    names: dict[str, str] = {}

    def sub(m):
        n = m.group(1)
        if n not in names:
            f = MEDIA_DIR / n
            if not f.is_file():
                names[n] = m.group(0)
            else:
                mime, raw = _lighten(f)
                ext = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}.get(mime) if mime != (mimetypes.guess_type(n)[0] or "") else None
                out = (Path(n).stem + ext) if ext else n
                files[out] = raw
                names[n] = f"{base}/{out}"
        return names[n]
    cut = html.find('id="rs-report"')
    if cut < 0:
        return _MEDIA_RE.sub(sub, html), files
    return _MEDIA_RE.sub(sub, html[:cut]) + html[cut:], files


@router.get("/reports/{rid}/export.zip")
def export_site(rid: int, base: str = "imagenes", portada: Optional[int] = None, s: Store = Depends(get_store)):
    """HTML liviano + carpeta de imágenes. base = carpeta relativa (imagenes) o la dirección web donde se subirán (https://…/imagenes)."""
    import zipfile
    from io import BytesIO
    html, files = externalize_media(_html(s, rid, portada=portada), base)
    buf = BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("index.html", html)
        for n, raw in files.items():
            z.writestr(f"imagenes/{n}", raw)
    return Response(buf.getvalue(), media_type="application/zip", headers={"Content-Disposition": f'attachment; filename="informe-{rid}-web.zip"'})


@router.get("/reports/{rid}/preview", response_class=HTMLResponse)
def preview(rid: int, s: Store = Depends(get_store)):
    return HTMLResponse(_html(s, rid))


@router.post("/slide-doc", response_class=HTMLResponse)
def slide_doc(body: dict[str, Any] = Body(...)):
    """Una sola diapositiva del tema Tricolor como documento suelto (para las miniaturas del panel «Present. TH»)."""
    import html as _h, re as _re
    from .schema import SlidesBlock
    from .slides import render_slides
    try:
        b = SlidesBlock.model_validate({"type": "slides", "tema": "tricolor", "estilo": body.get("estilo") or "papel", "slides": [body.get("slide") or {}]})
    except Exception as e:
        raise HTTPException(422, {"message": str(e)[:300]})
    out = render_slides(b, "x")
    m = _re.search(r'srcdoc="([^"]*)"', out)
    if not m:
        raise HTTPException(422, {"message": "Sin vista previa"})
    doc = _h.unescape(m.group(1))
    quieto = "<style>*{animation:none!important;transition:none!important}.a{opacity:1!important;transform:none!important}.efr2>.nv,.efr2 .ds{display:none!important}html,body{margin:0!important;padding:0!important;background:#fff!important;overflow:hidden}.efr2{width:100vw!important;height:100vh!important;max-width:none!important;padding:0!important;margin:0!important;display:block!important}.efr2 .st{width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;border-radius:0!important;box-shadow:none!important;margin:0!important}</style>"
    return HTMLResponse(doc.replace("</head>", quieto + "</head>", 1) if "</head>" in doc else quieto + doc)


@router.post("/render", response_class=HTMLResponse)
def render_draft(body: dict[str, Any] = Body(...), edit: bool = False):
    """Vista previa de un borrador sin guardarlo. edit=1 marca las casillas para edición directa."""
    rep, _issues = load(body)  # el borrador se dibuja aunque tenga avisos; los avisos se ven en el editor
    if rep is None:
        raise HTTPException(422, {"message": "El informe tiene errores", "issues": _issues})
    return HTMLResponse(render(rep, edit=edit))


@router.get("/reports/{rid}/export.html")
def export_html(rid: int, portada: Optional[int] = None, s: Store = Depends(get_store)):
    return Response(_html(s, rid, embed=True, portada=portada), media_type="text/html; charset=utf-8", headers={"Content-Disposition": f'attachment; filename="informe-{rid}.html"'})


@router.get("/reports/{rid}/export.pptx")
def export_pptx(rid: int, s: Store = Depends(get_store)):
    from .pptx_export import to_pptx
    rep = _valid(_get(s, rid)["data"])
    return Response(to_pptx(rep), media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
                    headers={"Content-Disposition": f'attachment; filename="informe-{rid}.pptx"'})


@router.get("/reports/{rid}/export.pdf")
def export_pdf(rid: int, portada: Optional[int] = None, s: Store = Depends(get_store)):
    html = _html(s, rid, embed=True, portada=portada)
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page()
            pg.set_content(html, wait_until="load")
            pg.emulate_media(media="print")
            pdf = pg.pdf(format="A4", print_background=True, margin={"top": "12mm", "bottom": "12mm", "left": "10mm", "right": "10mm"})
            b.close()
    except Exception as e:  # navegador no instalado u otro fallo
        raise HTTPException(503, f"No se pudo generar el PDF: {type(e).__name__}: {str(e)[:200]}")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="informe-{rid}.pdf"'})


@router.get("/texts")
def fixed_texts():
    """Rótulos fijos de las casillas especiales, con su texto original, para poder cambiarlos."""
    from .render import TEXTS
    return [{"key": k, "default": v[0], "group": v[1]} for k, v in TEXTS.items()]


class AiBody(BaseModel):
    key: str = ""
    model: str = ""
    engine: str = ""          # "" = automático; anthropic | openai | ollama
    openai_url: str = ""
    openai_key: str = ""
    openai_model: str = ""
    ollama_url: str = ""
    ollama_model: str = ""


def _mask(k: str) -> str:
    return (k[:7] + "…" + k[-4:]) if len(k) > 14 else ("…" if k else "")


@router.get("/ai")
def ai_get(user=Depends(guard)):
    """Estado de los motores de IA. Nunca devuelve una clave completa; solo el administrador la ve."""
    auth.require_admin(user)
    k, src = llm.api_key()
    o, ol = llm.openai_cfg(), llm.ollama_cfg()
    return {"engine": llm.engine(), "source": src, "key_hint": _mask(k), "model": llm.model_name(),
            "choice": llm.load_settings().get("engine", ""), "engines": llm.ENGINES,
            "ready": {e: llm.configured(e) for e in llm.ENGINES},
            "openai": {"url": o["url"], "model": o["model"], "key_hint": _mask(o["key"])},
            "ollama": {"url": ol["url"], "model": ol["model"]}}


@router.put("/ai")
def ai_put(body: AiBody, user=Depends(guard)):
    auth.require_admin(user)
    key = body.key.strip()
    if key and not key.startswith("sk-"):
        raise HTTPException(422, "La clave de Claude debería empezar por sk-")
    if body.engine and body.engine not in llm.ENGINES:
        raise HTTPException(422, "Motor desconocido")
    for u in (body.openai_url, body.ollama_url):
        if u.strip() and not u.strip().startswith(("http://", "https://")):
            raise HTTPException(422, "La dirección debe empezar por http:// o https://")
    llm.save_settings(key, body.model, engine=body.engine, openai_url=body.openai_url, openai_key=body.openai_key,
                      openai_model=body.openai_model, ollama_url=body.ollama_url, ollama_model=body.ollama_model)
    return ai_get(user)


@router.delete("/ai", status_code=204)
def ai_del(user=Depends(guard)):
    auth.require_admin(user)
    llm.clear_settings()
    return Response(status_code=204)


@router.post("/ai/test")
def ai_test(user=Depends(guard)):
    """Una llamada mínima para comprobar que el motor elegido funciona."""
    auth.require_admin(user)
    if llm.engine() is None:
        raise HTTPException(422, "No hay un motor de IA configurado")
    try:
        llm.complete("Responde solo con la palabra ok.", "ok", max_tokens=10)
    except Exception as e:
        msg = str(e)
        for sec in (llm.api_key()[0], llm.openai_cfg()["key"]):
            if sec:
                msg = msg.replace(sec, "***")
        raise HTTPException(502, f"No funcionó: {type(e).__name__}: {msg[:200]}")
    return {"ok": True}


class AiEditBody(BaseModel):
    instruction: str
    block: dict
    history: list[dict] = []


@router.post("/ai/edit")
def ai_edit(body: AiEditBody, user=Depends(guard)):
    """Chat de IA: propone el cambio de UNA casilla; no guarda nada, quien edita acepta o descarta."""
    if not body.instruction.strip():
        raise HTTPException(422, "Escribe qué quieres cambiar")
    from . import ai_edit as ae
    try:
        return ae.edit_block(body.instruction, body.block, body.history)
    except Exception as e:
        msg = str(e)
        for sec in (llm.api_key()[0], llm.openai_cfg()["key"]):
            if sec:
                msg = msg.replace(sec, "***")
        raise HTTPException(502, f"La IA no respondió: {type(e).__name__}: {msg[:200]}")


class AiFixBody(BaseModel):
    instruction: str
    report: dict


@router.post("/ai/fix")
def ai_fix(body: AiFixBody, user=Depends(guard)):
    """Corregir informe: propone cambios de texto en varias secciones a la vez; no guarda nada, quien edita elige cuáles aplicar."""
    if not body.instruction.strip():
        raise HTTPException(422, "Escribe qué quieres corregir")
    from . import ai_edit as ae
    try:
        return ae.fix_report(body.instruction, body.report)
    except Exception as e:
        msg = str(e)
        for sec in (llm.api_key()[0], llm.openai_cfg()["key"]):
            if sec:
                msg = msg.replace(sec, "***")
        raise HTTPException(502, f"La IA no respondió: {type(e).__name__}: {msg[:200]}")


class AiComposeBody(BaseModel):
    instruction: str
    report: dict
    material: str = ""
    history: list[dict] = []
    imagenes: list[dict] = []   # [{media_type, data(base64)}], hasta 3; el navegador las reduce antes de enviar


@router.post("/ai/compose")
def ai_compose(body: AiComposeBody, user=Depends(guard)):
    """Diseñar con IA: propone acciones sobre todo el informe (diapositivas, casillas, diseño); no guarda nada, quien edita elige cuáles aplicar."""
    if not body.instruction.strip():
        raise HTTPException(422, "Escribe qué quieres crear o cambiar")
    from . import ai_compose as ac
    imgs = []
    for i in body.imagenes[:3]:
        mt, dt = str(i.get("media_type") or ""), str(i.get("data") or "")
        if mt not in ("image/jpeg", "image/png", "image/webp", "image/gif") or not dt or len(dt) > 7_000_000:
            raise HTTPException(422, "La imagen de referencia debe ser JPG, PNG, WebP o GIF y pesar menos de 5 MB")
        imgs.append({"media_type": mt, "data": dt})
    try:
        return ac.componer(body.instruction, body.report, body.material, body.history, imgs)
    except Exception as e:
        msg = str(e)
        for sec in (llm.api_key()[0], llm.openai_cfg()["key"]):
            if sec:
                msg = msg.replace(sec, "***")
        raise HTTPException(502, f"La IA no respondió: {type(e).__name__}: {msg[:200]}")


class AiApplyBody(BaseModel):
    report: dict
    ops: list[dict]


@router.post("/ai/compose/apply")
def ai_compose_apply(body: AiApplyBody, user=Depends(guard)):
    """Aplica las acciones elegidas sobre el informe y devuelve el resultado (no guarda: el editor lo pone como un solo paso de «Deshacer»)."""
    from . import ai_compose as ac
    rep, ok, fallos = ac.aplicar(body.report, body.ops)
    return {"report": rep, "aplicadas": len(ok), "issues": fallos}


class AiPlanBody(BaseModel):
    text: str
    answers: dict[str, Any] = {}


@router.post("/ai/plan")
def ai_plan(body: AiPlanBody, user=Depends(guard)):
    """Nivel 3: propone el índice del informe; las secciones se generan después, una a una, con /ingest/propose."""
    if not body.text.strip():
        raise HTTPException(422, "Pega el material del informe o sube un documento")
    from . import ai_edit as ae
    try:
        return ae.plan(body.text, body.answers)
    except Exception as e:
        msg = str(e)
        for sec in (llm.api_key()[0], llm.openai_cfg()["key"]):
            if sec:
                msg = msg.replace(sec, "***")
        raise HTTPException(502, f"La IA no respondió: {type(e).__name__}: {msg[:200]}")


class AiProponerBody(BaseModel):
    text: str
    titulo: str = ""
    n: int = 3


@router.post("/ai/proponer")
def ai_proponer(body: AiProponerBody, user=Depends(guard)):
    """Organiza un texto plano en piezas Tricolor y devuelve varias propuestas distintas para compararlas en el editor; no guarda nada."""
    if not body.text.strip():
        raise HTTPException(422, "Pega el texto que quieres organizar")
    from . import ai_edit as ae
    try:
        return ae.proponer(body.text, body.titulo, body.n)
    except Exception as e:
        msg = str(e)
        for sec in (llm.api_key()[0], llm.openai_cfg()["key"]):
            if sec:
                msg = msg.replace(sec, "***")
        raise HTTPException(502, f"La IA no respondió: {type(e).__name__}: {msg[:200]}")


@router.get("/ingest/status")
def ingest_status():
    return {"engine": llm.engine(), "formats": sorted(ingest.EXT)}


@router.post("/ingest/extract")
async def ingest_extract(file: UploadFile = File(...)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ingest.EXT:
        raise HTTPException(415, f"Formato no soportado: {ext or 'sin extensión'}. Usa PDF, Word, PPT, Excel, HTML o texto.")
    data = await file.read()
    if len(data) > 50 * 1024 * 1024:
        raise HTTPException(413, "El archivo supera 50 MB")
    rep = ingest.embedded_report(file.filename or "", data)
    if rep is not None:
        return {"name": file.filename, "report": rep, "text": ""}
    try:
        text = ingest.extract_text(file.filename or "", data)
    except Exception as e:
        raise HTTPException(422, f"No se pudo leer el archivo: {type(e).__name__}: {str(e)[:160]}")
    return {"name": file.filename, "report": None, "text": text}


@router.post("/ingest/propose")
def ingest_propose(body: dict[str, Any] = Body(...)):
    text = str(body.get("text", "")).strip()
    if len(text) < 10:
        raise HTTPException(400, "No hay texto para analizar")
    try:
        return ingest.propose(text, str(body.get("hint", "")), str(body.get("section", "")))
    except Exception as e:
        raise HTTPException(502, f"El motor de IA falló: {type(e).__name__}: {str(e)[:200]}")


MEDIA_DIR = Path(os.environ.get("RS_MEDIA", "data/media"))
# RS_MODO=personal: instancia para presentaciones personales (sin datos de oficina): ofrece «Nueva presentación personal» y siempre tiene una en blanco
MODO = os.environ.get("RS_MODO", "oficina").strip().lower()
OK_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".mp4", ".webm", ".mov", ".mp3", ".wav", ".m4a", ".ogg"}


@router.post("/media")
async def upload(file: UploadFile = File(...)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in OK_EXT:
        raise HTTPException(415, f"Formato no permitido: {ext or 'sin extensión'}")
    data = await file.read()
    if len(data) > 200 * 1024 * 1024:
        raise HTTPException(413, "El archivo supera 200 MB")
    data, ext = _optimizar_imagen(data, ext)
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex[:12]}{ext}"
    (MEDIA_DIR / name).write_bytes(data)
    return {"url": f"/media/{name}", "name": name, "size": len(data)}


@router.get("/qr.svg")
def qr(url: str = Query(..., max_length=500)):
    import qrcode
    import qrcode.image.svg
    img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=10)
    buf = io.BytesIO()
    img.save(buf)
    return Response(buf.getvalue(), media_type="image/svg+xml")


def create_app() -> FastAPI:
    app = FastAPI(title="Report Studio", version="0.2.0")
    app.include_router(router)

    @app.get("/health")
    def health():
        return JSONResponse({"ok": True})

    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    app.mount("/media", StaticFiles(directory=MEDIA_DIR), name="media")
    dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
    if dist.is_dir():  # la interfaz compilada se sirve desde el mismo servidor
        app.mount("/", StaticFiles(directory=dist, html=True), name="ui")
    return app


app = create_app()
