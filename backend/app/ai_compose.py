"""Asistente «Diseñar»: una instrucción (y, si quieres, una tabla o un texto) → una lista de acciones sobre TODO el informe:
crear, cambiar, mover o quitar diapositivas y casillas (cifras, cronologías, gráficos, tarjetas…) y cambiar el diseño.
Nada se guarda: las acciones se muestran, quien edita elige cuáles aplicar y el informe resultante se valida entero."""
from __future__ import annotations

import copy
import json
import re

from pydantic import TypeAdapter

from . import ai_edit, iconos, ingest, llm
from . import skills as _skills
from .voz import VOZ
from .schema import Block, Report, Section, Slide, SlidesBlock, Tab, Theme

_BASE = None
_SA = TypeAdapter(Slide)

# casillas con las que se arman infografías y diapositivas; el resto se pide con «tipo» y la IA usa el esquema común
TIPOS_INFO = ["StatGrid", "RingCard", "StatusList", "NumberedCards", "StepCards", "Chart", "Infografia", "Lienzo", "MapaNodos", "Acordeon", "Workflow", "CardList", "Table", "Callout", "Heading", "TextBlock", "Gallery", "LinkCards"]
SLIDES = ["SlPortada", "SlContexto", "SlCronologia", "SlRecursos", "SlDimensiones", "SlFactores", "SlPresupuesto", "SlCifras", "SlCanales", "SlCambios", "SlNecesidades", "SlGrafico", "SlAlertas", "SlTabla", "SlTablero", "SlPestanas", "SlChecklist", "SlGantt", "SlCalor", "SlSemaforos", "SlAntesDespues", "SlHitos", "SlDiseno"]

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
- {"op":"add_section","at":número o null,"section":{"label":"texto de la pestaña","title":"...","subtitle":"...","intro_figura":"nombre de ícono","blocks":[...casillas...]},"descr":"..."}  (crea una sección nueva con sus casillas; el id se genera solo; at null = al final)
- {"op":"add_tab","container":"sections.N.tabs","at":número o null,"tab":{"label":"...","blocks":[...casillas...]},"descr":"..."}  (agrega un botón dentro de una sección; esa sección no puede tener casillas sueltas a la vez: si las tiene, primero pásalas a un botón con replace/move o crea otra sección)
- {"op":"move_nav","path":"sections.N","to":m,"descr":"..."}  (cambia el orden de las secciones)
- {"op":"delete_nav","path":"ruta de la sección o pestaña (sections.1 o sections.1.tabs.0)","descr":"..."}  (quita ese botón con todo lo que tiene adentro)
- {"op":"set","path":"ruta del campo","value":valor,"descr":"..."}  (cambia un campo: colores, tema, logo, títulos, nombres de botones, meta.show_home…)

Infografías: usa la casilla "Infografia" (kind: poster, medalla, personas, cien, pictograma, recorrido, escalera, embudo, versus, termometro, vaso, velocimetro, podio) cuando los datos se pueden contar de forma visual. En cada item el campo "icon" es opcional y debe ser UNO de estos nombres exactos (nunca emojis): {ICONOS}.

MapaNodos: {"type":"mapa_nodos","centro":"texto del centro","leyenda_azul":"...","leyenda_amarillo":"...","leyenda_rojo":"...","items":[{"nombre":"...","icono":"nombre de ícono","color":"blue|yellow|red","etiqueta":"Existe","texto":"detalle que se ve al tocar","punteada":false}]}. Va bien con 4 a 12 nodos. Acordeon: {"type":"acordeon","numerar":true,"abierto":0,"unico":true,"items":[{"titulo":"...","texto":"**Resultado esperado.** ..."}]}.

Lienzo: la casilla "Lienzo" es un diagrama libre. Cada item lleva kind (forma, flecha, icono, texto, imagen, web) y posición en % del lienzo: x, y (esquina superior izquierda), w, h. Formas (shape): rect, redondeado, pastilla, circulo, rombo, hexagono, triangulo, estrella, cilindro, documento, nube, chevron. Las flechas usan x,y (inicio) y x2,y2 (final), con curve recta/curva/codo y head fin/ninguna/ambos. Deja separación entre elementos y que las flechas toquen los bordes de las formas que unen.

Look Tricolor (la bandera en franjas): si piden «Tricolor», «con la bandera», «look de comunicaciones» o «como la landing», haz un "set" de meta.theme.identidad = "tricolor" (con meta.theme.layout = "clasico"). Con esa identidad el título de cada sección sale en franjas amarillo (título), azul (subtítulo) y rojo (las cifras de home.stats, si la sección las tiene), y la intro de cada sección es una red de puntos amarillos, azules y rojos que arma una figura. La figura sale sola según el grupo; para cambiarla pon sections.N.intro_figura con UN nombre exacto de ícono de la lista, y sections.N.intro_estilo = "foto" para volver a la intro de foto. Para armar una sección completa en este look: add_section con subtítulo corto, y casillas: "StatGrid" o "Infografia" para cifras, "Acordeon" para listas de ítems con su resultado o detalle, "MapaNodos" cuando hay un centro con varios canales, frentes o coordinaciones alrededor (cada nodo: nombre, icono, color blue=existe, yellow=se refuerza, red=nuevo, etiqueta y texto corto), "Workflow" o "StepCards" para plazos, "Table" para indicadores y su fuente. Texto corto: una idea por línea y nada de párrafos largos.

Reglas:
- Usa SOLO rutas del índice y los campos de los esquemas. Los índices cuentan desde 0 y las acciones se aplican en el orden en que las escribes (si agregas o quitas algo, los índices siguientes cambian).
- No inventes cifras, nombres, fechas ni datos. Usa solo lo que trae el material o la instrucción; si falta un dato, deja un texto «Escribe aquí» o un 0 y anótalo en "dudas".
- Las casillas bloqueadas (locked) no se tocan.
- Para una infografía usa varias casillas con "span" ("1/3","1/2","2/3","full") para que se acomoden en una cuadrícula; elige el tipo que mejor muestre el dato: cifras (stat_grid), avance (ring_card), proceso (workflow o step_cards), jerarquía o pasos (numbered_cards), comparación o evolución (chart), listas (card_list), detalle (table).
- Para una presentación de diapositivas usa la casilla de tipo "slides"; sus diapositivas pueden ser: portada, contexto, cronologia, recursos, dimensiones, factores, presupuesto, cifras (números grandes con barra), canales (mapa de nodos con detalle al tocar), cambios (tarjetas con ícono, de 2 a 8), necesidades (tarjetas más lista de pendientes), tabla (columnas y filas, con orden y buscador), tablero (columnas por estado con tarjetas que avanzan), pestanas (pestañas con ícono y detalle), checklist (casillas con avance en vivo), gantt (periodos y barras por actividad con avance), calor (mapa de calor filas x columnas), semaforo (riesgos por grupo con luz que cambia al tocar), antesdespues (comparación antes/después con selector), hitos (línea de tiempo con filtro por grupo), diseno (diseño libre: una de 16 disposiciones y zonas de texto, cifra, lista, tarjeta, cita, imagen, barras o pasos), grafico (tipo barras, dona, medidor, linea, horizontal, apilada, embudo, waffle, radar, cascada o bullet; con unidad, meta opcional y valores que se animan) y alertas (lista filtrable por riesgo alto, medio o bajo; cada alerta con situación, acciones, avance en %, cierre y responsable). «tema» de esa casilla: "oscuro", "beige", "claro" o "tricolor" (papel claro, franja de la bandera y letra ancha: el de la sección «Presentación TH»; en ese tema los íconos son nombres del catálogo, como "envelope" o "chart-line-up").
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
               "Casilla de diapositivas: {\"type\":\"slides\",\"tema\":\"oscuro|beige|claro|tricolor\",\"estilo\":\"papel|noche|amarillo|azul|suave|moderno|editorial|afiche\" (solo con tema tricolor),\"logo\":\"\",\"pie\":\"\",\"slides\":[...]}.")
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
    out.append("Tema general: " + ", ".join(f"{k}={th.get(k)}" for k in ("look", "palette", "font", "layout", "cover", "identidad", "intros_seccion") if k in th))
    out.append(f"Botón Inicio visible: {(rep.get('meta') or {}).get('show_home', True)}")
    for i, s in enumerate(rep.get("sections") or []):
        ex = "".join(f" {k}={s.get(k)}" for k in ("intro_estilo", "intro_figura") if s.get(k))
        out.append(f"sections.{i}  sección «{s.get('label')}» · {s.get('title')} [id={s.get('id')}{ex}]  (casillas en sections.{i}.blocks)")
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


def _id_unico(base: str, usados: set) -> str:
    import unicodedata
    b = unicodedata.normalize("NFKD", str(base)).encode("ascii", "ignore").decode().lower()
    b = re.sub(r"[^a-z0-9]+", "-", b).strip("-")[:30] or "seccion"
    i, n = b, 2
    while i in usados:
        i, n = f"{b}-{n}", n + 1
    return i


def _tab_ok(t: dict, usados: set | None = None) -> dict:
    """Valida un botón de sección (con sus casillas) y le da un id propio."""
    t = dict(t)
    if not t.get("label"):
        raise ValueError("el botón necesita nombre")
    t["id"] = _id_unico(t.get("id") or t["label"], usados or set())
    t["blocks"] = [_bloque(b) for b in t.get("blocks") or []]
    return Tab.model_validate(t).model_dump(mode="json", exclude_none=True)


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
    elif k == "add_section":
        sec = dict(op.get("section") or {})
        if not (sec.get("title") or sec.get("label")):
            raise ValueError("la sección necesita título")
        sec.setdefault("title", sec.get("label"))
        sec.setdefault("label", str(sec.get("title"))[:40])
        usados = {x.get("id") for x in rep.get("sections", [])}
        sec["id"] = _id_unico(sec.get("id") or sec["label"], usados)
        sec["blocks"] = [_bloque(b) for b in sec.get("blocks") or []]
        sec["tabs"] = [_tab_ok(t) for t in sec.get("tabs") or []]
        sec = Section.model_validate(sec).model_dump(mode="json", exclude_none=True)
        lst = rep.setdefault("sections", [])
        at = op.get("at")
        lst.insert(len(lst) if at is None else max(0, min(int(at), len(lst))), sec)
    elif k == "add_tab":
        c = op.get("container", "")
        if _bloqueada(rep, c):
            raise ValueError("esa sección está bloqueada")
        lst = _lista(rep, c)
        t = _tab_ok(dict(op.get("tab") or {}), {x.get("id") for x in lst})
        at = op.get("at")
        lst.insert(len(lst) if at is None else max(0, min(int(at), len(lst))), t)
    elif k == "move_nav":
        p = op.get("path", ""); ps = p.split(".")
        if ps[0] != "sections" or len(ps) != 2 or _bloqueada(rep, p):
            raise ValueError("ese botón no se puede mover")
        lst, i = _lista(rep, "sections"), int(ps[1])
        x = lst.pop(i); lst.insert(max(0, min(int(op["to"]), len(lst))), x)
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


REF_IMG = """IMAGEN DE REFERENCIA: el usuario adjuntó una o más imágenes (un diseño, una lámina, una captura). Úsalas como guía de forma: cuántas secciones o bloques tiene, cómo se jerarquiza (título, cifras, listas, mapa, cronología), qué tipo de casilla encaja en cada zona (StatGrid, Acordeon, MapaNodos, Workflow, Table, Infografia, Lienzo…), el orden de lectura, el ritmo de color y el peso visual. Con eso arma las acciones con las casillas que existen.
No copies textos, logos, marcas ni personas de la imagen, y no inventes datos a partir de ella: el contenido sale del material y de la instrucción. Si algo de la imagen no se puede hacer con las casillas disponibles, dilo en «dudas»."""


def componer(instruccion: str, report: dict, material: str = "", history: list[dict] | None = None, imagenes: list[dict] | None = None) -> dict:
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
    extra, usadas = _skills.prompt(instruccion, material)
    imgs = [i for i in (imagenes or []) if isinstance(i, dict) and i.get("data")][:3]
    if imgs:
        extra = (extra + "\n\n" if extra else "") + REF_IMG
    try:
        data = ingest._json_from(llm.complete((SISTEMA + "\n\n" + VOZ + ("\n\n" + extra if extra else "")).replace("{ICONOS}", ", ".join(iconos.nombres())), user, max_tokens=16000, **({"images": imgs} if imgs else {})))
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
    return {"engine": eng, "acciones": acc, "resumen": re.sub(r"\s+", " ", str(data.get("resumen") or "")).strip()[:300], "issues": iss, "skills": usadas}
