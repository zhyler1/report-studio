"""Dibujo de la casilla «infografia»: piezas visuales y lúdicas (SVG + HTML), con los colores y la letra del tema."""
from __future__ import annotations

import html as _h
import math

from . import iconos

VAR = {"red": "var(--red)", "yellow": "var(--yellow)", "blue": "var(--blue)", "green": "var(--green2)", "orange": "var(--org)",
       "purple": "#8E63C8", "navy": "var(--head)", "auto": "var(--head)"}
_ICO = {"poster": ["users-three", "chart-line-up", "target", "shield-check", "rocket-launch", "trophy"],
        "medalla": ["medal", "star", "seal-check", "trophy", "crown", "flag"], "personas": ["person-simple"], "cien": ["person-simple"], "pictograma": ["user"],
        "recorrido": ["flag", "rocket-launch", "lightbulb", "target", "trophy", "seal-check"], "escalera": ["seal-check", "chart-line-up", "target", "trophy", "rocket-launch"],
        "embudo": ["users-three", "funnel-simple", "user-check", "seal-check"], "versus": ["chart-bar"], "podio": ["medal", "medal", "medal"]}


def esc(s) -> str:
    return _h.escape(str(s), quote=False)


def rich(s: str) -> str:
    import re
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", esc(s), flags=re.S).replace("\n", "<br>")


def col(c: str) -> str:
    return VAR.get(c, "var(--blue)")


def num(v: float, it=None) -> str:
    n = int(v) if float(v).is_integer() else round(v, 2)
    s = f"{n:,}".replace(",", "X").replace(".", ",").replace("X", ".") if isinstance(n, int) else str(n).replace(".", ",")
    return (it.prefix if it else "") + s + (it.suffix if it else "")


def ic(b, it, k: int, size=44, **kw) -> str:
    nombre = it.icon or b.icon or _ICO.get(b.kind, ["star"])[k % len(_ICO.get(b.kind, ["star"]))]
    return iconos.svg(nombre, size, **kw)


def pct(it) -> float:
    t = it.total or 100
    return max(0.0, min(100.0, it.value / t * 100)) if t else 0.0


def _cap(b) -> str:
    return f'<p class="ig-cap">{rich(b.caption)}</p>' if b.caption else ""


# ── cifras ilustradas ──
def r_poster(b) -> str:
    cards = ""
    for k, it in enumerate(b.items):
        c = col(it.color)
        barra = (f'<div class="ig-bar"><i style="width:{pct(it):.1f}%"></i></div>' if it.total else "")
        cinta = f'<span class="ig-rib">{esc(it.extra)}</span>' if it.extra else ""
        cards += (f'<div class="ig-pos" data-r style="--c:{c};--i:{k + 1}"><div class="ig-top">{cinta}<span class="ig-ico">{ic(b, it, k, 54)}</span></div>'
                  f'<div class="ig-body">{"" if (it.value == 0 and not it.total) else '<span class="ig-num">' + esc(num(it.value, it)) + '</span>'}<b class="ig-lb">{esc(it.label)}</b>'
                  f'{"<p>" + rich(it.text) + "</p>" if it.text else ""}{barra}</div></div>')
    return f'<div class="ig ig-poster">{cards}</div>{_cap(b)}'


def r_medalla(b) -> str:
    out = ""
    for k, it in enumerate(b.items):
        c, p = col(it.color), pct(it)
        r = 52
        circ = 2 * math.pi * r
        arco = f'<circle class="ig-arc" cx="60" cy="60" r="{r}" pathLength="100" stroke-dasharray="{p:.1f} 100"/>' if it.total or it.value <= 100 else ""
        out += (f'<div class="ig-med" data-r style="--c:{c};--i:{k + 1}"><div class="ig-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="{r}" class="ig-trk"/>{arco}</svg>'
                f'<span class="ig-in">{ic(b, it, k, 44)}</span></div><span class="ig-num">{esc(num(it.value, it))}</span><b class="ig-lb">{esc(it.label)}</b>'
                f'{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div>')
    return f'<div class="ig ig-medal">{out}</div>{_cap(b)}'


# ── personas y proporciones ──
def _fig(b, it, k, lleno: float, size: int, nombre: str | None = None) -> str:
    """Una figura que se rellena de 0 a 1 (la parcial se recorta de izquierda a derecha)."""
    n = nombre or it.icon or b.icon or _ICO[b.kind][0]
    if lleno >= 0.999:
        return f'<span class="ig-f on">{iconos.svg(n, size)}</span>'
    if lleno <= 0.001:
        return f'<span class="ig-f off">{iconos.svg(n, size)}</span>'
    return f'<span class="ig-f part" style="--p:{lleno * 100:.0f}%">{iconos.svg(n, size)}{iconos.svg(n, size, clase="ig-fo")}</span>'


def r_personas(b) -> str:
    out = ""
    for k, it in enumerate(b.items):
        p = pct(it) / 10
        figs = "".join(_fig(b, it, k, max(0, min(1, p - i)), 46) for i in range(10))
        t = f"{p:.1f}".rstrip("0").rstrip(".").replace(".", ",")
        out += (f'<div class="ig-per" data-r style="--c:{col(it.color)};--i:{k + 1}"><div class="ig-figs">{figs}</div>'
                f'<div class="ig-pt"><span class="ig-num">{esc(num(it.value, it) if it.total else num(pct(it)) + "%")}</span><span class="ig-of"><b>{t}</b> de cada 10</span></div>'
                f'<b class="ig-lb">{esc(it.label)}</b>{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div>')
    return f'<div class="ig ig-people">{out}</div>{_cap(b)}'


def r_cien(b) -> str:
    cuenta = [max(0, min(100, round(it.value))) for it in b.items]
    exceso = sum(cuenta) - 100
    if exceso > 0 and cuenta:
        cuenta[max(range(len(cuenta)), key=lambda i: cuenta[i])] -= exceso
    celdas = []
    for k, n in enumerate(cuenta):
        celdas += [k] * n
    celdas += [-1] * (100 - len(celdas))
    figs = "".join(f'<span class="ig-f {"on" if c >= 0 else "off"}" style="{"color:" + col(b.items[c].color) if c >= 0 else ""}">{iconos.svg(b.items[c].icon if c >= 0 and b.items[c].icon else (b.icon or "person-simple"), 30)}</span>' for c in celdas)
    ley = "".join(f'<li style="--c:{col(it.color)}"><i></i><b>{esc(num(it.value, it))}</b> {esc(it.label)}</li>' for it in b.items)
    return f'<div class="ig ig-hund" data-r><div class="ig-grid100">{figs}</div><ul class="ig-ley">{ley}</ul></div>{_cap(b)}'


def r_pictograma(b) -> str:
    filas = ""
    for k, it in enumerate(b.items):
        por = it.total or 1
        n = it.value / por
        n_it = min(60, math.ceil(n))
        figs = "".join(_fig(b, it, k, max(0, min(1, n - i)), 26) for i in range(n_it))
        filas += (f'<div class="ig-pr" data-r style="--c:{col(it.color)};--i:{k + 1}"><b class="ig-lb">{esc(it.label)}</b><div class="ig-figs sm">{figs}</div>'
                  f'<span class="ig-num s">{esc(num(it.value, it))}</span></div>')
    pie = f'<p class="ig-cap">{esc("Cada ícono = " + num(b.items[0].total) + (" " + b.unit if b.unit else ""))}</p>' if b.items and b.items[0].total else ""
    return f'<div class="ig ig-pict">{filas}</div>{pie}{_cap(b)}'


# ── recorridos ──
def r_recorrido(b) -> str:
    n = max(1, len(b.items))
    nodos = ""
    pts = []
    for k, it in enumerate(b.items):
        x = (k + .5) / n * 100
        arriba = k % 2 == 0
        pts.append((x, 38 if arriba else 62))
        c = col(it.color)
        txt = (f'<div class="ig-rt {"up" if arriba else "dn"}">{"<small>" + esc(it.extra) + "</small>" if it.extra else ""}<b>{esc(it.label)}</b>'
               f'{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div>')
        nodos += f'<div class="ig-nd {"up" if arriba else "dn"}" data-r style="--k:{k};--c:{c};--i:{k + 1}">{txt}<span class="ig-dot">{ic(b, it, k, 30)}</span></div>'
    d = f"M0 50 C {pts[0][0] / 2:.1f} 50, {pts[0][0] / 2:.1f} {pts[0][1]}, {pts[0][0]:.1f} {pts[0][1]}"
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        m = (x1 + x2) / 2
        d += f" C {m:.1f} {y1}, {m:.1f} {y2}, {x2:.1f} {y2}"
    d += f" C {(pts[-1][0] + 100) / 2:.1f} {pts[-1][1]}, {(pts[-1][0] + 100) / 2:.1f} 50, 100 50"
    return (f'<div class="ig ig-path" style="--n:{n}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="{d}" class="ig-way" vector-effect="non-scaling-stroke"/>'
            f'<path d="{d}" class="ig-dash" vector-effect="non-scaling-stroke"/></svg>{nodos}</div>{_cap(b)}')


def r_escalera(b) -> str:
    n = max(1, len(b.items))
    vmax = max([it.value for it in b.items] + [0])
    out = ""
    for k, it in enumerate(b.items):
        h = (it.value / vmax if vmax > 0 else (k + 1) / n)
        h = 22 + 78 * h if vmax > 0 else 22 + 78 * (k + 1) / n
        out += (f'<div class="ig-st" data-r style="--c:{col(it.color)};--h:{h:.1f}%;--i:{k + 1}"><div class="ig-stt"><span class="ig-ico">{ic(b, it, k, 34)}</span>'
                f'{"<span class=ig-num>" + esc(num(it.value, it)) + "</span>" if vmax > 0 else ""}</div>'
                f'<div class="ig-stp"><b>{esc(it.label)}</b>{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div></div>')
    return f'<div class="ig ig-stairs" style="--n:{n}">{out}</div>{_cap(b)}'


def r_embudo(b) -> str:
    vmax = max([it.value for it in b.items] + [1])
    out = ""
    n = max(1, len(b.items))
    for k, it in enumerate(b.items):
        w = 100 * it.value / vmax if vmax else 100
        w = 52 + 48 * w / 100
        nxt = 52 + 48 * (100 * b.items[k + 1].value / vmax) / 100 if k + 1 < n else w * .9
        ant = w
        # trapecio centrado: ancho superior w, ancho inferior nxt
        poly = f"{(100 - ant) / 2:.1f},0 {(100 + ant) / 2:.1f},0 {(100 + nxt) / 2:.1f},100 {(100 - nxt) / 2:.1f},100"
        pc = f'<small>{num(it.value / b.items[0].value * 100) if b.items[0].value else 0}%</small>' if k else ""
        out += (f'<div class="ig-fn" data-r style="--c:{col(it.color)};--i:{k + 1}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="{poly}"/></svg>'
                f'<div class="ig-fnt"><span class="ig-ico">{ic(b, it, k, 30)}</span><b>{esc(it.label)}</b><span class="ig-num s">{esc(num(it.value, it))}</span>{pc}</div></div>')
    return f'<div class="ig ig-funnel">{out}</div>{_cap(b)}'


# ── comparativos con carácter ──
def r_versus(b) -> str:
    a, z = (b.items + [b.items[-1]] * 2)[:2] if b.items else (None, None)
    if a is None:
        return ""
    d = z.value - a.value
    rel = (d / a.value * 100) if a.value else 0
    bueno = d <= 0 if b.lower_is_better else d >= 0
    flecha = "arrow-fat-line-up" if d >= 0 else "arrow-fat-line-down"
    fl = iconos.svg("trend-up" if d >= 0 else "trend-down", 40)
    lado = lambda it, k: (f'<div class="ig-vs-s" style="--c:{col(it.color)}"><span class="ig-ico">{ic(b, it, k, 48)}</span><b class="ig-lb">{esc(it.label)}</b>'
                          f'<span class="ig-num">{esc(num(it.value, it))}</span>{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div>')
    return (f'<div class="ig ig-versus" data-r>{lado(a, 0)}<div class="ig-vs-m {"ok" if bueno else "mal"}">{fl}<span>{"+" if d >= 0 else "−"}{esc(num(abs(round(rel, 1))))}%</span>'
            f'<small>{esc(b.unit) if b.unit else ("vs " + esc(a.label))}</small></div>{lado(z, 1)}</div>{_cap(b)}')


def _grupo(b, fn) -> str:
    return f'<div class="ig ig-multi">{"".join(fn(b, it, k) for k, it in enumerate(b.items))}</div>{_cap(b)}'


def _termo(b, it, k) -> str:
    p = pct(it)
    marcas = "".join(f'<i style="bottom:{m}%"><s>{m}</s></i>' for m in (0, 25, 50, 75, 100))
    return (f'<div class="ig-th" data-r style="--c:{col(it.color)};--p:{p:.1f}%;--i:{k + 1}"><div class="ig-tube"><div class="ig-mer"></div><div class="ig-bulb">{ic(b, it, k, 26)}</div>{marcas}</div>'
            f'<span class="ig-num">{esc(num(it.value, it) if it.total else num(p) + "%")}</span><b class="ig-lb">{esc(it.label)}</b>{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div>')


def _vaso(b, it, k) -> str:
    p = pct(it)
    y = 100 - p
    return (f'<div class="ig-gl" data-r style="--c:{col(it.color)};--i:{k + 1}"><svg viewBox="0 0 100 120"><defs><clipPath id="vz{id(it) % 99999}"><path d="M14 8h72l-8 100a8 8 0 0 1-8 7H30a8 8 0 0 1-8-7z"/></clipPath></defs>'
            f'<g clip-path="url(#vz{id(it) % 99999})"><rect class="ig-liq" x="0" y="{8 + 107 * y / 100:.1f}" width="100" height="120"/><path class="ig-wave" d="M-20 {8 + 107 * y / 100:.1f} q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 v8 h-120z"/></g>'
            f'<path class="ig-cup" d="M14 8h72l-8 100a8 8 0 0 1-8 7H30a8 8 0 0 1-8-7z"/></svg><span class="ig-ginner">{ic(b, it, k, 30) if (it.icon or b.icon) else ""}</span>'
            f'<span class="ig-num">{esc(num(it.value, it) if it.total else num(p) + "%")}</span><b class="ig-lb">{esc(it.label)}</b>{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div>')


def _velo(b, it, k) -> str:
    p = pct(it)
    ang = math.radians(180 - 180 * p / 100)
    cx, cy, r = 100, 100, 80
    nx, ny = cx + 64 * math.cos(ang), cy - 64 * math.sin(ang)

    def arco(a0, a1, c):
        x0, y0 = cx + r * math.cos(math.radians(180 - a0)), cy - r * math.sin(math.radians(180 - a0))
        x1, y1 = cx + r * math.cos(math.radians(180 - a1)), cy - r * math.sin(math.radians(180 - a1))
        return f'<path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" class="ig-zone" stroke="{c}"/>'
    return (f'<div class="ig-sp" data-r style="--i:{k + 1}"><svg viewBox="0 0 200 118">{arco(0, 60, "var(--red)")}{arco(60, 120, "var(--yellow)")}{arco(120, 180, "var(--green2)")}'
            f'<line x1="{cx}" y1="{cy}" x2="{nx:.1f}" y2="{ny:.1f}" class="ig-needle"/><circle cx="{cx}" cy="{cy}" r="9" class="ig-hub"/></svg>'
            f'<span class="ig-num">{esc(num(it.value, it) if it.total else num(p) + "%")}</span><b class="ig-lb">{esc(it.label)}</b>{"<p>" + rich(it.text) + "</p>" if it.text else ""}</div>')


def r_podio(b) -> str:
    orden = sorted(range(len(b.items)), key=lambda i: -b.items[i].value)[:3]
    ubic = {0: 1, 1: 0, 2: 2}   # visual: 2.º a la izquierda, 1.º al centro, 3.º a la derecha
    col_vis = [None, None, None]
    for pos, idx in enumerate(orden):
        col_vis[ubic[pos]] = (pos, b.items[idx], idx)
    cols = ""
    for slot in col_vis:
        if not slot:
            continue
        pos, it, idx = slot
        medal = ["#E8B923", "#A9B3BD", "#C98A4B"][pos]
        cols += (f'<div class="ig-pd p{pos + 1}" data-r style="--m:{medal};--c:{col(it.color)}"><span class="ig-ico">{ic(b, it, idx, 40, color=medal)}</span><b class="ig-lb">{esc(it.label)}</b>'
                 f'<span class="ig-num s">{esc(num(it.value, it))}</span><div class="ig-blk"><i>{pos + 1}</i></div></div>')
    return f'<div class="ig ig-podium">{cols}</div>{_cap(b)}'


R_INFO = {"poster": r_poster, "medalla": r_medalla, "personas": r_personas, "cien": r_cien, "pictograma": r_pictograma, "recorrido": r_recorrido,
          "escalera": r_escalera, "embudo": r_embudo, "versus": r_versus, "termometro": lambda b: _grupo(b, _termo), "vaso": lambda b: _grupo(b, _vaso),
          "velocimetro": lambda b: _grupo(b, _velo), "podio": r_podio}


def r_infografia(b, ctx=None) -> str:
    if not b.items:
        return '<div class="ig-vacio">Agrega elementos a esta infografía.</div>'
    return R_INFO[b.kind](b)
