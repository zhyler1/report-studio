"""Genera navidad-presidencia.html: la intro de Navidad + el mundo del tren con sus estaciones, como página web independiente.

Uso:  python3 tools/navidad_standalone.py [actividades.json] [salida.html]
actividades.json: {"titulo": "...", "subtitulo": "...", "actividades": [{"titulo": "...", "texto": "...", "detalles": ["Fecha: ...", "Lugar: ..."]}]}
Sin archivo usa las de ejemplo de abajo. Solo necesita las dependencias del backend (pydantic).
"""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from app.render import render  # noqa: E402
from app.validate import load  # noqa: E402

EJEMPLO = {
    "titulo": "Navidad en Presidencia",
    "subtitulo": "Enciende lo que nos une",
    "actividades": [
        {"titulo": "Novenas", "texto": "Nos reunimos cada tarde a rezar, cantar villancicos y compartir.", "detalles": ["Fecha: del 16 al 23 de diciembre", "Lugar: por definir"]},
        {"titulo": "Villa Navideña", "texto": "Una villa con las dependencias de la Presidencia, armada por todos.", "detalles": ["Fecha: por definir"]},
        {"titulo": "Concurso de decoración", "texto": "Cada área decora su espacio con el espíritu de la Navidad.", "detalles": ["Fecha: por definir"]},
        {"titulo": "Kit de velitas", "texto": "El 7 de diciembre encendemos las velitas en familia.", "detalles": ["Entrega: por definir"]},
        {"titulo": "Ancheta", "texto": "Un detalle para cada funcionario.", "detalles": ["Entrega: por definir"]},
        {"titulo": "Cine foro", "texto": "Una película navideña para compartir en equipo.", "detalles": ["Lugar: por definir"]},
    ],
}

def build(cfg: dict) -> str:
    subs = []
    for i, a in enumerate(cfg["actividades"]):
        blocks = [{"type": "text", "text": a.get("texto", ""), "size": "grande"}]
        for d in a.get("detalles", []):
            blocks.append({"type": "text", "text": d})
        subs.append({"id": f"a{i}", "label": a["titulo"], "blocks": blocks})
    seed = json.loads((ROOT / "seed/report.seed.json").read_text(encoding="utf-8"))
    sec = next(s for s in seed["sections"] if s["id"] == "bienestar")
    sec["tabs"] = [{"id": "enciende", "label": cfg["subtitulo"], "tema": "navidad", "intro": True,
                    "intro_titulo": cfg["titulo"], "intro_sub": cfg["subtitulo"], "blocks": [], "tabs": subs}]
    seed["sections"] = [sec]
    rep, _ = load(seed)
    html = render(rep)
    # página independiente: sin barra de pestañas, la Navidad arranca sola y "Salir" repite la intro
    extra_css = "<style>#intro,#introBtn,.hero-watermark,.arrows,#slideTag{display:none!important}.wrap>*:not(.panel){display:none!important}.panel:not(#p-bienestar){display:none!important}.subnav{display:none!important}body{background:#050a24!important}</style>"
    extra_js = """<script>
(function(){function go(){var g=document.getElementById('iGo');if(g&&document.getElementById('intro')&&!document.body.classList.contains('xs-on')){try{g.click()}catch(e){}}var t=document.querySelector('.tab[data-t="bienestar"]');if(t&&!t.classList.contains('active'))t.click();var b=document.querySelector('#p-bienestar .subnav .sbtn');if(!b){return setTimeout(go,100)}b.click()}
window.addEventListener('load',function(){setTimeout(go,150)});
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.xw-ex')){setTimeout(function(){location.reload()},50)}},true)})();
</script>"""
    return html.replace("</head>", extra_css + "</head>", 1).replace("</body>", extra_js + "</body>", 1)

if __name__ == "__main__":
    cfg = EJEMPLO
    if len(sys.argv) > 1 and sys.argv[1].endswith(".json"):
        cfg = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "navidad-presidencia.html")
    out.write_text(build(cfg), encoding="utf-8")
    print(f"{out} ({out.stat().st_size // 1024} KB)")
