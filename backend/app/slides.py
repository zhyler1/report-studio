"""Bloque «slides»: dibuja la presentación 16:9 (apariencia «Modelo efr») dentro de un <iframe srcdoc> para aislar sus estilos.

En el editor (`edit=True`) cada texto editable lleva `data-sp` (ruta dentro del bloque) y `data-raw` (el texto tal como se escribe),
para poder cambiarlo con doble clic sobre la vista previa."""
import base64
import html as _html
import re
from functools import lru_cache
from pathlib import Path

from . import iconos
from .schema import (SlidesBlock, SlPortada, SlContexto, SlCronologia, SlRecursos, SlDimensiones, SlFactores, SlPresupuesto, SlCifras, SlCanales, SlCambios, SlNecesidades, SlGrafico, SlAlertas, SlTabla, SlTablero, SlPestanas, SlChecklist, SlGantt, SlCalor, SlSemaforos, SlAntesDespues, SlHitos, SlDiseno)

TPL = Path(__file__).parent / "templates"
LOGO = "https://media.presidencia.gov.co/Intranet/th/NOVIEMBRE2026/LOGO%20BLANCO.png"
LOGO_COLOR = "https://media.presidencia.gov.co/Intranet/th/NOVIEMBRE2026/LOGO%20COLOR.png"   # el del tema beige
PALETA = ["#FDC800", "#7DD3FC", "#FDBA74", "#86EFAC", "#C4B5FD", "#FCA5A5", "#F9A8D4", "#A5B4FC"]
PAL_DIM = ["#7fd8b0", "#b79cf2", "#f6b27a", "#7cc9d9", "#f08fa0", "#f5d58a"]
PAL_RUB = ["#FDC800", "#EE7D00", "#5fd0e6", "#c9a5ff", "#35C98B", "#E0364B"]
COL_RESP = {"SI": "#5fd0e6", "NO": "#ff9a3d", "SI/NO": "#c9a5ff"}


def e(s) -> str:
    return _html.escape(str(s if s is not None else ""), quote=True)


_FMT_RE = re.compile(r"\{\{(#[0-9a-fA-F]{6}|[a-z]{1,2}(?::[^;|{}]*)?(?:;[a-z]{1,2}(?::[^;|{}]*)?)*)\|([\s\S]*?)\}\}")
_HEX6 = re.compile(r"#[0-9a-fA-F]{6}")


def _fmt_span(m) -> str:
    """{{color|texto}} o {{c:#hex;bg:#hex;s:120;b;i;u;x|texto}} (las marcas del editor) → <span> con su estilo."""
    sp, txt = m.group(1), m.group(2)
    st: list[str] = []
    if _HEX6.fullmatch(sp):
        st.append(f"color:{sp}")
    else:
        for t in sp.split(";"):
            k, _, v = t.partition(":")
            if k == "c" and _HEX6.fullmatch(v):
                st.append(f"color:{v}")
            elif k == "bg" and _HEX6.fullmatch(v):
                st.append(f"background:{v};padding:0 .15em;border-radius:.2em")
            elif k == "s" and v.isdigit() and 50 <= int(v) <= 300:
                st.append(f"font-size:{int(v)}%")
            elif k == "b":
                st.append("font-weight:700")
            elif k == "i":
                st.append("font-style:italic")
            elif k == "u":
                st.append("text-decoration:underline")
            elif k == "x":
                st.append("text-decoration:line-through")
    return f'<span style="{";".join(st)}">{txt}</span>' if st else txt


def mk(s: str) -> str:
    """Texto con marcas: **negrilla**, *resaltado*, línea nueva = salto; y las marcas de formato del editor {{…|…}} (color, tamaño…)."""
    t = e(s)
    t = _FMT_RE.sub(_fmt_span, t)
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
        rows += (f'<div class="kc a" style="--c:{_COL3[c.color]};--d:{.15 + i * .06:.2f}s"><b class="kn"{_cu(c.valor, c.sufijo)}>{_num(c.valor)}{e(c.sufijo)}</b>'
                 f'<div class="kl"><span{_sp(ed, f"{p}.items.{i}.label", c.label)}>{ico}{mk(c.label)}</span><i class="kb"><u style="width:{max(0, min(100, w)):.1f}%"></u></i></div></div>')
    cls = "big" if n <= 3 else ("dos" if n > 5 else "uno m")
    nota = f'<div class="kt a" style="--d:.6s"{_sp(ed, p + ".nota", s.nota)}>{mk(s.nota)}</div>' if s.nota else ""
    if s.porcentajes:   # dos columnas: porcentajes con barra a la izquierda, cifras a la derecha
        cab = lambda k, tt, tx: (f'<h3 class="mh"{_sp(ed, f"{p}.{k}_titulo", tt)}>{mk(tt)}</h3>' if tt else "") + (f'<p class="mp"{_sp(ed, f"{p}.{k}_texto", tx)}>{mk(tx)}</p>' if tx else "")
        pr = "".join(f'<div class="pb a" style="--c:{_COL3[x.color]};--d:{.15 + i * .06:.2f}s"><div class="pt"><span{_sp(ed, f"{p}.porcentajes.{i}.label", x.label)}>{mk(x.label)}</span><b{_cu(x.valor, " %")}>{_num(x.valor)} %</b></div><i class="kb"><u style="width:{max(0, min(100, x.valor)):.1f}%"></u></i></div>' for i, x in enumerate(s.porcentajes))
        return (f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="med"><div class="mi">{cab("izq", s.izq_titulo, s.izq_texto)}{pr}{nota}</div>'
                f'<div class="md">{cab("der", s.der_titulo, s.der_texto)}<div class="kcs uno m">{rows}</div></div></div></section>')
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
        from .bloques_tri import estilo_nodo
        vars_, la, nl = estilo_nodo(c, _COL3, _ICO3, _ICO3_ON, c.color == "red")
        if nl != "none":
            lin += f'<line class="hn-ln" x1="{cx}" y1="{cy}" x2="{x:.1f}" y2="{y:.1f}"{la}/>'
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
        nod += (f'<g class="hn{" on" if i == 0 else ""}" tabindex="0" role="button" data-i="{i}" aria-label="{e(c.nombre)}" style="{vars_}">'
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
        det += (f'<div class="cn-d{" on" if i == 0 else ""}" data-i="{i}" style="--c:{c.color_propio or _COL3[c.color]}"><span class="chip{" y" if c.color == "yellow" else ""}"{_sp(ed, ip + ".etiqueta", c.etiqueta)}>{e(c.etiqueta or _ETIQ3[c.color])}</span>'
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



_FUENTES_ESTILO = {"papel": ("anybody", "publicsans"), "noche": ("anybody", "publicsans"), "amarillo": ("anybody", "publicsans"), "azul": ("anybody", "publicsans"),
                   "suave": ("montserrat", "publicsans"), "moderno": ("bricolage", "publicsans"), "editorial": ("fraunces", "publicsans"), "afiche": ("bebas", "publicsans")}
_FAM = {"anybody": ("Anybody", "font-stretch:50% 150%;"), "publicsans": ("Public Sans", ""), "montserrat": ("Montserrat", ""), "bricolage": ("Bricolage Grotesque", ""),
        "fraunces": ("Fraunces", ""), "bebas": ("Bebas Neue", "")}


@lru_cache(maxsize=None)
def _fuentes_tricolor(estilo: str = "papel") -> str:
    """Letras del estilo, incrustadas: el iframe no puede cargar fuentes de afuera ni de Google (bloqueado en la red del DAPRE)."""
    fonts = TPL.parent / "assets" / "fonts"
    ff = ""
    for f in _FUENTES_ESTILO.get(estilo, _FUENTES_ESTILO["papel"]):
        fam, extra = _FAM[f]
        b64 = base64.b64encode((fonts / f"{f}.woff2").read_bytes()).decode()
        ff += f"@font-face{{font-family:'{fam}';src:url(data:font/woff2;base64,{b64}) format('woff2');font-weight:100 900;{extra}font-style:normal;font-display:swap}}"
    return ff


def _dec(v: float) -> int:
    return 0 if float(v).is_integer() else min(2, len(f"{v:.2f}".rstrip("0").split(".")[1]))


def _cu(v: float, suf: str = "") -> str:
    """Atributos para que la cifra cuente de cero a su valor cada vez que la diapositiva se abre."""
    return f' data-to="{v}" data-dec="{_dec(v)}" data-suf="{e(suf)}"'


_AUTO3 = ["blue", "yellow", "red"]


def _colg(i: int, c: str = "auto") -> str:
    return f"var(--k-{ {'blue': 'blue', 'yellow': 'yel', 'red': 'red'}[c] })" if c != "auto" else f"var(--g{i % 8 + 1})"


def _grafico(b, s: SlGrafico, ed, p, cuerpo: bool = False) -> str:
    its, u = s.items, s.unidad
    n = len(its)
    if not n:
        return "" if cuerpo else f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}</section>'
    vmax = max([x.valor for x in its] + ([s.meta] if s.meta is not None else []) + [1e-9])
    chart = ""
    if s.tipo == "barras":
        W, H, x0, x1, yb, yt = 800, 330, 30, 780, 270, 34
        slot = (x1 - x0) / n
        bw = min(slot * .58, 110)
        top = vmax * 1.12
        grid = "".join(f'<line class="gx" x1="{x0}" x2="{x1}" y1="{yb - (yb - yt) * f:.1f}" y2="{yb - (yb - yt) * f:.1f}"/>' for f in (.25, .5, .75, 1))
        barras = ""
        for i, it in enumerate(its):
            h = (yb - yt) * it.valor / top
            cx = x0 + slot * (i + .5)
            ls = _lineas3(it.label, max(8, int(slot / 9.5)))
            lab = "".join(f'<tspan x="{cx:.1f}" dy="{0 if j == 0 else 18}">{e(l)}</tspan>' for j, l in enumerate(ls))
            barras += (f'<g class="gk" data-k="{i}" style="--c:{_colg(i, it.color)}"><rect class="gb" x="{cx - bw / 2:.1f}" y="{yb - h:.1f}" width="{bw:.1f}" height="{h:.1f}" rx="5" style="--d:{i * .07:.2f}s"/>'
                       f'<text class="gv" x="{cx:.1f}" y="{yb - h - 9:.1f}"{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</text><text class="gl" x="{cx:.1f}" y="{yb + 24}">{lab}</text></g>')
        meta = ""
        if s.meta is not None:
            ym = yb - (yb - yt) * s.meta / top
            meta = f'<line class="gm" x1="{x0}" x2="{x1}" y1="{ym:.1f}" y2="{ym:.1f}"/><text class="gml" x="{x1}" y="{ym - 8:.1f}">{e(s.meta_label)}: {_num(s.meta)}{e(u)}</text>'
        chart = f'<svg class="gr" viewBox="0 0 {W} {H}" role="img" aria-label="Gráfico de barras: {e(s.title)}">{grid}<line class="gax" x1="{x0}" x2="{x1}" y1="{yb}" y2="{yb}"/>{barras}{meta}</svg>'
    elif s.tipo == "linea":
        W, H, x0, x1, yb, yt = 800, 330, 50, 750, 262, 40
        top = vmax * 1.15
        step = (x1 - x0) / max(n - 1, 1)
        pts = [(x0 + step * i, yb - (yb - yt) * it.valor / top) for i, it in enumerate(its)]
        d = " ".join(("M" if i == 0 else "L") + f"{x:.1f} {y:.1f}" for i, (x, y) in enumerate(pts))
        area = d + f" L{pts[-1][0]:.1f} {yb} L{pts[0][0]:.1f} {yb} Z"
        grid = "".join(f'<line class="gx" x1="{x0 - 20}" x2="{x1 + 20}" y1="{yb - (yb - yt) * f:.1f}" y2="{yb - (yb - yt) * f:.1f}"/>' for f in (.25, .5, .75, 1))
        pun = ""
        for i, (x, y) in enumerate(pts):
            it = its[i]
            pun += (f'<g class="gk" data-k="{i}" style="--c:{_colg(0, "blue")}"><circle class="gp" cx="{x:.1f}" cy="{y:.1f}" r="7" style="--d:{.5 + i * .08:.2f}s"><title>{e(it.label)}: {_num(it.valor)}{e(u)}</title></circle>'
                    f'<text class="gv" x="{x:.1f}" y="{y - 16:.1f}"{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</text><text class="gl" x="{x:.1f}" y="{yb + 26}">{e(it.label)}</text></g>')
        meta = ""
        if s.meta is not None:
            ym = yb - (yb - yt) * s.meta / top
            meta = f'<line class="gm" x1="{x0 - 20}" x2="{x1 + 20}" y1="{ym:.1f}" y2="{ym:.1f}"/><text class="gml" x="{x0 - 20}" y="{ym - 8:.1f}" style="text-anchor:start">{e(s.meta_label)}: {_num(s.meta)}{e(u)}</text>'
        chart = (f'<svg class="gr" viewBox="0 0 {W} {H}" role="img" aria-label="Gráfico de línea: {e(s.title)}">{grid}<line class="gax" x1="{x0 - 20}" x2="{x1 + 20}" y1="{yb}" y2="{yb}"/>'
                 f'<path class="ga" d="{area}"/><path class="gline" pathLength="1" d="{d}"/>{pun}{meta}</svg>')
    elif s.tipo == "dona":
        tot = sum(x.valor for x in its) or 1
        cum, arcos, leyenda = 0.0, "", ""
        for i, it in enumerate(its):
            pc = it.valor * 100 / tot
            pcs = f"{pc:.1f}".replace(".", ",")
            arcos += (f'<circle class="ga2 gk" data-k="{i}" pathLength="100" cx="180" cy="180" r="112" transform="rotate(-90 180 180)" style="--c:{_colg(i, it.color)};--pc:{pc:.3f};--off:{-cum:.3f};--d:{i * .12:.2f}s">'
                      f'<title>{e(it.label)}: {_num(it.valor)}{e(u)} ({pcs} %)</title></circle>')
            leyenda += (f'<div class="gk lg-r" data-k="{i}" style="--c:{_colg(i, it.color)}"><i></i><span{_sp(ed, f"{p}.items.{i}.label", it.label)}>{mk(it.label)}</span>'
                        f'<b{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</b><small>{pcs} %</small></div>')
            cum += pc
        chart = (f'<div class="gdn"><svg class="gr" viewBox="0 0 360 360" role="img" aria-label="Gráfico de dona: {e(s.title)}"><circle class="gtr" cx="180" cy="180" r="112"/>{arcos}'
                 f'<text class="gtot" x="180" y="186"{_cu(sum(x.valor for x in its), u)}>{_num(sum(x.valor for x in its))}{e(u)}</text><text class="gtl" x="180" y="214">Total</text></svg>'
                 f'<div class="gleg">{leyenda}</div></div>')
    elif s.tipo == "horizontal":
        rows = ""
        for i, it in enumerate(its):
            w = it.valor * 100 / vmax
            mk_ = f'<i class="hz-m" style="left:{s.meta * 100 / vmax:.2f}%"></i>' if s.meta is not None else ""
            rows += (f'<div class="gk hz" data-k="{i}" style="--c:{_colg(i, it.color)};--w:{w:.2f}%;--d:{i * .08:.2f}s"><span class="hz-l"{_sp(ed, f"{p}.items.{i}.label", it.label)}>{mk(it.label)}</span>'
                     f'<span class="hz-t"><u></u>{mk_}</span><b{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</b></div>')
        ml = f'<div class="hz-n">{e(s.meta_label)}: {_num(s.meta)}{e(u)}</div>' if s.meta is not None else ""
        chart = f'<div class="hzs">{rows}{ml}</div>'
    elif s.tipo == "apilada":
        tot = sum(x.valor for x in its) or 1
        segs, leyenda = "", ""
        for i, it in enumerate(its):
            pc = it.valor * 100 / tot
            pcs = f"{pc:.1f}".replace(".", ",")
            segs += f'<span class="gk ap-s" data-k="{i}" style="--c:{_colg(i, it.color)};--pc:{pc:.3f};--d:{i * .1:.2f}s" title="{e(it.label)}: {pcs} %">{pcs.replace(",0", "") + " %" if pc >= 7 else ""}</span>'
            leyenda += (f'<div class="gk lg-r" data-k="{i}" style="--c:{_colg(i, it.color)}"><i></i><span{_sp(ed, f"{p}.items.{i}.label", it.label)}>{mk(it.label)}</span>'
                        f'<b{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</b><small>{pcs} %</small></div>')
        chart = f'<div class="aps"><div class="ap-b">{segs}</div><div class="gleg ap-l">{leyenda}</div></div>'
    elif s.tipo == "embudo":
        rows = ""
        for i, it in enumerate(its):
            w = max(it.valor * 100 / vmax, 12)
            conv = f'<small>{f"{it.valor * 100 / its[i - 1].valor:.0f}".replace(".", ",")} % del paso anterior</small>' if i and its[i - 1].valor else ""
            rows += (f'<div class="gk em" data-k="{i}" style="--c:{_colg(i, it.color)};--w:{w:.2f}%;--d:{i * .1:.2f}s"><div class="em-b"><span{_sp(ed, f"{p}.items.{i}.label", it.label)}>{mk(it.label)}</span>'
                     f'<b{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</b></div>{conv}</div>')
        chart = f'<div class="ems">{rows}</div>'
    elif s.tipo == "waffle":
        tot = sum(x.valor for x in its) or 1
        raw = [it.valor * 100 / tot for it in its]
        cnt = [int(r) for r in raw]
        for k in sorted(range(n), key=lambda k: raw[k] - cnt[k], reverse=True)[:100 - sum(cnt)]:
            cnt[k] += 1
        cells, k0, leyenda = "", 0, ""
        for i, it in enumerate(its):
            for _ in range(cnt[i]):
                cells += f'<i class="gk wf" data-k="{i}" style="--c:{_colg(i, it.color)};--i:{k0}"></i>'
                k0 += 1
            pcs = f"{raw[i]:.1f}".replace(".", ",")
            leyenda += (f'<div class="gk lg-r" data-k="{i}" style="--c:{_colg(i, it.color)}"><i></i><span{_sp(ed, f"{p}.items.{i}.label", it.label)}>{mk(it.label)}</span>'
                        f'<b{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</b><small>{pcs} %</small></div>')
        chart = f'<div class="gdn"><div class="wfg">{cells}</div><div class="gleg">{leyenda}</div></div>'
    elif s.tipo == "cascada":
        W, H, x0, x1, yb, yt = 800, 330, 30, 780, 270, 34
        vals = [it.valor for it in its]
        tot, run, niv = sum(vals), 0.0, []
        for v in vals:
            niv.append((run, run + v)); run += v
        todos = niv + [(0, tot)]
        lo, hi = min(0.0, min(min(a, b) for a, b in todos)), max(max(a, b) for a, b in todos) or 1.0
        top = hi + (hi - lo) * .12
        Y = lambda v: yb - (yb - yt) * (v - lo) / (top - lo)
        slot = (x1 - x0) / (n + 1)
        bw = min(slot * .6, 100)
        barras, conec = "", ""
        for i in range(n + 1):
            a, bb = todos[i]
            cx = x0 + slot * (i + .5)
            final = i == n
            col = "var(--k-ink)" if final else ("var(--k-blue)" if vals[i] >= 0 else "var(--k-red)")
            lab = "Total" if final else its[i].label
            v = tot if final else vals[i]
            y1, y2 = Y(max(a, bb)), Y(min(a, bb))
            ls = _lineas3(lab, max(8, int(slot / 9.5)))
            lt = "".join(f'<tspan x="{cx:.1f}" dy="{0 if j == 0 else 18}">{e(l)}</tspan>' for j, l in enumerate(ls))
            sg = "+" if (v > 0 and not final and i > 0) else ""
            barras += (f'<g class="gk" data-k="{i}" style="--c:{col}"><rect class="gb" x="{cx - bw / 2:.1f}" y="{y1:.1f}" width="{bw:.1f}" height="{max(y2 - y1, 2):.1f}" rx="4" style="--d:{i * .07:.2f}s"/>'
                       f'<text class="gv" x="{cx:.1f}" y="{y1 - 9:.1f}">{sg}{_num(v)}{e(u)}</text><text class="gl" x="{cx:.1f}" y="{yb + 24}">{lt}</text></g>')
            if i < n:
                conec += f'<line class="gx" x1="{cx + bw / 2:.1f}" x2="{cx + slot - bw / 2:.1f}" y1="{Y(bb):.1f}" y2="{Y(bb):.1f}" style="stroke-dasharray:4 4;opacity:1"/>'
        chart = (f'<svg class="gr" viewBox="0 0 {W} {H}" role="img" aria-label="Gráfico de cascada: {e(s.title)}"><line class="gax" x1="{x0}" x2="{x1}" y1="{Y(0):.1f}" y2="{Y(0):.1f}"/>{conec}{barras}</svg>')
    elif s.tipo == "bullet":
        rows = ""
        for i, it in enumerate(its):
            top_ = max(it.valor, it.meta or 0, 1e-9) * 1.15
            w = it.valor * 100 / top_
            mt = f'<i class="bu-m" style="left:{(it.meta or 0) * 100 / top_:.2f}%" title="Meta: {_num(it.meta)}{e(u)}"></i>' if it.meta is not None else ""
            ok = it.meta is not None and it.valor >= it.meta
            rows += (f'<div class="gk bu" data-k="{i}" style="--c:{_colg(i, it.color)};--w:{w:.2f}%;--d:{i * .1:.2f}s"><span class="bu-l"{_sp(ed, f"{p}.items.{i}.label", it.label)}>{mk(it.label)}</span>'
                     f'<span class="bu-t"><u></u>{mt}</span><b{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</b>'
                     + (f'<small class="{"ok" if ok else "no"}">{"Cumple" if ok else "Meta " + _num(it.meta) + e(u)}</small>' if it.meta is not None else "<small></small>") + '</div>')
        chart = f'<div class="bus">{rows}</div>'
    elif s.tipo == "radar":
        import math
        k = max(n, 3)
        cx, cy, R = 210, 185, 128
        m = max(s.maximo, 1e-9)
        ang = lambda i: -math.pi / 2 + 2 * math.pi * i / k
        anillos = "".join('<polygon class="rd-g" points="' + " ".join(f"{cx + R * f * math.cos(ang(i)):.1f},{cy + R * f * math.sin(ang(i)):.1f}" for i in range(k)) + '"/>' for f in (.25, .5, .75, 1))
        ejes = "".join(f'<line class="rd-g" x1="{cx}" y1="{cy}" x2="{cx + R * math.cos(ang(i)):.1f}" y2="{cy + R * math.sin(ang(i)):.1f}"/>' for i in range(k))
        pts, rot, dots = [], "", ""
        for i in range(k):
            it = its[i] if i < n else None
            v = max(0.0, min(1.0, (it.valor if it else 0) / m))
            x, y = cx + R * v * math.cos(ang(i)), cy + R * v * math.sin(ang(i))
            pts.append(f"{x:.1f},{y:.1f}")
            lx, ly = cx + (R + 20) * math.cos(ang(i)), cy + (R + 20) * math.sin(ang(i))
            anc = "middle" if abs(math.cos(ang(i))) < .2 else ("start" if math.cos(ang(i)) > 0 else "end")
            if it:
                ls = _lineas3(it.label, 14)
                lab = "".join(f'<tspan x="{lx:.1f}" dy="{0 if j == 0 else 16}">{e(l)}</tspan>' for j, l in enumerate(ls))
                lab += f'<tspan class="rd-v" x="{lx:.1f}" dy="19"{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</tspan>'
                rot += f'<g class="gk" data-k="{i}"><text class="gl rd-l" x="{lx:.1f}" y="{ly - (22 if math.sin(ang(i)) < -.3 else -5):.1f}" style="text-anchor:{anc}">{lab}</text></g>'
                dots += f'<g class="gk" data-k="{i}"><circle class="rd-p" cx="{x:.1f}" cy="{y:.1f}" r="6"><title>{e(it.label)}: {_num(it.valor)}{e(u)}</title></circle></g>'
        chart = (f'<svg class="gr rd" viewBox="0 0 420 380" role="img" aria-label="Gráfico de radar: {e(s.title)}">{anillos}{ejes}'
                 f'<polygon class="rd-a" points="{" ".join(pts)}"/>{dots}{rot}</svg>')
    else:   # medidor
        m = max(s.maximo, 1e-9)
        cols = min(n, 4)
        gs = ""
        for i, it in enumerate(its):
            pc = max(0.0, min(100.0, it.valor * 100 / m))
            gs += (f'<div class="gmed gk" data-k="{i}" style="--c:{_colg(i, it.color)};--pc:{pc:.2f}"><svg viewBox="0 0 220 135" role="img" aria-label="{e(it.label)}: {_num(it.valor)}{e(u)}">'
                   f'<path class="gtr2" pathLength="100" d="M20 115 A90 90 0 0 1 200 115"/><path class="gva" pathLength="100" d="M20 115 A90 90 0 0 1 200 115" style="--d:{i * .12:.2f}s"/>'
                   f'<text class="gnum" x="110" y="106"{_cu(it.valor, u)}>{_num(it.valor)}{e(u)}</text></svg><span{_sp(ed, f"{p}.items.{i}.label", it.label)}>{mk(it.label)}</span></div>')
        chart = f'<div class="gmeds" style="grid-template-columns:repeat({cols},minmax(0,1fr))">{gs}</div>'
    if cuerpo:   # solo el gráfico, para ponerlo dentro de una zona de un diseño libre
        return f'<div class="gf dz-gf"><div class="gwrap" data-g="{e(s.tipo)}">{chart}</div></div>'
    nota = f'<div class="kt a" style="--d:.7s"{_sp(ed, p + ".nota", s.nota)}>{mk(s.nota)}</div>' if s.nota else ""
    return (f'<section class="s gf" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="gwrap a" style="--d:.2s" data-g="{e(s.tipo)}">{chart}</div>{nota}</section>')


_NIVEL = {"alto": ("red", "Riesgo alto"), "medio": ("yellow", "Riesgo medio"), "bajo": ("blue", "Riesgo bajo")}


def _anillo(pc: float, grande: bool = False) -> str:
    pc = max(0.0, min(100.0, pc))
    return (f'<svg class="ring{" gr2" if grande else ""}" viewBox="0 0 80 80" aria-hidden="true"><circle class="rt" cx="40" cy="40" r="32" pathLength="100"/>'
            f'<circle class="rv" cx="40" cy="40" r="32" pathLength="100" transform="rotate(-90 40 40)" style="--p:{pc:.1f}"/></svg>')


def _alertas(b, s: SlAlertas, ed, p) -> str:
    its = s.items
    if not its:
        return f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}</section>'
    cont = {k: sum(1 for a in its if a.nivel == k) for k in ("alto", "medio", "bajo")}
    chips = f'<button type="button" class="on" data-n="todas">Todas <b>{len(its)}</b></button>' + "".join(
        f'<button type="button" data-n="{k}" style="--c:{_COL3[_NIVEL[k][0]]}"><i></i>{_NIVEL[k][1].split()[1].capitalize()} <b>{v}</b></button>' for k, v in cont.items() if v)
    rows, dets = "", ""
    for i, a in enumerate(its):
        col, etq = _NIVEL[a.nivel]
        ip = f"{p}.items.{i}"
        rows += (f'<button type="button" class="al-row{" on" if i == 0 else ""} a" data-i="{i}" data-nivel="{a.nivel}" style="--c:{_COL3[col]};--d:{.1 + i * .06:.2f}s"><i class="nv"></i>'
                 f'<span class="t">{e(a.titulo)}</span><span class="m"><u style="width:{max(0, min(100, a.avance)):.0f}%"></u></span><small>{_num(a.avance)} %</small></button>')
        dets += (f'<div class="al-d{" on" if i == 0 else ""}" data-i="{i}" style="--c:{_COL3[col]}"><div class="al-h"><span class="chip{" y" if col == "yellow" else ""}">{etq}</span>'
                 f'<h3{_sp(ed, ip + ".titulo", a.titulo)}>{mk(a.titulo)}</h3></div>'
                 f'<div class="al-av">{_anillo(a.avance, True)}<div><b class="al-n"{_cu(a.avance, " %")}>{_num(a.avance)} %</b><small>Avance estimado</small></div>'
                 f'<div class="al-ci"><small>Cierre proyectado</small><b{_sp(ed, ip + ".cierre", a.cierre)}>{e(a.cierre or "Por definir")}</b></div></div>'
                 f'<div class="al-tx"><b>Situación actual</b><p{_sp(ed, ip + ".situacion", a.situacion)}>{mk(a.situacion)}</p><b>Acciones ejecutadas</b><p{_sp(ed, ip + ".acciones", a.acciones)}>{mk(a.acciones)}</p>'
                 + (f'<b>Responsable</b><p{_sp(ed, ip + ".responsable", a.responsable)}>{mk(a.responsable)}</p>' if a.responsable else "") + "</div></div>")
    return (f'<section class="s al" data-t="{e(s.nombre)}">{_foot(b, s.source)}<div class="al-l">{_intro(s, ed, p)}<div class="al-f a" style="--d:.15s">{chips}</div><div class="al-rows">{rows}</div></div>'
            f'<div class="al-r a" style="--d:.25s" aria-live="polite">{dets}</div></section>')


def _tabla(b, s: SlTabla, ed, p) -> str:
    if not s.columnas:
        return f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}</section>'
    import re as _re
    num = _re.compile(r"^-?[\d.,]+\s*%?$")
    es_num = [bool(s.filas) and all(num.match((f[j] if j < len(f) else "").strip() or "x") for f in s.filas) for j in range(len(s.columnas))]
    th = "".join(f'<th scope="col" tabindex="0" role="button" data-j="{j}"{" class=nm" if es_num[j] else ""}{_sp(ed, f"{p}.columnas.{j}", c)}>{e(c)}<i></i></th>' for j, c in enumerate(s.columnas))
    nv = {"alto": ("red", "Alto"), "medio": ("yellow", "Medio"), "bajo": ("blue", "Bajo")}
    trs = ""
    for i, f in enumerate(s.filas):
        tds = ""
        for j in range(len(s.columnas)):
            v = f[j] if j < len(f) else ""
            k = nv.get(v.strip().lower())
            cel = f'<span class="chip{" y" if k and k[0] == "yellow" else ""}" style="background:{_COL3[k[0]]}">{k[1]}</span>' if k else mk(v)
            tds += f'<td data-v="{e(v.strip().lower())}"{" class=nm" if es_num[j] else ""}{_sp(ed, f"{p}.filas.{i}.{j}", v)}>{cel}</td>'
        trs += f'<tr>{tds}</tr>'
    bus = '<label class="tb-s"><span>Buscar</span><input type="search" placeholder="Escribe para filtrar…" aria-label="Buscar en la tabla"></label>' if s.buscar else ""
    nota = f'<div class="kt a" style="--d:.7s"{_sp(ed, p + ".nota", s.nota)}>{mk(s.nota)}</div>' if s.nota else ""
    return (f'<section class="s tb" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="tb-w a" style="--d:.2s">{bus}<div class="tb-sc"><table class="tb-t"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table>'
            f'<div class="tb-0" hidden>Ninguna fila coincide con la búsqueda.</div></div></div>{nota}</section>')


def _tablero(b, s: SlTablero, ed, p) -> str:
    cols = ""
    for j, c in enumerate(s.columnas):
        col = c.color if c.color != "auto" else _AUTO3[j % 3]
        cards = ""
        for i, t in enumerate(c.tarjetas):
            ip = f"{p}.columnas.{j}.tarjetas.{i}"
            meta = "".join(f"<span>{e(x)}</span>" for x in (t.responsable, t.fecha) if x)
            cards += (f'<div class="tk-c"><b{_sp(ed, ip + ".titulo", t.titulo)}>{mk(t.titulo)}</b>' + (f'<p{_sp(ed, ip + ".texto", t.texto)}>{mk(t.texto)}</p>' if t.texto else "")
                      + (f'<div class="tk-m">{meta}</div>' if meta else "") + '<button type="button" class="tk-go" aria-label="Pasar a la columna siguiente" title="Pasar a la columna siguiente">›</button></div>')
        cols += (f'<div class="tk-col a" data-j="{j}" style="--c:{_COL3[col]};--d:{.1 + j * .08:.2f}s"><div class="tk-h"><span{_sp(ed, f"{p}.columnas.{j}.titulo", c.titulo)}>{e(c.titulo)}</span><b class="tk-n">{len(c.tarjetas)}</b></div>'
                 f'<div class="tk-b">{cards}</div></div>')
    return (f'<section class="s tk" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="tk-g" style="grid-template-columns:repeat({max(len(s.columnas), 1)},minmax(0,1fr))">{cols}</div></section>')


def _pestanas(b, s: SlPestanas, ed, p) -> str:
    tabs, dets = "", ""
    for i, t in enumerate(s.items):
        ip = f"{p}.items.{i}"
        tabs += (f'<button type="button" class="pt-b{" on" if i == 0 else ""} a" role="tab" data-i="{i}" style="--d:{.1 + i * .06:.2f}s"><span class="pt-i">{_ico(t.icon)}</span>'
                 f'<span{_sp(ed, ip + ".titulo", t.titulo)}>{e(t.titulo)}</span></button>')
        pts = "".join(f'<li{_sp(ed, f"{ip}.puntos.{k}", x)}>{mk(x)}</li>' for k, x in enumerate(t.puntos))
        dets += (f'<div class="pt-d{" on" if i == 0 else ""}" role="tabpanel" data-i="{i}"><span class="pt-ic">{_ico(t.icon)}</span><h3{_sp(ed, ip + ".titulo", t.titulo)}>{mk(t.titulo)}</h3>'
                 f'<p{_sp(ed, ip + ".texto", t.texto)}>{mk(t.texto)}</p>' + (f"<ul>{pts}</ul>" if pts else "") + "</div>")
    return (f'<section class="s pt" data-t="{e(s.nombre)}">{_foot(b, s.source)}<div class="pt-l">{_intro(s, ed, p)}<div class="pt-tabs" role="tablist">{tabs}</div></div>'
            f'<div class="pt-r a" style="--d:.25s" aria-live="polite">{dets}</div></section>')


def _checklist(b, s: SlChecklist, ed, p) -> str:
    n = len(s.items)
    hechos = sum(1 for x in s.items if x.hecho)
    pc = hechos * 100 / n if n else 0
    rows = ""
    for i, x in enumerate(s.items):
        ip = f"{p}.items.{i}"
        rows += (f'<button type="button" class="ck-r{" on" if x.hecho else ""} a" role="checkbox" aria-checked="{"true" if x.hecho else "false"}" style="--d:{.1 + i * .05:.2f}s"><i class="ck-b"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>'
                 f'<span class="ck-t"{_sp(ed, ip + ".texto", x.texto)}>{mk(x.texto)}</span>' + (f'<small>{e(x.responsable)}</small>' if x.responsable else "") + "</button>")
    return (f'<section class="s ck" data-t="{e(s.nombre)}" data-n="{n}">{_foot(b, s.source)}<div class="ck-l">{_intro(s, ed, p)}<div class="ck-p a" style="--d:.2s">{_anillo(pc, True)}'
            f'<div><b class="ck-n">{hechos} de {n}</b><small>Avance: <span class="ck-pc">{_num(round(pc))}</span> %</small></div></div></div>'
            f'<div class="ck-rows">{rows}</div></section>')


def _gantt(b, s: SlGantt, ed, p) -> str:
    np_ = len(s.periodos)
    if not np_:
        return f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}</section>'
    cab = "".join(f'<span{_sp(ed, f"{p}.periodos.{j}", c)}>{e(c)}</span>' for j, c in enumerate(s.periodos))
    hoy = f'<div class="gt-hw"><i class="gt-h" style="left:{(s.hoy - .5) / np_ * 100:.2f}%"><b>Hoy</b></i></div>' if 1 <= s.hoy <= np_ else ""
    rows = ""
    for i, t in enumerate(s.items):
        d, h = max(1, min(np_, t.desde)), max(1, min(np_, t.hasta))
        h = max(h, d)
        pc = max(0.0, min(100.0, t.avance))
        ip = f"{p}.items.{i}"
        rows += (f'<div class="gt-r gk" data-k="{i}" style="--c:{_colg(i, t.color) if t.color != "auto" else "var(--k-blue)"};--d:{.1 + i * .07:.2f}s"><span class="gt-l"{_sp(ed, ip + ".label", t.label)}>{mk(t.label)}'
                 + (f'<small>{e(t.responsable)}</small>' if t.responsable else "") + '</span>'
                 f'<span class="gt-t"><span class="gt-b" style="left:{(d - 1) / np_ * 100:.2f}%;width:{(h - d + 1) / np_ * 100:.2f}%" title="{_num(pc)} %"><u style="width:{pc:.0f}%"></u><em>{_num(pc)} %</em></span></span></div>')
    nota = f'<div class="kt a" style="--d:.7s"{_sp(ed, p + ".nota", s.nota)}>{mk(s.nota)}</div>' if s.nota else ""
    return (f'<section class="s gt" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="gt-w a" style="--d:.2s;--np:{np_}"><div class="gt-c"><span></span><div class="gt-p">{cab}</div></div>'
            f'<div class="gt-body">{hoy}{rows}</div></div>{nota}</section>')


def _calor(b, s: SlCalor, ed, p) -> str:
    if not s.filas or not s.columnas:
        return f'<section class="s" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}</section>'
    todos = [v for f in s.valores for v in f] or [0]
    vmax = max(max(todos), 1e-9)
    cab = "".join(f'<th scope="col"{_sp(ed, f"{p}.columnas.{j}", c)}>{e(c)}</th>' for j, c in enumerate(s.columnas))
    trs = ""
    for i, fl in enumerate(s.filas):
        tds = ""
        for j in range(len(s.columnas)):
            v = s.valores[i][j] if i < len(s.valores) and j < len(s.valores[i]) else 0
            k = max(0.0, min(1.0, v / vmax))
            tds += f'<td style="--k:{k:.3f};--d:{(i + j) * .035:.3f}s" class="{"hi" if k > .55 else ""}" title="{e(fl)} · {e(s.columnas[j])}: {_num(v)}{e(s.unidad)}">{_num(v)}</td>'
        trs += f'<tr><th scope="row"{_sp(ed, f"{p}.filas.{i}", fl)}>{e(fl)}</th>{tds}</tr>'
    nota = f'<div class="kt a" style="--d:.7s"{_sp(ed, p + ".nota", s.nota)}>{mk(s.nota)}</div>' if s.nota else ""
    esc = f'<div class="cl-e"><span>0</span><i></i><span>{_num(vmax)}{e(s.unidad)}</span></div>'
    return (f'<section class="s cl" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="cl-w a" style="--d:.2s"><table class="cl-t"><thead><tr><th></th>{cab}</tr></thead><tbody>{trs}</tbody></table>{esc}</div>{nota}</section>')


_SEM = {"alto": "Riesgo alto", "medio": "Riesgo medio", "bajo": "Riesgo bajo"}


def _semaforo(b, s: SlSemaforos, ed, p, cuerpo: bool = False) -> str:
    cont = {k: sum(1 for x in s.items if x.nivel == k) for k in ("alto", "medio", "bajo")}
    res = "".join(f'<span class="sm-c" data-n="{k}"><i></i><b>{v}</b> {_SEM[k].split()[1]}</span>' for k, v in cont.items())
    cards = ""
    for i, x in enumerate(s.items):
        ip = f"{p}.items.{i}"
        luces = "".join(f'<i data-l="{k}"></i>' for k in ("alto", "medio", "bajo"))
        cards += (f'<button type="button" class="sm-k a" data-nivel="{x.nivel}" style="--d:{.1 + i * .07:.2f}s" aria-label="{e(x.titulo)}: {_SEM[x.nivel]}. Toca para cambiar la luz.">'
                  f'<span class="sm-l">{luces}</span><span class="sm-tx"><b{_sp(ed, ip + ".titulo", x.titulo)}>{mk(x.titulo)}</b><span class="sm-n">{_SEM[x.nivel]}</span>'
                  f'<p{_sp(ed, ip + ".situacion", x.situacion)}>{mk(x.situacion)}</p>' + (f'<p class="sm-a"><em>Apoyo:</em> <span{_sp(ed, ip + ".apoyo", x.apoyo)}>{mk(x.apoyo)}</span></p>' if x.apoyo else "") + '</span></button>')
    cols = 3 if len(s.items) > 4 else max(len(s.items), 1)
    if cuerpo:   # solo las luces, para una zona de un diseño libre
        return f'<div class="sm dz-sm"><div class="sm-s">{res}</div><div class="sm-g" style="grid-template-columns:repeat({min(cols, 2)},minmax(0,1fr))">{cards}</div></div>'
    return (f'<section class="s sm" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}<div class="sm-s a" style="--d:.15s">{res}<small>Toca una tarjeta para cambiar su luz</small></div>'
            f'<div class="sm-g" style="grid-template-columns:repeat({cols},minmax(0,1fr))">{cards}</div></section>')


def _antesdespues(b, s: SlAntesDespues, ed, p) -> str:
    rows = ""
    for i, x in enumerate(s.items):
        ip = f"{p}.items.{i}"
        va, vd = x.valor_antes, x.valor_despues
        cif = lambda v, k: f'<b class="ad-v"{_cu(v, x.unidad)}>{_num(v)}{e(x.unidad)}</b>' if v is not None else ""
        dif = ""
        if va is not None and vd is not None and va != vd:
            d = vd - va
            mejora = (d < 0) if s.mejor_es_menor else (d > 0)
            dif = f'<span class="ad-d {"ok" if mejora else "no"}">{"▲" if d > 0 else "▼"} {_num(abs(d))}{e(x.unidad)}</span>'
        rows += (f'<div class="ad-r a" style="--d:{.15 + i * .08:.2f}s"><div class="ad-t"{_sp(ed, ip + ".titulo", x.titulo)}>{mk(x.titulo)}</div>'
                 f'<div class="ad-a">{cif(va, "a")}<p{_sp(ed, ip + ".antes", x.antes)}>{mk(x.antes)}</p></div><div class="ad-f" aria-hidden="true">→{dif}</div>'
                 f'<div class="ad-b">{cif(vd, "b")}<p{_sp(ed, ip + ".despues", x.despues)}>{mk(x.despues)}</p></div></div>')
    sel = ('<div class="ad-s a" role="group" aria-label="Ver" style="--d:.1s"><button type="button" data-v="a">' + e(s.etiqueta_antes) + '</button><button type="button" class="on" data-v="ab">Comparar</button><button type="button" data-v="b">' + e(s.etiqueta_despues) + '</button></div>')
    cab = f'<div class="ad-h"><span></span><b>{e(s.etiqueta_antes)}</b><span></span><b>{e(s.etiqueta_despues)}</b></div>'
    return f'<section class="s ad" data-t="{e(s.nombre)}" data-v="ab">{_foot(b, s.source)}{_intro(s, ed, p)}{sel}<div class="ad-w">{cab}{rows}</div></section>'


def _hitos(b, s: SlHitos, ed, p) -> str:
    grupos = list(dict.fromkeys(h.grupo for h in s.items if h.grupo))
    chips = ""
    if grupos:
        chips = '<div class="ht-f a" style="--d:.1s"><button type="button" class="on" data-g="">Todos</button>' + "".join(f'<button type="button" data-g="{e(g)}">{e(g)}</button>' for g in grupos) + "</div>"
    cards = ""
    for i, h in enumerate(s.items):
        col = _COL3[h.color] if h.color != "auto" else f"var(--g{(grupos.index(h.grupo) if h.grupo in grupos else 0) % 8 + 1})"
        ip = f"{p}.items.{i}"
        cards += (f'<div class="ht-i a" data-g="{e(h.grupo)}" style="--c:{col};--d:{.12 + i * .06:.2f}s"><span class="ht-d"{_sp(ed, ip + ".fecha", h.fecha)}>{e(h.fecha)}</span><i class="ht-p"></i>'
                  f'<div class="ht-c">' + (f'<small>{e(h.grupo)}</small>' if h.grupo else "") + f'<b{_sp(ed, ip + ".titulo", h.titulo)}>{mk(h.titulo)}</b>'
                  + (f'<p{_sp(ed, ip + ".texto", h.texto)}>{mk(h.texto)}</p>' if h.texto else "") + "</div></div>")
    return f'<section class="s ht" data-t="{e(s.nombre)}">{_foot(b, s.source)}{_intro(s, ed, p)}{chips}<div class="ht-l">{cards}</div></section>'


# disposición → (columnas, filas, áreas por fila, cantidad de zonas, nombre, descripción). Las zonas se llaman z1, z2… y se llenan en ese orden.
DISENOS = {
    "una-columna": ("1fr", "1fr", ["z1"], 1, "Una columna", "Un solo bloque a todo el ancho"),
    "dos-filas": ("1fr", "1fr 1fr", ["z1", "z2"], 2, "Una columna dividida", "Una sola columna partida en dos bloques, uno arriba y otro abajo"),
    "dos-columnas": ("1fr 1fr", "1fr", ["z1 z2"], 2, "Dos columnas", "Dos bloques iguales, lado a lado"),
    "tres-columnas": ("1fr 1fr 1fr", "1fr", ["z1 z2 z3"], 3, "Tres columnas", "Tres bloques iguales"),
    "cuatro-cuadros": ("1fr 1fr", "1fr 1fr", ["z1 z2", "z3 z4"], 4, "Cuatro cuadros", "Cuadrícula de 2 por 2"),
    "destacado-izquierda": ("1.6fr 1fr", "1fr 1fr", ["z1 z2", "z1 z3"], 3, "Destacado a la izquierda", "Un bloque grande y dos pequeños apilados"),
    "destacado-derecha": ("1fr 1.6fr", "1fr 1fr", ["z2 z1", "z3 z1"], 3, "Destacado a la derecha", "Dos pequeños apilados y uno grande (el primero)"),
    "barra-lateral": ("1fr 2.4fr", "1fr", ["z1 z2"], 2, "Barra lateral", "Columna angosta y contenido ancho"),
    "banda-superior": ("1fr 1fr", ".8fr 1.2fr", ["z1 z1", "z2 z3"], 3, "Banda superior", "Un mensaje ancho arriba y dos bloques abajo"),
    "banda-inferior": ("1fr 1fr", "1.2fr .8fr", ["z1 z2", "z3 z3"], 3, "Banda inferior", "Dos bloques arriba y una franja ancha abajo"),
    "cabecera-y-tres": ("1fr 1fr 1fr", ".75fr 1.25fr", ["z1 z1 z1", "z2 z3 z4"], 4, "Cabecera y tres", "Mensaje ancho y tres bloques debajo"),
    "seis-mosaico": ("1fr 1fr 1fr", "1fr 1fr", ["z1 z2 z3", "z4 z5 z6"], 6, "Mosaico de seis", "Seis bloques en 3 por 2"),
    "mosaico-asimetrico": ("1.3fr 1fr 1fr", "1fr 1fr", ["z1 z2 z3", "z1 z4 z4"], 4, "Mosaico asimétrico", "Uno alto a la izquierda y tres de distinto tamaño"),
    "centro-y-lados": ("1fr 1.7fr 1fr", "1fr", ["z2 z1 z3"], 3, "Centro y lados", "El primero va al centro, grande, con uno a cada lado"),
    "enfoque-y-franja": ("1fr", "2fr .8fr", ["z1", "z2"], 2, "Enfoque y franja", "Un bloque de enfoque y una franja debajo"),
    "esquinas": ("repeat(5,1fr)", "1fr 1fr", ["z1 z1 z1 z2 z2", "z3 z3 z4 z4 z4"], 4, "Esquinas", "Cuatro bloques en damero, anchos y angostos alternados"),
    "escalera": ("repeat(5,1fr)", "repeat(3,1fr)", ["z1 z1 z1 . .", ". z2 z2 z2 .", ". . z3 z3 z3"], 3, "Escalera", "Tres bloques que bajan en diagonal"),
}
_FONDO_ICO = {"tarjeta": "", "plano": "", "azul": "", "amarillo": "", "rojo": "", "tinta": ""}


_TIPOS_ZONA = [("texto", "Texto"), ("cifra", "Cifra"), ("lista", "Lista"), ("tarjeta", "Tarjeta"), ("cita", "Cita"), ("pasos", "Pasos"), ("barras", "Barras"), ("grafico", "Gráfico"), ("semaforo", "Semáforo"), ("imagen", "Imagen"), ("video", "Video")]


def _vacia(z) -> bool:
    return not (z.titulo or z.texto or z.items or z.puntos or z.luces or z.valor or z.imagen or z.video or z.bloque)


def _ph(path: str, tag: str, txt: str) -> str:
    """Cuadro para escribir en una zona vacía (solo en el editor; lo publicado no lo lleva)."""
    return f'<{tag} class="ph" data-sp="{e(path)}" data-raw="">{e(txt)}</{tag}>'


_USA_BLOQUE = [False]   # la lámina que se está dibujando lleva piezas del informe (necesita sus estilos y su motor de gráficos)


def _bloque_html(z) -> str:
    """Pieza del informe (podio, gráfico, infografía, cifras…) dibujada dentro de una zona, con el mismo dibujo que en el informe."""
    from pydantic import TypeAdapter
    from .render import Ctx, render_block
    from .schema import Block, Meta, Report
    try:
        b = TypeAdapter(Block).validate_python(z.bloque)
        ctx = Ctx(Report.model_construct(meta=Meta(title="", subtitle="", org=""), sections=[], alerts=[]))
        out = render_block(b, ctx, "")
    except Exception as ex:   # una pieza mal armada no tumba la lámina
        return f'<p class="dz-err">No se pudo dibujar esta casilla ({e(str(ex)[:80])})</p>'
    _USA_BLOQUE[0] = True
    return f'<div class="dz-blk">{out}</div>'


def _zona_cuerpo(z, ed, ip: str, extra: bool = False) -> str:
    t = z.tipo
    h = f'<h4{_sp(ed, ip + ".titulo", z.titulo)}>{mk(z.titulo)}</h4>' if z.titulo else ""
    pr = f'<p{_sp(ed, ip + ".texto", z.texto)}>{mk(z.texto)}</p>' if z.texto else ""
    vacia = bool(ed) and _vacia(z) and not (extra is False and z.extras)
    if vacia:   # zona sin contenido: cuadros para escribir y botones para elegir qué lleva
        if t != "cita":
            h = _ph(ip + ".titulo", "h4", "Escribe el título")
            if t in ("texto", "tarjeta", "cifra"):
                pr = _ph(ip + ".texto", "p", "Escribe el texto")
    if t == "cifra":
        cuerpo = f'<b class="dz-n"{_cu(z.valor, z.sufijo)}>{_num(z.valor)}{e(z.sufijo)}</b>{h}{pr}'
    elif t == "lista":
        li = "".join(f'<li{_sp(ed, f"{ip}.items.{k}", x)}><i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span>{mk(x)}</span></li>' for k, x in enumerate(z.items))
        if vacia and not li:
            li = f'<li><i></i>{_ph(ip + ".items.0", "span", "Escribe un punto")}</li>'
        cuerpo = f'{h}{pr}<ul>{li}</ul>'
    elif t == "tarjeta":
        cuerpo = f'<span class="dz-i">{_ico(z.icon)}</span>{h}{pr}'
    elif t == "cita":
        cuerpo = f'<span class="dz-q" aria-hidden="true">“</span>{_ph(ip + ".texto", "blockquote", "Escribe la frase") if vacia else f'<blockquote{_sp(ed, ip + ".texto", z.texto)}>{mk(z.texto)}</blockquote>'}' + (f'<cite{_sp(ed, ip + ".titulo", z.titulo)}>{mk(z.titulo)}</cite>' if z.titulo else "")
    elif t == "imagen":
        src = z.imagen
        img = f'<img src="{e(src)}" alt="{e(z.titulo)}" loading="lazy" onerror="this.style.display=\'none\'">' if src else ""
        cap = (f'<figcaption>{h}{pr}</figcaption>' if (z.titulo or z.texto) else "")
        cuerpo = f'<div class="dz-img">{img}<span class="dz-ph" aria-hidden="true">{_ico("image")}</span></div>{cap}'
    elif t == "bloque":
        cuerpo = _bloque_html(z)
    elif t == "video":
        from .render import video_embed
        from .schema import Media
        u = (z.video or "").strip()
        m = Media(kind="video", src=u, alt=z.titulo) if u else None
        iv = video_embed(m) if m else ""
        if iv:
            vid = f'<div class="dz-vid">{iv}</div>'
        elif u:
            vid = f'<div class="dz-vid"><video src="{e(u)}" controls playsinline preload="metadata"></video></div>'
        else:
            vid = f'<div class="dz-vid dz-vph" aria-hidden="true">{_ico("image")}<span>Pega el enlace del video en «Opciones»</span></div>'
        cap = (f'<figcaption>{h}{pr}</figcaption>' if (z.titulo or z.texto) else "")
        cuerpo = f'{vid}{cap}'
    elif t == "barras":
        vmax = max([x.valor for x in z.puntos] + [1e-9])
        rows = "".join(f'<div class="dz-b" style="--c:{_colg(k, x.color)};--w:{x.valor * 100 / vmax:.1f}%"><span{_sp(ed, f"{ip}.puntos.{k}.label", x.label)}>{mk(x.label)}</span><span class="dz-t"><u></u></span><b{_cu(x.valor, z.unidad)}>{_num(x.valor)}{e(z.unidad)}</b></div>' for k, x in enumerate(z.puntos))
        cuerpo = f'{h}{pr}<div class="dz-bs">{rows}</div>'
    elif t == "grafico":
        g = _grafico(None, SlGrafico(tipo=z.grafico, items=z.puntos, unidad=z.unidad, title=""), False, "", cuerpo=True)
        cuerpo = f'{h}{pr}{g}'
    elif t == "semaforo":
        cuerpo = f'{h}{pr}' + _semaforo(None, SlSemaforos(title="", items=z.luces), False, "", cuerpo=True)
    elif t == "pasos":
        li = "".join(f'<li{_sp(ed, f"{ip}.items.{k}", x)}><i>{k + 1}</i><span>{mk(x)}</span></li>' for k, x in enumerate(z.items))
        if vacia and not li:
            li = f'<li><i>1</i>{_ph(ip + ".items.0", "span", "Escribe el primer paso")}</li>'
        cuerpo = f'{h}{pr}<ol>{li}</ol>'
    else:
        cuerpo = f'{h}{pr}'
    if vacia:
        if t in ("barras", "grafico", "semaforo", "imagen", "video"):
            cuerpo += '<p class="ph-n">Los datos de este tipo se llenan en «Opciones» (panel de la derecha).</p>'
        chips = "".join(f'<button type="button" class="ph-t{" on" if k == t else ""}" data-set="{e(ip)}.tipo" data-val="{k}">{n}</button>' for k, n in _TIPOS_ZONA)
        chips += '<button type="button" class="ph-t ph-m" data-mos="1" title="Convierte la pieza en un mosaico: en cada zona puedes agregar cualquier casilla">＋ Otra casilla…</button>'
        cuerpo += f'<div class="ph-ts" title="Qué lleva esta zona">{chips}</div>'
    return cuerpo


def _zs(z, attr: bool = False) -> str:
    """Tamaño del texto de la zona (--zs); vacío si es el normal."""
    if z.tam == 100:
        return ""
    v = f"--zs:{z.tam / 100:g}"
    return f' style="{v}"' if attr else f";{v}"


_MODALES: list[str] = []   # ventanas de los botones de las zonas de la lámina que se está dibujando


def _zona_ventana(z, ip: str) -> str:
    """Botón de la zona + su ventana (se guarda en _MODALES para ponerla al nivel de la lámina)."""
    if not (z.boton and z.ventana.strip()):
        return ""
    mid = "zm_" + re.sub(r"\W", "_", ip)
    filas = [[c.strip() for c in ln.split("|")] for ln in z.ventana.strip().splitlines() if ln.strip()]
    if any(len(f) > 1 for f in filas):
        n = max(len(f) for f in filas)
        th = "".join(f"<th>{mk(c)}</th>" for c in filas[0] + [""] * (n - len(filas[0])))
        tr = "".join("<tr>" + "".join(f"<td>{mk(c)}</td>" for c in f + [""] * (n - len(f))) + "</tr>" for f in filas[1:])
        cuerpo = f'<div class="zv-t"><table><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'
    else:
        cuerpo = "".join(f"<p>{mk(f[0])}</p>" for f in filas)
    _MODALES.append(_modal(mid, "#12306B", "▤", "", mk(z.ventana_titulo or z.boton), "", cuerpo, "zv").replace("{TT}", ""))
    return f'<button type="button" class="zbtn" data-m="{mid}">{e(z.boton)}</button>'


def _zona(z, i: int, ed, ip: str) -> str:
    cuerpo = _zona_cuerpo(z, ed, ip) + _zona_ventana(z, ip)
    # «extras»: más cosas apiladas dentro de la misma zona (texto, luego imagen, luego cifra…), cada una con su tipo y su color de fondo
    for k, x in enumerate(z.extras):
        cuerpo += f'<div class="dz-x dz-{x.tipo} f-{x.fondo}"{_zs(x, True)}>{_zona_cuerpo(x, ed, f"{ip}.extras.{k}", True)}</div>'
    if ed and not (_vacia(z) and not z.extras):   # en el editor, siempre se puede apilar otra cosa más en esta zona (aparece al pasar el cursor)
        nx = len(z.extras)
        cuerpo += ('<div class="dz-add ph-ts" title="Agregar otra cosa en esta misma zona"><small>＋ Agregar aquí:</small>'
                   + "".join(f'<button type="button" class="ph-t" data-set="{e(ip)}.extras.{nx}.tipo" data-val="{k}">{n}</button>' for k, n in _TIPOS_ZONA) + '</div>')
    return f'<div class="dz dz-{z.tipo} f-{z.fondo}{" dz-multi" if z.extras else ""} a" data-z="{i}" style="grid-area:z{i + 1};--d:{.1 + i * .07:.2f}s{_zs(z)}">{cuerpo}</div>'


def _diseno(b, s: SlDiseno, ed, p) -> str:
    cols, rows, areas, n, _, _ = DISENOS[s.disposicion]
    _MODALES.clear()
    zs = "".join(_zona(z, i, ed, f"{p}.zonas.{i}") for i, z in enumerate(s.zonas[:n]))
    hd = _intro(s, ed, p) if (s.title or s.kicker) else ""
    grid = f'<div class="dzg" style="grid-template-columns:{cols};grid-template-rows:{rows};grid-template-areas:{" ".join(chr(39) + a + chr(39) for a in areas)}">{zs}</div>'
    return f'<section class="s dz-s{"" if hd else " sin-t"}" data-t="{e(s.nombre)}">{_foot(b, s.source)}{hd}{grid}{"".join(_MODALES)}</section>'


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


# pieza suelta (solo=True) y miniaturas: la diapositiva llena todo el cuadro, sin flechas, puntos ni sombra
SOLO_CSS = (".efr2>.nv,.efr2 .ds{display:none!important}html,body{margin:0!important;padding:0!important;background:transparent!important;overflow:hidden}"
            ".efr2{width:100vw!important;height:100vh!important;max-width:none!important;padding:0!important;margin:0!important;display:block!important}"
            ".efr2 .st{width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;border-radius:0!important;box-shadow:none!important;margin:0!important}"
            "*{transition:none!important}")


def render_slides(b: SlidesBlock, foto, edit: bool = False, titulo: str = "Presentación") -> str:
    _USA_BLOQUE[0] = False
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
        elif isinstance(s, SlGrafico):
            secs += _grafico(b, s, edit, p)
        elif isinstance(s, SlAlertas):
            secs += _alertas(b, s, edit, p)
        elif isinstance(s, SlTabla):
            secs += _tabla(b, s, edit, p)
        elif isinstance(s, SlTablero):
            secs += _tablero(b, s, edit, p)
        elif isinstance(s, SlPestanas):
            secs += _pestanas(b, s, edit, p)
        elif isinstance(s, SlChecklist):
            secs += _checklist(b, s, edit, p)
        elif isinstance(s, SlGantt):
            secs += _gantt(b, s, edit, p)
        elif isinstance(s, SlCalor):
            secs += _calor(b, s, edit, p)
        elif isinstance(s, SlSemaforos):
            secs += _semaforo(b, s, edit, p)
        elif isinstance(s, SlAntesDespues):
            secs += _antesdespues(b, s, edit, p)
        elif isinstance(s, SlHitos):
            secs += _hitos(b, s, edit, p)
        elif isinstance(s, SlDiseno):
            secs += _diseno(b, s, edit, p)
    n = len(b.slides)
    dots = "".join(f'<button type="button" data-i="{i}" aria-label="Diapositiva {i + 1}"></button>' for i in range(n))
    css = (TPL / "slides.css").read_text(encoding="utf-8")
    vcls = (" v-" + b.estilo) if b.tema == "tricolor" else ""
    oscuro_tri = b.tema == "tricolor" and b.estilo in ("noche", "azul")  # estas dos parten de la hoja oscura
    if b.tema != "oscuro" and not oscuro_tri:
        css = _tema_claro(css, "claro" if b.tema == "tricolor" else b.tema)
    css += (TPL / "slides_nuevas.css").read_text(encoding="utf-8")
    if b.tema == "tricolor":
        css = _fuentes_tricolor(b.estilo) + css + (TPL / "slides_tricolor.css").read_text(encoding="utf-8") + (TPL / "slides_estilos.css").read_text(encoding="utf-8")
    if b.solo:
        css += SOLO_CSS
        if b.ajustar:   # las filas miden lo que mide su contenido; el marco se ajusta a ese alto (slides_msg.js avisa al informe)
            css += ".efr2 .dzg{grid-template-rows:repeat(var(--nf,9),max-content)!important;grid-auto-rows:max-content!important;align-content:start!important;align-items:stretch}.efr2 .dzg>.dz{min-height:0}"
    if _USA_BLOQUE[0]:
        css += ".dz-blk{--blue:#0B3A96;--navy:#12306b;--yellow:#FCD116;--red:#C8102E;--org:#E8730C;--green2:#2E7D32;--muted:#5b6b86;--text:#17233c;width:100%;min-height:0;flex:1;display:flex;flex-direction:column;justify-content:center}.dz-blk>*{margin:0!important}.dz-err{color:#C8102E;font-size:12px}"
        css += (TPL / "charts.css").read_text(encoding="utf-8") + (TPL / "infografia.css").read_text(encoding="utf-8")
    js = (TPL / "slides.js").read_text(encoding="utf-8")
    js += (TPL / "slides_vivo.js").read_text(encoding="utf-8")
    if _USA_BLOQUE[0]:
        js += (TPL / "charts.js").read_text(encoding="utf-8")
    msg = (TPL / "slides_msg.js").read_text(encoding="utf-8")
    if edit:
        css += (TPL / "slides_edit.css").read_text(encoding="utf-8")
        msg += (TPL / "slides_edit.js").read_text(encoding="utf-8")
    doc = (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head>'
           f'<body{" data-solo=1" if b.solo else ""}{" data-ajustar=1" if b.solo and b.ajustar else ""}><div class="efr2 t-{b.tema}{vcls}">{_logo_arriba(b)}<div class="st">{secs}{lb}</div><div class="nv"><button type="button" class="b pv" aria-label="Anterior">‹</button>'
           f'<span class="c">1 / {max(n, 1)}</span><button type="button" class="b nx" aria-label="Siguiente">›</button></div><div class="ds">{dots}</div>'
           f'<script>{js}</script></div><script>{msg}</script></body></html>')
    alto = max(int(b.alto_min or 0), 420)
    pe = "pointer-events:none;" if edit else ""
    mx = max([len(z.extras) for s_ in b.slides if isinstance(s_, SlDiseno) for z in s_.zonas] + [0])   # una zona con varias cosas necesita más alto: el marco crece
    ratio = f"16/{9 + 2.4 * mx:.1f}" if mx else "16/9"
    if b.solo:
        return (f'<div class="rs-slides rs-solo" style="overflow:hidden;border-radius:12px"><iframe class="efr-if" title="{e(titulo)}" style="width:100%;max-width:100%;{f'aspect-ratio:auto;height:{int(b.alto)}px;' if b.alto else f'aspect-ratio:{ratio};height:auto;'}{f'min-height:{int(b.alto_min)}px;' if b.alto_min else ''}border:0;display:block;border-radius:12px;background:transparent;{pe}" '
                f'srcdoc="{e(doc)}"></iframe></div>')
    return (f'<div class="rs-slides" style="overflow:hidden;border-radius:12px"><iframe class="efr-if" title="{e(titulo)}" style="width:100%;max-width:100%;height:calc(100vh - 165px);min-height:{alto}px;border:0;display:block;border-radius:12px;background:#fff;{pe}" '
            f'allowfullscreen srcdoc="{e(doc)}"></iframe></div>')
