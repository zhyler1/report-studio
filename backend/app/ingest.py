"""Carga de datos desde documentos (PDF, Word, PPT, HTML, texto) y propuesta de casillas."""
from __future__ import annotations

import io
import json
import os
import re
from pathlib import Path

from pydantic import TypeAdapter, ValidationError

from . import llm
from .schema import Block, Chart
from .validate import check_chart

EXT = {".pdf", ".docx", ".pptx", ".txt", ".md", ".csv", ".html", ".htm", ".xlsx", ".xlsm"}


def _tsv(rows) -> str:
    return "\n".join("\t".join((c or "").replace("\n", " ").strip() for c in r) for r in rows if any(c for c in r))


def _ocr_page(data: bytes, idx: int) -> str:
    """OCR local (Tesseract) para páginas sin texto. Sin Tesseract instalado devuelve vacío."""
    if os.environ.get("RS_OCR", "1") == "0":
        return ""
    try:
        import pypdfium2 as pdfium
        import pytesseract
        img = pdfium.PdfDocument(data)[idx].render(scale=4).to_pil()
        try:
            langs = set(pytesseract.get_languages())
            lang = "spa+eng" if {"spa", "eng"} <= langs else "eng"
        except Exception:
            lang = "eng"
        t = pytesseract.image_to_string(img, lang=lang, config="--psm 6")
        return t if len(t.strip()) > 10 else ""
    except Exception:
        return ""


def extract_text(name: str, data: bytes) -> str:
    ext = Path(name).suffix.lower()
    if ext == ".pdf":
        import pdfplumber
        out = []
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            for i, pg in enumerate(pdf.pages, 1):
                out.append(f"--- Página {i} ---")
                txt = pg.extract_text() or ""
                tabs = pg.extract_tables() or []
                if len(txt.strip()) < 30 and not tabs and pg.images:
                    txt = _ocr_page(data, i - 1)  # página que es solo imagen
                out.append(txt)
                for t in tabs:
                    out.append("[TABLA]\n" + _tsv(t) + "\n[/TABLA]")
        return "\n".join(out)
    if ext == ".docx":
        import docx
        d = docx.Document(io.BytesIO(data))
        out = [("## " + p.text.strip()) if re.match(r"(?i)^(heading|t[ií]tulo)\s*[12]\b", p.style.name or "") else p.text for p in d.paragraphs if p.text.strip()]
        for t in d.tables:
            out.append("[TABLA]\n" + _tsv([[c.text for c in r.cells] for r in t.rows]) + "\n[/TABLA]")
        return "\n".join(out)
    if ext == ".pptx":
        from pptx import Presentation
        out = []
        for i, s in enumerate(Presentation(io.BytesIO(data)).slides, 1):
            out.append(f"--- Diapositiva {i} ---")
            for sh in s.shapes:
                if sh.has_text_frame and sh.text_frame.text.strip():
                    out.append(sh.text_frame.text)
                if getattr(sh, "has_table", False) and sh.has_table:
                    out.append("[TABLA]\n" + _tsv([[c.text for c in r.cells] for r in sh.table.rows]) + "\n[/TABLA]")
        return "\n".join(out)
    if ext in (".xlsx", ".xlsm"):
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True)
        out = []
        for ws in wb:
            if ws.sheet_state != "visible":  # hojas ocultas (catálogos, bases auxiliares) no entran al informe
                continue
            rows = [["" if c is None else str(c) for c in r] for r in ws.iter_rows(values_only=True)]
            rows = [r for r in rows if any(c.strip() for c in r)][:600]
            if not rows:
                continue
            ncol = max(i for r in rows for i, c in enumerate(r) if c.strip()) + 1
            usadas = [i for i in range(ncol) if any(i < len(r) and r[i].strip() for r in rows)]  # sin columnas vacías
            rows = [[r[i] if i < len(r) else "" for i in usadas] for r in rows]
            out.append(f"--- Hoja {ws.title} ---\n[TABLA]\n" + _tsv(rows) + "\n[/TABLA]")
        return "\n".join(out)
    txt = data.decode("utf-8", errors="replace") if ext != ".csv" else data.decode("utf-8", errors="replace")
    if ext in (".html", ".htm"):
        from bs4 import BeautifulSoup
        s = BeautifulSoup(txt, "lxml")
        for x in s(["script", "style", "noscript"]):
            x.decompose()
        return re.sub(r"\n{3,}", "\n\n", s.get_text("\n"))
    return txt


def embedded_report(name: str, data: bytes) -> dict | None:
    """Si el HTML fue exportado por Report Studio, trae el informe completo incrustado."""
    if Path(name).suffix.lower() not in (".html", ".htm"):
        return None
    m = re.search(rb'<script type="application/json" id="rs-report">(.*?)</script>', data, re.S)
    if not m:  # informe HTML escrito a mano (la plantilla original): se reconstruye desde su estructura y sus datos
        from .legacy import from_html
        html = data.decode("utf-8", "ignore")
        w = re.search(r"var TPL='([A-Za-z0-9+/=]{200,})'", html)  # el "Administrador" trae la plantilla en base64
        if w:
            import base64
            html = base64.b64decode(w.group(1)).decode("utf-8", "ignore")
        return from_html(html)
    try:
        return json.loads(m.group(1).decode("utf-8").replace("<\\/", "</"))
    except ValueError:
        return None


# ───────────── lectura básica (sin IA) ─────────────
# Encabezados de la guía de la reunión → estilo de lista
GUIA = [
    (r"(?:seguimiento\s+(?:a\s+)?(?:las?\s+)?)?(?:alertas?\s+(?:nuevas?|emergentes?)|riesgos?|alertas?)", "warn", "Alertas y riesgos"),
    (r"requerimientos?|decisiones|apoyo requerido|necesidades", "warn", "Requerimientos y decisiones"),
    (r"compromisos?|pr[oó]ximos?|pendientes? prioritarios?", "checks", "Compromisos próximos"),
    (r"logros?|resultados?|avances?|estado general|acciones? de gesti[oó]n|procesos generales", "checks", "Estado general y logros"),
]


def _guide_blocks(plain: str) -> list[dict]:
    """Parte el texto por encabezados de la guía (líneas cortas, en mayúsculas o que coinciden con la guía)."""
    cur, sections = None, []
    for raw in plain.split("\n"):
        l = raw.strip()
        if not l or l.startswith("---"):
            continue
        head = None
        if len(l) <= 60 and (l.isupper() or re.match(r"^\d+[.)]?\s+\S", l) is None):
            for rx, st, name in GUIA:
                if (re.match(rf"(?i)\W*({rx})\b", l) if l.isupper() else re.fullmatch(rf"(?i)\W*({rx})(\s+[\wáéíóúñ]+){{0,3}}\W*", l)):
                    head = (name, st, l)
                    break
        if head:
            cur = {"title": head[2].title() if head[2].isupper() else head[2], "style": head[1], "items": []}
            sections.append(cur)
        elif cur is not None and len(l) > 25 and not re.match(r"^\s*[^:\d]{4,80}?\s*[:\-–]\s*(\$?\s*[\d.,]+\s*%?)\s*$", l):   # las líneas «Nombre: valor» ya van a las cifras destacadas
            cur["items"].append(re.sub(r"^\s*[-•*▪●·]\s*|^\s*\d+[.)]\s+", "", l))
    return [{"type": "card_list", "title": c["title"], "style": c["style"], "items": c["items"][:30]} for c in sections if len(c["items"]) >= 1]


def _noisy(rows: list[list[str]]) -> bool:
    """Tablas casi vacías o de una sola celda con todo el texto: son diseño de la diapositiva, no datos."""
    cells = [c for r in rows for c in r]
    return not cells or sum(1 for c in cells if c.strip()) / len(cells) < 0.45


_IMG = re.compile(r"^\s*\[IMAGEN:\s*([^\]|]+?)\s*(?:\|\s*([^\]]*?))?\s*\]\s*$", re.M)


def image_blocks(text: str) -> list[dict]:
    """Líneas «[IMAGEN: archivo.jpg | pie opcional]» → espacio reservado para la imagen (el archivo se sube después)."""
    out = []
    for m in _IMG.finditer(text):
        name, cap = m.group(1).strip(), (m.group(2) or "").strip()
        out.append({"type": "media", "media": {"kind": "image", "slot": name, "src": "", "alt": f"[IMAGEN: {name}] {cap}".strip(), "caption": cap, "zoom": True, "height": 170}})
    return out


def basic_blocks(text: str) -> list[dict]:
    blocks: list[dict] = []
    for m in re.finditer(r"\[TABLA\]\n(.*?)\n\[/TABLA\]", text, re.S):
        rows = [r.split("\t") for r in m.group(1).split("\n") if r.strip()]
        if len(rows) < 2 or max(len(r) for r in rows) < 2 or _noisy(rows):
            continue
        w = max(len(r) for r in rows)
        cols = [{"key": f"c{i}", "label": (rows[0][i] if i < len(rows[0]) and rows[0][i] else f"Columna {i + 1}"), "format": "text"} for i in range(w)]
        body = [{f"c{i}": (r[i] if i < len(r) else "") for i in range(w)} for r in rows[1:]]
        blocks.append({"type": "table", "title": "Tabla importada", "columns": cols, "rows": body})
    plain = re.sub(r"\[TABLA\].*?\[/TABLA\]", "", text, flags=re.S)
    bullets = [re.sub(r"^\s*[-•*▪●·]\s*|^\s*\d+[.)]\s+", "", l).strip() for l in plain.split("\n") if re.match(r"^\s*([-•*▪●·]|\d+[.)])\s+\S", l)]
    stats = []
    for l in plain.split("\n"):
        m = re.match(r"^\s*([^:\d]{4,80}?)\s*[:\-–]\s*(\$?\s*[\d.,]+\s*%?)\s*$", l)
        if m:
            stats.append({"label": m.group(1).strip(), "value": m.group(2).strip()})
    if stats:
        blocks.insert(0, {"type": "stat_grid", "items": stats[:8]})
    guide = _guide_blocks(plain)
    if len(guide) >= 2:
        blocks.extend(guide)
    elif bullets:
        blocks.append({"type": "card_list", "title": "Puntos del documento", "style": "plain", "items": bullets[:40]})
    if not blocks:
        paras = [p.strip() for p in re.split(r"\n\s*\n", plain) if len(p.strip()) > 20]
        if paras:
            blocks.append({"type": "note_list", "header": "TEXTO IMPORTADO", "items": paras[:20]})
    blocks.extend(image_blocks(text))
    return blocks


# ───────────── propuesta con IA ─────────────
SYSTEM = """Eres un asistente que convierte documentos de una oficina de Talento Humano (Presidencia de Colombia) en casillas para un informe interactivo.
Responde SOLO con un objeto JSON {"blocks":[...]} sin texto adicional. Reglas:
- NO RESUMAS NI CORTES CONCEPTOS. Tu trabajo es ordenar el documento en casillas y dejarlo bien escrito y bien analizado, no condensarlo. Todo concepto, dato, cifra, periodo, norma, código, responsable, fecha, causa, riesgo, decisión o requerimiento del documento debe quedar en alguna casilla. Si una lista trae 15 puntos, la casilla trae los 15. Solo quita lo puramente repetido.
- CORRIGE LA REDACCIÓN: reescribe con claridad y tono institucional, corrige ortografía, puntuación y frases enredadas o telegráficas, y completa las ideas a medias con lo que el propio documento dice. Mejorar la redacción es bienvenido; acortar el contenido, no.
- DA PROFUNDIDAD AL ANÁLISIS usando solo lo que el documento sustenta: en cada punto importante deja claro qué pasa (situación y cifras), por qué (causa o contexto), qué implica (impacto sobre el servicio, el presupuesto, los plazos o el riesgo), qué se ha hecho y qué falta o qué se necesita decidir. Une cifras relacionadas (por ejemplo, lo asignado frente a lo solicitado y la diferencia) en una explicación, no las dejes sueltas. Si el documento no trae la causa o el impacto, no la inventes: anótalo en «dudas».
- Una parte larga no se acorta: se reparte en varias casillas (por tema o subtítulo) para que quepa. Prefiere más casillas y más detalle a menos casillas y más superficiales.
- Usa únicamente datos que estén en el documento. No inventes cifras, fechas ni nombres. Copia las cifras tal cual.
- Escribe en español, con el tono institucional del documento.
- Elige el tipo de casilla que mejor represente cada parte (hasta 40 casillas; usa las que hagan falta para no perder contenido):
  {"type":"stat_grid","title":null,"items":[{"value":"159","label":"descripción de la cifra","prefix":"","suffix":""}]}  (cifras destacadas, hasta 8 por casilla; si hay más, otra casilla)
  {"type":"card_list","title":"...","style":"plain|checks|warn","items":["texto con **negrita** opcional"]}  (listas; warn para riesgos)
  {"type":"note_list","header":"OBSERVACIONES","items":["..."]}
  {"type":"row_list","header":"...","items":[{"n":1,"title":"...","text":"...","evidence":"..."}]}  (acciones con evidencia)
  {"type":"table","title":"...","columns":[{"key":"a","label":"...","format":"text|money|number|pct|pill"}],"rows":[{"a":"..."}]}
  {"type":"chart","title":"...","kind":"bar|hbar|line|pie|donut|stacked|area|kpi","labels":["..."],"series":[{"name":"...","values":[1,2]}],"unit":""}
    (solo si el documento trae series numéricas comparables; cada serie con tantos valores como etiquetas)
- Las tablas del documento aparecen entre [TABLA] y [/TABLA] con columnas separadas por tabulador.
- Si algo no encaja en ningún tipo, ponlo como note_list o card_list con su texto completo antes que dejarlo fuera. Nunca inventes.
- Si el documento trata varios temas o actividades distintos (cada uno con su título), agrega a cada casilla el campo "tema" con un nombre corto del tema (máximo 4 palabras, el mismo texto para todas las casillas de ese tema). Con un solo tema no uses "tema".
- Las líneas «[IMAGEN: archivo.jpg | descripción]» son espacios para imágenes que se suben después: crea por cada una {"type":"media","media":{"kind":"image","slot":"archivo.jpg","src":"","alt":"[IMAGEN: archivo.jpg] descripción","caption":"descripción","zoom":true,"height":170}} y colócala justo después de la casilla del texto al que acompaña. Nunca inventes una URL en src.

Casillas especiales (úsalas cuando el documento traiga ese contenido; son mejores que una lista genérica):
  {"type":"plants","plants":[{"label":"Planta Permanente","provistos":586,"vacantes":283}],"procesos":121,"procesos_label":"Procesos de vinculación","posesiones":60,"posesiones_label":"Posesiones realizadas del 14 de octubre al 11 de noviembre","logro":"texto del logro"}
    (estado de la planta: provistos y vacantes por tipo de planta; procesos y posesiones del periodo)
  {"type":"table","title":"Alertas y riesgos","columns":[{"key":"codigo","label":"Código","format":"text"},{"key":"estado","label":"Estado","format":"pill"},{"key":"avance","label":"Avance","format":"pct_bar"},{"key":"cierre","label":"Fecha de cierre","format":"text"}],"rows":[{"codigo":"NCR-1359","estado":"Vencida","avance":80,"cierre":"20/11/2026"}]}
    (seguimiento de alertas: avance es un número de 0 a 100; usa format pct_bar para avances y pill para estados)
  {"type":"workflow","heading":"Planta transitoria","modal_title":"...","subtitle":"Seguimiento de actividades","teaser":"...","button_label":"Ver detalle ↗","steps":[{"n":1,"title":"paso","owner":"responsable","status":"ejecutado|proceso|espera","times":"","hours":"4","other":""}]}
    (flujo de pasos con responsable y estado; status solo puede ser ejecutado, proceso o espera)
  {"type":"callout","heading":"Logro destacado:","text":"..."}  (un logro o resultado central)

Agrega también "inicio": la tarjeta-resumen del grupo para la página de Inicio, con las 2 o 3 cifras más representativas del documento (copiadas tal cual): {"stats":[{"value":64,"label":"actos administrativos en los últimos 15 días","prefix":"","suffix":""}],"tag":""}. value es número o texto corto (por ejemplo "$ 59.808.760"); "tag" es opcional (una frase corta de estado) y puede ir vacío. Si el documento no trae cifras, "inicio":null.

Además del JSON de casillas agrega "dudas": lista de textos cortos con lo que dejaste vacío, lo que no estaba claro o lo que el documento no trae (por ejemplo «No hay fecha de cierre para X»). Si no hay dudas, [].
La respuesta es {"blocks":[...],"dudas":[...],"inicio":{...}}."""

# Instrucciones propias de cada grupo (de la guía de la reunión de seguimiento). Se agregan al prompt según la sección donde se carga.
GRUPOS: dict[str, str] = {
    "personal": "Grupo de Gestión de Personal. Busca: estado de la planta actual (provistos y vacantes por tipo, procesos en trámite), posesiones e ingresos del periodo, riesgos de plantas temporales o necesidades de personal, alertas de OPS, y avance de las alertas vencidas en SIGEPRE (código, estado, avance, fecha de cierre).",
    "nomina": "Grupo de Nómina. Busca: procesos generales (prestaciones, proyecciones, cierres), radiografía de las coordinaciones, avance de la no conformidad NCR1318, estado de la cartera de recobro de incapacidades y estado de OPS con alerta.",
    "historias": "Grupo de Historias Laborales. Busca: avance frente a la NCR1312, volumen de historias pendientes, solicitudes recibidas y tiempos de respuesta, riesgos documentales con su plan de contingencia, y estado de OPS - contratos.",
    "bienestar": "Grupo de Bienestar y Desarrollo. Busca: avances de Presidencia te escucha (socialización con sindicatos PIC y PDB), estado de las actividades pendientes y cronograma de cierre de diciembre, y riesgos por vencimientos o ejecución de actividades programadas.",
    "sst": "Grupo de Seguridad y Salud en el Trabajo. Busca: estado del SG-SST, cumplimiento del plan anual de trabajo, resultados de inspecciones y acciones correctivas, seguimiento de ARL (casos críticos) y estado de contratos.",
}
GUIA_GENERAL = ("Esta guía solo orienta qué buscar y cómo titular las casillas; NO es un límite ni pide resumir: incluye también todo lo demás que traiga el documento, completo. "
                "El informe de seguimiento debe permitir responder: qué alertas tenía el área, qué se ha hecho para gestionarlas, qué resultados concretos se obtuvieron "
                "y qué apoyo o decisión requiere la dependencia para cerrar los riesgos. Estructura esperada: estado general, seguimiento a alertas y riesgos "
                "(situación, acciones, avance %, fecha de cierre, riesgo alto/medio/bajo), alertas nuevas, requerimientos y decisiones, y compromisos de 15 a 30 días "
                "(actividad, responsable, fecha, resultado esperado).")


def _json_from(s: str) -> dict:
    s = s.strip()
    s = re.sub(r"^```(?:json)?|```$", "", s, flags=re.M).strip()
    i, j = s.find("{"), s.rfind("}")
    return json.loads(s[i:j + 1])


def _inicio(raw, blocks: list[dict]) -> dict | None:
    """Tarjeta de Inicio del grupo: la que propone la IA o, sin IA, las primeras cifras de la primera casilla de cifras."""
    stats: list[dict] = []
    tag = ""
    if isinstance(raw, dict):
        tag = str(raw.get("tag") or "").strip()[:80]
        for x in (raw.get("stats") or [])[:4]:
            if isinstance(x, dict) and isinstance(x.get("value"), (str, int, float)) and not isinstance(x.get("value"), bool) and str(x.get("label") or "").strip():
                stats.append({"value": x["value"], "label": str(x["label"]).strip()[:120], "prefix": str(x.get("prefix") or ""), "suffix": str(x.get("suffix") or "")})
    if not stats:
        sg = next((b for b in blocks if b.get("type") == "stat_grid"), None)
        for x in ((sg or {}).get("items") or [])[:3]:
            stats.append({"value": x.get("value"), "label": x.get("label", ""), "prefix": x.get("prefix", ""), "suffix": x.get("suffix", "")})
    return {"stats": stats, "tag": tag} if stats else None


def propose(text: str, hint: str = "", section: str = "") -> dict:
    eng = llm.engine()
    if not eng:
        ok = _validate(basic_blocks(text))[0]
        return {"engine": None, "blocks": ok, "inicio": _inicio(None, ok), "issues": ["Sin motor de IA configurado: lectura básica (tablas, listas y cifras sueltas)."]}
    system = SYSTEM + "\n\nGuía de la reunión: " + GUIA_GENERAL + (("\n" + GRUPOS[section]) if section in GRUPOS else "")
    user = (f"Contexto adicional: {hint}\n\n" if hint else "") + "DOCUMENTO:\n" + text[:150000]
    raw = llm.complete(system, user)
    try:
        data = _json_from(raw)
        items = data.get("blocks", [])
    except ValueError:
        return {"engine": eng, "blocks": [], "issues": ["La IA no devolvió un JSON válido; intenta de nuevo o usa texto más corto."]}
    blocks, issues = _validate(items)
    dudas = [f"Revisar: {d}" for d in (data.get("dudas") or []) if isinstance(d, str) and d.strip()][:15]
    return {"engine": eng, "blocks": blocks, "inicio": _inicio(data.get("inicio"), blocks), "issues": dudas + issues}


_TA = TypeAdapter(Block)


def _validate(items: list[dict]) -> tuple[list[dict], list[str]]:
    ok, issues = [], []
    for i, b in enumerate(items, 1):
        tema = ""
        if isinstance(b, dict) and "tema" in b and b.get("type") != "slides":   # la IA marca el tema de cada casilla; no es parte del esquema
            b = dict(b); tema = str(b.pop("tema") or "").strip()[:60]
        try:
            m = _TA.validate_python(b)
            if isinstance(m, Chart):
                p = check_chart(m)
                if p:
                    issues.append(f"Casilla {i} (gráfico) descartada: {p[0]}")
                    continue
            d = m.model_dump(mode="json")
            if tema:
                d["_tema"] = tema
            ok.append(d)
        except ValidationError as e:
            issues.append(f"Casilla {i} descartada: {e.errors()[0]['msg']}")
    return ok, issues
