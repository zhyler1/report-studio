"""Bloque «slides»: dibuja la presentación 16:9 (apariencia «Modelo efr») dentro de un <iframe srcdoc> para aislar sus estilos.

En el editor (`edit=True`) cada texto editable lleva `data-sp` (ruta dentro del bloque) y `data-raw` (el texto tal como se escribe),
para poder cambiarlo con doble clic sobre la vista previa."""
import base64
import html as _html
import re
from functools import lru_cache
from pathlib import Path

from . import iconos
from .schema import (SlidesBlock, SlPortada, SlContexto, SlCronologia, SlRecursos, SlDimensiones, SlFactores, SlPresupuesto, SlCifras, SlCanales, SlCambios, SlNecesidades)

TPL = Path(__file__).parent / "templates"
LOGO = "https://media.presidencia.gov.co/Intranet/th/NOVIEMBRE2026/LOGO%20BLANCO.png"
LOGO_COLOR = "https://media.presidencia.gov.co/Intranet/th/NOVIEMBRE2026/LOGO%20COLOR.png"   # el del tema beige
PALETA = ["#FDC800", "#7DD3FC", "#FDBA74", "#86EFAC", "#C4B5FD", "#FCA5A5", "#F9A8D4", "#A5B4FC"]
PAL_DIM = ["#7fd8b0", "#b79cf2", "#f6b27a", "#7cc9d9", "#f08fa0", "#f5d58a"]
PAL_RUB = ["#FDC800", "#EE7D00", "#5fd0e6", "#c9a5ff", "#35C98B", "#E0364B"]
COL_RESP = {"SI": "#5fd0e6", "NO": "#ff9a3d", "SI/NO": "#c9a5ff"}


def e(s) -> str:
    return _html.escape(str(s if s is not None else ""), quote=True)


def mk(s: str) -> str:
    """Texto con marcas: **negrilla**, *resaltado*, línea nueva = salto."""
    t = e(s)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"\*(.+?)\*", r"<em>\1</em>", t)
    return t.replace("\n", "<br>")


def cop(n: float) -> str:
    return "$ " + f"{round(n):,}".replace(",", ".")


def pct(v: float, total: float) -> str:
    return (f"{(v * 100 / total) if total else 0:.1f}".replace(".", ",")) + " %"


def _sp(ed: bool, path: str, raw, pi=None, sep="") -> str:
    """Atributos para editar un texto con doble clic (solo en el editor)."""
    if not ed:
        return ""
    x = f' data-sp="{e(path)}" data-raw="{e(raw)}"'
    if pi is not None:
        x += f' data-pi="{pi}" data-sep="{sep}"'
    return x


def _d(i: int, base=0.1, paso=0.1) -> str:
    return f' style="--d:{base + i * paso:.2f}s"'


def _foot(b: SlidesBlock, source: str) -> str:
    fu = f'<div class="fu">{mk(source)}</div>' if source else ""
    logo = "" if b.tema != "oscuro" else f'<div class="lg"><img src="{e(b.logo or LOGO)}" alt="Presidencia" onerror="this.parentNode.textContent=\'Presidencia\'"></div>'
    return f'{fu}{logo}<div class="bar">{e(b.pie)}</div>'


def _hd(kicker: str, title: str, ed=False, p="") -> str:
    k = f'<div class="kk"{_sp(ed, p + ".kicker", kicker)}>{mk(kicker)}</div>' if kicker else ""
    return f'<div class="hd a">{k}<h2{_sp(ed, p + ".title", title)}>{mk(title)}</h2><span class="ul"></span></div>'


def _portada(b, s: SlPortada, foto, ed, p) -> str:
    tag = f'<span class="tag a" style="--d:.05s"{_sp(ed, p + ".kicker", s.kicker)}>{mk(s.kicker)}</span>' if s.kicker else ""
    sub = f'<p class="a" style="--d:.3s"{_sp(ed, p + ".text", s.text)}>{mk(s.text)}</p>' if s.text else ""
    meta = f'<div class="me a" style="--d:.45s"{_sp(ed, p + ".meta", s.meta)}><i></i>{mk(s.meta)}</div>' if s.meta else ""
    img = foto(s.image) if s.image else ""
    ph = f'<div class="r a" style="--d:.25s"><div class="ph"><img src="{e(img)}" alt=""></div></div>' if img else ""
    return (f'<section class="s cv" data-t="{e(s.nombre)}"><div class="l">{tag}<h1 class="a" style="--d:.15s"{_sp(ed, p + ".title", s.title)}>{mk(s.title)}</h1>{sub}{meta}</div>'
            f'{ph}{_foot(b, "")}</section>')


def _contexto(b, s: SlContexto, ed, p) -> str:
    ps = [x.strip() for x in re.split(r"\n\s*\n", s.text) if x.strip()]
    left = "".join(f'<p class="tp a"{_d(i)}{_sp(ed, p + ".text", s.text, i, "para")}>{mk(x)}</p>' for i, x in enumerate(ps))
    if s.niveles:
        nota = f'<div class="cur"{_sp(ed, p + ".niveles_nota", s.niveles_nota)}>{mk(s.niveles_nota)}</div>' if s.niveles_nota else ""
        lv = "".join(f'<div class="lv l{min(i + 1, 4)}"><b>{e(n.k)}</b><span>{e(n.label)}</span></div>' for i, n in enumerate(s.niveles))
        left += (f'<div class="bx cd a" style="--d:.4s"><div class="bt"{_sp(ed, p + ".niveles_titulo", s.niveles_titulo)}>{mk(s.niveles_titulo)}</div>'
                 f'<div class="mad">{nota}{lv}</div></div>')
    right = ""
    if s.pilares:
        pl = "".join(f"<div><i>{e(x.k)}</i>{e(x.label)}</div>" for x in s.pilares)
        right += (f'<div class="bx cd a" style="--d:.25s"><div class="bt"{_sp(ed, p + ".pilares_titulo", s.pilares_titulo)}>{mk(s.pilares_titulo)}</div>'
                  f'<div class="pl">{pl}</div></div>')
    if s.pasos:
        bt = "".join(f'<button type="button"{" class=on" if i == 0 else ""} data-ph="{i}" data-t="{e(x.text)}"><i>{e(x.k)}</i>{e(x.label)}</button>'
                     for i, x in enumerate(s.pasos)).replace('class=on"', 'class="on"')
        right += (f'<div class="bx cd a" style="--d:.45s"><div class="bt"{_sp(ed, p + ".pasos_titulo", s.pasos_titulo)}>{mk(s.pasos_titulo)}</div><div class="ph4">{bt}</div>'
                  f'<div class="phd">{e(s.pasos[0].text)}</div></div>')
    return (f'<section class="s" data-t="{e(s.nombre)}">{_hd(s.kicker, s.title, ed, p)}<div class="q"><div class="l">{left}</div><div class="r">{right}</div></div>'
            f'{_foot(b, s.source)}</section>')


def _cronologia(b, s: SlCronologia, ed, p) -> str:
    n = max(len(s.items), 1)
    tl = "".join(f'<div class="it cd a"{_d(i)}><div class="dt"{_sp(ed, f"{p}.items.{i}.date", h.date)}>{e(h.date)}</div>'
                 f'<h4{_sp(ed, f"{p}.items.{i}.title", h.title)}>{mk(h.title)}</h4><p{_sp(ed, f"{p}.items.{i}.text", h.text)}>{mk(h.text)}</p></div>'
                 for i, h in enumerate(s.items))
    pr = ""
    if s.tarjetas:
        m = max(len(s.tarjetas), 1)
        cs = "".join(f'<div class="p cd a"{_d(i, .55)}><b{_sp(ed, f"{p}.tarjetas.{i}.n", c.n)}>{e(c.n)}</b><h4{_sp(ed, f"{p}.tarjetas.{i}.title", c.title)}>{mk(c.title)}</h4>'
                     f'<p{_sp(ed, f"{p}.tarjetas.{i}.text", c.text)}>{mk(c.text)}</p></div>' for i, c in enumerate(s.tarjetas))
        pr = (f'<div class="pr"><div class="bt a" style="--d:.5s;margin-bottom:.9cqw"{_sp(ed, p + ".tarjetas_titulo", s.tarjetas_titulo)}>{mk(s.tarjetas_titulo)}</div>'
              f'<div class="g4" style="grid-template-columns:repeat({m},1fr)">{cs}</div></div>')
    return (f'<section class="s" data-t="{e(s.nombre)}">{_hd(s.kicker, s.title, ed, p)}<div class="tl" style="grid-template-columns:repeat({n},1fr)">{tl}</div>{pr}'
            f'{_foot(b, s.source)}</section>')


def _recursos(b, s: SlRecursos, foto, ed, p) -> tuple[str, str]:
    det = s.detalle
    alto_total = sum(f.alto for f in det.filas) if det else 0
    its, valores = "", []
    for i, r in enumerate(s.items):
        v = r.value if r.value is not None else (alto_total if (r.abre == "detalle" and det) else 0)
        valores.append(v)
        col = r.color or PALETA[i % len(PALETA)]
        btn = ""
        if r.abre and r.boton:
            btn = f'<button type="button" class="{"dbtn" if r.abre == "detalle" else "cbtn"}">{e(r.boton)}</button>'
        its += (f'<div class="it cd a"{_d(i)} data-seg="{i}" data-v="{v:.0f}"><div class="n" style="background:{e(col)}">{i + 1}</div>'
                f'<div><h4{_sp(ed, f"{p}.items.{i}.title", r.title)}>{mk(r.title)}</h4><p{_sp(ed, f"{p}.items.{i}.text", r.text)}>{mk(r.text)}</p>{btn}</div><div class="m">{cop(v)}</div></div>')
    lg = "".join(f'<div><i style="background:{e(r.color or PALETA[i % len(PALETA)])}"></i>{e(r.corto or r.title)}<em></em></div>' for i, r in enumerate(s.items))
    total = (f'<div class="r a" style="--d:.35s"><div class="dn"><div class="c"><small>{e(s.total_label)}</small><b>{cop(sum(valores))}</b></div></div>'
             f'<div class="lgd">{lg}</div></div>')
    main = (f'<section class="s" data-t="{e(s.nombre)}">{_hd(s.kicker, s.title, ed, p)}<div class="rs"><div class="l">{its}</div>{total}</div>{_foot(b, s.source)}')
    xdet = ""
    if det:
        rows = ""
        for i, f in enumerate(det.filas):
            rows += (f'<div class="row a"{_d(i, .08, .08)}{" " if i else ""} data-b="{f.base:.0f}" data-a="{f.alto:.0f}"><div class="top"><b>{mk(f.title)}'
                     f'{"<small>Clic para ver los supuestos</small>" if f.nota else ""}</b><div class="bg"><i></i></div><div class="v">$0</div></div>'
                     f'{f"<div class=sp>{mk(f.nota)}</div>" if f.nota else ""}</div>').replace("class=sp", 'class="sp"')
        rows += (f'<div class="row tot a" style="--d:.5s" data-b="{sum(f.base for f in det.filas):.0f}" data-a="{alto_total:.0f}"><div class="top"><b>{e(det.total_title)}'
                 f'<small style="text-transform:none;letter-spacing:0">{mk(det.total_nota)}</small></b><div></div><div class="v">$0</div></div></div>')
        xdet = (f'<section class="xdet"><button type="button" class="dx">← Volver a la presentación</button>{_hd(det.kicker, det.title)}'
                f'<div class="tg"><button type="button" data-sc="b">{e(det.base_label)}</button><button type="button" class="on" data-sc="a">{e(det.alto_label)}</button></div>'
                f'<div class="pj">{rows}</div>{_foot(b, det.source)}</section>')
    lb = ""
    for r in s.items:
        if r.abre == "imagen" and r.imagen and foto(r.imagen):
            lb = f'<div class="lb"><img alt="{e(r.title)}" src="{e(foto(r.imagen))}"><b>← Volver a la presentación</b></div>'
    return main + xdet + "</section>", lb


# ───────── diapositivas con botones y ventanas modales ─────────
def _modal(mid: str, color: str, icono: str, kicker: str, titulo_html: str, small_html: str, cuerpo: str, cls: str = "") -> str:
    return (f'<div class="mo" id="{mid}" style="--c:{e(color)}" role="dialog" aria-modal="true"><div class="pn {cls}">'
            f'<button class="x" type="button" aria-label="Cerrar">✕</button><div class="mh"><span class="ic{" nm" if cls == "sm" else ""}">{icono}</span>'
            f'<div><div class="kk">{kicker}</div><h3{{TT}}>{titulo_html}</h3>{small_html}</div></div>{cuerpo}</div></div>')


def _intro(s, ed, p) -> str:
    sb = f'<p class="sb a" style="--d:.05s"{_sp(ed, p + ".text", s.text)}>{mk(s.text)}</p>' if s.text else ""
    return _hd(s.kicker, s.title, ed, p) + sb


def _leyenda(items: list[tuple[str, str, int]]) -> str:
    return '<div class="lg2 a" style="--d:.7s">' + "".join(f'<span>{"" if c == "transparent" else f"<i style=\"background:{c}\"></i>"}{e(t)}</span>' for t, c, _ in items) + "</div>"


def _dimensiones(b, s: SlDimensiones, ed, p, si) -> str:
    cards, modals = "", ""
    nrel = nno = 0
    for j, d in enumerate(s.items):
        col = d.color or PAL_DIM[j % len(PAL_DIM)]
        n = len(d.criterios)
        rel = sum(1 for c in d.criterios if c.relevante)
        nrel += rel
        nno += n - rel
        sub = (f'{n} criterio{"s" if n != 1 else ""}' + (f' · {rel} relevante{"s" if rel != 1 else ""}' if rel else "")) if n else "Sin criterios efr"
        mid = f"m{si}_{j}"
        cards += (f'<button class="dm{" vac" if not n else ""} a" type="button" style="--d:{.1 + j * .07:.2f}s;--c:{e(col)}" data-m="{mid}"><span class="ic">{e(d.icon)}</span>'
                  f'<span class="pill">Dimensión {e(d.n)}</span><h4>{e(d.title)}</h4><small>{sub}</small></button>')
        if n:
            cs = ""
            for k, c in enumerate(d.criterios):
                cp = f"{p}.items.{j}.criterios.{k}"
                chip = f'<span class="chp {"si" if c.relevante else "no"}">{"Relevante" if c.relevante else "No es relevante"}</span>'
                ru = f'<p class="ru"{_sp(ed, cp + ".rutas", c.rutas)}>{e(c.rutas)}</p>' if c.rutas else ""
                cs += (f'<div class="cd2 {"si" if c.relevante else "no"}"><div class="top"><h4{_sp(ed, cp + ".title", c.title)}>{mk(c.title)}</h4>{chip}</div>'
                       f'<p class="ob"><b>Objetivo.</b> <span{_sp(ed, cp + ".objetivo", c.objetivo)}>{mk(c.objetivo)}</span></p>'
                       f'<p class="po"><b>Por qué.</b> <span{_sp(ed, cp + ".porque", c.porque)}>{mk(c.porque)}</span></p>{ru}</div>')
            cuerpo = f'<div class="cards n{min(n, 3)}">{cs}</div>'
        else:
            cuerpo = f'<p class="vacio"{_sp(ed, f"{p}.items.{j}.vacio", d.vacio)}>{mk(d.vacio)}</p>'
        small = f'<small{_sp(ed, f"{p}.items.{j}.politica", d.politica)}>{e(d.politica)}</small>' if d.politica else ""
        modals += _modal(mid, col, e(d.icon), f"Dimensión {e(d.n)}", mk(d.title), small, cuerpo).replace("{TT}", _sp(ed, f"{p}.items.{j}.title", d.title))
    leg = _leyenda([(f"Relevante ({nrel})", "#35C98B", 0), (f"No es relevante ({nno})", "rgba(255,255,255,.35)", 0), (f"{nrel + nno} criterios en total", "transparent", 0)])
    return (f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, "")}{_intro(s, ed, p)}<div class="dms">{cards}</div>{leg}{modals}</section>')


def _factores(b, s: SlFactores, ed, p, si) -> str:
    cards, modals, cont = "", "", {}
    for j, f in enumerate(s.items, 1):
        col = f.color or COL_RESP.get(f.respuesta.strip().upper(), "#9FB0D6")
        cont.setdefault(f.respuesta.strip().upper(), [col, 0])[1] += 1
        mid = f"f{si}_{j}"
        fp = f"{p}.items.{j - 1}"
        cards += (f'<button class="fc a" type="button" style="--d:{.1 + j * .05:.2f}s;--c:{e(col)}" data-m="{mid}"><b>{j}</b><h4>{e(f.title)}</h4>'
                  f'<span class="ans">{e(f.respuesta)}</span></button>')
        lis = f'<li><b>Consideración.</b> <span{_sp(ed, fp + ".consideracion", f.consideracion)}>{mk(f.consideracion)}</span></li>'
        lis += f'<li><b>Respuesta:</b> <span class="ans" style="--c:{e(col)}"{_sp(ed, fp + ".respuesta", f.respuesta)}>{e(f.respuesta)}</span></li>'
        for k, ln in enumerate(x for x in f.notas.split("\n") if x.strip()):
            lis += f'<li><span{_sp(ed, fp + ".notas", f.notas, k, "line")}>{mk(ln.strip())}</span></li>'
        modals += _modal(mid, col, str(j), f"Factor decisorio {j} de {len(s.items)}", mk(f.title), "", f'<ul class="bl">{lis}</ul>', "sm").replace("{TT}", _sp(ed, fp + ".title", f.title))
    orden = [k for k in ("NO", "SI", "SI/NO") if k in cont] + [k for k in cont if k not in ("NO", "SI", "SI/NO")]
    leg = _leyenda([(f"{k} ({cont[k][1]})", cont[k][0], 0) for k in orden])
    return (f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, "")}{_intro(s, ed, p)}<div class="fcs">{cards}</div>{leg}{modals}</section>')


def _presupuesto(b, s: SlPresupuesto, ed, p, si) -> str:
    tot = sum(r.value for r in s.items)
    cards, modals = "", ""
    for j, r in enumerate(s.items, 1):
        col = r.color or PAL_RUB[(j - 1) % len(PAL_RUB)]
        mid = f"b{si}_{j}"
        rp = f"{p}.items.{j - 1}"
        cards += (f'<button class="fc bgt a" type="button" style="--d:{.1 + j * .06:.2f}s;--c:{e(col)}" data-m="{mid}"><h4>{e(r.title)}</h4><strong>{cop(r.value)}</strong>'
                  f'<span class="br"><i style="width:{(r.value * 100 / tot) if tot else 0:.1f}%"></i></span><small>{pct(r.value, tot)} del total</small></button>')
        lis = f'<li><b>Valor:</b> {cop(r.value)}</li><li><b>Participación:</b> {pct(r.value, tot)} del presupuesto total ({cop(tot)})</li>'
        for k, ln in enumerate(x for x in r.notas.split("\n") if x.strip()):
            lis += f'<li><span{_sp(ed, rp + ".notas", r.notas, k, "line")}>{mk(ln.strip())}</span></li>'
        modals += _modal(mid, col, str(j), f"Concepto {j} de {len(s.items)}", mk(r.title), "", f'<ul class="bl">{lis}</ul>', "sm").replace("{TT}", _sp(ed, rp + ".title", r.title))
    total = f'<div class="tt a" style="--d:.7s"><span{_sp(ed, p + ".total_label", s.total_label)}>{e(s.total_label)}</span><b>{cop(tot)}</b></div>'
    return (f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, "")}{_intro(s, ed, p)}<div class="fcs b3">{cards}</div>{total}{modals}</section>')


# ───────── diapositivas del tema Tricolor ─────────
_COL3 = {"blue": "var(--k-blue)", "yellow": "var(--k-yel)", "red": "var(--k-red)"}
_ICO3 = {"blue": "var(--k-blue)", "yellow": "var(--k-gold)", "red": "var(--k-red)"}
_ICO3_ON = {"blue": "#fff", "yellow": "#0C1633", "red": "#fff"}
_ETIQ3 = {"blue": "Existe", "yellow": "Se refuerza", "red": "Nuevo"}


def _ico(nombre: str, cls: str = "ti") -> str:
    cat = iconos.catalogo()
    d = (cat.get(nombre) or cat["star"])["d"]
    return f'<svg class="{cls}" viewBox="0 0 256 256" aria-hidden="true">{d}</svg>'


def _num(v: float) -> str:
    if float(v).is_integer():
        return f"{int(v):,}".replace(",", ".")
    return f"{v:,.2f}".rstrip("0").rstrip(".").replace(",", "§").replace(".", ",").replace("§", ".")


def _lineas3(txt: str, ancho: int = 14) -> list[str]:
    out = [""]
    for w in txt.split():
        if out[-1] and len(out[-1]) + 1 + len(w) > ancho:
            out.append(w)
        else:
            out[-1] = (out[-1] + " " + w).strip()
    return out


def _cifras(b, s: SlCifras, ed, p) -> str:
    n = len(s.items)
    mx = max([c.valor for c in s.items] or [1]) or 1
    rows = ""
    for i, c in enumerate(s.items):
        w = c.barra if c.barra is not None else c.valor * 100 / mx
        ico = _ico(c.icon) if c.icon else ""
        rows += (f'<div class="kc a" style="--c:{_COL3[c.color]};--d:{.15 + i * .06:.2f}s"><b class="kn">{_num(c.valor)}{e(c.sufijo)}</b>'
                 f'<div class="kl"><span{_sp(ed, f"{p}.items.{i}.label", c.label)}>{ico}{mk(c.label)}</span><i class="kb"><u style="width:{max(0, min(100, w)):.1f}%"></u></i></div></div>')
    cls = "big" if n <= 3 else ("dos" if n > 5 else "uno m")
    nota = f'<div class="kt a" style="--d:.6s"{_sp(ed, p + ".nota", s.nota)}>{mk(s.nota)}</div>' if s.nota else ""
    return (f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="kcs {cls}">{rows}</div>{nota}</section>')


def _canales(b, s: SlCanales, ed, p) -> str:
    n = len(s.items)
    if not n:
        return f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}</section>'
    import math
    cx, cy, rx, ry = 450, 320, 262, 212
    lin, nod = "", ""
    for i, c in enumerate(s.items):
        a = -math.pi / 2 + 2 * math.pi * i / n
        co, si = math.cos(a), math.sin(a)
        x, y = cx + rx * co, cy + ry * si
        lin += f'<line class="hn-ln" x1="{cx}" y1="{cy}" x2="{x:.1f}" y2="{y:.1f}" style="--c:{_COL3[c.color]}"' + (' stroke-dasharray="7 7"' if c.color == "red" else "") + "/>"
        d = (iconos.catalogo().get(c.icon) or iconos.catalogo()["star"])["d"]
        ls = _lineas3(c.nombre, 14)
        # el rótulo va al lado del nodo (a la derecha o a la izquierda) y solo arriba o abajo si el nodo está sobre el eje vertical
        if co > .3:
            ax, tx0, ty0 = "start", x + 52, y - (len(ls) - 1) * 12 + 7
        elif co < -.3:
            ax, tx0, ty0 = "end", x - 52, y - (len(ls) - 1) * 12 + 7
        elif si < 0:
            ax, tx0, ty0 = "middle", x, y - 54 - (len(ls) - 1) * 24
        else:
            ax, tx0, ty0 = "middle", x, y + 68
        tx = "".join(f'<tspan x="{tx0:.1f}" dy="{0 if j == 0 else 24}">{e(l)}</tspan>' for j, l in enumerate(ls))
        nod += (f'<g class="hn{" on" if i == 0 else ""}" tabindex="0" role="button" data-i="{i}" aria-label="{e(c.nombre)}" style="--c:{_COL3[c.color]};--ic:{_ICO3[c.color]};--ich:{_ICO3_ON[c.color]}">'
                f'<circle class="hn-halo" cx="{x:.1f}" cy="{y:.1f}" r="58"/><circle class="hn-b" cx="{x:.1f}" cy="{y:.1f}" r="42"/>'
                f'<svg x="{x - 22:.1f}" y="{y - 22:.1f}" width="44" height="44" viewBox="0 0 256 256" class="hn-i">{d}</svg>'
                f'<text x="{tx0:.1f}" y="{ty0:.1f}" text-anchor="{ax}">{tx}</text></g>')
    cl = _lineas3(s.centro, 11)
    y0 = cy + 6 - (len(cl) - 1) * 11
    ct = "".join(f'<tspan x="{cx}" dy="{0 if j == 0 else 23}">{e(l)}</tspan>' for j, l in enumerate(cl))
    hub = f'<g class="hn-hub"><circle cx="{cx}" cy="{cy}" r="84"/><text x="{cx}" y="{y0}">{ct}</text></g>'
    det = ""
    for i, c in enumerate(s.items):
        ip = f"{p}.items.{i}"
        det += (f'<div class="cn-d{" on" if i == 0 else ""}" data-i="{i}" style="--c:{_COL3[c.color]}"><span class="chip{" y" if c.color == "yellow" else ""}"{_sp(ed, ip + ".etiqueta", c.etiqueta)}>{e(c.etiqueta or _ETIQ3[c.color])}</span>'
                f'<h3{_sp(ed, ip + ".nombre", c.nombre)}>{mk(c.nombre)}</h3><p{_sp(ed, ip + ".texto", c.texto)}>{mk(c.texto)}</p></div>')
    leg = "".join(f'<span style="--c:{_COL3[k]}"><i></i>{e(t)}</span>' for k, t in (("blue", s.leyenda_azul), ("yellow", s.leyenda_amarillo), ("red", s.leyenda_rojo)) if t)
    return (f'<section class="s cn" data-t="{e(s.nombre)}">{_foot(b, s.source)}<div class="cn-l">{_intro(s, ed, p)}<div class="cn-det a" style="--d:.3s" aria-live="polite">{det}</div></div>'
            f'<div class="cn-r a" style="--d:.2s"><svg viewBox="0 0 900 640" role="group" aria-label="Mapa: {e(s.centro)}">{lin}{nod}{hub}</svg>'
            f'{"<div class=cn-leg>" + leg + "</div>" if leg else ""}</div></section>').replace("class=cn-leg", 'class="cn-leg"')


def _cambios(b, s: SlCambios, ed, p) -> str:
    n = len(s.items)
    cols = n if n <= 4 else 4
    cards = ""
    for i, c in enumerate(s.items):
        ip = f"{p}.items.{i}"
        res = (f'<div class="cbx-r"><small>{e(s.resultado_label)}</small><span{_sp(ed, ip + ".resultado", c.resultado)}>{mk(c.resultado)}</span></div>') if c.resultado else ""
        no = f'<b class="cbx-n"{_sp(ed, ip + ".n", c.n)}>{e(c.n or i + 1)}</b>'
        cards += (f'<div class="cbx a" style="--c:{_COL3[c.color]};--ic:{_ICO3[c.color]};--d:{.15 + i * .07:.2f}s"><div class="cbx-h"><span class="cbx-i">{_ico(c.icon)}</span>{no}</div>'
                  f'<h4{_sp(ed, ip + ".title", c.title)}>{mk(c.title)}</h4><p{_sp(ed, ip + ".text", c.text)}>{mk(c.text)}</p>{res}</div>')
    return (f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="cbxs{" c8" if n > 4 else " c4"}" style="grid-template-columns:repeat({max(cols, 1)},minmax(0,1fr))">{cards}</div></section>')


def _necesidades(b, s: SlNecesidades, ed, p) -> str:
    n = len(s.items)
    cards = ""
    for i, c in enumerate(s.items):
        ip = f"{p}.items.{i}"
        et = f'<span class="chip{" y" if c.color == "yellow" else ""}"{_sp(ed, ip + ".etiqueta", c.etiqueta)}>{e(c.etiqueta)}</span>' if c.etiqueta else ""
        cards += (f'<div class="nc a" style="--c:{_COL3[c.color]};--ic:{_ICO3[c.color]};--d:{.15 + i * .08:.2f}s"><span class="nc-i">{_ico(c.icon)}</span>{et}'
                  f'<h4{_sp(ed, ip + ".title", c.title)}>{mk(c.title)}</h4><p{_sp(ed, ip + ".text", c.text)}>{mk(c.text)}</p></div>')
    pend = ""
    if s.pendientes:
        li = "".join(f'<li><b{_sp(ed, f"{p}.pendientes.{i}.title", q.title)}>{mk(q.title)}</b><span{_sp(ed, f"{p}.pendientes.{i}.text", q.text)}>{mk(q.text)}</span></li>' for i, q in enumerate(s.pendientes))
        pend = (f'<div class="pe a" style="--d:.55s"><div class="bt"{_sp(ed, p + ".pendientes_titulo", s.pendientes_titulo)}>{mk(s.pendientes_titulo)}</div><ul>{li}</ul></div>')
    return (f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="ncs" style="grid-template-columns:repeat({max(min(n, 4), 1)},minmax(0,1fr))">{cards}</div>{pend}</section>')



@lru_cache(maxsize=1)
def _fuentes_tricolor() -> str:
    """Anybody (títulos, ancho variable) y Public Sans (texto), incrustadas: el iframe no puede cargar fuentes de afuera ni de Google (bloqueado en la red del DAPRE)."""
    fonts = TPL.parent / "assets" / "fonts"
    ff = ""
    for fam, f, extra in (("Anybody", "anybody", "font-stretch:50% 150%;"), ("Public Sans", "publicsans", "")):
        b64 = base64.b64encode((fonts / f"{f}.woff2").read_bytes()).decode()
        ff += f"@font-face{{font-family:'{fam}';src:url(data:font/woff2;base64,{b64}) format('woff2');font-weight:100 900;{extra}font-style:normal;font-display:swap}}"
    return ff


def _logo_arriba(b: SlidesBlock) -> str:
    """Temas claros (beige y claro): el logo va una sola vez, arriba a la izquierda de la presentación, y no se repite en cada diapositiva."""
    if b.tema == "oscuro" or (b.tema == "tricolor" and not b.logo):
        return ""
    return f'<div class="lgtop"><img src="{e(b.logo or LOGO_COLOR)}" alt="Presidencia" onerror="this.style.display=\'none\'"></div>'


def _tema_claro(css: str, tema: str = "beige") -> str:
    """Pasa la hoja de estilos del tema oscuro al tema beige · azul claro: fondos claros, texto azul marino y acentos oscurecidos
    para conservar el contraste. Los colores de cada dimensión, factor o rubro se mantienen."""
    import re

    def bg(m):
        return "background:rgba(255,255,255,%s)" % (".62" if float(m.group(1)) <= .1 else ".92")
    css = css.replace(".efr2 .pj .bg{height:.9cqw;border-radius:99cqw;background:rgba(255,255,255,.12)", ".efr2 .pj .bg{height:.9cqw;border-radius:99cqw;background:rgba(18,48,107,.12)")
    css = css.replace(".efr2 .br{display:block;width:100%;height:.8cqw;border-radius:1cqw;background:rgba(255,255,255,.15)", ".efr2 .br{display:block;width:100%;height:.8cqw;border-radius:1cqw;background:rgba(18,48,107,.14)")
    css = re.sub(r"background:rgba\(255,255,255,(\.\d+)\)", bg, css)
    css = re.sub(r"border(-top|-left)?:([^;{}]*?)rgba\(255,255,255,(\.\d+)\)",
                 lambda m: "border%s:%s%s" % (m.group(1) or "", m.group(2), "rgba(255,255,255,.9)" if float(m.group(3)) >= .8 else "rgba(18,48,107,.2)"), css)
    css = css.replace("color:rgba(255,255,255,.07)", "color:rgba(18,48,107,.06)")
    css = css.replace("i.no{background:rgba(255,255,255,.35)}", "i.no{background:rgba(18,48,107,.3)}")
    n1, n2, n3, pn = ("#FFFFFF", "#F4F7FB", "#E3ECF7", "#FFFFFF,#EEF3FA") if tema == "claro" else ("#FBF6EA", "#F3EAD6", "#DCEAF5", "#FBF6EA,#E8F0F8")
    css = css.replace("--n1:#0b1e45;--n2:#12306b;--n3:#1b4a8c;", f"--n1:{n1};--n2:{n2};--n3:{n3};")
    css = css.replace("--tx:#fff;--mu:#C9D3EA;", "--tx:#10264f;--mu:#4B5B7E;--yt:#8F6200;--ot:#B4540A;")
    css = re.sub(r"(?<![-\w])color:var\(--y\)", "color:var(--yt)", css)
    css = re.sub(r"(?<![-\w])color:var\(--o\)", "color:var(--ot)", css)
    for a, b in [("#7DD3FC", "#0E7BA8"), ("#86EFAC", "#1A8A4A"), ("#FDBA74", "#B4540A"), ("#E6ECFA", "#22355d"), ("#D5DFF5", "#2B3D66"),
                 ("#C9D6F2", "#2B3D66"), ("#9FB0D6", "#5E6E92"), ("#8FA1CB", "#5E6E92")]:
        css = css.replace("color:" + a, "color:" + b)
    css = re.sub(r"(?<![-\w])color:#FFC800", "color:#8F6200", css)
    css = re.sub(r"(?<![-\w])color:#fff(?![0-9a-fA-F])", "color:var(--tx)", css)
    css = css.replace(".efr2 .nv .b:hover{background:var(--red,#C8102E);color:var(--tx)", ".efr2 .nv .b:hover{background:var(--red,#C8102E);color:#fff")
    css = css.replace("box-shadow:0 18px 50px -18px rgba(5,12,36,.7)", "box-shadow:0 18px 50px -18px rgba(18,48,107,.35)")
    css = css.replace("box-shadow:0 2cqw 5cqw -1.5cqw rgba(0,0,0,.6)", "box-shadow:0 2cqw 5cqw -1.5cqw rgba(18,48,107,.3)")
    css = css.replace("background:rgba(4,10,30,.72);backdrop-filter:blur(3px)", "background:rgba(40,52,84,.42);backdrop-filter:blur(3px)")
    css = css.replace("background:linear-gradient(135deg,#0b1e45,#12306b);border:1px solid rgba(18,48,107,.2)", "background:linear-gradient(135deg,%s);border:1px solid rgba(18,48,107,.2)" % pn)
    css = css.replace("box-shadow:0 2cqw 6cqw rgba(0,0,0,.5)}", "box-shadow:0 2cqw 6cqw rgba(18,48,107,.35)}")
    css = css.replace("box-shadow:0 1.5cqw 4cqw rgba(0,0,0,.45)", "box-shadow:0 1.5cqw 4cqw rgba(18,48,107,.3)")
    return css + """
.efr2 .mad .l1{color:#fff}
.efr2 .ph4 button.on i,.efr2 .ph4 button:hover i{color:#2a2200}
.efr2 .pn .x:hover{color:#fff}
.efr2 .dm small,.efr2 .fc b{color:color-mix(in srgb,var(--c) 55%,#10264f)}
.efr2 .lgtop{width:min(100%,calc((100vh - 172px)*16/9));height:34px;display:flex;align-items:center}
.efr2 .lgtop img{height:34px;width:auto;display:block}
.efr2 .st{width:min(100%,calc((100vh - 172px)*16/9))}
.efr2 .s::before{background:radial-gradient(circle,rgba(253,200,0,@Y@),transparent 66%)}
.efr2 .s::after{background:radial-gradient(circle,rgba(110,170,220,@B@),transparent 66%)}
""".replace("@Y@", ".14" if tema == "claro" else ".26").replace("@B@", ".18" if tema == "claro" else ".22")


def render_slides(b: SlidesBlock, foto, edit: bool = False, titulo: str = "Presentación") -> str:
    secs, lb = "", ""
    for i, s in enumerate(b.slides):
        p = f"slides.{i}"
        if isinstance(s, SlPortada):
            secs += _portada(b, s, foto, edit, p)
        elif isinstance(s, SlContexto):
            secs += _contexto(b, s, edit, p)
        elif isinstance(s, SlCronologia):
            secs += _cronologia(b, s, edit, p)
        elif isinstance(s, SlRecursos):
            h, l = _recursos(b, s, foto, edit, p)
            secs += h
            lb = lb or l
        elif isinstance(s, SlDimensiones):
            secs += _dimensiones(b, s, edit, p, i)
        elif isinstance(s, SlFactores):
            secs += _factores(b, s, edit, p, i)
        elif isinstance(s, SlPresupuesto):
            secs += _presupuesto(b, s, edit, p, i)
        elif isinstance(s, SlCifras):
            secs += _cifras(b, s, edit, p)
        elif isinstance(s, SlCanales):
            secs += _canales(b, s, edit, p)
        elif isinstance(s, SlCambios):
            secs += _cambios(b, s, edit, p)
        elif isinstance(s, SlNecesidades):
            secs += _necesidades(b, s, edit, p)
    n = len(b.slides)
    dots = "".join(f'<button type="button" data-i="{i}" aria-label="Diapositiva {i + 1}"></button>' for i in range(n))
    css = (TPL / "slides.css").read_text(encoding="utf-8")
    if b.tema != "oscuro":
        css = _tema_claro(css, "claro" if b.tema == "tricolor" else b.tema)
    css += (TPL / "slides_nuevas.css").read_text(encoding="utf-8")
    if b.tema == "tricolor":
        css = _fuentes_tricolor() + css + (TPL / "slides_tricolor.css").read_text(encoding="utf-8")
    js = (TPL / "slides.js").read_text(encoding="utf-8")
    msg = (TPL / "slides_msg.js").read_text(encoding="utf-8")
    if edit:
        css += (TPL / "slides_edit.css").read_text(encoding="utf-8")
        msg += (TPL / "slides_edit.js").read_text(encoding="utf-8")
    doc = (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head>'
           f'<body><div class="efr2 t-{b.tema}">{_logo_arriba(b)}<div class="st">{secs}{lb}</div><div class="nv"><button type="button" class="b pv" aria-label="Anterior">‹</button>'
           f'<span class="c">1 / {max(n, 1)}</span><button type="button" class="b nx" aria-label="Siguiente">›</button></div><div class="ds">{dots}</div>'
           f'<script>{js}</script></div><script>{msg}</script></body></html>')
    alto = max(int(b.alto_min or 0), 420)
    pe = "pointer-events:none;" if edit else ""
    return (f'<div class="rs-slides" style="overflow:hidden;border-radius:12px"><iframe class="efr-if" title="{e(titulo)}" style="width:100%;max-width:100%;height:calc(100vh - 165px);min-height:{alto}px;border:0;display:block;border-radius:12px;background:#fff;{pe}" '
            f'allowfullscreen srcdoc="{e(doc)}"></iframe></div>')
