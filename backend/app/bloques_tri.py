"""Casillas interactivas del look Tricolor: «mapa_nodos» (centro con nodos que se tocan) y «acordeon» (títulos que se abren)."""
from __future__ import annotations

import math
import zlib

from . import iconos
from .infografias import esc, rich

# anillo del nodo / color del ícono / color del ícono al activarse
_ANILLO = {"blue": "var(--blue)", "yellow": "var(--gold,#FCD116)", "red": "var(--red)"}
_ICONO = {"blue": "var(--blue)", "yellow": "var(--yellow,#7D6300)", "red": "var(--red)"}
_ICONO_ON = {"blue": "#fff", "yellow": "#0C1633", "red": "#fff"}
_ETIQ = {"blue": "Existe", "yellow": "Se refuerza", "red": "Nuevo"}


_LINEA_DASH = {"solida": "", "punteada": ' stroke-dasharray="7 7"', "trazos": ' stroke-dasharray="16 6 3 6"'}
_GROSOR = {"fina": 1.5, "media": 2.5, "gruesa": 5}


def _lum_on(hexc: str) -> str:
    """Color de ícono sobre un relleno de ese color: blanco u oscuro según qué tan claro es."""
    try:
        r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
        return "#0C1633" if (0.299 * r + 0.587 * g + 0.114 * b) > 165 else "#fff"
    except Exception:
        return "#fff"


def estilo_nodo(it, anillo, icono, icono_on, defecto_punteada: bool) -> tuple[str, str, str]:
    """(variables CSS del nodo, atributos de la línea, 'none' si no hay línea). Sirve a las dos formas de mapa de nodos."""
    if it.color_propio:
        c, ic, ich = it.color_propio, it.color_propio, _lum_on(it.color_propio)
    else:
        c, ic, ich = anillo[it.color], icono[it.color], icono_on[it.color]
    modo = it.linea if it.linea != "auto" else ("punteada" if defecto_punteada else "solida")
    attrs = f' style="--c:{c};stroke-width:{_GROSOR[it.grosor]}"' + _LINEA_DASH.get(modo, "")
    return f"--c:{c};--ic:{ic};--ich:{ich}", attrs, ("none" if modo == "ninguna" else "")


def _lineas(txt: str, ancho: int = 16) -> list[str]:
    out = [""]
    for w in txt.split():
        if out[-1] and len(out[-1]) + 1 + len(w) > ancho:
            out.append(w)
        else:
            out[-1] = (out[-1] + " " + w).strip()
    return out


def r_mapa_nodos(b, ctx=None) -> str:
    n = len(b.items)
    if not n:
        return '<p class="mn-vacio">Agrega nodos para armar el mapa.</p>'
    cx, cy, rx, ry = 400, 320, 310, 238
    lineas, nodos = "", ""
    for i, it in enumerate(b.items):
        a = -math.pi / 2 + 2 * math.pi * i / n
        x, y = cx + rx * math.cos(a), cy + ry * math.sin(a)
        vars_, la, nl = estilo_nodo(it, _ANILLO, _ICONO, _ICONO_ON, it.punteada)
        if nl != "none":
            lineas += f'<line class="mn-ln" x1="{cx}" y1="{cy}" x2="{x:.1f}" y2="{y:.1f}"{la}/>'
        cat = iconos.catalogo().get(it.icono) or iconos.catalogo()["star"]
        tx = "".join(f'<tspan x="{x:.1f}" dy="{0 if j == 0 else 20}">{esc(l)}</tspan>' for j, l in enumerate(_lineas(it.nombre)))
        nodos += (f'<g class="mn-nd" tabindex="0" role="button" data-i="{i}" aria-label="{esc(it.nombre)}" style="{vars_}">'
                  f'<circle class="mn-halo" cx="{x:.1f}" cy="{y:.1f}" r="52"/><circle class="mn-b" cx="{x:.1f}" cy="{y:.1f}" r="36"/>'
                  f'<svg x="{x - 18:.1f}" y="{y - 18:.1f}" width="36" height="36" viewBox="0 0 256 256" class="mn-ico">{cat["d"]}</svg>'
                  f'<text x="{x:.1f}" y="{y + 58:.1f}">{tx}</text></g>')
    c = _lineas(b.centro, 13)
    ct = "".join(f'<tspan x="{cx}" dy="{(0 if j == 0 else 21)}">{esc(l)}</tspan>' for j, l in enumerate(c))
    y0 = cy - 3 - (len(c) - 1) * 10
    hub = (f'<g class="mn-hub"><circle class="mn-pulse" cx="{cx}" cy="{cy}" r="66"/><circle cx="{cx}" cy="{cy}" r="66"/>'
           f'<text x="{cx}" y="{y0}">{ct}</text></g>')
    det = ""
    for i, it in enumerate(b.items):
        det += (f'<div class="mn-d{" on" if i == 0 else ""}" data-i="{i}" style="--c:{it.color_propio or _ANILLO[it.color]}">'
                f'<span class="mn-chip{" y" if it.color == "yellow" else ""}">{esc(it.etiqueta or _ETIQ[it.color])}</span>'
                f'<h3>{esc(it.nombre)}</h3><p>{rich(it.texto)}</p></div>')
    leg = "".join(f'<span style="--c:{_ANILLO[k]}"><i></i>{esc(t)}</span>' for k, t in (("blue", b.leyenda_azul), ("yellow", b.leyenda_amarillo), ("red", b.leyenda_rojo)) if t)
    return (f'<div class="mn" data-mn><div class="mn-mapa"><svg viewBox="0 0 800 640" role="group" aria-label="Mapa: {esc(b.centro)}">{lineas}{nodos}{hub}</svg>'
            f'{"<div class=mn-leg>" + leg + "</div>" if leg else ""}</div><div class="mn-det" aria-live="polite">{det}</div></div>')


def r_acordeon(b, ctx=None) -> str:
    if not b.items:
        return '<p class="mn-vacio">Agrega elementos al acordeón.</p>'
    nombre = f"ac{zlib.crc32('|'.join(i.titulo for i in b.items).encode()) % 99999}" if b.unico else ""
    out = ""
    for i, it in enumerate(b.items):
        no = f'<span class="ac-no">{i + 1}</span>' if b.numerar else ""
        out += (f'<details class="ac-it"{(" name=" + nombre) if nombre else ""}{" open" if i == b.abierto else ""}><summary>{no}<h3>{esc(it.titulo)}</h3><span class="ac-pm" aria-hidden="true"></span></summary>'
                f'<div class="ac-tx">{rich(it.texto)}</div></details>')
    return f'<div class="ac{" ac-num" if b.numerar else ""}">{out}</div>'


_TAM_ICO = {"pequeno": 28, "mediano": 48, "grande": 80, "enorme": 128}
_COL_ICO = {"blue": ("var(--blue,#003893)", "#fff"), "yellow": ("var(--gold,#FCD116)", "#0C1633"), "red": ("var(--red,#CE1126)", "#fff"), "navy": ("#0C1633", "#fff"), "green": ("#1B7F4B", "#fff")}


def r_icono(b, ctx=None) -> str:
    cat = iconos.catalogo().get(b.icono) or iconos.catalogo()["star"]
    fondo, sobre = (b.color_propio, _lum_on(b.color_propio)) if b.color_propio else _COL_ICO[b.color]
    t = _TAM_ICO[b.tamano]
    if b.forma == "ninguna":
        est, ink = "background:none", fondo
    elif b.forma == "anillo":
        est, ink = f"background:none;border:{max(3, t // 14)}px solid {fondo}", fondo
    else:
        est, ink = f"background:{fondo}" + (";border-radius:50%" if b.forma == "circulo" else f";border-radius:{t // 5}px"), sobre
    caja = f'<span class="ico-f" style="width:{round(t * 1.6) if b.forma != "ninguna" else t}px;height:{round(t * 1.6) if b.forma != "ninguna" else t}px;{est};color:{ink}"><svg width="{t}" height="{t}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">{cat["d"]}</svg></span>'
    tx = f'<span class="ico-t">{esc(b.texto)}</span>' if b.texto else ""
    return f'<div class="ico ico-{b.posicion_texto} ico-a-{b.alinear}">{caja}{tx}</div>'
