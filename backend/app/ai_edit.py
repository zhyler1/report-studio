"""Chat de IA del editor: recibe UNA casilla y una instrucción, devuelve la casilla ya cambiada (validada) para que el usuario la acepte o la descarte."""
from __future__ import annotations

import json
import re

from . import ingest, llm

from .voz import VOZ

SISTEMA = """Eres el asistente de edición de Report Studio, una herramienta para armar informes interactivos de una entidad pública colombiana. Escribes en español.
Recibes UNA casilla en JSON y una instrucción del usuario. Devuelves la casilla ya cambiada.

Reglas:
- Responde SOLO con un JSON: {"bloque": {...la casilla completa y cambiada...}, "resumen": "una frase corta con lo que cambiaste"}.
- Conserva el mismo "type" y todos los campos que no tengas que cambiar. No quites contenido que el usuario no pidió quitar.
- No inventes cifras, nombres, fechas ni datos. Si la instrucción pide un dato que no tienes, deja el campo como estaba y dilo en el resumen.
- Usa solo los campos del esquema. Colores en hex de 6 dígitos (#RRGGBB).
- Para dar formato a una parte de un texto usa marcas dentro del propio texto: {{#C62828|texto en rojo}} o {{c:#hex;bg:#hex;s:130;b;i;u;x|texto}} (c color, bg resalte, s tamaño en %, b negrilla, i cursiva, u subrayado, x tachado).
- El estilo de toda la casilla se cambia con sus campos (bg, fg, escala, text_align, font, span, etc.), no con marcas.
- Si el pedido no se puede hacer con este tipo de casilla, devuelve el bloque sin cambios y explica en el resumen por qué."""


def _simple(p):
    if isinstance(p, dict):
        return {k: _simple(v) for k, v in p.items() if k not in ("title", "default") or k == "default" and not isinstance(v, (list, dict))}
    if isinstance(p, list):
        return [_simple(x) for x in p]
    return p


def compact_schema(model: type, limite: int = 14000) -> str:
    """Esquema de la casilla sin las definiciones que repiten todo el catálogo de casillas (pesan decenas de miles de tokens)."""
    sc = model.model_json_schema()
    defs = sc.pop("$defs", {})
    if "properties" not in sc and isinstance(sc.get("$ref"), str):   # casillas recursivas: el esquema trae solo la referencia
        sc = defs.get(sc["$ref"].rsplit("/", 1)[-1], sc)
    sc = _simple(sc)
    out = {"properties": sc.get("properties", {})}
    usadas: dict[str, object] = {}
    def visita(x):
        if isinstance(x, dict):
            r = x.get("$ref")
            if isinstance(r, str):
                n = r.rsplit("/", 1)[-1]
                d = defs.get(n)
                if n not in usadas and d and "type" not in (d.get("properties") or {}):   # las casillas hijas (con «type») no se repiten
                    usadas[n] = None
                    usadas[n] = _simple(d)
                    visita(usadas[n])
            for v in x.values():
                visita(v)
        elif isinstance(x, list):
            for v in x:
                visita(v)
    visita(out)
    if usadas:
        out["definiciones"] = usadas
    s = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    return s if len(s) <= limite else s[:limite] + "…(esquema recortado)"


def edit_block(instruction: str, block: dict, history: list[dict] | None = None) -> dict:
    eng = llm.engine()
    if not eng:
        return {"engine": None, "block": None, "resumen": "", "issues": ["No hay un motor de IA configurado: en Publicar → Motor de IA elige uno."]}
    ok, iss = ingest._validate([block])
    if not ok:
        return {"engine": eng, "block": None, "resumen": "", "issues": ["Esta casilla tiene un problema y la IA no puede leerla bien: " + "; ".join(iss)]}
    cls = type(ingest._TA.validate_python(block))
    previo = ""
    for h in (history or [])[-6:]:
        t = str(h.get("text") or "")[:400]
        if t:
            previo += ("Usuario: " if h.get("role") == "user" else "Asistente: ") + t + "\n"
    extra = ""
    if block.get("type") == "slides":   # las diapositivas hijas no se repiten en el esquema de la casilla: se agrega el de cada tipo que usa
        vistos: list[str] = []
        for sl in block.get("slides") or []:
            t = sl.get("type") if isinstance(sl, dict) else None
            if t and t not in vistos and len(vistos) < 4:
                vistos.append(t)
                try:
                    from pydantic import TypeAdapter
                    from .schema import Slide
                    extra += f"\nEsquema de las diapositivas de tipo «{t}»:\n{compact_schema(type(TypeAdapter(Slide).validate_python(sl)), 6000)}\n"
                except Exception:
                    pass
        if block.get("solo"):
            extra += "\nEsta casilla es UNA pieza suelta dentro de una página (solo=true, una sola diapositiva): cambia el contenido dentro de «slides[0]»; no agregues diapositivas. En un tipo «diseno», las «zonas» se llenan en orden según la «disposicion» y cada zona elige su «tipo» (texto, cifra, lista, tarjeta, cita, imagen, barras, pasos, grafico, semaforo).\n"
    user = (f"Esquema de esta casilla (JSON Schema resumido):\n{compact_schema(cls)}\n{extra}\n"
            + (f"Conversación reciente:\n{previo}\n" if previo else "")
            + f"CASILLA ACTUAL:\n{json.dumps(block, ensure_ascii=False)}\n\nINSTRUCCIÓN: {instruction.strip()[:2000]}")
    raw = llm.complete(SISTEMA + "\n\n" + VOZ, user, max_tokens=8000)
    try:
        data = ingest._json_from(raw)
    except ValueError:
        return {"engine": eng, "block": None, "resumen": "", "issues": ["La IA no devolvió un JSON válido; intenta de nuevo con otras palabras."]}
    nuevo = data.get("bloque") if isinstance(data, dict) else None
    if not isinstance(nuevo, dict):
        return {"engine": eng, "block": None, "resumen": "", "issues": ["La IA no devolvió la casilla; intenta de nuevo."]}
    nuevo = {**nuevo, "type": block.get("type")}
    for k in ("id", "locked"):   # lo que identifica o protege la casilla no lo cambia la IA
        if k in block:
            nuevo[k] = block[k]
        else:
            nuevo.pop(k, None)
    ok2, iss2 = ingest._validate([nuevo])
    if not ok2:
        return {"engine": eng, "block": None, "resumen": "", "issues": ["La propuesta de la IA no es válida y se descartó: " + "; ".join(iss2)]}
    res = re.sub(r"\s+", " ", str(data.get("resumen") or "")).strip()[:300]
    return {"engine": eng, "block": ok2[0], "resumen": res or "Cambio propuesto", "issues": []}


SISTEMA_PLAN = """Eres el asistente de Report Studio. Con el material y las respuestas del usuario, propones el ÍNDICE de un informe interactivo de seguimiento para una entidad pública colombiana. Escribes en español.
Responde SOLO con JSON: {"secciones":[{"label":"nombre corto para la pestaña (máx. 3 palabras)","title":"título de la sección","purpose":"qué debe contener, en una frase, usando solo lo que trae el material"}],"dudas":["lo que falta en el material para completar el informe"]}.
Reglas: entre 3 y 8 secciones, ordenadas como se leerían en una reunión. No inventes datos ni secciones sobre algo que el material no trae; si falta algo importante, anótalo en "dudas"."""


def plan(text: str, answers: dict) -> dict:
    eng = llm.engine()
    if not eng:
        return {"engine": None, "sections": [], "issues": ["No hay un motor de IA configurado: en Publicar → Motor de IA elige uno."]}
    resp = "\n".join(f"- {k}: {str(v).strip()[:600]}" for k, v in answers.items() if str(v).strip())
    user = (f"Respuestas del usuario:\n{resp or '(sin respuestas)'}\n\n" if resp else "") + "MATERIAL:\n" + text[:120000]
    try:
        data = ingest._json_from(llm.complete(SISTEMA_PLAN, user, max_tokens=4000))
    except ValueError:
        return {"engine": eng, "sections": [], "issues": ["La IA no devolvió un índice válido; intenta de nuevo."]}
    out = []
    for x in (data.get("secciones") or [])[:10]:
        if isinstance(x, dict) and str(x.get("title") or x.get("label") or "").strip():
            t = str(x.get("title") or x.get("label")).strip()[:120]
            out.append({"label": (str(x.get("label") or t).strip()[:30]), "title": t, "purpose": str(x.get("purpose") or "").strip()[:300]})
    dudas = [f"Revisar: {d}" for d in (data.get("dudas") or []) if isinstance(d, str) and d.strip()][:10]
    return {"engine": eng, "sections": out, "issues": dudas if out else ["La IA no propuso secciones; intenta con más material."]}


# ── Corregir informe: varios cambios de texto en varias secciones, de una vez ──
SISTEMA_FIX = """Eres el asistente de edición de Report Studio (informes de una entidad pública colombiana). Escribes en español.
Recibes TODOS los textos del informe, uno por línea con su ruta («ruta<TAB>texto»), y las correcciones que pide el usuario. Devuelves solo los textos que hay que cambiar.

Responde SOLO con JSON: {"cambios":[{"path":"ruta exacta de la lista","nuevo":"texto completo ya corregido","motivo":"qué cambiaste, en pocas palabras"}],"resumen":"una frase","no_encontrado":["lo que el usuario pidió y no hallaste en el informe"]}.
Reglas:
- Cambia únicamente lo que el usuario pidió. No reescribas ni «mejores» otros textos.
- Si un dato aparece en varios lugares (por ejemplo el nombre o la fecha del evento) y la corrección aplica a todos, incluye un cambio por cada ruta.
- «nuevo» es el texto completo de esa ruta, no solo la parte corregida. Conserva las marcas de formato {{...|texto}} y los ** que ya tenga.
- No inventes cifras, nombres ni fechas: usa solo lo que dice el usuario. Si falta un dato, ponlo en «no_encontrado».
- Usa solo rutas de la lista, escritas igual."""

_SKIP_KEYS = {"type", "id", "src", "url", "slot", "poster", "bg", "fg", "color", "font", "span", "icon", "background", "fondo", "image", "intro_foto",
              "tag_tone", "style", "estilo", "schema_version", "bind", "tint", "tints", "align", "text_align", "variant", "anim", "animation", "tone", "theme"}
_NO_TEXT = re.compile(r"^(#[0-9a-fA-F]{3,8}|https?://\S+|data:\S+|@\S+|[\d\s.,:%$/\-+]*)$")


def report_texts(rep: dict, limite: int = 90000) -> dict[str, object]:
    """Textos editables del informe: ruta → valor. Se omiten los bloques bloqueados, los colores, enlaces, ids e imágenes."""
    out: dict[str, object] = {}
    def go(o, p: str):
        if sum(len(str(v)) + len(k) for k, v in out.items()) > limite:
            return
        if isinstance(o, list):
            for i, x in enumerate(o):
                go(x, f"{p}.{i}" if p else str(i))
        elif isinstance(o, dict):
            if o.get("locked") is True:
                return
            for k, v in o.items():
                if k in _SKIP_KEYS:
                    continue
                q = f"{p}.{k}" if p else k
                if isinstance(v, str):
                    if v.strip() and not _NO_TEXT.match(v.strip()) and len(v) <= 3000:
                        out[q] = v
                elif isinstance(v, (int, float)) and not isinstance(v, bool) and k == "value":
                    out[q] = v
                else:
                    go(v, q)
    go(rep, "")
    return out


def _lugar(rep: dict, path: str) -> str:
    ps = path.split(".")
    try:
        if ps[0] == "meta":
            return "Datos generales del informe"
        s = rep["sections"][int(ps[1])]
        nombre = s.get("label") or s.get("title") or f"Sección {int(ps[1]) + 1}"
        if len(ps) > 3 and ps[2] == "blocks":
            b = s["blocks"][int(ps[3])]
            return f"{nombre} › {b.get('title') or b.get('heading') or b.get('type')}"
        if len(ps) > 2 and ps[2] == "home":
            return f"{nombre} › Tarjeta de Inicio"
        return nombre
    except Exception:
        return ""


def _setp(o, path: str, v):
    ps = path.split(".")
    for k in ps[:-1]:
        o = o[int(k)] if isinstance(o, list) else o[k]
    if isinstance(o, list):
        o[int(ps[-1])] = v
    else:
        o[ps[-1]] = v


def fix_report(instruction: str, report: dict) -> dict:
    import copy
    from .schema import Report
    eng = llm.engine()
    if not eng:
        return {"engine": None, "cambios": [], "resumen": "", "issues": ["No hay un motor de IA configurado: en Publicar → Motor de IA elige uno."]}
    textos = report_texts(report)
    if not textos:
        return {"engine": eng, "cambios": [], "resumen": "", "issues": ["El informe no tiene textos para corregir."]}
    lista = "\n".join(f"{k}\t{str(v).replace(chr(10), ' ⏎ ')}" for k, v in textos.items())
    user = f"TEXTOS DEL INFORME:\n{lista}\n\nCORRECCIONES QUE PIDE EL USUARIO:\n{instruction.strip()[:4000]}"
    try:
        data = ingest._json_from(llm.complete(SISTEMA_FIX, user, max_tokens=8000))
    except ValueError:
        return {"engine": eng, "cambios": [], "resumen": "", "issues": ["La IA no devolvió un JSON válido; intenta de nuevo con otras palabras."]}
    crudos = data.get("cambios") if isinstance(data, dict) else None
    if not isinstance(crudos, list):
        return {"engine": eng, "cambios": [], "resumen": "", "issues": ["La IA no devolvió los cambios; intenta de nuevo."]}
    vistos, cand = set(), []
    for c in crudos[:80]:
        if not isinstance(c, dict):
            continue
        p, nuevo = str(c.get("path") or ""), c.get("nuevo")
        if p not in textos or p in vistos or nuevo is None:
            continue
        viejo = textos[p]
        if isinstance(viejo, (int, float)):
            try:
                nuevo = float(str(nuevo).replace(",", ".")); nuevo = int(nuevo) if nuevo == int(nuevo) else nuevo
            except ValueError:
                continue
        else:
            nuevo = str(nuevo).replace(" ⏎ ", "\n")
        if nuevo == viejo or (isinstance(nuevo, str) and not nuevo.strip()):
            continue
        vistos.add(p)
        cand.append({"path": p, "antes": viejo, "despues": nuevo, "motivo": re.sub(r"\s+", " ", str(c.get("motivo") or "")).strip()[:160], "lugar": _lugar(report, p)})
    ok = []
    descartados = 0
    for c in cand:   # cada cambio se prueba solo: si rompe el informe se descarta ese y se conservan los demás
        t = copy.deepcopy(report)
        try:
            _setp(t, c["path"], c["despues"]); Report.model_validate(t)
            ok.append(c)
        except Exception:
            descartados += 1
    iss = []
    if descartados:
        iss.append(f"{descartados} cambio(s) propuestos por la IA no eran válidos y se descartaron.")
    for x in (data.get("no_encontrado") or [])[:6]:
        if isinstance(x, str) and x.strip():
            iss.append("No lo encontré en el informe: " + x.strip()[:200])
    if not ok and not iss:
        iss.append("La IA no encontró nada que cambiar con esa instrucción.")
    return {"engine": eng, "cambios": ok, "resumen": re.sub(r"\s+", " ", str(data.get("resumen") or "")).strip()[:300], "issues": iss}


# ── Organizar texto plano en piezas Tricolor: varias propuestas para comparar ──
SISTEMA_PROP = """Eres el asistente de Report Studio (informes de una entidad pública colombiana). Escribes en español.
Recibes un texto plano con información de un área y devuelves VARIAS propuestas de cómo organizarlo en piezas visuales Tricolor. El usuario las comparará con un desplegable, así que cada propuesta debe ser una organización realmente distinta (otra cantidad de piezas, otra disposición, otros tipos de zona), no un cambio de palabras.

Responde SOLO con JSON: {"propuestas":[{"nombre":"2 a 4 palabras que describan el enfoque","piezas":[{"title":"título de la pieza","kicker":"rótulo corto opcional","disposicion":"una de las disposiciones","zonas":[{"tipo":"texto|cifra|lista|tarjeta|cita|barras|pasos","fondo":"tarjeta|plano|azul|amarillo|rojo|tinta","titulo":"...","texto":"...","valor":0,"sufijo":"%","items":["..."],"icon":"nombre de icono"}]}]}]}
Reglas:
- Cada pieza es una diapositiva de tipo «diseno». Las zonas se llenan en orden z1..zN de la disposición elegida; no pongas más zonas de las que tiene la disposición y llena todas.
- Usa SOLO datos del texto. No inventes cifras, nombres, fechas ni porcentajes. Lo que no esté en el texto no se escribe. Si un dato numérico no está, usa otro tipo de zona.
- «cifra» lleva «valor» (número) y «sufijo» (%, días, etc.) solo si el texto los trae; «lista» y «pasos» llevan «items»; «tarjeta» y «texto» llevan «texto»; «barras» lleva «puntos» [{"label":"...","valor":n}] solo con números del texto.
- Textos cortos: títulos de máximo 8 palabras, zonas de máximo 25 palabras. Cada propuesta cubre toda la información importante del texto.
- Trabaja como un analista de comunicación que prepara el resumen ejecutivo de un área para una reunión de seguimiento: primero lee todo, luego decide qué es lo más importante y lo pone arriba.
  1) Lo urgente primero: alertas, riesgos, vencimientos y lo que está pendiente de una decisión o de respuesta de otra entidad van en tarjetas con fondo «rojo» (o «amarillo» si es una advertencia menor).
  2) Las cifras clave (porcentajes, conteos, valores en pesos) van en zonas «cifra» con una etiqueta clara; los valores en pesos van como número completo, sin abreviar. Un dato que viene con su contexto (corte, meta, de cuántos) lo lleva en «texto».
  3) Los avances, logros y gestiones hechas van en «tarjeta» o «lista» con fondo «tarjeta» o «azul».
  4) Los compromisos y próximos pasos con fecha o responsable van en «pasos» o «lista».
  5) Lo que el texto dice que NO está definido (sin fecha, sin responsable, sin respuesta) se dice tal cual; no se rellena.
  6) Una pieza resumen no repite todo el detalle: ese detalle queda en el informe debajo. Escoge entre 4 y 6 mensajes por pieza.
  7) Datos de salud de personas (diagnósticos, casos con nombre o cargo) no se copian a las piezas: solo el conteo, si el texto lo da.
  8) Ignora textos de plantilla vacía como «Escribe aquí», «Indicador 1» o «Mes 1».
- Varía entre propuestas: por ejemplo una con una sola pieza resumen, otra con cifras destacadas y detalle, otra en varias piezas por tema."""


def proponer(texto: str, titulo: str = "", n: int = 3) -> dict:
    """Devuelve `propuestas`: [{nombre, bloques}] con casillas «slides» Tricolor sueltas ya validadas, para que el editor las compare con un desplegable."""
    from .slides import DISENOS
    eng = llm.engine()
    if not eng:
        return {"engine": None, "propuestas": [], "issues": ["No hay un motor de IA configurado: en Publicar → Motor de IA elige uno."]}
    n = max(2, min(4, int(n or 3)))
    try:
        from .schema import SlDiseno
        esq = compact_schema(SlDiseno, 7000)
    except Exception:
        esq = ""
    disp = "\n".join(f"- {k}: {v[3]} zonas · {v[5]}" for k, v in DISENOS.items())
    user = (f"Disposiciones disponibles (clave: zonas · descripción):\n{disp}\n\nEsquema de la pieza (diapositiva «diseno»):\n{esq}\n\n"
            f"Entrega exactamente {n} propuestas.\n" + (f"Tema o sección: {titulo.strip()[:120]}\n" if titulo.strip() else "")
            + "\nTEXTO PLANO:\n" + texto[:30000])
    try:
        data = ingest._json_from(llm.complete(SISTEMA_PROP + "\n\n" + VOZ, user, max_tokens=12000))
    except ValueError:
        return {"engine": eng, "propuestas": [], "issues": ["La IA no devolvió un JSON válido; intenta de nuevo."]}
    out, iss = [], []
    for i, pr in enumerate((data.get("propuestas") if isinstance(data, dict) else None) or []):
        if not isinstance(pr, dict):
            continue
        bloques = []
        for pz in (pr.get("piezas") or [])[:8]:
            if not isinstance(pz, dict):
                continue
            disp_k = pz.get("disposicion") if pz.get("disposicion") in DISENOS else "dos-columnas"
            maxz = DISENOS[disp_k][3]
            zonas = []
            for z in [z for z in (pz.get("zonas") or []) if isinstance(z, dict)][:maxz]:
                z = dict(z)
                for a, b in (("title", "titulo"), ("text", "texto")):   # la IA a veces escribe los campos en inglés
                    if a in z and b not in z:
                        z[b] = z.pop(a)
                    else:
                        z.pop(a, None)
                zonas.append(z)
            sl = {**{k: v for k, v in pz.items() if k in ("title", "kicker", "text", "source")}, "type": "diseno", "disposicion": disp_k, "zonas": zonas, "nombre": str(pz.get("title") or "Pieza")[:40]}
            bl = {"type": "slides", "tema": "tricolor", "estilo": "papel", "solo": True, "slides": [sl]}
            ok, bad = ingest._validate([bl])
            if ok:
                bloques.append(ok[0])
            else:
                iss.append(f"Propuesta {i + 1}: una pieza no era válida y se descartó.")
        if bloques:
            out.append({"nombre": re.sub(r"\s+", " ", str(pr.get("nombre") or f"Propuesta {len(out) + 1}")).strip()[:40], "bloques": bloques})
    if not out:
        iss.append("La IA no propuso nada utilizable; intenta con más texto o con otras palabras.")
    return {"engine": eng, "propuestas": out[:n], "issues": iss[:6]}
