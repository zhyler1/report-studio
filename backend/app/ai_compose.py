"""Asistente «Diseñar»: una instrucción (y, si quieres, una tabla o un texto) → una lista de acciones sobre TODO el informe:
crear, cambiar, mover o quitar diapositivas y casillas (cifras, cronologías, gráficos, tarjetas…) y cambiar el diseño.
Nada se guarda: las acciones se muestran, quien edita elige cuáles aplicar y el informe resultante se valida entero."""
from __future__ import annotations

import copy
import json
import re

from pydantic import TypeAdapter

from . import ai_edit, iconos, ingest, llm
from .schema import Block, Report, Slide, SlidesBlock, Theme

_BASE = None
_SA = TypeAdapter(Slide)

# casillas con las que se arman infografías y diapositivas; el resto se pide con «tipo» y la IA usa el esquema común
TIPOS_INFO = ["StatGrid", "RingCard", "StatusList", "NumberedCards", "StepCards", "Chart", "Infografia", "Lienzo", "Workflow", "CardList", "Table", "Callout", "Heading", "TextBlock", "Gallery", "LinkCards"]
SLIDES = ["SlPortada", "SlContexto", "SlCronologia", "SlRecursos", "SlDimensiones", "SlFactores", "SlPresupuesto"]

SISTEMA = """Eres el asistente de diseño de Report Studio, una herramienta para armar informes y presentaciones interactivas de una entidad pública colombiana. Escribes en español.
Recibes el ÍNDICE del informe (con rutas), los esquemas de las casillas y diapositivas que puedes crear, el material que pegó el usuario (texto o tablas) y su instrucción.
Devuelves una lista de ACCIONES que, aplicadas en orden, hacen lo que pidió.

Responde SOLO con JSON: {"resumen":"una frase","acciones":[{...}],"dudas":["lo que falta o no pudiste hacer"]}

Cada acción lleva "op" y un campo "descr" (una frase corta, en lenguaje sencillo, de qué hace). Operaciones:
- {"op":"add_slide","target":"ruta de la casilla de diapositivas","at":número o null,"slide":{...diapositiva con su "type"...},"descr":"..."}  (at null = al final)
- {"op":"replace_slide","target":"...","index":n,"slide":{...completa...},"descr":"..."}
- {"op":"delete_slide","target":"...","index":n,"descr":"..."}
- {"op":"move_slide","target":"...","from":n,"to":m,"descr":"..."}
- {"op":"add_block","container":"ruta de la lista de casillas (por ejemplo sections.0.blocks o sections.1.tabs.0.blocks)","at":número o null,"block":{...casilla con su "type"...},"descr":"..."}
- {"op":"replace_block","path":"ruta de la casilla","block":{...completa...},"descr":"..."}
- {"op":"delete_block","path":"ruta de la casilla","descr":"..."}
- {"op":"move_block","path":"ruta de la casilla","to":m,"descr":"..."}  (mueve dentro de su misma lista)
- {"op":"delete_nav","path":"ruta de la sección o pestaña (sections.1 o sections.1.tabs.0)","descr":"..."}  (quita ese botón con todo lo que tiene adentro)
- {"op":"set","path":"ruta del campo","value":valor,"descr":"..."}  (cambia un campo: colores, tema, logo, títulos, nombres de botones, meta.show_home…)

Infografías: usa la casilla "Infografia" (kind: poster, medalla, personas, cien, pictograma, recorrido, escalera, embudo, versus, termometro, vaso, velocimetro, podio) cuando los datos se pueden contar de forma visual. En cada item el campo "icon" es opcional y debe ser UNO de estos nombres exactos (nunca emojis): {ICONOS}.

Lienzo: la casilla "Lienzo" es un diagrama libre. Cada item lleva kind (forma, flecha, icono, texto, imagen, web) y posición en % del lienzo: x, y (esquina superior izquierda), w, h. Formas (shape): rect, redondeado, pastilla, circulo, rombo, hexagono, triangulo, estrella, cilindro, documento, nube, chevron. Las flechas usan x,y (inicio) y x2,y2 (final), con curve recta/curva/codo y head fin/ninguna/ambos. Deja separación entre elementos y que las flechas toquen los bordes de las formas que unen.

Reglas:
- Usa SOLO rutas del índice y los campos de los esquemas. Los índices cuentan desde 0 y las acciones se aplican en el orden en que las escribes (si agregas o quitas algo, los índices siguientes cambian).
- No inventes cifras, nombres, fechas ni datos. Usa solo lo que trae el material o la instrucción; si falta un dato, deja un texto «Escribe aquí» o un 0 y anótalo en "dudas".
- Las casillas bloqueadas (locked) no se tocan.
- Para una infografía usa varias casillas con "span" ("1/3","1/2","2/3","full") para que se acomoden en una cuadrícula; elige el tipo que mejor muestre el dato: cifras (stat_grid), avance (ring_card), proceso (workflow o step_cards), jerarquía o pasos (numbered_cards), comparación o evolución (chart), listas (card_list), detalle (table).
- Para una presentación de diapositivas usa la casilla de tipo "slides"; sus diapositivas pueden ser: portada, contexto, cronologia, recursos, dimensiones, factores, presupuesto. «tema» de esa casilla: "oscuro", "beige" o "claro".
- En los textos, *palabra* resalta y una línea nueva hace salto; colores solo en hex de 6 dígitos (#RRGGBB).
- Haz lo mínimo que pida el usuario. Si el pedido no se puede hacer con lo que existe, no inventes un campo: explícalo en "dudas"."""


def _base() -> set[str]:
    global _BASE
    if _BASE is None:
        from .schema import BlockBase
        _BASE = set(BlockBase.model_fields)
    return _BASE


def _spec(cls) -> dict:
    d = json.loads(ai_edit.compact_schema(cls, 100000))
    if cls.__name__ not in SLIDES:
        d["properties"] = {k: v for k, v in d["properties"].items() if k not in _base() or k == "title"}
    return d


def esquemas() -> str:
    from . import schema as S
    partes = {n: _spec(getattr(S, n)) for n in TIPOS_INFO + SLIDES}
    comunes = ("Campos comunes de TODA casilla: span (\"1/3\",\"1/2\",\"2/3\",\"full\"…), bg y fg (colores hex), text_align, escala, hidden. "
               "Casilla de diapositivas: {\"type\":\"slides\",\"tema\":\"oscuro|beige|claro\",\"logo\":\"\",\"pie\":\"\",\"slides\":[...]}.")
    return comunes + "\nESQUEMAS (cada casilla lleva su \"type\" tal como aparece aquí en snake_case):\n" + json.dumps(partes, ensure_ascii=False, separators=(",", ":"))


# ── índice del informe, con rutas ──
def _rotulo(b: dict) -> str:
    return str(b.get("title") or b.get("heading") or b.get("nombre") or "")[:60]


def _blocks_lines(blocks: list, p: str, ind: str, out: list[str]):
    for i, b in enumerate(blocks or []):
        if not isinstance(b, dict):
            continue
        lock = " [bloqueada]" if b.get("locked") else ""
        extra = ""
        if b.get("type") == "slides":
            extra = f" tema={b.get('tema', 'oscuro')} diapositivas:" + "; ".join(f"{j}:{s.get('type')}«{(s.get('nombre') or s.get('title') or '')[:30]}»" for j, s in enumerate(b.get("slides") or []))
        out.append(f"{ind}{p}.{i}  {b.get('type')} «{_rotulo(b)}»{lock}{extra}")
        for k in ("blocks", "items"):
            sub = b.get(k)
            if k == "blocks" and isinstance(sub, list) and sub and isinstance(sub[0], dict) and "type" in sub[0]:
                _blocks_lines(sub, f"{p}.{i}.blocks", ind + "   ", out)


def _tabs_lines(tabs: list, p: str, ind: str, out: list[str]):
    for j, t in enumerate(tabs or []):
        out.append(f"{ind}{p}.{j}  botón «{t.get('label')}»  (casillas en {p}.{j}.blocks)")
        _blocks_lines(t.get("blocks"), f"{p}.{j}.blocks", ind + "   ", out)
        _tabs_lines(t.get("tabs"), f"{p}.{j}.tabs", ind + "   ", out)


def indice(rep: dict) -> str:
    out = []
    th = (rep.get("meta") or {}).get("theme") or {}
    out.append("Tema general: " + ", ".join(f"{k}={th.get(k)}" for k in ("look", "palette", "font", "layout", "cover") if k in th))
    out.append(f"Botón Inicio visible: {(rep.get('meta') or {}).get('show_home', True)}")
    for i, s in enumerate(rep.get("sections") or []):
        out.append(f"sections.{i}  sección «{s.get('label')}» · {s.get('title')}  (casillas en sections.{i}.blocks)")
        _blocks_lines(s.get("blocks"), f"sections.{i}.blocks", "   ", out)
        _tabs_lines(s.get("tabs"), f"sections.{i}.tabs", "   ", out)
    return "\n".join(out)


# ── rutas ──
def _get(o, path: str):
    for k in path.split("."):
        o = o[int(k)] if isinstance(o, list) else o[k]
    return o


def _lista(rep: dict, path: str) -> list:
    x = _get(rep, path)
    if not isinstance(x, list):
        raise ValueError(f"«{path}» no es una lista")
    return x


def _bloqueada(rep: dict, path: str) -> bool:
    ps = path.split(".")
    for n in range(2, len(ps) + 1):   # la casilla misma o cualquiera de sus contenedores
        try:
            o = _get(rep, ".".join(ps[:n]))
        except Exception:
            return False
        if isinstance(o, dict) and o.get("locked") is True:
            return True
    return False


_PROHIBIDO = {"id", "type", "locked", "schema_version"}


def _bloque(b: dict) -> dict:
    ok, iss = ingest._validate([b])
    if not ok:
        raise ValueError(iss[0] if iss else "casilla no válida")
    return ok[0]


def _una(rep: dict, op: dict) -> None:
    """Aplica UNA acción sobre `rep` (lo cambia en sitio). Lanza ValueError si no se puede."""
    k = op.get("op")
    if k in ("add_slide", "replace_slide", "delete_slide", "move_slide"):
        t = op.get("target", "")
        blk = _get(rep, t)
        if not isinstance(blk, dict) or blk.get("type") != "slides":
            raise ValueError(f"«{t}» no es una casilla de diapositivas")
        if blk.get("locked") or _bloqueada(rep, t):
            raise ValueError("esa casilla está bloqueada")
        sl = blk.setdefault("slides", [])
        if k == "add_slide":
            s = _SA.validate_python(op.get("slide")).model_dump(mode="json", exclude_none=True)
            at = op.get("at")
            sl.insert(len(sl) if at is None else max(0, min(int(at), len(sl))), s)
        elif k == "replace_slide":
            i = int(op["index"]); sl[i] = _SA.validate_python(op.get("slide")).model_dump(mode="json", exclude_none=True)
        elif k == "delete_slide":
            del sl[int(op["index"])]
        else:
            s = sl.pop(int(op["from"])); sl.insert(max(0, min(int(op["to"]), len(sl))), s)
    elif k == "add_block":
        lst = _lista(rep, op.get("container", ""))
        if _bloqueada(rep, op.get("container", "")):
            raise ValueError("esa sección está bloqueada")
        b = _bloque(op.get("block") or {})
        at = op.get("at")
        lst.insert(len(lst) if at is None else max(0, min(int(at), len(lst))), b)
    elif k in ("replace_block", "delete_block", "move_block"):
        p = op.get("path", ""); ps = p.split(".")
        if _bloqueada(rep, p):
            raise ValueError("esa casilla está bloqueada")
        lst, i = _lista(rep, ".".join(ps[:-1])), int(ps[-1])
        if k == "replace_block":
            nb = _bloque(op.get("block") or {})
            for key in ("id", "locked"):
                if key in lst[i]:
                    nb[key] = lst[i][key]
            lst[i] = nb
        elif k == "delete_block":
            del lst[i]
        else:
            b = lst.pop(i); lst.insert(max(0, min(int(op["to"]), len(lst))), b)
    elif k == "delete_nav":
        p = op.get("path", ""); ps = p.split(".")
        if ps[0] != "sections" or _bloqueada(rep, p):
            raise ValueError("ese botón no se puede quitar")
        lst, i = _lista(rep, ".".join(ps[:-1])), int(ps[-1])
        del lst[i]
    elif k == "set":
        p = op.get("path", ""); ps = p.split(".")
        if ps[-1] in _PROHIBIDO or _bloqueada(rep, p):
            raise ValueError("ese campo no se puede cambiar")
        o = _get(rep, ".".join(ps[:-1]))
        if isinstance(o, list):
            o[int(ps[-1])] = op.get("value")
        else:
            o[ps[-1]] = op.get("value")
    else:
        raise ValueError(f"acción desconocida «{k}»")


def aplicar(report: dict, ops: list[dict]) -> tuple[dict, list[dict], list[str]]:
    """Aplica las acciones en orden sobre una copia. Cada una se prueba con el informe entero: la que lo rompe se descarta y se sigue con las demás."""
    rep = copy.deepcopy(report)
    ok, fallos = [], []
    for op in ops:
        t = copy.deepcopy(rep)
        try:
            _una(t, op)
            Report.model_validate(t)
        except Exception as e:  # noqa: BLE001
            m = str(e).splitlines()[0][:160] if str(e) else type(e).__name__
            fallos.append(f"«{op.get('descr') or op.get('op')}»: {m}")
            continue
        rep = t
        ok.append(op)
    return rep, ok, fallos


def _lugar(rep: dict, op: dict) -> str:
    p = op.get("target") or op.get("container") or op.get("path") or ""
    try:
        ps = p.split(".")
        s = rep["sections"][int(ps[1])]
        return str(s.get("label") or s.get("title") or "")
    except Exception:
        return ""


def componer(instruccion: str, report: dict, material: str = "", history: list[dict] | None = None) -> dict:
    eng = llm.engine()
    if not eng:
        return {"engine": None, "acciones": [], "resumen": "", "issues": ["No hay un motor de IA configurado: en Publicar → Motor de IA elige uno."]}
    previo = ""
    for h in (history or [])[-6:]:
        t = str(h.get("text") or "")[:400]
        if t:
            previo += ("Usuario: " if h.get("role") == "user" else "Asistente: ") + t + "\n"
    user = (esquemas() + "\n\nÍNDICE DEL INFORME:\n" + indice(report)
            + (f"\n\nMATERIAL DEL USUARIO:\n{material.strip()[:60000]}" if material.strip() else "")
            + (f"\n\nConversación reciente:\n{previo}" if previo else "")
            + f"\n\nINSTRUCCIÓN: {instruccion.strip()[:3000]}")
    try:
        data = ingest._json_from(llm.complete(SISTEMA.replace("{ICONOS}", ", ".join(iconos.nombres())), user, max_tokens=16000))
    except ValueError:
        return {"engine": eng, "acciones": [], "resumen": "", "issues": ["La IA no devolvió un JSON válido; intenta de nuevo con otras palabras."]}
    crudas = data.get("acciones") if isinstance(data, dict) else None
    if not isinstance(crudas, list):
        return {"engine": eng, "acciones": [], "resumen": "", "issues": ["La IA no devolvió acciones; intenta de nuevo."]}
    ops = [o for o in crudas[:60] if isinstance(o, dict)]
    _rep, ok, fallos = aplicar(report, ops)
    acc = []
    for o in ok:
        o = {**o, "descr": re.sub(r"\s+", " ", str(o.get("descr") or o.get("op"))).strip()[:200]}
        acc.append({"op": o, "descr": o["descr"], "lugar": _lugar(report, o)})
    iss = []
    if fallos:
        iss.append(f"{len(fallos)} acción(es) propuestas por la IA no eran válidas y se descartaron: " + "; ".join(fallos[:3]))
    for x in (data.get("dudas") or [])[:6]:
        if isinstance(x, str) and x.strip():
            iss.append(x.strip()[:240])
    if not acc and not iss:
        iss.append("La IA no encontró nada que hacer con esa instrucción.")
    return {"engine": eng, "acciones": acc, "resumen": re.sub(r"\s+", " ", str(data.get("resumen") or "")).strip()[:300], "issues": iss}
