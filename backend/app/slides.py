"""Bloque «slides»: dibuja la presentación 16:9 (apariencia «Modelo efr») dentro de un <iframe srcdoc> para aislar sus estilos."""
import html as _html
import re
from pathlib import Path

from .schema import SlidesBlock, SlPortada, SlContexto, SlCronologia, SlRecursos

TPL = Path(__file__).parent / "templates"
LOGO = "https://media.presidencia.gov.co/Intranet/th/NOVIEMBRE2026/LOGO%20BLANCO.png"
PALETA = ["#FDC800", "#7DD3FC", "#FDBA74", "#86EFAC", "#C4B5FD", "#FCA5A5", "#F9A8D4", "#A5B4FC"]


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


def _d(i: int, base=0.1, paso=0.1) -> str:
    return f' style="--d:{base + i * paso:.2f}s"'


def _foot(b: SlidesBlock, source: str) -> str:
    fu = f'<div class="fu">{mk(source)}</div>' if source else ""
    logo = e(b.logo or LOGO)
    return (f'{fu}<div class="lg"><img src="{logo}" alt="Presidencia" onerror="this.parentNode.textContent=\'Presidencia\'"></div>'
            f'<div class="bar">{e(b.pie)}</div>')


def _hd(kicker: str, title: str) -> str:
    k = f'<div class="kk">{mk(kicker)}</div>' if kicker else ""
    return f'<div class="hd a">{k}<h2>{mk(title)}</h2><span class="ul"></span></div>'


def _portada(b, s: SlPortada, foto) -> str:
    tag = f'<span class="tag a" style="--d:.05s">{mk(s.kicker)}</span>' if s.kicker else ""
    sub = f'<p class="a" style="--d:.3s">{mk(s.text)}</p>' if s.text else ""
    meta = f'<div class="me a" style="--d:.45s"><i></i>{mk(s.meta)}</div>' if s.meta else ""
    img = foto(s.image) if s.image else ""
    ph = f'<div class="r a" style="--d:.25s"><div class="ph"><img src="{e(img)}" alt=""></div></div>' if img else ""
    return (f'<section class="s cv" data-t="{e(s.nombre)}"><div class="l">{tag}<h1 class="a" style="--d:.15s">{mk(s.title)}</h1>{sub}{meta}</div>'
            f'{ph}{_foot(b, "")}</section>')


def _contexto(b, s: SlContexto) -> str:
    ps = [p.strip() for p in re.split(r"\n\s*\n", s.text) if p.strip()]
    left = "".join(f'<p class="tp a"{_d(i)}>{mk(p)}</p>' for i, p in enumerate(ps))
    if s.niveles:
        nota = f'<div class="cur">{mk(s.niveles_nota)}</div>' if s.niveles_nota else ""
        lv = "".join(f'<div class="lv l{min(i + 1, 4)}"><b>{e(n.k)}</b><span>{e(n.label)}</span></div>' for i, n in enumerate(s.niveles))
        left += f'<div class="bx cd a" style="--d:.4s"><div class="bt">{mk(s.niveles_titulo)}</div><div class="mad">{nota}{lv}</div></div>'
    right = ""
    if s.pilares:
        pl = "".join(f"<div><i>{e(p.k)}</i>{e(p.label)}</div>" for p in s.pilares)
        right += f'<div class="bx cd a" style="--d:.25s"><div class="bt">{mk(s.pilares_titulo)}</div><div class="pl">{pl}</div></div>'
    if s.pasos:
        bt = "".join(f'<button type="button"{" class=on" if i == 0 else ""} data-ph="{i}" data-t="{e(p.text)}"><i>{e(p.k)}</i>{e(p.label)}</button>'
                     for i, p in enumerate(s.pasos)).replace('class=on"', 'class="on"')
        right += (f'<div class="bx cd a" style="--d:.45s"><div class="bt">{mk(s.pasos_titulo)}</div><div class="ph4">{bt}</div>'
                  f'<div class="phd">{e(s.pasos[0].text)}</div></div>')
    return (f'<section class="s" data-t="{e(s.nombre)}">{_hd(s.kicker, s.title)}<div class="q"><div class="l">{left}</div><div class="r">{right}</div></div>'
            f'{_foot(b, s.source)}</section>')


def _cronologia(b, s: SlCronologia) -> str:
    n = max(len(s.items), 1)
    tl = "".join(f'<div class="it cd a"{_d(i)}><div class="dt">{e(h.date)}</div><h4>{mk(h.title)}</h4><p>{mk(h.text)}</p></div>' for i, h in enumerate(s.items))
    pr = ""
    if s.tarjetas:
        m = max(len(s.tarjetas), 1)
        cs = "".join(f'<div class="p cd a"{_d(i, .55)}><b>{e(c.n)}</b><h4>{mk(c.title)}</h4><p>{mk(c.text)}</p></div>' for i, c in enumerate(s.tarjetas))
        pr = (f'<div class="pr"><div class="bt a" style="--d:.5s;margin-bottom:.9cqw">{mk(s.tarjetas_titulo)}</div>'
              f'<div class="g4" style="grid-template-columns:repeat({m},1fr)">{cs}</div></div>')
    return (f'<section class="s" data-t="{e(s.nombre)}">{_hd(s.kicker, s.title)}<div class="tl" style="grid-template-columns:repeat({n},1fr)">{tl}</div>{pr}'
            f'{_foot(b, s.source)}</section>')


def _recursos(b, s: SlRecursos, foto) -> tuple[str, str, str]:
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
                f'<div><h4>{mk(r.title)}</h4><p>{mk(r.text)}</p>{btn}</div><div class="m">{cop(v)}</div></div>')
    lg = "".join(f'<div><i style="background:{e(r.color or PALETA[i % len(PALETA)])}"></i>{e(r.corto or r.title)}<em></em></div>' for i, r in enumerate(s.items))
    total = (f'<div class="r a" style="--d:.35s"><div class="dn"><div class="c"><small>{e(s.total_label)}</small><b>{cop(sum(valores))}</b></div></div>'
             f'<div class="lgd">{lg}</div></div>')
    main = (f'<section class="s" data-t="{e(s.nombre)}">{_hd(s.kicker, s.title)}<div class="rs"><div class="l">{its}</div>{total}</div>{_foot(b, s.source)}')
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
    return main + xdet + "</section>", lb, ""


def render_slides(b: SlidesBlock, foto, edit: bool = False, titulo: str = "Presentación") -> str:
    secs, lb = "", ""
    for s in b.slides:
        if isinstance(s, SlPortada):
            secs += _portada(b, s, foto)
        elif isinstance(s, SlContexto):
            secs += _contexto(b, s)
        elif isinstance(s, SlCronologia):
            secs += _cronologia(b, s)
        elif isinstance(s, SlRecursos):
            h, l, _ = _recursos(b, s, foto)
            secs += h
            lb = lb or l
    n = len(b.slides)
    dots = "".join(f'<button type="button" data-i="{i}" aria-label="Diapositiva {i + 1}"></button>' for i in range(n))
    css = (TPL / "slides.css").read_text(encoding="utf-8")
    js = (TPL / "slides.js").read_text(encoding="utf-8")
    msg = (TPL / "slides_msg.js").read_text(encoding="utf-8")
    doc = (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head>'
           f'<body><div class="efr2"><div class="st">{secs}{lb}</div><div class="nv"><button type="button" class="b pv" aria-label="Anterior">‹</button>'
           f'<span class="c">1 / {max(n, 1)}</span><button type="button" class="b nx" aria-label="Siguiente">›</button></div><div class="ds">{dots}</div>'
           f'<script>{js}</script></div><script>{msg}</script></body></html>')
    alto = max(int(b.alto_min or 0), 420)
    pe = "pointer-events:none;" if edit else ""
    return (f'<div class="rs-slides" style="overflow:hidden;border-radius:12px"><iframe class="efr-if" title="{e(titulo)}" style="width:100%;max-width:100%;height:calc(100vh - 165px);min-height:{alto}px;border:0;display:block;border-radius:12px;background:#fff;{pe}" '
            f'allowfullscreen srcdoc="{e(doc)}"></iframe></div>')
