"""Identidades visuales inspiradas en plantillas de presentación y landing (sin fotos): cada una cambia forma, letra, colores y adornos de TODAS
las casillas, sin tocar los datos. Se generan desde una ficha corta para que sumar otra sea agregar un renglón. Las fuentes se incrustan en render.py."""
from __future__ import annotations

from urllib.parse import quote

# id → ficha. fuentes: (títulos, texto). banda: "arriba" | "abajo" | "ambas" | "" ; regla: línea bajo el título de página
FICHAS: dict[str, dict] = {
    "arena": dict(n="Arena y oro", d="Beige, oro y gris · letra condensada · triángulos", fuentes=("bebas", "montserrat"), acc="#FDB515", acc_t="#B97F00", c2="#BBAA94", c3="#6D6E71",
                  ink="#2D2E32", bg="#FFFFFF", panel="#FFFFFF", card="#F6F2EC", line="#DDD3C5", bgd="#2A2B2F", paneld="#34353A", cardd="#3C3D43", textd="#ECE8E1",
                  mayus=True, peso=400, espacio=".12em", banda="", regla="", forma="pastilla", decor="arena", tam=1.0),
    "monocromo": dict(n="Monocromo corporativo", d="Grises, negro grueso y diagonales · botones de contorno", fuentes=("montserrat", "montserrat"), acc="#76777E", acc_t="#3F4046", c2="#CFCFD3", c3="#0B0B0D",
                      ink="#0B0B0D", bg="#E9E9EB", panel="#F2F2F4", card="#F7F7F8", line="#C9C9CE", bgd="#16161A", paneld="#202025", cardd="#26262C", textd="#EDEDEF",
                      mayus=True, peso=800, espacio="-.02em", banda="", regla="", forma="contorno", decor="mono", tam=1.1),
    "trio": dict(n="Trío verde", d="Verde, arena y pizarra · banda tricolor · letra fina", fuentes=("montserrat", "publicsans"), acc="#7FD08A", acc_t="#3B9A4C", c2="#D8D2AE", c3="#5C6370",
                 ink="#4A505B", bg="#FFFFFF", panel="#FFFFFF", card="#F5F6F7", line="#E3E5E8", bgd="#3A4A59", paneld="#425465", cardd="#4A5E70", textd="#E9EEF2",
                 mayus=True, peso=300, espacio=".03em", banda="arriba", regla="", forma="plano", decor="", tam=1.0),
    "turquesa": dict(n="Turquesa y lima", d="Turquesa, lima y pizarra · bloques planos · pestaña de página", fuentes=("montserrat", "publicsans"), acc="#5CBFB3", acc_t="#2E8F85", c2="#C5D93D", c3="#4A4F57",
                     ink="#4A4F57", bg="#FFFFFF", panel="#FFFFFF", card="#F4F6F6", line="#DDE3E3", bgd="#3F444C", paneld="#484E57", cardd="#515862", textd="#ECF0F0",
                     mayus=True, peso=700, espacio=".02em", banda="abajo", regla="", forma="plano", decor="", tam=1.0),
    "violeta": dict(n="Violeta y menta", d="Violeta, menta y azul pizarra · filete punteado bajo el título", fuentes=("montserrat", "publicsans"), acc="#7A6BB0", acc_t="#6354A0", c2="#72D1C5", c3="#4B5679",
                    ink="#6C7288", bg="#FFFFFF", panel="#FFFFFF", card="#F5F5F9", line="#E0E0EA", bgd="#2F3A55", paneld="#38456A", cardd="#415077", textd="#E8EAF3",
                    mayus=True, peso=700, espacio=".02em", banda="arriba", regla="punteada", forma="plano", decor="", tam=1.0),
    "lila": dict(n="Lila limpio", d="Lila y pizarra · versión limpia · filete fino", fuentes=("montserrat", "publicsans"), acc="#B88AC4", acc_t="#8E5AA0", c2="#5B6474", c3="#D6A3CF",
                 ink="#5B6474", bg="#FFFFFF", panel="#FFFFFF", card="#F8F4F9", line="#E7DDEA", bgd="#3B3846", paneld="#454253", cardd="#4E4B5D", textd="#EEE9F1",
                 mayus=True, peso=300, espacio=".03em", banda="ambas", regla="fina", forma="plano", decor="", tam=1.0),
    "petroleo": dict(n="Petróleo y celeste", d="Fondo petróleo, celeste y blanco · filetes dobles", fuentes=("publicsans", "publicsans"), acc="#0A8CC0", acc_t="#0A7FB0", c2="#8DD3F2", c3="#2BBFA4",
                     ink="#0A3F57", bg="#EEF1F6", panel="#FFFFFF", card="#F7F9FC", line="#D3DBE6", bgd="#053F55", paneld="#0A5470", cardd="#0E6385", textd="#EAF6FC",
                     mayus=True, peso=800, espacio=".08em", banda="", regla="doble", forma="plano", decor="", tam=1.0),
    "corporativo": dict(n="Azul corporativo", d="Bandas azules a todo lo ancho · fondo gris suave", fuentes=("publicsans", "publicsans"), acc="#0A8CC0", acc_t="#0A7FB0", c2="#5FB4D6", c3="#5A6670",
                        ink="#1F2D3A", bg="#B7BFC4", panel="#FFFFFF", card="#EEF3F6", line="#D5DDE2", bgd="#1B2A36", paneld="#233646", cardd="#2B4256", textd="#E8F1F7",
                        mayus=False, peso=700, espacio="0", banda="", regla="", forma="banda", decor="", tam=1.0),
    "cian": dict(n="Cian plano", d="Cian y pizarra · diseño plano · banda segmentada abajo", fuentes=("montserrat", "publicsans"), acc="#2BC1D6", acc_t="#139AAE", c2="#4E5560", c3="#2BC1D6",
                 ink="#4E5560", bg="#FFFFFF", panel="#FFFFFF", card="#F4F6F8", line="#E0E4E8", bgd="#4E5560", paneld="#58606B", cardd="#626B77", textd="#EEF2F5",
                 mayus=True, peso=800, espacio=".02em", banda="abajo", regla="", forma="plano", decor="", tam=1.0),
    "celeste": dict(n="Celeste limpio", d="Celeste suave, letra fina y filetes grises", fuentes=("montserrat", "publicsans"), acc="#7FBFD3", acc_t="#3A93AE", c2="#8CC8DB", c3="#5A6672",
                    ink="#5A6672", bg="#FFFFFF", panel="#FFFFFF", card="#F5F9FB", line="#DFE7EB", bgd="#33414B", paneld="#3C4C58", cardd="#455764", textd="#E9F1F5",
                    mayus=True, peso=300, espacio=".03em", banda="ambas", regla="fina", forma="plano", decor="", tam=1.0),
    "tricolor": dict(n="Tricolor", d="Amarillo, azul y rojo de la bandera · letra ancha y pesada · título en franjas 2:1:1", fuentes=("anybody", "publicsans"), acc="#FCD116", acc_t="#7D6300", c2="#003893", c3="#CE1126",
                     ink="#0C1633", bg="#F6F7F9", panel="#FFFFFF", card="#FFFFFF", line="#D8DDE8", bgd="#0C1633", paneld="#15224A", cardd="#1B2B5C", textd="#EEF1F8",
                     mayus=False, peso=800, espacio="-.01em", banda="", regla="", forma="plano", decor="tricolor", tam=1.0),
}


def _svg(s: str) -> str:
    return 'url("data:image/svg+xml;utf8,' + quote(s, safe="/:=;,.-' ") .replace('"', "%22") + '")'


def _decor_arena(f: dict) -> str:
    g, b, o = f["c3"], f["c2"], f["acc"]
    arriba = (f"<svg xmlns='http://www.w3.org/2000/svg' width='520' height='300' viewBox='0 0 520 300'><polygon points='150,0 520,0 335,300' fill='{g}'/><polygon points='40,40 190,40 115,170' fill='{b}'/>"
              f"<polygon points='-5,10 55,10 25,60' fill='{o}'/><circle cx='230' cy='150' r='8' fill='none' stroke='{g}' stroke-width='3'/>"
              f"<path d='M300 160a90 90 0 0 0 0 150' fill='none' stroke='{o}' stroke-width='10'/><path d='M320 190a55 55 0 0 0 0 90' fill='none' stroke='{o}' stroke-width='10'/></svg>")
    abajo = (f"<svg xmlns='http://www.w3.org/2000/svg' width='360' height='160' viewBox='0 0 360 160'><polygon points='0,80 80,10 80,150' fill='{b}'/><polygon points='70,80 150,10 150,150' fill='#D9D9DB'/>"
             f"<polygon points='140,80 220,10 220,150' fill='{b}'/><polygon points='210,80 290,10 290,150' fill='#D9D9DB'/><circle cx='320' cy='80' r='16' fill='none' stroke='{o}' stroke-width='5'/></svg>")
    return (f"html[data-id=arena] body:before{{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;opacity:.16;background:{_svg(arriba)} left top/42vw auto no-repeat,{_svg(abajo)} right bottom/30vw auto no-repeat}}"
            "html[data-id=arena][data-theme=dark] body:before{opacity:.12}")


def _decor_mono(f: dict) -> str:
    cuadros = (f"<svg xmlns='http://www.w3.org/2000/svg' width='200' height='80'><rect x='0' y='0' width='88' height='70' fill='{f['acc']}'/><rect x='100' y='0' width='88' height='70' fill='{f['acc']}'/></svg>")
    return ("html[data-id=monocromo] body:before{content:'';position:fixed;inset:0;z-index:0;pointer-events:none;opacity:.5;"
            "background:repeating-linear-gradient(115deg,transparent 0 120px,rgba(255,255,255,.55) 120px 170px,transparent 170px 260px),"
            f"{_svg(cuadros)} right top/14vw auto no-repeat}}"
            "html[data-id=monocromo][data-theme=dark] body:before{opacity:.18}")


HERO = {'arena': ('#6D6E71', '#FDB515'), 'monocromo': ('#0B0B0D', '#FFFFFF'), 'trio': ('#5C6370', '#7FD08A'), 'turquesa': ('#4A4F57', '#C5D93D'), 'violeta': ('#4B5679', '#72D1C5'), 'lila': ('#5B6474', '#E3B7EC'), 'petroleo': ('#053F55', '#8DD3F2'), 'corporativo': ('#0A6F9C', '#FFFFFF'), 'cian': ('#4E5560', '#7FE3F0'), 'celeste': ('#5A6672', '#BFE6F2')}   # id → (fondo de la tarjeta principal, color de resalte sobre fondos oscuros)

HERO['tricolor'] = ('#003893', '#FCD116')


def _decor_tricolor(f: dict) -> str:
    return TRICOLOR_CSS


def css(i: str) -> str:
    f = FICHAS[i]
    hero, hl = HERO[i]
    s = f"html[data-id={i}]"
    a, t, c2, c3, ink = f["acc"], f["acc_t"], f["c2"], f["c3"], f["ink"]
    caso = "uppercase" if f["mayus"] else "none"
    banda = f"linear-gradient(90deg,{a} 0 33.34%,{c2} 33.34% 66.67%,{c3} 66.67% 100%)"
    if i == "cian":
        banda = f"linear-gradient(90deg,{a} 0 25%,{c3} 25% 50%,{a} 50% 75%,{c3} 75% 100%)"
    if f["banda"] in ("", "ambas") and i in ("lila", "celeste"):
        banda = f"linear-gradient({a},{a})" if i != "lila" else f"linear-gradient({a},{a})"
    o = [f"/* ═════ {f['n'].upper()} ═════ */",
         f"{s}{{--disp:'RS Display',system-ui,sans-serif;--sans:'RS Cuerpo','Public Sans','Segoe UI',system-ui,sans-serif;--ia:{a};--iat:{t};--ic2:{c2};--ic3:{c3};--hl:{hl}}}",
         f"{s}[data-theme=light]{{--bg1:{f['bg']};--bg2:{f['bg']};--panel:{f['panel']};--card:{f['card']};--card-h:{f['card']};--border:{f['line']};--text:#3A3F47;--muted:#6B727C;--head:{ink};--navy:{hero};--gold:{a};--yellow:{t};--shadow:none}}",
         f"{s}[data-theme=dark]{{--bg1:{f['bgd']};--bg2:{f['bgd']};--panel:{f['paneld']};--card:{f['cardd']};--card-h:{f['cardd']};--border:rgba(255,255,255,.16);--text:{f['textd']};--muted:#B9C3CC;--head:#FFFFFF;--navy:{f['paneld']};--gold:{a};--yellow:{hl};--shadow:none}}",
         f"{s} body{{background:var(--bg1)}}",
         f"{s} .blob,{s} .hero-watermark,{s} #secbg{{display:none}}",
         f"{s} .num,{s} #homeCards .gcard .stat .num,{s} .hstat .num{{text-shadow:none}}",
         f"{s} h1,{s} h2,{s} h3,{s} .num,{s} .ptitle h2,{s} .lnum{{font-family:var(--disp)}}",
         f"{s} h1{{font-weight:{f['peso']};text-transform:{caso};letter-spacing:{f['espacio']};line-height:1.02;font-size:clamp(34px,{5.2 * f['tam']:.1f}vw,{78 * f['tam']:.0f}px)}}",
         f"{s} h1 span{{color:var(--ia)}}",
         f"{s}[data-theme=light] h1 span{{color:var(--iat)}}",
         f"{s}[data-theme=dark] h1 span{{color:var(--hl)}}",
         f"{s} .ptitle h2,{s} h2{{font-weight:{f['peso']};text-transform:{caso};letter-spacing:{f['espacio']};color:var(--head)}}",
         f"{s} .ptitle{{border-left:0;padding-left:0}}",
         f"{s} .card h3,{s} .gcard h3{{font-weight:{max(f['peso'], 600) if f['peso'] < 600 else f['peso']};letter-spacing:{f['espacio']}}}",
         f"{s} .num{{color:var(--iat);font-weight:{max(f['peso'], 600)}}}",
         f"{s}[data-theme=dark] .num{{color:var(--hl)}}",
         f"{s} .stat .num{{font-size:clamp(36px,{4.6 * f['tam']:.1f}vw,{72 * f['tam']:.0f}px);line-height:.95}}",
         f"{s} .stat .num.long{{font-size:clamp(24px,2.8vw,40px)}}",
         f"{s} .stat .lbl,{s} .hstat .lbl{{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}}",
         f"{s} #homeCards .gcard .stat .lbl,{s} .gcard .stat .lbl{{text-transform:none;letter-spacing:0;font-size:12px}}",
         f"{s} #homeCards .gcard .stat .num,{s} .gcard .stat .num{{font-size:clamp(26px,2.6vw,38px)}}",
         f"{s} header{{text-align:left;padding-top:24px}}",
         f"{s} .hlogo{{justify-content:flex-start}}",
         f"{s} .hsub{{font-size:15px;margin-top:12px;color:var(--muted)}}",
         f"{s} .navbar{{background:var(--bg1);backdrop-filter:none;border-bottom:1px solid var(--border)}}",
         f"{s} .tabs{{justify-content:flex-start;gap:4px 8px}}",
         f"{s} .tab{{background:transparent;border:0;border-radius:0;box-shadow:none;padding:9px 12px;font-size:13px;font-weight:700;color:var(--muted);letter-spacing:.04em;text-transform:{caso}}}",
         f"{s} .tab:hover{{background:transparent;transform:none;color:var(--head)}}",
         f"{s} .tab.active{{background:transparent;color:var(--head);box-shadow:inset 0 -3px 0 var(--ia)}}",
         f"{s} .prog{{height:3px;border-radius:0}} {s} .prog i{{background:var(--ia)}}",
         f"{s} .card,{s} .step{{background:var(--card);border:1px solid var(--border);border-radius:0;box-shadow:none;backdrop-filter:none}}",
         f"{s} .card:hover,{s} .step:hover{{transform:none;box-shadow:inset 0 3px 0 var(--ia)}}",
         f"{s} .gcard,{s} .gcard:nth-child(n){{border-top:5px solid var(--ia)}}",
         f"{s} .gcard:nth-child(3n+2){{border-top-color:var(--ic2)}} {s} .gcard:nth-child(3n){{border-top-color:var(--ic3)}}",
         f"{s} .gcard .go{{color:var(--iat);font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:11px}}",
         f"{s}[data-theme=dark] .gcard .go{{color:var(--hl)}}",
         f"{s} .hero{{border-radius:0;box-shadow:none;background:var(--navy);color:#fff}} {s} .hero:after{{display:none}}",
         f"{s} .hero small{{letter-spacing:.18em;color:var(--hl)}} {s} .hero h2{{color:#fff}}",
         f"{s} .hstat{{background:transparent;border:0;border-left:1px solid rgba(255,255,255,.3);border-radius:0;backdrop-filter:none}}",
         f"{s} .hstat .num{{color:#fff!important}} {s} .hstat:nth-child(1) .num{{color:var(--hl)!important}}",
         f"{s} .tw{{border-radius:0;border:1px solid var(--border);background:var(--panel)}}",
         f"{s} th{{background:var(--ia);color:#fff;border:0;font-size:11px;letter-spacing:.12em;font-weight:800;text-transform:uppercase}}",
         f"{s} tr:nth-child(even) td{{background:rgba(127,127,127,.07)}}",
         f"{s} .bar-h{{border-radius:0;background:var(--ic3);color:#fff;letter-spacing:.12em}}",
         f"{s} .bar,{s} .bar i{{border-radius:0}} {s} .bar{{height:8px}} {s} .bar i{{background:var(--ia)}}",
         f"{s} .row .n{{border-radius:0;background:var(--ia);color:#fff;font-family:var(--disp)}}",
         f"{s} .row .ev{{border-left:3px solid var(--ia)}}",
         f"{s} .obs{{border-radius:0;border:1px solid var(--border);border-left:5px solid var(--ia);background:var(--card)}}",
         f"{s} .ptico{{color:var(--iat)}}",
         f"{s} .lcard .lnum{{color:var(--iat);font-weight:{max(f['peso'], 600)}}}",
         f"{s} footer{{letter-spacing:.12em;text-transform:uppercase;font-size:11px}}",
         f"{s} .hbtns{{--tb-r:0}}"]
    # botones y chips según la forma
    base_btn = f"{s} .theme,{s} .fbtn,{s} .sbtn,{s} .chip,{s} .srch,{s} .arrows button"
    if f["forma"] == "pastilla":
        o += [f"{base_btn}{{border-radius:999px;border:0;background:var(--ic2);color:#fff;font-weight:800;box-shadow:none}}",
              f"{s} .lbtn,{s} .pill{{border-radius:14px;background:var(--ic2);color:#fff;box-shadow:none;letter-spacing:.1em;text-transform:uppercase;font-family:var(--disp)}}",
              f"{s} .lbtn:hover{{transform:none;box-shadow:none;background:var(--ia);color:#2D2E32}}",
              f"{s} .navbar{{background:transparent;border:0;padding:10px 0}}",
              f"{s} .tabs{{background:var(--ic2);border-radius:16px;padding:6px 14px;gap:2px 14px;justify-content:center}}",
              f"{s} .tab{{color:#fff;font-family:var(--disp);font-size:18px;letter-spacing:.08em;padding:8px 14px;font-weight:400}}",
              f"{s} .tab:hover{{color:var(--ia)}} {s} .tab.active{{color:#fff;box-shadow:inset 0 -3px 0 var(--ia)}}",
              f"{s} .card,{s} .step{{border-radius:18px;border:0}} {s} .obs{{border-radius:14px}} {s} .tw{{border-radius:14px}}",
              f"{s} .ptitle h2{{font-weight:400;font-size:clamp(34px,4.4vw,64px);line-height:1}}",
              f"{s} .ptitle h2:first-line{{color:var(--head)}}",
              f"{s} .sec>h3.st{{font-family:var(--disp);font-weight:400;font-size:22px;letter-spacing:.14em;color:var(--head)}}",
              f"{s} th{{background:var(--ic2);font-family:var(--disp);font-weight:400;font-size:15px}}"]
    elif f["forma"] == "contorno":
        o += [f"{base_btn}{{border-radius:999px;border:2.5px solid var(--head);background:transparent;color:var(--head);font-weight:800;box-shadow:none}}",
              f"{s} .theme:hover,{s} .fbtn:hover,{s} .sbtn.on{{background:var(--head);color:var(--bg1)}}",
              f"{s} .lbtn,{s} .pill{{border-radius:999px;border:2.5px solid var(--head);background:transparent;color:var(--head);box-shadow:none;letter-spacing:.06em;text-transform:uppercase;font-weight:800}}",
              f"{s} .lbtn:hover{{transform:none;box-shadow:none;background:var(--head);color:var(--bg1)}}",
              f"{s} .tab{{font-size:15px;font-weight:700;text-transform:none;letter-spacing:0;color:var(--head)}}",
              f"{s} .tab.active{{box-shadow:inset 0 -4px 0 var(--head)}}",
              f"{s} .navbar{{background:transparent;border:0}}",
              f"{s} .card,{s} .step{{background:var(--card);border:0;border-radius:0;box-shadow:8px 8px 0 var(--ic2)}}",
              f"{s} .card:hover,{s} .step:hover{{box-shadow:8px 8px 0 var(--acc,{a})}}",
              f"{s} .ptitle h2{{font-weight:800;font-size:clamp(40px,5.4vw,84px);line-height:.95;letter-spacing:-.04em;color:var(--head)}}",
              f"{s} .ptitle:after{{content:'CORPORACIÓN';position:absolute;right:-6px;top:0;writing-mode:vertical-rl;font-weight:300;font-size:56px;letter-spacing:.04em;color:transparent;-webkit-text-stroke:1.5px var(--ic2);pointer-events:none;opacity:.8}}",
              f"{s} .ptitle{{position:relative}}",
              f"{s} th{{background:var(--head);color:var(--bg1)}} {s} .row .n{{background:var(--head)}} {s} .bar i{{background:var(--head)}}",
                            f"{s} .num{{color:var(--head)}} {s}[data-theme=dark] .num{{color:#fff}} {s} .lcard .lnum{{color:var(--head)}}"]
    elif f["forma"] == "banda":
        o += [f"{base_btn}{{border-radius:0;border:0;background:var(--ia);color:#fff;font-weight:700;box-shadow:none}}",
              f"{s} .lbtn,{s} .pill{{border-radius:0;background:var(--ic3);color:#fff;box-shadow:none}} {s} .lbtn:hover{{transform:none;background:var(--ia)}}",
              f"{s} .navbar{{background:var(--ia);border:0}} {s} .tab{{color:#fff;font-weight:700}} {s} .tab:hover{{color:#fff;background:rgba(255,255,255,.16)}} {s} .tab.active{{color:#fff;background:rgba(255,255,255,.22);box-shadow:inset 0 -3px 0 #fff}}",
              f"{s} .ptitle{{background:var(--ia);color:#fff;padding:14px 18px;margin-bottom:18px}} {s} .ptitle h2{{color:#fff;font-weight:700;font-size:clamp(24px,2.6vw,36px)}}",
              f"{s} .ptico{{color:#fff}}",
              f"{s} .card,{s} .step{{border:0;background:var(--card);border-top:6px solid var(--ia)}}",
              f"{s} .gcard:nth-child(3n+2){{border-top-color:var(--ic2)}}",
              f"{s} header{{background:linear-gradient(135deg,rgba(255,255,255,.55),rgba(255,255,255,.15));padding:24px 24px 18px}}"]
    else:   # plano
        o += [f"{base_btn}{{border-radius:2px;border:0;background:var(--ia);color:#fff;font-weight:800;box-shadow:none}}",
              f"{s} .lbtn,{s} .pill{{border-radius:2px;background:var(--ic3);color:#fff;box-shadow:none;letter-spacing:.08em;text-transform:uppercase;font-weight:800;font-size:11px}}",
              f"{s} .lbtn:hover{{transform:none;box-shadow:none;background:var(--ia)}}",
              f"{s} .pill.warn{{animation:none}}"]
    if f["banda"] in ("arriba", "ambas"):
        o.append(f"{s} body:after{{content:'';position:fixed;left:0;right:0;top:0;height:8px;background:{banda};z-index:60;pointer-events:none}}")
    if f["banda"] in ("abajo", "ambas"):
        o.append(f"{s} .navbar{{box-shadow:none}} {s} footer{{border-bottom:10px solid transparent;border-image:{banda} 1;padding-bottom:12px}}")
    if f["regla"] == "punteada":
        o.append(f"{s} .ptitle{{border-bottom:2px dashed var(--border);padding-bottom:10px;margin-bottom:16px}}")
    elif f["regla"] == "fina":
        o.append(f"{s} .ptitle{{border-bottom:1px solid var(--border);padding-bottom:10px;margin-bottom:16px}}")
    elif f["regla"] == "doble":
        o.append(f"{s} .ptitle{{border-top:3px solid var(--ic2);border-bottom:3px solid var(--ic2);padding:10px 0;margin-bottom:18px}}")
        o.append(f"{s}[data-theme=light] .ptitle{{border-color:var(--ia)}}")
    if f["decor"] == "arena":
        o.append(_decor_arena(f))
    elif f["decor"] == "mono":
        o.append(_decor_mono(f))
    elif f["decor"] == "tricolor":
        o.append(_decor_tricolor(f))
    return "\n".join(o) + "\n"


# Tricolor: el título de cada sección es la bandera en franjas (amarillo el título, azul el subtítulo, rojo las cifras clave).
TRICOLOR_CSS = """
html[data-id=tricolor]{--blue:#003893;--red:#CE1126}
html[data-id=tricolor] .ptitle{border:0;padding:0;margin:0 0 clamp(20px,3vw,34px);max-width:none}
html[data-id=tricolor] .ptitle>div{display:grid;grid-template-columns:1fr;gap:0;max-width:none;width:100%}
html[data-id=tricolor] .ptitle h2{background:#FCD116;color:#0C1633;margin:0;padding:clamp(22px,3.4vw,46px) clamp(18px,3vw,44px) clamp(18px,2.4vw,30px);font-stretch:118%;font-weight:800;line-height:.98;letter-spacing:-.015em;font-size:clamp(30px,4.6vw,68px);text-transform:none;text-wrap:balance}
html[data-id=tricolor] .ptitle p{background:#003893;color:#fff;margin:0;padding:clamp(14px,1.8vw,22px) clamp(18px,3vw,44px);font-size:clamp(15px,1.5vw,19px);line-height:1.45;max-width:none}
html[data-id=tricolor] .ptitle p:empty{display:none}
html[data-id=tricolor] .ptitle .ptk{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px clamp(20px,4vw,64px);background:#CE1126;color:#fff;padding:clamp(14px,1.8vw,22px) clamp(18px,3vw,44px);margin:0}
html[data-id=tricolor] .ptitle .ptk .stat{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;color:#fff}
html[data-id=tricolor] .ptitle .ptk .num{color:#fff!important;font-stretch:125%;font-size:clamp(28px,3.6vw,52px);line-height:1}
html[data-id=tricolor] .ptitle .ptk .lbl{color:#fff!important;font-size:13px;text-transform:none;letter-spacing:0;font-weight:500;opacity:.95}
html[data-id=tricolor] .ptitle>div:not(:has(.ptk)):after{content:"";display:block;height:10px;background:#CE1126}
html[data-id=tricolor] .ptitle .ptico{display:none}
html[data-id=tricolor] h1 span{color:#003893!important}
html[data-id=tricolor][data-theme=dark] h1 span{color:#FCD116!important}
html[data-id=tricolor] h1,html[data-id=tricolor] h2,html[data-id=tricolor] h3,html[data-id=tricolor] .num{font-stretch:118%}
html[data-id=tricolor] .sec>h3.st{font-size:clamp(20px,2.2vw,28px);padding-top:12px;border-top:2px solid var(--head);margin-top:28px}
html[data-id=tricolor] .card,html[data-id=tricolor] .step,html[data-id=tricolor] .tw{border-radius:3px}
html[data-id=tricolor][data-theme=light] .card{border:0;border-top:5px solid #003893;box-shadow:none}
html[data-id=tricolor][data-theme=light] .card:nth-child(3n+2){border-top-color:#FCD116}
html[data-id=tricolor][data-theme=light] .card:nth-child(3n){border-top-color:#CE1126}
html[data-id=tricolor] .tab.active{box-shadow:inset 0 -4px 0 var(--ia)}
html[data-id=tricolor] .navbar:after{content:"";display:block;height:5px;background:linear-gradient(90deg,#FCD116 0 50%,#003893 50% 75%,#CE1126 75%)}
html[data-id=tricolor] .bar i{background:#003893} html[data-id=tricolor] .bar{height:8px}
html[data-id=tricolor] th{background:#0C1633;color:#fff}
"""
