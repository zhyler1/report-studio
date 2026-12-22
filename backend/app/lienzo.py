"""Dibujo de la casilla «lienzo»: formas, flechas, íconos, textos, imágenes y elementos web con posición libre."""
from __future__ import annotations

import math
import re
from urllib.parse import urlparse

from . import iconos
from .infografias import col, esc, rich

RATIO = {"16:9": (16, 9), "4:3": (4, 3), "1:1": (1, 1), "21:9": (21, 9), "3:4": (3, 4)}
# contornos en una caja 100×100 (se estiran con preserveAspectRatio=none)
FORMAS = {
    "rect": '<rect x="2" y="2" width="96" height="96"/>',
    "redondeado": '<rect x="2" y="2" width="96" height="96" rx="14"/>',
    "pastilla": '<rect x="2" y="2" width="96" height="96" rx="48"/>',
    "circulo": '<ellipse cx="50" cy="50" rx="48" ry="48"/>',
    "rombo": '<polygon points="50,2 98,50 50,98 2,50"/>',
    "hexagono": '<polygon points="26,4 74,4 98,50 74,96 26,96 2,50"/>',
    "triangulo": '<polygon points="50,3 98,96 2,96"/>',
    "estrella": '<polygon points="50,3 62,37 97,38 69,59 79,94 50,73 21,94 31,59 3,38 38,37"/>',
    "cilindro": '<path d="M3,14 A47,12 0 0 1 97,14 V86 A47,12 0 0 1 3,86 Z M3,14 A47,12 0 0 0 97,14"/>',
    "documento": '<path d="M3,3 H97 V84 C75,70 60,98 3,86 Z"/>',
    "nube": '<path d="M26,84 A20,20 0 0 1 24,44 A26,26 0 0 1 72,32 A22,22 0 0 1 80,84 Z"/>',
    "chevron": '<polygon points="2,2 70,2 98,50 70,98 2,98 30,50"/>',
}


RADIO = {"rect": "0", "redondeado": "clamp(8px,1.6cqw,18px)", "pastilla": "999px", "circulo": "50%"}


def _pos(it) -> str:
    return f"left:{it.x:g}%;top:{it.y:g}%;width:{it.w:g}%;height:{it.h:g}%" + (f";transform:rotate({it.rot:g}deg)" if it.rot else "")


def _forma(it) -> str:
    c = col(it.color)
    relleno = f"fill:{c};stroke:{c}" if it.solid else f"fill:color-mix(in srgb,{c} 10%,transparent);stroke:{c}"
    txt = f'<div class="lz-t" style="font-size:{it.size/100*1.0:g}em;{"color:#fff" if it.solid else ""}">{rich(it.text)}</div>' if it.text else ""
    ico = f'<span class="lz-fi" style="{"color:#fff" if it.solid else "color:"+c}">{iconos.svg(it.icon, 28, "currentColor", "")}</span>' if it.icon else ""
    if it.shape in RADIO:
        fondo = f"background:{c}" if it.solid else f"background:color-mix(in srgb,{c} 10%,transparent)"
        return f'<div class="lz-i lz-forma lz-box" style="{_pos(it)};{fondo};border:2.4px solid {c};border-radius:{RADIO[it.shape]}">{ico}{txt}</div>'
    return (f'<div class="lz-i lz-forma" style="{_pos(it)}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" style="{relleno}" '
            f'stroke-width="2.4" vector-effect="non-scaling-stroke">{FORMAS.get(it.shape, FORMAS["redondeado"])}</svg>{ico}{txt}</div>')


def _icono(it) -> str:
    c = col(it.color)
    txt = f'<div class="lz-ic-t">{rich(it.text)}</div>' if it.text else ""
    return f'<div class="lz-i lz-icono" style="{_pos(it)};color:{c}">{iconos.svg(it.icon or "star", 64, "currentColor", "lz-ic")}{txt}</div>'


def _texto(it) -> str:
    return f'<div class="lz-i lz-texto" style="{_pos(it)};font-size:{it.size/100*1.0:g}em;text-align:{it.align};{"color:"+col(it.color) if it.color != "auto" else ""}">{rich(it.text)}</div>'


def _seguro(u: str) -> str:
    return u if re.match(r"^(https?://|/|data:image/|media/)", u or "") else ""


def _imagen(it) -> str:
    u = _seguro(it.src)
    inner = f'<img src="{esc(u)}" alt="{esc(it.text)}" loading="lazy">' if u else '<div class="lz-sinimg">Imagen</div>'
    return f'<div class="lz-i lz-imagen" style="{_pos(it)}">{inner}</div>'


def _web(it) -> str:
    u = _seguro(it.src)
    if u and it.embed:
        return f'<div class="lz-i lz-web lz-embed" style="{_pos(it)}"><iframe src="{esc(u)}" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups" title="{esc(it.text or u)}"></iframe></div>'
    dom = urlparse(u).netloc.replace("www.", "") if u else "sin dirección"
    tag = "a" if u else "div"
    href = f' href="{esc(u)}" target="_blank" rel="noopener"' if u else ""
    return (f'<{tag} class="lz-i lz-web lz-card" style="{_pos(it)};--c:{col(it.color)}"{href}><span class="lz-g">{iconos.svg(it.icon or "globe", 26, "currentColor", "")}</span>'
            f'<span class="lz-wt"><b>{rich(it.text) if it.text else esc(dom)}</b><small>{esc(dom)}</small></span></{tag}>')


def _flecha(it, W: float, H: float) -> str:
    """Devuelve el trazo SVG (coordenadas en el espacio W×H del lienzo)."""
    x1, y1, x2, y2 = it.x / 100 * W, it.y / 100 * H, it.x2 / 100 * W, it.y2 / 100 * H
    c = col(it.color)
    if it.curve == "codo":
        mx = (x1 + x2) / 2
        d = f"M{x1:.1f},{y1:.1f} L{mx:.1f},{y1:.1f} L{mx:.1f},{y2:.1f} L{x2:.1f},{y2:.1f}"
        a_fin, a_ini = math.atan2(0, x2 - mx or 1), math.atan2(0, mx - x1 or 1)
        if abs(x2 - mx) < 1:
            a_fin = math.atan2(y2 - y1, 0.001)
    elif it.curve == "curva":
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        dx, dy = x2 - x1, y2 - y1
        cx, cy = mx - dy * .25, my + dx * .25
        d = f"M{x1:.1f},{y1:.1f} Q{cx:.1f},{cy:.1f} {x2:.1f},{y2:.1f}"
        a_fin, a_ini = math.atan2(y2 - cy, x2 - cx), math.atan2(y1 - cy, x1 - cx)
    else:
        d = f"M{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f}"
        a_fin, a_ini = math.atan2(y2 - y1, x2 - x1), math.atan2(y1 - y2, x1 - x2)
    s = max(8.0, W / 70)

    def punta(x, y, a):
        p = [(x, y), (x - s * math.cos(a - .42), y - s * math.sin(a - .42)), (x - s * math.cos(a + .42), y - s * math.sin(a + .42))]
        return '<polygon points="' + " ".join(f"{px:.1f},{py:.1f}" for px, py in p) + f'" fill="{c}"/>'
    out = f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{max(2.2, W / 360):.1f}" stroke-linecap="round" stroke-linejoin="round"' + (' stroke-dasharray="9 7"' if it.dashed else "") + "/>"
    if it.head in ("fin", "ambos"):
        out += punta(x2, y2, a_fin)
    if it.head == "ambos":
        out += punta(x1, y1, a_ini)
    lab = ""
    if it.text:
        lab = f'<text x="{(x1+x2)/2:.1f}" y="{(y1+y2)/2-8:.1f}" text-anchor="middle" class="lz-fl">{esc(re.sub(r"[*]{2}", "", it.text))}</text>'
    return out + lab


def r_lienzo(b, ctx=None) -> str:
    rw, rh = RATIO.get(b.ratio, (16, 9))
    W = 1000.0
    H = W * rh / rw
    if not b.items:
        return '<div class="ig-vacio">Arrastra formas, flechas y elementos a este lienzo.</div>'
    capas = []
    flechas = []
    for n, it in enumerate(b.items):
        if it.kind == "flecha":
            flechas.append(f'<g data-li="{n}">{_flecha(it, W, H)}</g>')
            continue
        capas.append({"forma": _forma, "icono": _icono, "texto": _texto, "imagen": _imagen, "web": _web}[it.kind](it).replace('class="lz-i', f'data-li="{n}" class="lz-i', 1))
    svg = f'<svg class="lz-flechas" viewBox="0 0 {W:g} {H:g}" preserveAspectRatio="none" aria-hidden="true">{"".join(flechas)}</svg>' if flechas else ""
    cap = f'<p class="ig-cap">{rich(b.caption)}</p>' if b.caption else ""
    return (f'<div class="lz{" lz-panel" if b.panel else ""}{" lz-grid" if b.grid else ""}" style="aspect-ratio:{rw}/{rh}">'
            f'{"".join(capas)}{svg}</div>{cap}')
