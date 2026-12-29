"""Renderizador: Report (JSON validado) -> HTML de un solo archivo.

El HTML sale del *shell* (CSS + JS de la plantilla visual) más los paneles que dibuja este módulo.
Los datos dinámicos (tablas, calendario, alertas, planta transitoria...) los pinta el JS del shell
a partir de arreglos JSON que se inyectan aquí en los marcadores /*@BIEN*/ ... /*@/BIEN*/.
"""
from __future__ import annotations

from typing import Any
import base64
from functools import lru_cache
import html as _html
import json
import re
from pathlib import Path

from . import identidades_extra
from .infografias import r_infografia
from .lienzo import r_lienzo
from .bloques_tri import r_acordeon, r_icono, r_mapa_nodos
from .identidades_extra import FICHAS as IDENT_EXTRA
from .looks import FAM
from .fotos import resolver as foto
from .schema import (Activities, Agreement, Budget, CalendarBlock, CardList, Chart, Gallery, Grid, Group, PopupBlock, LinkCards, Media, MediaBlock,
                     NoteList, NumberedCards, PlantCard, Plants, Callout, Heading, TextBlock, LinkBlock, AgendaBlock, HtmlBlock, BannerBlock, SlidesBlock, Proposals, Report, Infografia, Lienzo, MapaNodos, Acordeon, Icono, RingCard, RowList, Section, StatGrid, StatusList,
                     StepCards, Table, Workflow)

SHELL = Path(__file__).parent / "templates" / "shell.html"
GREEN, YEL, ORG, RED = "g", "y", "o", "r"
CLS = {"green": "g", "yellow": "y", "orange": "o", "red": "r"}
VAR = {"red": "var(--red)", "yellow": "var(--yellow)", "blue": "var(--blue)", "green": "var(--green2)", "orange": "var(--org)",
       "purple": "#8E63C8", "navy": "var(--navy)", "auto": "var(--head)"}


def esc(s) -> str:
    return _html.escape(str(s), quote=False)


def attr(s) -> str:
    return _html.escape(str(s), quote=True)


def rich(s: str) -> str:
    t = esc(s)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t, flags=re.S)
    return t.replace("\n", "<br>")


def fmt(n) -> str:
    return f"{int(n):,}".replace(",", ".")


def money_int(s: str) -> int:
    s = str(s or "")
    s = s.split(",")[0]
    d = re.sub(r"\D", "", s)
    return int(d) if d else 0


def pct_num(v):
    """Número 0–100 desde 80, 80.5, «80 %» o «80,5%»; None si no hay un valor numérico."""
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    m = re.search(r"-?\d+(?:[.,]\d+)?", str(v or ""))
    return float(m.group().replace(",", ".")) if m else None


def semc(p, th=(90, 80, 50)) -> str:
    p = pct_num(p)
    if p is None:
        return RED
    return GREEN if p >= th[0] else YEL if p >= th[1] else ORG if p >= th[2] else RED


def num_text(v, prefix="", suffix="") -> str:
    return f"{prefix}{fmt(v)}{suffix}" if isinstance(v, (int, float)) else f"{prefix}{v}{suffix}"


# Rótulos fijos de las casillas especiales (clave → (texto original, grupo)). Cada uno se puede cambiar con doble clic o en Datos → Textos fijos.
TEXTS = {
    "per.prov": ("Provistos", "Planta"), "per.vac": ("Vacantes", "Planta"), "per.logro": ("Logro destacado:", "Planta"),
    "hero.planta": ("Planta permanente", "Inicio"), "hero.pos": ("Posesiones realizadas", "Inicio"),
    "wf.titulo": ("Planta transitoria", "Inicio"), "wf.texto": ("Flujo de trabajo para la prórroga de la planta transitoria.", "Inicio"),
    "wf.ejecutado": ("ejecutado", "Flujo de trabajo"), "wf.proceso": ("en proceso", "Flujo de trabajo"), "wf.espera": ("en espera", "Flujo de trabajo"),
    "pres.presupuesto": ("Presupuesto", "Presupuesto"), "pres.excede": ("Excede el presupuesto (cálculo)", "Presupuesto"),
    "pres.dif": ("Diferencia frente al presupuesto (cálculo)", "Presupuesto"), "pres.pend": ("Actividades pendientes ({n} con valor, {m} sin costo)", "Presupuesto"),
    "pres.frente": (" frente al presupuesto", "Presupuesto"), "pres.del": ("del presupuesto", "Presupuesto"),
    "pres.desglose": ("Desglose por actividad (valor pendiente)", "Presupuesto"), "pres.sinvalor": ("Aún no hay actividades con valor.", "Presupuesto"),
    "pres.resto": ("Sin desglosar por actividad (cálculo)", "Presupuesto"),
    "acu.resultado": ("Resultado General", "Acuerdo"), "acu.hito": ("Próximo Hito Estratégico", "Acuerdo"), "acu.estado": ("Estado de los Compromisos Priorizados", "Acuerdo"),
    "acu.numeral": ("Numeral", "Acuerdo"), "acu.col_estado": ("Estado", "Acuerdo"), "acu.situacion": ("Situación actual", "Acuerdo"),
    "acu.avances": ("Principales Avances Alcanzados", "Acuerdo"), "acu.aspectos": ("Aspectos que Requieren Seguimiento", "Acuerdo"),
    "act.h_medida": ("Medida", "Actividades"), "act.h_actividad": ("Actividad", "Actividades"), "act.h_period": ("Periodicidad", "Actividades"),
    "act.h_pct": ("% Cumplimiento", "Actividades"), "act.h_fecha": ("Fecha de realización", "Actividades"), "act.h_obs": ("Observación", "Actividades"), "act.h_valor": ("Valor", "Actividades"),
    "act.buscar": ("Buscar actividad, medida u observación…", "Actividades"), "act.f_todas": ("Todas", "Actividades"), "act.f_cero": ("0% de cumplimiento", "Actividades"), "act.f_val": ("Con valor", "Actividades"),
    "act.g1": ("ACUERDO SINDICAL", "Actividades"), "act.g2": ("MEDIDAS EFR", "Actividades"), "act.total": ("TOTAL", "Actividades"), "act.presupuesto": ("PRESUPUESTO", "Actividades"),
    "act.sinres": ("Sin resultados para este filtro.", "Actividades"),
    "cal.sinfecha": ("Sin fecha definida:", "Calendario"), "cal.clic": ("Haz clic en una actividad para ver su detalle.", "Calendario"),
    "cal.ninguna": ("Ninguna actividad tiene una fecha que se pueda ubicar en el calendario.", "Calendario"),
    "th.rangos": ("Rangos", "Tablas de propuestas"), "th.dias": ("Días", "Tablas de propuestas"), "th.actividad": ("Actividad", "Tablas de propuestas"),
    "th.cuposaprox": ("Cupos aprox.", "Tablas de propuestas"), "th.valoraprox": ("Valor aprox.", "Tablas de propuestas"), "th.bonos": ("Bonos", "Tablas de propuestas"),
    "th.cantidad": ("Cantidad", "Tablas de propuestas"), "th.valorunitario": ("Valor unitario", "Tablas de propuestas"), "th.valortotal": ("Valor total", "Tablas de propuestas"),
    "th.opcion": ("Opción", "Tablas de propuestas"), "tbl.vacio": ("Sin valores por ahora", "Tablas de propuestas"),
}


def T(ctx, k: str) -> str:
    """Rótulo fijo con su posible cambio; en modo edición queda marcado para editarlo con doble clic."""
    v = ctx.rep.meta.texts.get(k) or TEXTS[k][0]
    return f'<span data-tx="{k}">{esc(v)}</span>' if ctx.edit else esc(v)


class Ctx:
    def __init__(self, rep: Report, edit: bool = False):
        self.rep = rep
        self.edit = edit
        self.path = ""
        self.th = tuple(rep.meta.thresholds)
        self.acts = {}
        self.plants = None
        self.cards: list[PlantCard] = []      # plantas sueltas (si no hay un bloque de plantas completo)
        self.sproc = self.spos = None         # cifras de procesos y posesiones sueltas (enlazadas con plants.procesos / plants.posesiones)
        for s in rep.sections:
            for b in _blocks(s):
                if isinstance(b, PlantCard):
                    self.cards.append(b)
                if isinstance(b, StatGrid):
                    for it in b.items:
                        if it.bind == "plants.procesos" and self.sproc is None:
                            self.sproc = it
                        if it.bind == "plants.posesiones" and self.spos is None:
                            self.spos = it
                if isinstance(b, Activities) and b.id:
                    self.acts[b.id] = b
                if isinstance(b, Plants) and self.plants is None:
                    self.plants = b

    def act_total(self, a: Activities) -> int:
        return money_int(a.total) if a.total.strip() else sum(money_int(i.value) for i in a.items)

    def bind(self, key: str):
        if not self.plants:
            if key == "plants.first_total" and self.cards:
                return self.cards[0].provistos + self.cards[0].vacantes
            if key == "plants.procesos" and self.sproc is not None and isinstance(self.sproc.value, (int, float)):
                return self.sproc.value
            if key == "plants.posesiones" and self.spos is not None and isinstance(self.spos.value, (int, float)):
                return self.spos.value
        if key == "plants.first_total" and self.plants:
            p = self.plants.plants[0]
            return p.provistos + p.vacantes
        if key == "plants.procesos" and self.plants:
            return self.plants.procesos
        if key == "plants.posesiones" and self.plants:
            return self.plants.posesiones
        if key.startswith("act."):
            a = next(iter(self.acts.values()), None)
            if a is None:
                return 0
            return {"act.total": self.act_total(a), "act.budget": a.budget}.get(key, "")
        return None


def _blocks(s: Section):
    def walk(bs):
        for b in bs:
            yield b
            if isinstance(b, Grid):
                for col in b.columns:
                    yield from walk(col)
            elif isinstance(b, (Group, PopupBlock)):
                yield from walk(b.blocks)
    yield from walk(s.blocks)
    for t in s.tabs:
        yield from walk(t.blocks)
        for st in t.tabs:
            yield from walk(st.blocks)


# ───────────────────────── piezas ─────────────────────────
def fig_style(m: Media) -> str:
    """Posición y ancho máximo de la figura (centrada por defecto)."""
    ml = {"left": "0", "center": "auto", "right": "auto"}[m.align]
    mr = {"left": "auto", "center": "auto", "right": "0"}[m.align]
    w = f"max-width:{m.width}px;" if m.width > 0 else ""
    return f' style="{w}margin-left:{ml};margin-right:{mr};text-align:{m.align}"'


def media_img(m: Media, caption_style: str, wrap_attr: str = "") -> str:
    cap = f'<figcaption class="muted" style="{caption_style}">{esc(m.caption)}</figcaption>' if m.caption else ""
    return (f'<figure data-r{wrap_attr or fig_style(m)}>' + media_tag(m) + cap + "</figure>")


IMG_CAP = {"auto": 360, "pequena": 200, "grande": 560, "xl": 700, "xxl": 900}   # alto máximo con el que se ve una imagen (completa = sin límite)


_YT = re.compile(r"(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/)|youtu\.be/)([\w-]{6,15})")
_VM = re.compile(r"vimeo\.com/(?:video/)?(\d{6,12})")


def video_embed(m: Media) -> str:
    """Enlace de YouTube o Vimeo → iframe (con autoplay silenciado, bucle y ajuste de inicio/fin si se piden); vacío si no lo es."""
    u = (m.src or "").strip()
    y, v = _YT.search(u), _VM.search(u)
    if y:
        q = [f"autoplay={1 if m.autoplay else 0}", f"mute={1 if m.muted or m.autoplay else 0}", "rel=0", "playsinline=1"]
        if m.loop:
            q += ["loop=1", f"playlist={y.group(1)}"]
        if m.start:
            q.append(f"start={int(m.start)}")
        if m.end:
            q.append(f"end={int(m.end)}")
        url = f"https://www.youtube-nocookie.com/embed/{y.group(1)}?" + "&".join(q)
    elif v:
        q = [f"autoplay={1 if m.autoplay else 0}", f"muted={1 if m.muted or m.autoplay else 0}", f"loop={1 if m.loop else 0}"]
        url = f"https://player.vimeo.com/video/{v.group(1)}?" + "&".join(q)
    else:
        return ""
    return (f'<div class="vembed"><iframe src="{attr(url)}" title="{attr(m.alt or m.caption or "Video")}" loading="lazy" allowfullscreen '
            f'allow="autoplay; fullscreen; picture-in-picture; encrypted-media"></iframe></div>')


def media_tag(m: Media) -> str:
    if m.kind == "video" and (iv := video_embed(m)):
        return iv
    if m.kind == "video":
        a = " controls" + (" autoplay" if m.autoplay else "") + (" loop" if m.loop else "") + (" muted" if m.muted else "") + " playsinline"
        return f'<video class="pimg" src="{attr(m.src)}"' + (f' poster="{attr(m.poster)}"' if m.poster else "") + f'{a} data-slot="{attr(m.slot)}"></video>'
    if m.kind == "audio":
        return f'<audio class="mediaa" src="{attr(m.src)}" controls data-slot="{attr(m.slot)}"></audio>'
    cap = IMG_CAP.get(m.size)
    st = f' style="max-height:{cap}px;width:auto;max-width:100%;object-fit:contain"' if cap else ""
    return (f'<img class="pimg zoom" src="{attr(m.src)}" data-slot="{attr(m.slot)}" data-h="{m.height}" alt="{attr(m.alt)}" title="Clic para ver a tamaño real"{st}>')


def stat_html(s, i: int, ctx: Ctx, card: bool, ident: str = "", lbl_id: str = "") -> str:
    v = s.value
    if s.bind:
        b = ctx.bind(s.bind)
        if b is not None:
            v = b
    long_ = " long" if s.long else ""
    if s.animate and isinstance(v, (int, float)):
        pre = f' data-pre="{attr(s.prefix)}"' if s.prefix else ""
        suf = f' data-suf="{attr(s.suffix)}"' if s.suffix else ""
        n = f'<span class="num{long_}"{ident} data-to="{int(v)}"{pre}{suf}>{esc(num_text(v, s.prefix, s.suffix))}</span>'
    else:
        n = f'<span class="num{long_}"{ident}>{esc(num_text(v, s.prefix, s.suffix))}</span>'
    lbl = f'<span class="lbl"{lbl_id}>{esc(s.label)}</span>'
    if card:
        mb = ""
        if getattr(s, "flow_button", ""):   # botón que abre la ventana del flujo de trabajo (la misma de la casilla «Flujo de trabajo»)
            mb = f'<button type="button" class="st-btn" data-ptbtn>{esc(s.flow_button)} ▸</button>'
        elif getattr(s, "modal", None):   # la cifra lleva un botón que abre una ventana con las casillas de Stat.modal
            m = s.modal
            pid = "stPP" + re.sub(r"\W", "", ctx.path or "x") + str(i)
            src = "" if ctx.edit else (f'<div class="rs-pp" id="{pid}"><div class="rs-pp-src" data-title="{attr(m.modal_title or m.label)}" data-size="{m.size}">'
                                       f'{render_list(m.blocks, ctx, (ctx.path or "") + f".items.{i - 1}.modal.blocks")}</div></div>')
            mb = f'<button type="button" class="st-btn rs-pp-go" data-pp="{pid}">{esc(m.label)} ▸</button>{src}'
        return f'<div class="card stat{" st-mod" if mb else ""}" data-r style="--i:{i}">{n}{lbl}{mb}</div>'
    return f'<div class="stat">{n}{lbl}</div>'


def r_stat_grid(b: StatGrid, ctx: Ctx) -> str:
    cards = "".join(stat_html(s, k + 1, ctx, True) for k, s in enumerate(b.items))
    return f'<div class="grid g4" style="grid-template-columns:repeat(auto-fit,minmax({b.min_width}px,1fr));margin-bottom:24px">{cards}</div>'


def r_row_list(b: RowList, ctx: Ctx) -> str:
    h = (f'<div class="bar-h" data-r>{esc(b.header)}</div>' if b.header else "") + f'<div class="evh"><span>{esc(b.columns[0])}</span><span>{esc(b.columns[1])}</span></div><div class="rows">'
    for k, it in enumerate(b.items):
        ps = "".join(f"<p>{rich(x)}</p>" for x in it.text.split("\n"))
        bar = (f'<div class="bar" style="--w:{it.bar_pct:g}%;margin-top:10px"><i style="background:{VAR.get(it.bar_color, "var(--blue)")}"></i></div>'
               if it.bar_pct is not None else "")
        h += (f'<div class="row" data-r style="--i:{k + 1}"><div class="n">{esc(it.n)}</div><div><b class="t">{esc(it.title)}</b>{ps}{bar}</div>'
              f'<div class="ev">{esc(it.evidence)}</div></div>')
    return h + "</div>"


def r_note_list(b: NoteList, ctx: Ctx) -> str:
    li = "".join(f"<li>{rich(x)}</li>" for x in b.items)
    hd = f'<div class="bar-h" style="margin-top:22px" data-r>{esc(b.header)}</div>' if b.header else ""
    return f'{hd}<div class="obs" data-r><ul>{li}</ul></div>'


def r_card_list(b: CardList, ctx: Ctx) -> str:
    li = "".join(f"<li>{rich(x)}</li>" for x in b.items)
    if b.style == "checks":
        t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
        return f'{t}<div class="card" data-r><ul class="checks">{li}</ul></div>'
    cls = "warnl" if b.style == "warn" else "plain"
    t = f"<h3>{esc(b.title)}</h3>" if b.title else ""
    return f'<div class="card" data-r style="margin-top:18px">{t}<ul class="{cls}">{li}</ul></div>'


def viz_spec(viz: str, value: float, label: str) -> str:
    """Un porcentaje dibujado con el motor de gráficos (en vez del anillo original)."""
    spec = {"kind": viz, "labels": [label or "Avance"], "series": [{"name": label or "Avance", "values": [value], "color": "auto"}], "unit": "%", "max": 100,
            "height": 190, "show_legend": False, "show_values": True, "target": [], "events": [], "links": [], "totals": [], "forecast_labels": [], "bins": 0, "forecast": 0}
    return json.dumps(spec, ensure_ascii=False, separators=(",", ":"))


def r_ring(b: RingCard, ctx: Ctx) -> str:
    c = CLS.get(b.color) or semc(b.value, ctx.th)
    v = f"{b.value:g}"
    return (f'<div class="card" data-r style="--i:1;display:flex;gap:22px;align-items:center;flex-wrap:wrap">'
            + (f'<div class="rs-chart" style="width:min(100%,260px);flex:none" data-spec="{attr(viz_spec(b.viz, b.value, ""))}"></div>' if b.viz != "ring" else
               f'<div class="ring big sg-{c}" data-p="{v}"><div><span class="num" data-to="{int(b.value)}" data-suf="%">{int(b.value)}%</span></div></div>')
            + f'<p style="flex:1;min-width:180px;font-weight:700;font-size:16px">{esc(b.text)}</p></div>')


def r_status_list(b: StatusList, ctx: Ctx) -> str:
    t = f"<h3>{esc(b.title)}</h3>" if b.title else ""
    items = "".join(
        f'<div class="arl-i" style="border-left-color:{VAR[i.color]}"><b class="num" style="font-size:34px;color:{VAR[i.color]}">{esc(i.value)}</b><span>{rich(i.text)}</span></div>'
        for i in b.items)
    return f'<div class="card" data-r style="--i:2">{t}<div class="arl">{items}</div></div>'


def r_numbered(b: NumberedCards, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    cards = ""
    for k, it in enumerate(b.items):
        if it.tone == "violet":
            cards += f'<div class="card t4" data-r style="--i:{k + 1}"><p style="font-size:14px">{rich(it.text)}</p></div>'
        else:
            cards += f'<div class="card salert" data-r style="--i:{k + 1}"><span class="sn">{esc(it.n)}</span><p>{esc(it.text)}</p></div>'
    return f'<div class="sec">{t}<div class="grid g3">{cards}</div></div>'


def r_step_cards(b: StepCards, ctx: Ctx) -> str:
    def idup(k):   # modo edición: botón para duplicar solo este paso dentro del mismo contenedor
        return (f'<button class="rs-idup" type="button" data-idup="{attr(ctx.path)}.items.{k}" title="Duplicar solo este paso (queda debajo, con la misma imagen)">⧉ Duplicar paso</button>'
                if ctx.edit and ctx.path else "")
    def iemb(k):
        return (f'<button class="rs-idup rs-iemb" type="button" data-iemb="{attr(ctx.path)}.items.{k}" title="Sube una imagen, video o audio debajo del texto de este paso">🖼 Imagen/video</button>'
                if ctx.edit and ctx.path else "")
    steps = "".join(
        f'<div class="step" data-r style="--i:{k + 1}">{idup(k)}{iemb(k)}<div class="big">{esc(s.n)}</div><span class="tag">{esc(s.tag)}</span><br><span class="date">{esc(s.date)}</span><h4>{esc(s.title)}</h4><p>{esc(s.text)}</p>'
        + (media_img(s.embed, "font-size:12px;font-weight:600;margin-top:8px") if s.embed else "") + '</div>'
        for k, s in enumerate(b.items))
    fig = media_img(b.media, "font-size:12px;font-weight:600;margin-top:8px") if b.media else ""
    hd = f'<div class="bar-h" data-r>{esc(b.header)}</div>' if b.header else ""
    return f'{hd}<div class="eg">{fig}<div class="steps stc">{steps}</div></div>'


def r_link_cards(b: LinkCards, ctx: Ctx) -> str:
    cards = ""
    for k, c in enumerate(b.items):
        bt = c.button
        if bt.disabled:
            btn = f'<span class="lbtn off">{esc(bt.label)}</span>'
        else:
            pend = f' data-pending="{attr(bt.note)}"' if bt.note else ""
            btn = f'<a class="lbtn" href="{attr(bt.url)}" target="_blank" rel="noopener noreferrer"{pend}>{esc(bt.label)}</a>'
        cards += (f'<div class="card lcard" data-r style="--i:{k + 1}"><div class="lnum">{esc(c.n)}</div><h3>{esc(c.title)}</h3>'
                  f'<p class="muted">{esc(c.text)}</p>{btn}</div>')
    return f'<div class="grid g3">{cards}</div>'


def r_gallery(b: Gallery, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    figs = "".join(media_img(m, "font-size:12px;font-weight:700;margin-top:8px;text-align:center", f' style="--i:{k + 1}"') for k, m in enumerate(b.items))
    side = ""
    if b.side_card:
        li = "".join(f"<li>{rich(x)}</li>" for x in b.side_card.items)
        side = f'<div class="card" data-r style="--i:3"><h3>{esc(b.side_card.title)}</h3><ul class="plain" style="margin-top:10px">{li}</ul></div>'
    ancho = b.layout == "ancho" or (b.layout == "auto" and not b.side_card)   # sin tarjeta lateral la galería ocupa todo el ancho
    solo = " solo" if ancho else ""
    gs = f' style="grid-template-columns:repeat({b.cols},minmax(0,1fr))"' if b.cols else ""
    return f'<div class="sec">{t}<div class="split2{solo}"><div class="qrgrid"{gs}>{figs}</div>{side}</div></div>'


def r_table(b: Table, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    head = "".join(f"<th>{esc(c.label)}</th>" for c in b.columns)
    body = ""
    for r in b.rows:
        body += "<tr>"
        for ci, c in enumerate(b.columns):
            v = r.get(c.key, "")
            if c.format == "pill":
                cell = f'<span class="tag-v">{esc(v)}</span>'
            elif c.format == "pct_bar":
                n = pct_num(v)
                if n is None:
                    cell = "—"
                else:
                    k = semc(n, ctx.th)
                    cell = f'<div class="pc sg-{k}"><div class="bar sg-{k}" style="--w:{n:g}%"><i></i></div><b class="sgt">{n:g}%</b></div>'
            elif c.format == "money" or c.format == "number":
                cell = f'<span class="cn">{esc(v)}</span>'
            else:
                cell = esc(v)
            if ci == 0 and c.format == "text":
                cell = f"<b>{cell}</b>"
            body += f"<td>{cell}</td>"
        body += "</tr>"
    return f'{t}<div class="tw" data-r><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'


def r_plants(b: Plants, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    return f'{t}<div id="perBox"></div>'


def _plain(ctx, k: str) -> str:
    return ctx.rep.meta.texts.get(k) or TEXTS[k][0]


def r_plant_card(b: PlantCard, ctx: Ctx) -> str:
    pr, va = b.provistos, b.vacantes
    t = pr + va
    a = pr / t * 100 if t else 0
    if b.viz != "bars":
        spec = {"kind": b.viz, "labels": [_plain(ctx, "per.prov"), _plain(ctx, "per.vac")], "series": [{"name": b.label, "values": [pr, va], "color": "auto"}], "unit": "", "max": None,
                "height": 190, "show_legend": True, "show_values": True, "target": [], "events": [], "links": [], "totals": [], "forecast_labels": [], "bins": 0, "forecast": 0}
        viz = f'<div class="rs-chart" data-spec="{attr(json.dumps(spec, ensure_ascii=False, separators=(",", ":")))}"></div>'
    else:
        viz = (f'<div class="bar stack" style="height:14px;margin:16px 0 14px"><i style="--w:{a:.2f}%;background:var(--blue)"></i>'
               f'<i style="--w:{100 - a:.2f}%;background:var(--yellow)"></i></div>')
    return (f'<div class="card stat" data-r style="--i:1"><span class="num" data-to="{t}">{t}</span><span class="lbl" style="font-weight:700;color:var(--head)">{esc(b.label)}</span>{viz}'
            f'<div class="legend"><div><i style="background:var(--blue)"></i><b class="num" data-to="{pr}">{pr}</b> {T(ctx, "per.prov")}</div>'
            f'<div><i style="background:var(--yellow)"></i><b class="num" data-to="{va}">{va}</b> {T(ctx, "per.vac")}</div></div></div>')


def r_html(b: HtmlBlock, ctx: Ctx) -> str:
    return b.html


def r_slides(b: SlidesBlock, ctx: Ctx) -> str:
    from .slides import render_slides
    return render_slides(b, foto, edit=ctx.edit, titulo=b.title or "Presentación")


def r_banner(b: BannerBlock, ctx: Ctx) -> str:
    src = foto(b.image) or foto(ctx.rep.meta.theme.palace_url) or foto("@palacio:fronton")   # propia → la del informe → la incluida
    img = f'url("{src}")'
    k = f'<div class="rs-bn-k">{esc(b.kicker)}</div>' if b.kicker else ""
    acc = f' <em>{esc(b.accent)}</em>' if b.accent else ""
    h = f'<h2 class="rs-bn-h">{esc(b.title or "")}{acc}</h2>' if (b.title or b.accent) else ""
    sub = f'<div class="rs-bn-s">{esc(b.subtitle)}</div>' if b.subtitle else ""
    cs = ""
    for c in b.counters:
        v = c.value
        n = int(v) if isinstance(v, (int, float)) and float(v).is_integer() else (int(v) if isinstance(v, str) and v.strip().isdigit() else None)
        num = f'<b data-n="{n}">{n}</b>' if n is not None else f"<b>{esc(v)}</b>"
        cs += f"<span>{num}<small>{esc(c.label)}</small></span>"
    cs = f'<div class="rs-bn-c">{cs}</div>' if cs else ""
    key = '<div class="rs-bn-key"></div>' if b.greca else ""
    tri = '<div class="rs-bn-tri"><i></i><i></i><i></i></div>' if b.tricolor else ""
    return (f'<div class="rs-bn{" has-c" if cs else ""}" style="--bn-img:{attr(img)}"><div class="rs-bn-ph"><div class="rs-bn-bg"></div>'
            f'<div class="rs-bn-t">{k}{h}{sub}</div>{cs}</div>{key}{tri}</div>')


def r_callout(b: Callout, ctx: Ctx) -> str:
    return f'<div class="card win" data-r style="--i:1"><h3>{esc(b.heading)}</h3><p style="font-size:14px">{rich(b.text)}</p></div>'


_OK_TAGS = {"p", "div", "br", "b", "strong", "i", "em", "u", "s", "strike", "del", "ul", "ol", "li", "h3", "h4", "a", "span", "font", "blockquote", "sub", "sup"}
_ALIGN = {"left", "right", "center", "justify"}
_FONT_SZ = {"1": ".75em", "2": ".9em", "3": "1em", "4": "1.2em", "5": "1.5em", "6": "2em", "7": "2.6em"}
_COLOR = re.compile(r"^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*(,\s*[\d.]+\s*){2,3}\)|[a-zA-Z]{3,20})$")


def clean_html(raw: str) -> str:
    """Deja pasar solo el formato permitido del editor (negrilla, listas, color, tamaño, alineación, enlaces); todo lo demás se descarta."""
    from bs4 import BeautifulSoup, Comment
    soup = BeautifulSoup(raw or "", "html.parser")
    for c in soup.find_all(string=lambda x: isinstance(x, Comment)):
        c.extract()
    for t in soup.find_all(True):
        if t.name in ("script", "style", "iframe", "object", "embed", "form", "input", "button", "svg", "math", "head", "title", "meta", "link"):
            t.decompose()
    for t in list(soup.find_all(True)):
        if t.name not in _OK_TAGS:
            t.unwrap()
            continue
        keep: dict[str, str] = {}
        st = []
        for part in (t.get("style") or "").split(";"):
            if ":" not in part:
                continue
            k, v = (x.strip().lower() for x in part.split(":", 1))
            if k == "color" and _COLOR.match(v):
                st.append(f"color:{v}")
            elif k == "font-size" and re.fullmatch(r"\d{1,3}(\.\d+)?(px|em|rem|%)", v):
                st.append(f"font-size:{v}")
            elif k == "text-align" and v in _ALIGN:
                st.append(f"text-align:{v}")
            elif k == "font-weight" and v in ("bold", "700", "800", "900"):
                st.append("font-weight:700")
            elif k == "font-style" and v == "italic":
                st.append("font-style:italic")
            elif k == "text-decoration" and re.fullmatch(r"(underline|line-through)( (underline|line-through))?", v):
                st.append(f"text-decoration:{v}")
        if t.name == "font":
            if t.get("color") and _COLOR.match(t["color"].strip()):
                st.append(f"color:{t['color'].strip()}")
            if t.get("size") in _FONT_SZ:
                st.append(f"font-size:{_FONT_SZ[t['size']]}")
            t.name = "span"
        if t.name == "a":
            h = safe_href(t.get("href", ""))
            if h:
                keep["href"] = h
                keep["target"] = "_blank"
                keep["rel"] = "noopener noreferrer"
        if t.get("align") in _ALIGN:
            st.append(f"text-align:{t['align']}")
        if st:
            keep["style"] = ";".join(dict.fromkeys(st))
        t.attrs = keep
    return str(soup)


def r_text(b: TextBlock, ctx: Ctx) -> str:
    if b.html.strip():
        fs = "19px" if b.size == "grande" else "16px"
        t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
        return f'<div class="rs-txt rs-rich" data-r style="font-size:{fs}">{t}{clean_html(b.html)}</div>'
    fs = "19px" if b.size == "grande" else "16px"
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    ps = "".join(f'<p data-r style="font-size:{fs};line-height:1.65;margin:0 0 .8em">{rich(x)}</p>' for x in re.split(r"\n\s*\n", b.text.strip()) if x.strip())
    return f'<div class="rs-txt">{t}{ps}</div>'


def safe_href(u: str) -> str:
    """Solo enlaces seguros: http(s), mailto, tel, rutas y anclas; una dirección sin esquema se completa con https://."""
    u = (u or "").strip()
    if not u:
        return ""
    if re.match(r"^(https?:|mailto:|tel:|/|#)", u, re.I):
        return u
    if re.match(r"^[a-z][a-z0-9+.-]*:", u, re.I):   # javascript:, data:, etc.
        return ""
    return "https://" + u


def r_link(b: LinkBlock, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    jc = {"left": "flex-start", "center": "center", "right": "flex-end"}[b.align]
    out = ""
    for k, it in enumerate(b.items):
        href = safe_href(it.url)
        ext = ' target="_blank" rel="noopener noreferrer"' if href.startswith("http") else ""
        pend = ' title="Falta pegar el enlace"' if not href else ""
        a = f'href="{attr(href)}"{ext}' if href else ""
        desc = f'<span class="muted lk-d">{esc(it.text)}</span>' if it.text else ""
        if b.variant == "tarjeta":
            tag = "a" if href else "div"
            out += (f'<{tag} class="card lk-card{" off" if not href else ""}" data-r style="--i:{k + 1}" {a}{pend}><h3>{esc(it.label)}</h3>{desc}'
                    f'<span class="lk-go">{"Abrir ↗" if href else "Sin enlace"}</span></{tag}>')
        elif b.variant == "texto":
            out += f'<div class="lk-one"><a class="lk-txt{" off" if not href else ""}" data-r {a}{pend}>{esc(it.label)}{" ↗" if href else ""}</a>{desc}</div>'
        else:
            btn = f'<a class="lbtn" data-r {a}>{esc(it.label)}</a>' if href else f'<span class="lbtn off"{pend}>{esc(it.label)}</span>'
            out += f'<div class="lk-one">{btn}{desc}</div>'
    return f'<div class="rs-links">{t}<div class="lk-row" style="justify-content:{jc}">{out}</div></div>'


_DATE = r"(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}/\d{1,2}/\d{4})"


def _iso(d: str) -> str:
    """2026-12-5 o 05/12/2026 (día/mes/año, como se escribe en Colombia) → 2026-12-05; vacío si no es una fecha real."""
    import datetime as _dt
    d = d.strip()
    try:
        if "/" in d:
            dd, mm, yy = (int(x) for x in d.split("/"))
        else:
            yy, mm, dd = (int(x) for x in d.split("-"))
        return _dt.date(yy, mm, dd).isoformat()
    except (ValueError, TypeError):
        return ""


def parse_agenda(text: str) -> tuple[list[dict], list[str]]:
    """Texto plano → (eventos, líneas que no se entendieron). Línea: fecha | título | detalle | categoría."""
    evs, bad = [], []
    for raw in (text or "").splitlines():
        ln = raw.strip()
        if not ln or ln.startswith("#"):
            continue
        parts = [x.strip() for x in ln.split("|")]
        m = re.match(rf"^{_DATE}\s*(?:\.\.|–|—|-|a)\s*{_DATE}$", parts[0]) or re.match(rf"^{_DATE}$", parts[0])
        if not m or len(parts) < 2 or not parts[1]:
            bad.append(ln)
            continue
        a = _iso(m.group(1)); z = _iso(m.group(2)) if m.lastindex and m.lastindex > 1 else a
        if not a or not z:
            bad.append(ln)
            continue
        if z < a:
            a, z = z, a
        evs.append({"d": a, "e": z, "t": parts[1], "x": parts[2] if len(parts) > 2 else "", "c": parts[3] if len(parts) > 3 else ""})
    evs.sort(key=lambda e: (e["d"], e["t"]))
    return evs, bad


def r_agenda(b: AgendaBlock, ctx: Ctx) -> str:
    evs, bad = parse_agenda(b.text)
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    mes = b.month if re.match(r"^\d{4}-\d{2}$", b.month or "") else (evs[0]["d"][:7] if evs else "")
    spec = json.dumps({"ev": evs, "mes": mes, "vista": b.vista}, ensure_ascii=False, separators=(",", ":"))
    warn = ""
    if bad:
        warn = ('<div class="rs-ag-bad">No se entendieron estas líneas (formato: <b>2026-12-05 | Título | Detalle | Categoría</b>): '
                + "; ".join(esc(x) for x in bad[:4]) + ("…" if len(bad) > 4 else "") + "</div>")
    fallback = "".join(f"<li><b>{esc(e['d'])}</b> {esc(e['t'])}</li>" for e in evs)
    return f'<div class="rs-agenda">{t}<div class="rs-ag" data-spec="{attr(spec)}"><ul class="rs-ag-fb">{fallback}</ul></div>{warn}</div>'


def r_heading(b: Heading, ctx: Ctx) -> str:
    if ctx.edit and not (b.title or "").strip():   # sin título no quedaría nada que tocar: se deja un marcador para poder seleccionarla
        return '<h3 class="st rs-notitle" data-r style="opacity:.55;border:2px dashed var(--border);border-radius:10px;padding:8px 12px;font-weight:600">(Sin título · haz clic y escribe uno)</h3>'
    if not (b.kicker or b.subtitle or b.size or b.align or b.line):
        return f'<h3 class="st" data-r>{esc(b.title or "")}</h3>'
    cls = f'ht ht-{b.size or "mediano"} ht-{b.align or "izquierda"}' + (" ht-line" if b.line else "")
    return (f'<div class="{cls}" data-r>' + (f'<div class="ht-k">{esc(b.kicker)}</div>' if b.kicker else "")
            + f'<h3 class="st">{esc(b.title or "")}</h3>' + (f'<p class="ht-s">{esc(b.subtitle)}</p>' if b.subtitle else "") + "</div>")


def pt_counts(w: Workflow) -> dict:
    c = {"ejecutado": 0, "proceso": 0, "espera": 0}
    for s in w.steps:
        c[s.status] += 1
    return c


def r_workflow(b: Workflow, ctx: Ctx) -> str:
    c = pt_counts(b)
    return (f'<div class="card ptcard" data-r style="--i:1"><div class="ptico">▤</div><h3 class="st" style="margin-bottom:8px">{esc(b.heading)}</h3>'
            f'<p class="muted" style="font-size:14px">{esc(b.teaser)}</p><div class="mini"><span class="s-ejecutado"><i class="sd"></i><b class="ptm-ej">{c["ejecutado"]}</b> {T(ctx, "wf.ejecutado")}</span>'
            f'<span class="s-proceso"><i class="sd"></i><b class="ptm-pr">{c["proceso"]}</b> {T(ctx, "wf.proceso")}</span><span class="s-espera"><i class="sd"></i><b class="ptm-es">{c["espera"]}</b> {T(ctx, "wf.espera")}</span></div>'
            f'<button class="lbtn" id="ptBtn" data-ptbtn type="button" data-href="{attr(b.link)}">{esc(b.button_label)}</button></div>')


def r_agreement(b: Agreement, ctx: Ctx) -> str:
    return '<div class="sec" data-acu><div id="acuBox" class="acu"></div></div>'


def r_activities(b: Activities, ctx: Ctx) -> str:
    ph = attr(ctx.rep.meta.texts.get("act.buscar") or TEXTS["act.buscar"][0])
    th = "".join(f"<th{s}>{T(ctx, k)}</th>" for k, s in (("act.h_medida", ""), ("act.h_actividad", ""), ("act.h_period", ""), ("act.h_pct", ""), ("act.h_fecha", ""), ("act.h_obs", ""), ("act.h_valor", ' style="text-align:right"')))
    return (f'<div class="bar-h">{esc(b.title or "ACTIVIDADES")}</div>'
            f'<div class="tools" style="padding-top:16px"><input class="srch" id="srch" type="search" placeholder="{ph}" aria-label="Buscar actividad">'
            f'<button class="fbtn on" data-f="all" type="button">{T(ctx, "act.f_todas")}</button><button class="fbtn" data-f="zero" type="button">{T(ctx, "act.f_cero")}</button>'
            f'<button class="fbtn" data-f="val" type="button">{T(ctx, "act.f_val")}</button></div>'
            f'<div class="tw"><table class="act-tb"><thead><tr>{th}</tr></thead>'
            '<tbody id="tb"></tbody></table></div>')


def r_budget(b: Budget, ctx: Ctx) -> str:
    a = ctx.acts.get(b.source) or next(iter(ctx.acts.values()), None)
    if a is None:
        return (f'<div class="bar-h">{esc(b.title or "PRESUPUESTO")}</div>'
                '<div class="rs-empty" style="padding:14px;opacity:.7">Este bloque de presupuesto no tiene un bloque de actividades '
                f'con id «{esc(b.source)}». Agrega uno o cambia el «source».</div>')
    tot = f' data-total="{attr(a.total)}"' if a.total.strip() else ""
    vz = f' data-viz="{b.viz}"' if b.viz != "donut" else ""
    return f'<div class="bar-h">{esc(b.title or "PRESUPUESTO")}</div><div id="presBox" data-budget="{attr(a.budget)}"{tot}{vz} data-totlabel="{attr(a.total_label)}"></div>'


def r_calendar(b: CalendarBlock, ctx: Ctx) -> str:
    return f'<div class="bar-h">{esc(b.title or "CALENDARIO")}</div><div id="calBox" style="padding-top:16px"></div>'


def r_proposals(b: Proposals, ctx: Ctx) -> str:
    h = ""
    if "ancheta" in b.show:
        img = media_tag(b.ancheta_media) if b.ancheta_media else ""
        h += f'<div class="bar-h">{esc(b.ancheta_title)}</div><div class="split" style="padding:16px 0 26px"><div id="ancBox"></div>{img}</div>'
    if "velitas" in b.show:
        img = media_tag(b.velitas_media) if b.velitas_media else ""
        note = f'<div class="note">{esc(b.velitas_note)}</div>' if b.velitas_note else ""
        h += f'<div class="bar-h">{esc(b.velitas_title)}</div><div class="split" style="padding-top:16px"><div><div id="velBox"></div>{note}</div>{img}</div>'
    return h


def r_chart(b: Chart, ctx: Ctx) -> str:
    spec = b.model_dump(mode="json", exclude={"id", "title", "hidden", "type", "caption", "span", "bg", "fg", "tints", "ancho_px", "alto_min", "relleno", "radio", "borde", "borde_color", "desp_x", "desp_y", "capa", "sombra", "alinear"})
    h = f"<h3>{esc(b.title)}</h3>" if b.title else ""
    cap = f'<p class="cap">{esc(b.caption)}</p>' if b.caption else ""
    return f'<div class="card chart-card" data-r>{h}<div class="rs-chart" data-spec="{attr(json.dumps(spec, ensure_ascii=False, separators=(",", ":")))}"></div>{cap}</div>'


def r_media(b: MediaBlock, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    cap = f'<figcaption class="muted" style="font-size:12px;font-weight:600;margin-top:8px">{esc(b.media.caption)}</figcaption>' if b.media.caption else ""
    return f'{t}<figure data-r{fig_style(b.media)}>{media_tag(b.media)}{cap}</figure>'


def ctr_chip(ctx: Ctx, nombre: str, vacio: bool) -> str:
    """Modo edición: etiqueta del contenedor con botón para quitarlo (aunque esté vacío y no tenga nada que seleccionar)."""
    if not (ctx.edit and ctx.path):
        return ""
    est = "vacío" if vacio else "con casillas"
    return (f'<div class="rs-ctr"><span>▢ {nombre} · {est}</span>'
            f'<button type="button" class="rs-cdel" data-cdel="{attr(ctx.path)}" data-vacio="{1 if vacio else 0}" title="Quitar este contenedor">✕ Quitar contenedor</button></div>')


def r_group(b: Group, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    inner = render_list(b.blocks, ctx, f"{ctx.path}.blocks") + add_slot(ctx, f"{ctx.path}.blocks")
    return f'{t}{ctr_chip(ctx, "Grupo", not b.blocks)}<div class="rs-grp">{inner}</div>' if ctx.edit else f"{t}{inner}"


def r_popup(b: PopupBlock, ctx: Ctx) -> str:
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    inner = render_list(b.blocks, ctx, f"{ctx.path}.blocks")
    ttl = esc(b.modal_title or b.label)
    if ctx.edit:   # al editar, el contenido de la ventana se ve y se edita aquí mismo, dentro de un marco
        trig = f'<div class="rs-pp-prev"><b>{esc(b.icon)} {esc(b.label)}</b><span>{esc(b.teaser)}</span></div>'
        return (f'{t}{trig}{ctr_chip(ctx, "Ventana emergente", not b.blocks)}<div class="rs-pp-edit"><div class="rs-pp-h">Contenido de la ventana «{ttl}» (en el informe se abre al hacer clic)</div>'
                f'{inner}{add_slot(ctx, f"{ctx.path}.blocks")}</div>')
    src = f'<div class="rs-pp-src" data-title="{attr(b.modal_title or b.label)}" data-size="{b.size}">{inner}</div>'
    if b.variant == "boton":
        trig = f'<button type="button" class="lbtn rs-pp-go" data-r>{esc(b.label)}</button>'
    elif b.variant == "texto":
        trig = f'<button type="button" class="lk-txt rs-pp-go" data-r>{esc(b.label)} ↗</button>'
    else:
        tz = f'<p class="muted" style="font-size:14px">{esc(b.teaser)}</p>' if b.teaser else ""
        trig = (f'<div class="card rs-pp-card rs-pp-go" data-r tabindex="0" role="button"><div class="ptico">{esc(b.icon)}</div><h3 class="st" style="margin-bottom:6px">{esc(b.label)}</h3>{tz}'
                f'<span class="lk-go">Abrir ↗</span></div>')
    return f'<div class="rs-pp">{t}{trig}{src}</div>'


def r_mosaico(b: Grid, ctx: Ctx) -> str:
    """Grid con disposición: las 17 disposiciones del diseño Tricolor, cada zona con sus casillas y su «+ Agregar casilla»."""
    from .slides import DISENOS
    cols, rows, areas, n, _, _ = DISENOS[b.disposicion]
    zonas = [list(c) for c in b.columns]
    while len(zonas) < n:
        zonas.append([])
    for extra in zonas[n:]:   # si el diseño tiene menos zonas que columnas guardadas, lo que sobra se muestra al final de la última zona (nada se pierde)
        zonas[n - 1] += extra
    celdas = ""
    for i in range(n):
        base = f"{ctx.path}.columns.{i}"
        fondo = (b.fondos or [])[i] if i < len(b.fondos or []) else "tarjeta"
        inner = render_list(zonas[i], ctx, base) + add_slot(ctx, base) if i < len(b.columns) else (add_slot(ctx, base) if ctx.edit else "")
        celdas += f'<div class="mc mf-{fondo}" style="grid-area:z{i + 1}">{inner}</div>'
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    stl = f"grid-template-columns:{cols};grid-template-rows:{rows};grid-template-areas:{' '.join(chr(39) + a + chr(39) for a in areas)};gap:{14 if b.espacio is None else b.espacio}px"
    return f'{t}{ctr_chip(ctx, "Mosaico", not any(b.columns))}<div class="mos" style="{stl}">{celdas}</div>'


def r_grid(b: Grid, ctx: Ctx) -> str:
    if b.disposicion:
        return r_mosaico(b, ctx)
    t = f'<h3 class="st" data-r>{esc(b.title)}</h3>' if b.title else ""
    cols = ""
    for ci, col in enumerate(b.columns):
        inner = render_list(col, ctx, f"{ctx.path}.columns.{ci}") + add_slot(ctx, f"{ctx.path}.columns.{ci}")
        cols += f"<div>{inner}</div>" if ci == 0 else f'<div class="stk">{inner}</div>'
    sec = " sec" if not b.title else ""
    return f'{t}{ctr_chip(ctx, "Columnas", not any(b.columns))}<div class="grid g2{sec}">{cols}</div>'


R = {StatGrid: r_stat_grid, RowList: r_row_list, NoteList: r_note_list, CardList: r_card_list, RingCard: r_ring, StatusList: r_status_list,
     NumberedCards: r_numbered, StepCards: r_step_cards, LinkCards: r_link_cards, Gallery: r_gallery, Table: r_table, Plants: r_plants, PlantCard: r_plant_card, Callout: r_callout, Heading: r_heading, TextBlock: r_text, LinkBlock: r_link, AgendaBlock: r_agenda, HtmlBlock: r_html, BannerBlock: r_banner, SlidesBlock: r_slides,
     Workflow: r_workflow, Agreement: r_agreement, Activities: r_activities, Budget: r_budget, CalendarBlock: r_calendar,
     Proposals: r_proposals, Chart: r_chart, Infografia: r_infografia, Lienzo: r_lienzo, MapaNodos: r_mapa_nodos, Acordeon: r_acordeon, Icono: r_icono, MediaBlock: r_media, Grid: r_grid, Group: r_group, PopupBlock: r_popup}


SPAN_W = {"1/2": "calc(50% - 10px)", "1/3": "calc(33.333% - 14px)", "2/3": "calc(66.666% - 7px)", "1/4": "calc(25% - 15px)", "3/4": "calc(75% - 5px)"}


def render_list(blocks, ctx: Ctx, base: str, only=None) -> str:
    """Dibuja una lista de casillas; las consecutivas con ancho parcial se agrupan en una fila."""
    out, row = [], []

    def flush():
        nonlocal row
        if row:
            out.append('<div class="rs-row">' + "".join(row) + "</div>")
            row = []
    for i, b in enumerate(blocks):
        if only is not None and not only(b):
            continue
        h = render_block(b, ctx, f"{base}.{i}")
        if not h:
            continue
        if b.hoja_nueva and re.fullmatch(r"sections\.\d+\.blocks", base):
            flush()
            out.append('<div class="hjs' + (' ed' if ctx.edit else '') + '"><span>Nueva hoja</span></div>')
        if b.span != "full":
            row.append(f'<div class="rs-c" style="flex:0 0 {SPAN_W[b.span]}">{h}</div>')
        else:
            flush()
            out.append(h)
    flush()
    return "".join(out)


def render_block(b, ctx: Ctx, path: str = "") -> str:
    if b.hidden:
        return ""
    prev, ctx.path = ctx.path, path
    try:
        out = R[type(b)](b, ctx)
    finally:
        ctx.path = prev
    if b.embed is not None:
        fig = media_img(b.embed, "font-size:12px;font-weight:600;margin-top:8px")
        if b.embed_pos == "top":
            out = fig + out
        elif b.embed_pos == "left":
            out = f'<div class="eg">{fig}<div>{out}</div></div>'
        elif b.embed_pos == "right":
            out = f'<div class="eg" style="grid-template-columns:minmax(0,1fr) minmax(240px,420px)"><div>{out}</div>{fig}</div>'
        else:
            out = out + fig
    caja = _caja(b)
    if b.bg or b.fg or b.num_color or b.font or b.escala != 100 or b.text_align or caja:
        st = caja + (f"background:{b.bg};--card:transparent;--card-h:transparent;" if b.bg else "") + (f"color:{b.fg};--text:{b.fg};--head:{b.fg};--muted:{b.fg};" if b.fg else "")
        if b.num_color:
            st += f"--numc:{b.num_color};"
        if b.font and b.font in FONTS:
            st += f"--sans:{FONTS[b.font]};font-family:{FONTS[b.font]};"
        elif b.font == "public":
            st += "--sans:'Public Sans','Segoe UI',system-ui,sans-serif;font-family:var(--sans);"
        if b.escala != 100:
            st += f"zoom:{b.escala / 100:g};"
        if b.text_align:
            st += f"text-align:{b.text_align};"
        out = f'<div class="rs-sty{" rs-nc" if b.num_color else ""}" style="{st}">{out}</div>'
    if b.anim:
        out = f'<div class="rs-an rs-an-{b.anim}">{out}</div>'
    if b.look:
        out = f'<div class="rs-lk rs-l-{b.look} rs-f{FAM.get(b.look, "l")}">{out}</div>'
    tint = f' data-tint="{attr(json.dumps([x.model_dump() for x in b.tints if x.c], ensure_ascii=False))}"' if any(x.c for x in b.tints) else ""
    if ctx.edit and path:  # modo edición: cada casilla se marca para poder seleccionarla en la vista previa
        lk = ' data-lk="1"' if b.locked else ""
        out = f'<div class="rs-b" data-bp="{attr(path)}" data-bt="{b.type}"{lk}{tint} style="display:contents">{out}</div>'
    elif tint:
        out = f'<div class="rs-t"{tint} style="display:contents">{out}</div>'
    return out


SOMBRAS = {"suave": "0 2px 8px rgba(20,36,63,.12)", "media": "0 8px 24px rgba(20,36,63,.18)", "fuerte": "0 16px 40px rgba(20,36,63,.28)"}
ALINEAR = {"izquierda": "margin-left:0;margin-right:auto;", "centro": "margin-left:auto;margin-right:auto;", "derecha": "margin-left:auto;margin-right:0;"}


def _caja(b) -> str:
    """Medidas propias de la casilla (ancho, alto, relleno, redondeo, borde, sombra); vacío si no se tocó nada."""
    st = ""
    if b.ancho_px:
        st += f"width:{b.ancho_px}px;max-width:100%;box-sizing:border-box;" + ALINEAR.get(b.alinear, "")
    if b.alto_min:
        st += f"min-height:{b.alto_min}px;"
    if b.relleno is not None:
        st += f"padding:{b.relleno}px;"
    if b.radio is not None:
        st += f"border-radius:{b.radio}px;"
    if b.borde:
        st += f"border:{b.borde}px solid {b.borde_color or 'rgba(20,36,63,.35)'};"
    if b.sombra in SOMBRAS:
        st += f"box-shadow:{SOMBRAS[b.sombra]};"
    if b.desp_x or b.desp_y:
        st += f"transform:translate({b.desp_x or 0}px,{b.desp_y or 0}px);"
        if not (b.ancho_px or b.alto_min or b.relleno is not None or b.radio is not None or b.borde or b.sombra in SOMBRAS):
            st = "padding:0;border-radius:0;margin-bottom:0;" + st   # solo se movió: que el envoltorio no cambie el aspecto
    if b.capa:
        st += f"position:relative;z-index:{b.capa};"
    return st


def add_slot(ctx: Ctx, path: str) -> str:
    return f'<div class="rs-add" data-addto="{attr(path)}">+ Agregar casilla</div>' if ctx.edit else ""


# ───────────────────────── secciones, inicio, alertas ─────────────────────────
def ptk_html(s: Section, ctx: Ctx) -> str:
    """Cifras clave de la sección (las de su tarjeta en Inicio) bajo el título, solo si se pide con cifras_titulo=true; por defecto no se repiten: viven en Inicio."""
    if s.cifras_titulo is not True or not (s.home and s.home.stats):
        return ""
    return '<div class="ptk">' + "".join(stat_html(st, 0, ctx, False) for st in s.home.stats[:3]) + "</div>"


_SKINS = {"superejecutivo2": "corp", "superejecutivo3": "duo", "superejecutivo4": "prop"}


_SINT = ("personal", "nomina", "bienestar", "comunicacion", "historias", "sst")


def sint_tipo(s: Section) -> str:
    return attr(s.id) if (s.id not in ("inicio", "alertas") and s.intro_corta is not False) else ""   # las seccion propias (p. ej. «Despacho») tambien tienen intro


def es_sup(th) -> bool:
    return th.layout.startswith("superejecutivo")


def izq_html(s: Section, ctx: Ctx, si: int) -> str:
    """Casillas que el usuario puso en la página izquierda (la del título); solo se muestran en los diseños de pliego."""
    if not es_sup(ctx.rep.meta.theme):
        return ""
    h = "".join(render_block(b, ctx, f"sections.{si}.blocks.{i}") for i, b in enumerate(s.blocks) if b.pagina == "izquierda")
    return f'<div class="ptl">{h}</div>' if h else ""


def fondo_html(f) -> str:
    """Capas de fondo de una página: foto (con opacidad y desenfoque) y degradado encima. Quedan detrás del contenido."""
    if f is None:
        return ""
    img = foto(f.src)
    capas = ""
    if img:
        fl = f"filter:blur({f.desenfoque}px);transform:scale(1.06);" if f.desenfoque else ""
        capas += (f'<i class="pgi" style="background-image:url(&quot;{attr(img)}&quot;);background-position:{f.posicion};'
                  f'background-size:{f.ajuste};opacity:{f.opacidad / 100:g};{fl}"></i>')
    if f.color1:
        c2 = f.color2 or f.color1 + "00"
        capas += f'<i class="pgg" style="background:linear-gradient({f.angulo}deg,{f.color1},{c2});opacity:{f.opacidad_degradado / 100:g}"></i>'
    return f'<div class="pgbg" aria-hidden="true">{capas}</div>' if capas else ""


_FA = {"personal": "neuronal", "nomina": "malla", "bienestar": "ondas", "comunicacion": "pulsos", "historias": "lineas", "sst": "hexagonos"}   # animación de fondo propia de cada sección


_FIGURA = {"personal": "identification-card", "nomina": "money", "bienestar": "heart", "comunicacion": "chat-circle-text", "historias": "folders", "sst": "shield-check"}   # figura de la intro de puntos de cada grupo


def sint_puntos(s: Section, th, si_t: str) -> str:
    """Atributos de la intro de puntos: estilo y figura (el ícono que arman los puntos)."""
    if not si_t:
        return ""
    estilo = s.intro_estilo or ("puntos" if th.identidad == "tricolor" else "foto")
    if estilo != "puntos":
        return ""
    nombre = s.intro_figura or _FIGURA.get(s.id, "sparkle")
    from . import iconos
    it = iconos.catalogo().get(nombre) or iconos.catalogo()["star"]
    return f' data-sest="puntos" data-sfig="{attr(it["d"])}"'


def r_section(s: Section, ctx: Ctx, si: int = 0) -> str:
    th = ctx.rep.meta.theme
    por_defecto = es_sup(th) and not s.fondo and (th.titulo_foto != "ninguna" or th.layout in _SKINS)   # foto de portada de revista en la página del título
    fondo = fondo_html(s.fondo) if s.fondo else ('<div class="pgbg pgdef" aria-hidden="true"><i class="pgi"></i></div>' if por_defecto else "")
    si_t = sint_tipo(s) if th.intros_seccion else ""
    sfoto = ""
    if si_t and s.intro_foto:
        sfoto = ' data-sfoto="none"' if s.intro_foto == "ninguna" else (f' data-sfoto="{attr(foto(s.intro_foto))}"' if foto(s.intro_foto) else "")
    h = (f'<section class="panel{" has-bg" if (s.fondo or por_defecto) else ""}" id="p-{s.id}"{f" data-sint=" + chr(34) + si_t + chr(34) if si_t else ""}{sfoto}{sint_puntos(s, th, si_t)} data-fa="{s.fondo_anim or _FA.get(s.id, "red")}">{fondo}'
         f'<div class="ptitle" data-r><div><h2 data-fp="sections.{si}.title">{esc(s.title)}</h2><p data-fp="sections.{si}.subtitle">{esc(s.subtitle)}</p>{ptk_html(s, ctx)}{izq_html(s, ctx, si)}</div></div>')
    if s.tabs:
        h += f'<div class="subnav" id="sn-{s.id}">' + "".join(
            f'<button class="sbtn{" on" if i == 0 else ""}" data-s="{attr(t.id)}"{(" data-tema=" + chr(34) + t.tema + chr(34)) if t.tema else ""} type="button" data-fp="sections.{si}.tabs.{i}.label">{esc(t.label)}</button>' for i, t in enumerate(s.tabs)) + "</div>"
        for i, t in enumerate(s.tabs):
            inner = render_list(t.blocks, ctx, f"sections.{si}.tabs.{i}.blocks") + add_slot(ctx, f"sections.{si}.tabs.{i}.blocks") if (t.blocks or not t.tabs or ctx.edit) else ""
            if t.tabs:
                inner += f'<div class="snav2" data-sn2="{attr(t.id)}">' + "".join(
                    f'<button class="sbtn{" on" if j == 0 else ""}" data-s2="{attr(u.id)}" type="button" data-fp="sections.{si}.tabs.{i}.tabs.{j}.label">{esc(u.label)}</button>' for j, u in enumerate(t.tabs)) + "</div>"
                for j, u in enumerate(t.tabs):
                    base = f"sections.{si}.tabs.{i}.tabs.{j}.blocks"
                    inner += f'<div class="sub2{" on" if j == 0 else ""}" data-sub2="{attr(u.id)}">' + render_list(u.blocks, ctx, base) + add_slot(ctx, base) + "</div>"
            th = ""
            if t.tema:
                th = (f' data-tema="{t.tema}" data-intro="{1 if t.intro else 0}" data-it="{attr(t.intro_titulo or "Navidad en Presidencia")}" data-is="{attr(t.intro_sub or t.label)}"')
                if t.tabs and t.tren:
                    th += ' data-tren="2"' if ctx.edit else ' data-tren="1"'   # 2 = en el editor: tren visible y sub-botones también
                inner += '<button type="button" class="xm-replay">✨ Ver intro</button>' if t.intro else ""
            h += f'<div class="sub{" on" if i == 0 else ""}" data-sub="{attr(t.id)}"{th}>' + inner + "</div>"
    else:
        h += render_list(s.blocks, ctx, f"sections.{si}.blocks", lambda b: b.pagina != "izquierda" or not es_sup(ctx.rep.meta.theme)) + add_slot(ctx, f"sections.{si}.blocks")
        if any(isinstance(b, Workflow) for b in _blocks(s)):
            h += '<div class="printonly" id="ptPrint"></div>'
    return h + "</section>"


HOME_IDS = {"plants.first_total": ' id="homePerPlanta"', "plants.procesos": ' id="homePerProc"', "plants.posesiones": ' id="homePerPos"', "act.total": ' id="homeTotal"'}


def r_home_card(s: Section, i: int, ctx: Ctx) -> str:
    return _home_html(s.home, s.label, s.id, i, ctx)


def _home_caja(c) -> str:
    """Medidas y colores propios de una tarjeta de Inicio; vacío si no se tocó nada.
    Fondo, color, redondeo y sombra llevan !important: los diseños los fijan con !important y lo que el usuario elige debe mandar."""
    st = ""
    if getattr(c, "cols_ancho", None):
        st += f";grid-column:span {c.cols_ancho}"
    if getattr(c, "alto_min", None):
        st += f";min-height:{c.alto_min}px"
    if getattr(c, "bg", None):
        st += f";background:{c.bg}!important"
    if getattr(c, "fg", None):
        st += f";color:{c.fg}!important;--text:{c.fg};--head:{c.fg};--muted:{c.fg};--rv:{c.fg};--gd:{c.fg}"
    if getattr(c, "radio", None) is not None:
        st += f";border-radius:{c.radio}px!important"
    if getattr(c, "relleno", None) is not None:
        st += f";padding:{c.relleno}px!important"
    if getattr(c, "sombra", None) in SOMBRAS:
        st += f";box-shadow:{SOMBRAS[c.sombra]}!important"
    return st


def _home_html(c, label: str, go: str, i: int, ctx: Ctx, xi: int = -1) -> str:
    g = f' data-go="{attr(go)}"' if go else ""
    im = f";--img:url({attr(foto(c.image))})" if foto(getattr(c, "image", "")) else ""
    h = f'<div class="card gcard"{g} data-r data-n="{i:02d}" style="--i:{i}{im}{_home_caja(c)}"><h3>{esc(c.title or label)}</h3>'
    stats = ""
    for st in c.stats:
        lid = ' id="homeTotLbl"' if st.bind == "act.total" else ""
        stats += stat_html(st, 0, ctx, False, HOME_IDS.get(st.bind or "", ""), lid)
    if len(c.stats) > 1 or c.columns:
        n = c.columns or len(c.stats)
        h += f'<div class="grid" style="grid-template-columns:{" ".join(["1fr"] * n)}">{stats}</div>'
    else:
        h += stats
    if c.text:
        h += f'<p class="muted">{esc(c.text)}</p>'
    if c.tag:
        tag = c.tag
        if "{act.budget}" in tag:
            tag = tag.replace("{act.budget}", str(ctx.bind("act.budget")))
            h += f'<p><span class="tag-v" id="homeBudget">{esc(tag)}</span></p>'
        else:
            sty = ' style="background:rgba(46,125,50,.16);color:var(--green2)"' if c.tag_tone == "green" else ""
            h += f'<p><span class="tag-v"{sty}>{esc(c.tag)}</span></p>'
    mb = ""
    m = getattr(c, "modal", None)
    if m:   # tarjeta con botón que abre una ventana (p. ej. una presentación)
        pid = f"hcPP{i}"
        mb = (f'<button type="button" class="lbtn rs-pp-go hc-btn" data-pp="{pid}">{esc(m.label)} ▸</button>'
              + ("" if ctx.edit else f'<div class="rs-pp" id="{pid}"><div class="rs-pp-src" data-title="{attr(m.modal_title or m.label)}" data-size="{m.size}">'
                 f'{render_list(m.blocks, ctx, f"meta.home_extra.{xi}.modal.blocks")}</div></div>'))
    return h + mb + ('<span class="go">Ver información →</span>' if go else "") + '</div>'


def r_inicio(ctx: Ctx) -> str:
    m = ctx.rep.meta
    vis = [s for s in ctx.rep.sections if s.home and not s.home.hidden]
    c = {"alto": 0, "medio": 0, "bajo": 0}
    for a in ctx.rep.alerts:
        c[a.level] += 1
    hid = "" if m.show_alerts else " hidden"

    def alertas(i: int) -> str:
        return (f'<div class="card gcard" data-go="alertas"{hid} data-r style="--i:{i}"><h3>Alertas de todos los grupos</h3>'
                f'<div class="mini" style="font-size:15px;gap:6px 20px"><span class="nv-alto"><i class="sd"></i><b id="h-alto">{c["alto"]}</b> alto</span><span class="nv-medio"><i class="sd"></i><b id="h-medio">{c["medio"]}</b> medio</span><span class="nv-bajo"><i class="sd"></i><b id="h-bajo">{c["bajo"]}</b> bajo</span></div>'
                '<p class="muted">Vista transversal filtrable por nivel y por grupo.</p><span class="go">Ver alertas →</span></div>')

    franja = m.show_alerts and m.alertas_bajo_titulo
    items: list[tuple[str, Any]] = [(s.id, (lambda i, s=s: r_home_card(s, i, ctx))) for s in vis]
    for k, e in enumerate(m.home_extra):
        if not e.hidden:
            items.append((e.id or f"x{k}", (lambda i, e=e, k=k: _home_html(e, "", e.go, i, ctx, k))))
    if "pt" not in m.home_hide:
        items.append(("pt", lambda i: f'<div class="card gcard" id="homePT" data-r style="--i:{i}"></div>'))
    if "pres" not in m.home_hide:
        items.append(("pres", lambda i: f'<div class="card gcard" id="homePRES" data-goto="bienestar" data-r style="--i:{i}"></div>'))
    if not franja:
        items.append(("alertas", alertas))
    pos = {k: j for j, k in enumerate(m.home_order)}   # lo que el usuario ordenó va primero; el resto sigue su orden normal
    items.sort(key=lambda t: pos.get(t[0], len(pos)))   # sort estable
    cards = "".join(fn(i + 1) for i, (_, fn) in enumerate(items))
    strip = (f'<a class="alstrip" data-go="alertas" role="button" tabindex="0" title="Ver las alertas de todos los grupos"><b>Alertas</b>'
             f'<span class="nv-alto"><i class="sd"></i><b id="h-alto">{c["alto"]}</b> alto</span><span class="nv-medio"><i class="sd"></i><b id="h-medio">{c["medio"]}</b> medio</span><span class="nv-bajo"><i class="sd"></i><b id="h-bajo">{c["bajo"]}</b> bajo</span>'
             '<em>Ver alertas →</em></a>') if franja else ""
    th = m.theme
    con_foto = es_sup(th) and (th.titulo_foto != "ninguna" or th.layout in _SKINS)   # foto en la columna izquierda de Inicio, como en las demás secciones
    fondo = '<div class="pgbg pgdef" aria-hidden="true"><i class="pgi"></i></div>' if con_foto else ""
    return (f'<section class="panel active{" has-bg" if con_foto else ""}" id="p-inicio" data-fa="red">{fondo}<div class="hero' + (' gal' if m.theme.home == 'galeria' else '') + '" data-r>'
            f'<div class="hero-qr" id="heroQr" title="Ver en el celular"><div id="qrHero" title="{attr(m.share_url)}"></div><small>Ábrelo en tu celular</small></div>'
            f'<small data-fp="meta.hero_kicker">{esc(m.hero_kicker)}</small><h2 data-fp="meta.hero_title">{esc(m.hero_title)}</h2>{strip}<p data-fp="meta.hero_text">{esc(m.hero_text)}</p><div class="hstats" id="heroStats"></div></div>'
            + hero_modals(ctx) +
            f'<div class="grid g3 sec{" gal" if m.theme.home == "galeria" else ""}" id="homeCards">{cards}</div></section>')


def hero_modals(ctx: Ctx) -> str:
    """Ventanas de las cifras de Inicio que llevan botón (Stat.modal). Quedan ocultas; el botón de la cifra las abre."""
    out = ""
    for i, x in enumerate(ctx.rep.meta.hero_stats or []):
        if x.modal:
            b = x.modal
            inner = render_list(b.blocks, ctx, f"meta.hero_stats.{i}.modal.blocks")
            out += f'<div class="rs-pp" id="heroPP{i}"><div class="rs-pp-src" data-title="{attr(b.modal_title or b.label)}" data-size="{b.size}">{inner}</div></div>'
    return out


def r_alertas(ctx: Ctx) -> str:
    c = {"alto": 0, "medio": 0, "bajo": 0}
    for a in ctx.rep.alerts:
        c[a.level] += 1
    tot = len(ctx.rep.alerts)
    names = {"personal": "Gestión de Personal", "nomina": "Nómina", "bienestar": "Bienestar", "historias": "Historias Laborales", "sst": "SST"}
    grp = '<button class="fbtn on" data-ag="all" type="button">Todos los grupos</button>' + "".join(
        f'<button class="fbtn" data-ag="{g}" type="button">{n}</button>' for g, n in names.items())
    return ('<section class="panel" id="p-alertas"><div class="ptitle" data-r><div><h2>Alertas de todos los grupos</h2><p>Vista transversal · filtra por nivel y por grupo</p></div></div>'
            '<div class="grid g4" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr));margin-bottom:22px">'
            f'<div class="card stat" data-r style="--i:1;border-top:6px solid var(--red)"><span class="num" id="al-alto" data-to="{c["alto"]}" style="color:var(--red)">{c["alto"]}</span><span class="lbl">Riesgo alto</span></div>'
            f'<div class="card stat" data-r style="--i:2;border-top:6px solid var(--yellow)"><span class="num" id="al-medio" data-to="{c["medio"]}" style="color:var(--yellow)">{c["medio"]}</span><span class="lbl">Riesgo medio</span></div>'
            f'<div class="card stat" data-r style="--i:3;border-top:6px solid var(--green2)"><span class="num" id="al-bajo" data-to="{c["bajo"]}" style="color:var(--green2)">{c["bajo"]}</span><span class="lbl">Riesgo bajo</span></div>'
            f'<div class="card stat" data-r style="--i:4"><span class="num" id="al-tot" data-to="{tot}">{tot}</span><span class="lbl">Alertas en total</span></div></div>'
            '<div class="tools"><div class="pt-grp" id="alN"><button class="fbtn on" data-an="all" type="button">Todos los niveles</button><button class="fbtn" data-an="alto" type="button">Alto</button><button class="fbtn" data-an="medio" type="button">Medio</button><button class="fbtn" data-an="bajo" type="button">Bajo</button></div>'
            '<input class="srch" id="alQ" type="search" placeholder="Buscar en las alertas…" aria-label="Buscar alertas"></div>'
            f'<div class="tools" style="margin-top:-4px"><div class="pt-grp" id="alG">{grp}</div></div>'
            '<div class="tw"><table class="al-tb"><thead><tr><th>Nivel</th><th>Grupo</th><th>Alerta</th><th></th></tr></thead><tbody id="alB"></tbody></table></div></section>')


# ───────────────────────── datos para el JS ─────────────────────────
def ji(v):
    return int(v) if float(v).is_integer() else v


def hero_items(rep: Report, ctx: "Ctx") -> list | None:
    """Cifras de arriba del Inicio: a mano, o la cifra principal de cada grupo (de su tarjeta de Inicio), o None = planta y presupuesto."""
    m = rep.meta
    if m.hero_stats is not None:
        return [({"v": x.value, "l": x.label, "p": x.prefix, "s": x.suffix} | ({"pp": f"heroPP{i}", "pb": x.modal.label} if x.modal else {})) for i, x in enumerate(m.hero_stats)]
    if m.hero_mode == "grupos":
        out = []
        for s in rep.sections:
            if s.hidden or not s.home or s.home.hidden or not s.home.stats:
                continue
            st = s.home.stats[0]
            v = ctx.bind(st.bind) if st.bind else st.value
            if v is None:
                v = st.value
            lbl = st.label if len(st.label) <= 56 else st.label[:55].rstrip() + "…"
            out.append({"v": v, "l": lbl, "p": st.prefix, "s": st.suffix})
        return out[:6] or None
    return None


def js_data(rep: Report) -> dict:
    ctx = Ctx(rep)
    d = {"HERO": hero_items(rep, ctx), "TX": dict(rep.meta.texts), "SB": {s.id: s.icon for s in rep.sections if not s.hidden and s.icon != "none"}}
    a = next(iter(ctx.acts.values()), None)
    d["BIEN"] = [[i.measure, i.name, i.frequency, ji(i.pct), i.date, i.note, i.value] for i in a.items] if a else []
    wf = next((x for s in rep.sections for x in _blocks(s) if isinstance(x, Workflow)), None)
    d["PT"] = [[s.n, s.title, s.owner, s.status, s.times, s.hours, s.other] for s in wf.steps] if wf else []
    d["AL"] = [[x.group, x.level, x.text] for x in rep.alerts]
    pr = next((x for s in rep.sections for x in _blocks(s) if isinstance(x, Proposals)), None)
    d["DEV"] = {"vac": pr.vacations if pr else [], "bon": pr.bonus if pr else [], "qui": [], "anc": pr.ancheta if pr else [], "vel": pr.velitas if pr else []}
    ag = next((x for s in rep.sections for x in _blocks(s) if isinstance(x, Agreement)), None)
    if ag:
        d["ACU"] = {"tabla": ag.table is not None, "titulo": ag.heading, "corte": ag.cutoff, "prom": ag.avg, "col": {"auto": ""}.get(ag.color, CLS.get(ag.color, "")),
                    "texto": ag.summary, "rows": [], "avances": [[x] for x in ag.progress], "aspectos": [[x] for x in ag.watch], "hitoFecha": ag.milestone_date, "hito": [[x] for x in ag.milestone]}
        if ag.viz != "ring":
            d["ACU"]["vizSpec"] = viz_spec(ag.viz, ag.avg, "")
    else:  # sin bloque de acuerdo: que no viaje el texto de muestra de la plantilla original
        d["ACU"] = {"tabla": False, "titulo": "", "corte": "", "prom": 0, "col": "", "texto": "", "rows": [], "avances": [], "aspectos": [], "hitoFecha": "", "hito": []}
    pl = ctx.plants
    if pl:
        d["PER"] = {"plantas": [[p.label, p.provistos, p.vacantes] for p in pl.plants], "procesos": pl.procesos, "procLabel": pl.procesos_label,
                    "posesiones": pl.posesiones, "posLabel": pl.posesiones_label, "logro": pl.logro}
        if pl.viz != "bars":
            d["PER"]["viz"] = pl.viz
    else:  # sin bloque de plantas completo: se arma con las plantas y cifras sueltas (o queda vacío, sin cifras de muestra)
        sp, so = ctx.sproc, ctx.spos
        d["PER"] = {"plantas": [[c.label, c.provistos, c.vacantes] for c in ctx.cards], "procesos": ctx.bind("plants.procesos") or 0, "procLabel": sp.label if sp else "",
                    "posesiones": ctx.bind("plants.posesiones") or 0, "posLabel": so.label if so else "", "logro": ""}
    return d


def _json(v) -> str:
    return json.dumps(v, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def hours_text(w: Workflow | None) -> str:
    if not w:
        return ""
    hs, sin = 0.0, []
    for s in w.steps:
        try:
            hs += float(str(s.hours).replace(",", "."))
        except ValueError:
            sin.append(s.n)
    t = ("%g" % hs).replace(".", ",")
    return f"Suma de la columna HORA: {t} h" + (f" (sin dato en los pasos {' y '.join(map(str, sin))})" if sin else "")


def _has_agenda(rep: Report) -> bool:
    return any(not b.hidden and isinstance(b, AgendaBlock) for s in rep.sections for b in _blocks(s))


def _has_popup(rep: Report) -> bool:
    if any(not b.hidden and isinstance(b, PopupBlock) for s in rep.sections for b in _blocks(s)):
        return True
    m = rep.meta   # también las ventanas de las tarjetas de Inicio y de las cifras de Inicio (no están en las secciones)
    return any(getattr(c, "modal", None) and not getattr(c, "hidden", False) for c in (m.home_extra or [])) or any(getattr(x, "modal", None) for x in (m.hero_stats or []))


_FUENTES = {"piedra": ("fraunces", "publicsans"), "moderno": ("bricolage", "publicsans"), **{k: v["fuentes"] for k, v in IDENT_EXTRA.items()}}   # (títulos y cifras, texto)


@lru_cache(maxsize=None)
def _identidad_css(ident: str) -> str:
    """CSS de la identidad + sus fuentes incrustadas (así el HTML sigue siendo un solo archivo)."""
    base = SHELL.parent
    fonts = base.parent / "assets" / "fonts"
    ff = ""
    for fam, f in zip(("RS Display", "RS Cuerpo"), _FUENTES[ident]):
        b64 = base64.b64encode((fonts / f"{f}.woff2").read_bytes()).decode()
        ancho = "font-stretch:50% 150%;" if f == "anybody" else ""   # Anybody tiene eje de ancho
        ff += f"@font-face{{font-family:'{fam}';src:url(data:font/woff2;base64,{b64}) format('woff2');font-weight:100 900;{ancho}font-style:normal;font-display:swap}}"
    if ident in IDENT_EXTRA:
        return ff + identidades_extra.css(ident)
    return ff + (base / "identidad.css").read_text(encoding="utf-8")


def _has_banner(rep: Report) -> bool:
    return any(not b.hidden and isinstance(b, BannerBlock) for s in rep.sections for b in _blocks(s))


def _has_info(rep: Report) -> bool:
    return any(not b.hidden and isinstance(b, Infografia) for s in rep.sections for b in _blocks(s))


def _has_tri(rep: Report) -> bool:
    return any(not b.hidden and isinstance(b, (MapaNodos, Acordeon, Icono)) for s in rep.sections for b in _blocks(s))


def _has_lienzo(rep: Report) -> bool:
    return any(not b.hidden and isinstance(b, Lienzo) for s in rep.sections for b in _blocks(s))


def _has_chart(rep: Report) -> bool:
    return any(not b.hidden and (isinstance(b, Chart) or (isinstance(b, (RingCard, Agreement)) and b.viz != "ring")
                                 or (isinstance(b, (Plants, PlantCard)) and b.viz != "bars") or (isinstance(b, Budget) and b.viz != "donut"))
               for s in rep.sections for b in _blocks(s))


def _mix(h: str, k: float) -> str:
    """Oscurece (k<0) o aclara (k>0) un color #rrggbb."""
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    f = (lambda c: round(c * (1 + k))) if k < 0 else (lambda c: round(c + (255 - c) * k))
    return "#%02x%02x%02x" % tuple(max(0, min(255, f(c))) for c in (r, g, b))


def _rgb(h: str) -> str:
    return ",".join(str(int(h[i:i + 2], 16)) for i in (1, 3, 5))


def _recolor(css: str, layout: str, P: str, A: str) -> str:
    """Los diseños con paleta propia (Libro, Trend, Cartilla, Resumen, Sala) llevan colores fijos en el CSS.
    Si el tema define color principal o acento, se sustituyen por los del tema, fondos incluidos."""
    M = {}
    if layout in ("libro", "trend"):
        if P:
            M.update({"#3B2FD0": P, "#241A8F": _mix(P, -.35), "#2B1FA3": _mix(P, -.15), "#4B4E66": _mix(P, -.62), "#5C607C": _mix(P, -.5),
                      "#3E405A": _mix(P, -.7), "#1D1B45": _mix(P, -.75), "#E1E3F5": _mix(P, .88), "#F1F2FF": _mix(P, .94), "#C9CCF5": _mix(P, .78),
                      "#E9EAFF": _mix(P, .9), "#3A3A63": _mix(P, -.55), "#F1F0FE": _mix(P, .93), "#F5F4FF": _mix(P, .95), "#E4E3FA": _mix(P, .85),
                      "#6A6E90": _mix(P, -.1), "#AEB1D0": _mix(P, .7), "#C3C5DE": _mix(P, .75), "#DDE0FF": _mix(P, .85)})
        if A:
            M.update({"#8CF2D2": A, "#E6FBF4": _mix(A, .9)})
        if layout == "trend":
            if P:
                M.update({"#0A0A0A": _mix(P, -.93), "#131313": _mix(P, -.9), "#070707": _mix(P, -.95), "#0B0B0B": _mix(P, -.93), "#121212": _mix(P, -.9), "#0F0F0F": _mix(P, -.92), "#101010": _mix(P, -.92), "#262626": _mix(P, -.8)})
            if A:
                M.update({"#F6B98A": A, "#F2A06A": _mix(A, -.1), "#F29A62": _mix(A, -.12)})
    elif layout == "cartilla":
        if P:
            M.update({"#4E2D5E": P, "#4F2D63": P, "#3B2A44": _mix(P, -.6), "#E7E2D7": _mix(P, .9), "#EFE7DD": _mix(P, .93), "#FBF8F2": _mix(P, .96), "#CDC2B6": _mix(P, .75), "#7A6E78": _mix(P, .25)})
        if A:
            M.update({"#C9684F": A, "#C8644A": A, "#B04A63": _mix(A, -.2)})
    elif layout == "resumen":
        if P:
            M.update({"#1B4C69": P, "#1B4A66": P, "#14394F": _mix(P, -.3), "#D6E1E7": _mix(P, .86), "#C9D8E0": _mix(P, .8), "#CBD8DF": _mix(P, .8), "#EDF2F5": _mix(P, .93),
                      "#24323B": _mix(P, -.7), "#62747F": _mix(P, .1), "#DCE7ED": _mix(P, .88)})
        if A:
            M.update({"#63D2EA": A, "#6AD0E6": A, "#7BDDF1": _mix(A, .25), "#4CC2DD": _mix(A, -.1), "#9BE6F6": _mix(A, .45), "#D6EEF6": _mix(A, .8), "#CFE9F2": _mix(A, .75), "#E9A93B": _mix(A, .2)})
    elif layout == "ejecutivo":
        if P:
            M.update({"#0A101F": _mix(P, -.9), "#080D1A": _mix(P, -.93), "#BAC3D8": _mix(P, .7), "#93A0BC": _mix(P, .55)})
        if A:
            M.update({"#E8BC4C": A, "#E8B93C": A, "#FFD966": _mix(A, .4), "#FFE98A": _mix(A, .5)})
    for k, v in M.items():
        css = css.replace(k, v).replace(k.lower(), v)
    if layout in ("libro", "trend") and P:
        css = css.replace("59,47,208", _rgb(P))
    if layout in ("libro", "trend") and A:
        css = css.replace("140,242,210", _rgb(A))
    if layout == "trend" and A:
        css = css.replace("246,185,138", _rgb(A))
    if layout == "ejecutivo" and A:
        css = css.replace("232,188,76", _rgb(A)).replace("232,185,60", _rgb(A))
    if layout == "ejecutivo" and P:
        css = css.replace("60,95,170", _rgb(_mix(P, .1)))
    if layout == "cartilla" and P:
        css = css.replace("78,45,94", _rgb(P))
    return css


PALETTES = {
    "oceano": ({"blue": "#0E7490", "navy": "#0B4F6C", "yellow": "#E39A0B", "gold": "#38BDF8"},
               {"blue": "#38BDF8", "navy": "#0E7490", "yellow": "#F5A623", "gold": "#38BDF8", "bg1": "#06151C", "bg2": "#0C2A38", "panel": "#0B2230"}),
    "bosque": ({"blue": "#2F7D4F", "navy": "#1F5A3A", "yellow": "#C98A0B", "gold": "#A3E635"},
               {"blue": "#4ADE80", "navy": "#2F7D4F", "yellow": "#F5A623", "gold": "#A3E635", "bg1": "#07140D", "bg2": "#0F2A1A", "panel": "#0D2216"}),
    "vino": ({"blue": "#9F1D3A", "navy": "#6E1226", "yellow": "#D9822B", "gold": "#F4B860"},
             {"blue": "#F87191", "navy": "#B02A4D", "yellow": "#F5A623", "gold": "#F4B860", "bg1": "#1A0A10", "bg2": "#33121E", "panel": "#2A0F18"}),
    "grafito": ({"blue": "#475569", "navy": "#1E293B", "yellow": "#D97706", "gold": "#FBBF24"},
                {"blue": "#94A3B8", "navy": "#475569", "yellow": "#F5A623", "gold": "#FBBF24", "bg1": "#0B0F14", "bg2": "#1B2330", "panel": "#151C27"}),
    "atardecer": ({"blue": "#7C3AED", "navy": "#4C1D95", "yellow": "#EA580C", "gold": "#FDBA74"},
                  {"blue": "#A78BFA", "navy": "#6D28D9", "yellow": "#FB923C", "gold": "#FDBA74", "bg1": "#130A1F", "bg2": "#261444", "panel": "#1E0F36"}),
}
FONTS = {"sistema": "system-ui,-apple-system,'Segoe UI',Arial,sans-serif", "georgia": "Georgia,'Times New Roman',serif",
         "verdana": "Verdana,Geneva,sans-serif", "trebuchet": "'Trebuchet MS',Helvetica,sans-serif", "mono": "ui-monospace,Menlo,Consolas,monospace"}


def theme_css(th) -> str:
    L, D = (dict(x) for x in PALETTES.get(th.palette, ({}, {})))
    if th.primary:
        L.update(blue=th.primary, navy=_mix(th.primary, -.3)); D.update(blue=_mix(th.primary, .25), navy=th.primary)
    if th.accent:
        L.update(yellow=th.accent, gold=_mix(th.accent, .25)); D.update(yellow=th.accent, gold=_mix(th.accent, .25))
    for d in (L, D):
        if "blue" in d:
            d["k1"] = d["blue"]
    if th.font in FONTS:
        L["sans"] = D["sans"] = FONTS[th.font]
    if not L and not D:
        return ""
    f = lambda d: ";".join(f"--{k}:{v}" for k, v in d.items())
    return (f'<style id="rs-theme">html:root:not([data-theme="dark"]){{{f(L)}}}'
            f'@media screen{{html:root[data-theme="dark"]{{{f({**L, **D})}}}}}</style>')


def render(rep: Report, edit: bool = False) -> str:
    m = rep.meta
    ctx = Ctx(rep, edit)
    out = SHELL.read_text(encoding="utf-8")
    tabs = f'<button class="tab active" data-t="inicio" type="button"{"" if m.show_home else " hidden"}>Inicio</button>\n' + "\n".join(
        f'    <button class="tab" data-t="{s.id}" type="button" data-fp="sections.{k}.label"{" hidden" if s.hidden else ""}>{esc(s.label)}</button>' for k, s in enumerate(rep.sections))
    tabs += f'\n    <button class="tab" data-t="alertas" type="button"{"" if m.show_alerts else " hidden"}>Alertas</button>'
    panels = r_inicio(ctx) + "\n" + "\n".join(r_section(s, ctx, si) for si, s in enumerate(rep.sections) if not s.hidden) + "\n" + r_alertas(ctx)
    wf = next((x for s in rep.sections for x in _blocks(s) if isinstance(x, Workflow)), None)
    c = pt_counts(wf) if wf else {"ejecutado": 0, "proceso": 0, "espera": 0}
    vals = {
        "TITLE_TAG": "Informe – " + re.sub(r"\{\{[^|{}]*\|([\s\S]*?)\}\}", r"\1", m.subtitle), "THEME": m.theme.default, "COVER": m.theme.cover, "LOGO_DARK": attr(m.theme.logo_dark),
        "LOGO_LIGHT": attr(m.theme.logo_light), "ORG_UP": esc(m.org.upper()), "ORG": esc(m.org), "INTRO_WORD": attr(m.theme.intro_word), "VELO": f"{m.theme.portada_velo / 100:.2f}", "PTAM": f"{m.theme.portada_tam / 100:.2f}", "PTS": "1" if m.theme.portada_puntos else "0", "SINPORT": "0" if m.theme.portada_entrada else "1",
        "SUBTITLE": esc(m.subtitle), "BOSS_ROLE": esc(m.boss_role), "BOSS": esc(m.boss), "TITLE": esc(m.title), "TAGLINE": esc(m.tagline),
        "SHARE_URL": attr(m.share_url), "PALACE_URL": foto(m.theme.palace_url), "FOOTER": esc(m.footer),
        "PT_TITLE": esc(wf.modal_title if wf else ""), "PT_SUB": esc(wf.subtitle if wf else ""),
        "C_EJ": c["ejecutado"], "C_PR": c["proceso"], "C_ES": c["espera"], "C_H": esc(hours_text(wf)),
    }
    for k, v in vals.items():
        out = out.replace(f"@@{k}@@", str(v))
    out = out.replace("@@TABS@@", tabs).replace("@@PANELS@@", panels)
    for name, v in js_data(rep).items():
        out = re.sub(r"/\*@%s\*/.*?/\*@/%s\*/" % (name, name), lambda _m, n=name, j=_json(v): f"/*@{n}*/{j}/*@/{n}*/", out, flags=re.S)
    out = out.replace("</head>", "<style id=\"rs-mobile\">" + (SHELL.parent / "mobile.css").read_text(encoding="utf-8") + "</style></head>", 1)
    if m.theme.look != "institucional":
        out = out.replace("<html ", f'<html data-look="{m.theme.look}" ', 1)
        out = out.replace("</head>", "<style id=\"rs-look\">" + (SHELL.parent / "looks.css").read_text(encoding="utf-8") + "</style></head>", 1)
    if m.theme.identidad and m.theme.layout != "ejecutivo":  # «Sala» trae su propia identidad
        out = out.replace("<html ", f'<html data-id="{m.theme.identidad}" ', 1)
        out = out.replace("</head>", "<style id=\"rs-identidad\">" + _identidad_css(m.theme.identidad) + "</style></head>", 1)
    if any(b.hoja_nueva for sec in rep.sections for b in sec.blocks):
        out = out.replace("</body>", "<style id=\"rs-hojas\">" + (SHELL.parent / "hojas.css").read_text(encoding="utf-8") + "</style>" + ("" if edit else "<script>" + (SHELL.parent / "hojas.js").read_text(encoding="utf-8") + "</script>") + "</body>", 1)
    if m.theme.ancho != "estandar":
        out = out.replace("<html ", f'<html data-w="{m.theme.ancho}" ', 1)
        out = out.replace("</body>", "<style id=\"rs-ancho\">" + (SHELL.parent / "ancho.css").read_text(encoding="utf-8") + "</style></body>", 1)
    if m.theme.variante != "estandar":
        out = out.replace("<html ", f'<html data-var="{m.theme.variante}" ', 1)
    if m.theme.layout != "clasico":
        lay_attr = "superejecutivo" if es_sup(m.theme) else m.theme.layout
        skin = f' data-skin="{_SKINS[m.theme.layout]}"' if m.theme.layout in _SKINS else ""
        out = out.replace("<html ", f'<html data-layout="{lay_attr}"{skin} data-disp="{m.theme.se_disposicion}" ', 1)
        out = out.replace("</head>", "<style id=\"rs-layout\">" + _recolor((SHELL.parent / "layouts.css").read_text(encoding="utf-8"), m.theme.layout, m.theme.primary, m.theme.accent) + "</style></head>", 1)
    sup = es_sup(m.theme)   # este diseño ya trae su pliego que se voltea; en los demás, el volteo es la opción «flipbook»
    if m.theme.variante != "estandar" and not sup:
        out = out.replace("</head>", "<style id=\"rs-variantes\">" + (SHELL.parent / "variantes.css").read_text(encoding="utf-8") + "</style></head>", 1)
    if sup or m.theme.flipbook:
        tpl = SHELL.parent
        if sup:
            if m.theme.layout == "superejecutivo4":   # propuesta: líneas onduladas; solo lleva foto si la eliges tú
                ft = m.theme.titulo_foto if m.theme.titulo_foto not in ("", "ninguna") else ""
            else:
                ft = m.theme.titulo_foto if m.theme.titulo_foto not in ("", "ninguna") else ("" if m.theme.titulo_foto == "ninguna" else "@palacio:fachada")
            var = f"html{{--pgphoto:url(\"{foto(ft)}\")}}" if foto(ft) else ""
            out = out.replace("</head>", "<style id=\"rs-superejecutivo\">" + var + (tpl / "superejecutivo.css").read_text(encoding="utf-8") + ((tpl / "se_skins.css").read_text(encoding="utf-8") if m.theme.layout in _SKINS else "") + "</style></head>", 1)
        else:
            out = out.replace("<html ", '<html data-flip="1" ', 1)
            out = out.replace("</head>", "<style id=\"rs-flipbook\">" + (tpl / "flipbook.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<div id=\"rvbar\"><span class=\"rvn\">01 / 01</span><input type=\"range\" min=\"1\" max=\"1\" value=\"1\" aria-label=\"Ir a la página\"><button type=\"button\" title=\"Pantalla completa\" aria-label=\"Pantalla completa\">⛶</button></div><script>" + (tpl / "flipbook.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if m.theme.red_fondo and not edit:
        tpl = SHELL.parent
        out = out.replace("</head>", "<style id=\"rs-red\">" + (tpl / "redfondo.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (tpl / "redfondo.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if m.theme.intros_seccion and any(sint_tipo(sec) for sec in rep.sections):
        tpl = SHELL.parent
        out = out.replace("</head>", "<style id=\"rs-sint\">" + (tpl / "sectionintro.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (tpl / "sectionintro.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if any(t.tema for sec in rep.sections for t in sec.tabs):  # el tema navideño solo viaja si algún botón lo usa
        tpl = SHELL.parent
        out = out.replace("</head>", "<style id=\"rs-xmas\">" + (tpl / "xmas.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (tpl / "xmas.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if _has_chart(rep):  # el motor de gráficos solo viaja si el informe los usa
        tpl = SHELL.parent
        out = out.replace("</head>", "<style>" + (tpl / "charts.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (tpl / "charts.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if _has_popup(rep):
        tpl = SHELL.parent
        out = out.replace("</head>", "<style>" + (tpl / "popup.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (tpl / "popup.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if _has_info(rep):
        out = out.replace("</head>", "<style>" + (SHELL.parent / "infografia.css").read_text(encoding="utf-8") + "</style></head>", 1)
    if _has_lienzo(rep):
        out = out.replace("</head>", "<style>" + (SHELL.parent / "lienzo.css").read_text(encoding="utf-8") + "</style></head>", 1)
    if _has_tri(rep):
        out = out.replace("</head>", "<style>" + (SHELL.parent / "tri.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (SHELL.parent / "tri.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if _has_banner(rep):
        tpl = SHELL.parent
        out = out.replace("</head>", "<style>" + (tpl / "banner.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (tpl / "banner.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if _has_agenda(rep):
        tpl = SHELL.parent
        out = out.replace("</head>", "<style>" + (tpl / "agenda.css").read_text(encoding="utf-8") + "</style></head>", 1)
        out = out.replace("</body>", "<script>" + (tpl / "agenda.js").read_text(encoding="utf-8").replace("</", "<\\/") + "</script></body>", 1)
    if not edit:  # el informe completo viaja dentro del HTML para poder reimportarlo sin pérdida
        blob = json.dumps(rep.model_dump(mode="json"), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        out = out.replace("</body>", f'<script type="application/json" id="rs-report">{blob}</script></body>', 1)
    css = theme_css(m.theme) + ".rs-row{display:flex;flex-wrap:wrap;gap:20px;align-items:stretch;margin-bottom:24px}.rs-c{min-width:0}.rs-sty{border-radius:16px;padding:16px;margin-bottom:12px}@media(max-width:760px){.rs-c{flex-basis:100%!important}}.rs-rich{line-height:1.65}.rs-rich p,.rs-rich div{margin:0 0 .7em}.rs-rich ul,.rs-rich ol{margin:0 0 .8em;padding-left:1.4em}.rs-rich li{margin:.2em 0}.rs-rich h3.st{margin-bottom:.5em}.rs-rich h3:not(.st),.rs-rich h4{margin:.6em 0 .3em}.rs-rich blockquote{margin:.6em 0;padding:.4em 1em;border-left:4px solid var(--gold);background:color-mix(in srgb,var(--gold) 12%,transparent);border-radius:0 10px 10px 0}.rs-rich a{color:var(--blue);font-weight:600;text-decoration:underline;text-underline-offset:3px}" + (SHELL.parent / "looks.css").read_text(encoding="utf-8")
    out = out.replace("</head>", f"<style>{css[css.index('.rs-row'):]}</style>" + css[:css.index(".rs-row")] + "</head>", 1) if False else out.replace("</head>", css[:css.index(".rs-row")] + "<style>" + css[css.index(".rs-row"):] + "</style></head>", 1)
    left = re.findall(r"@@[A-Z_]+@@", out)
    assert not left, f"marcadores sin resolver: {left}"
    return out


if __name__ == "__main__":
    import sys
    from .validate import load
    rep, issues = load(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    if issues:
        raise SystemExit("\n".join(issues))
    Path(sys.argv[2]).write_text(render(rep), encoding="utf-8")
    print("ok", sys.argv[2])
