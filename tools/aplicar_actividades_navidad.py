#!/usr/bin/env python3
"""Pone en un informe (JSON de Report Studio) las 7 actividades de «Enciende lo que nos une» tal como están en la landing
navidad-presidencia.html. Cada actividad queda como un bloque «HTML a medida» dentro de su sub-pestaña.

Uso: python3 tools/aplicar_actividades_navidad.py informe.json landing.html salida.json
"""
import json, re, sys, html as H


def sub2s(src: str) -> list[tuple[str, str]]:
    """[(data-sub2, html interno)] de cada <div class="sub2 …"> de la landing (cuenta la profundidad de <div>)."""
    out = []
    for m in re.finditer(r'<div class="sub2[^"]*" data-sub2="([^"]*)">', src):
        i, d = m.end(), 1
        for t in re.finditer(r'<div\b|</div>', src[i:]):
            d += 1 if t.group(0) == '<div' else -1
            if d == 0:
                out.append((m.group(1), src[i:i + t.start()]))
                break
    return out


def limpiar(h: str, media: set[str]) -> str:
    h = h.replace('rsPP', 'xwPP').replace('rs-pp', 'xw-pp')
    def loc(m):
        n = m.group(1)
        base = n.rsplit('.', 1)[0]
        real = next((x for x in media if x.rsplit('.', 1)[0] == base), n)   # misma imagen aunque la extensión haya cambiado
        return f'src="/media/{real}"'
    return re.sub(r'src="imagenes/([^"]+)"', loc, h)


def main(rep_p, land_p, out_p):
    rep = json.load(open(rep_p, encoding='utf8'))
    land = open(land_p, encoding='utf8').read()
    media = set(re.findall(r'/media/([A-Za-z0-9_.-]+)', json.dumps(rep)))
    crono = re.search(r'var CRONO=\[(.*?)\];\n', land, re.S)
    tab = next(t for s in rep['sections'] for t in s['tabs'] if t['id'] == 'enciende')
    pag = {k: v for k, v in sub2s(land)}
    assert len(pag) == len(tab['tabs']) == 7, (len(pag), len(tab['tabs']))
    for k, sub in enumerate(tab['tabs']):
        h = limpiar(pag[sub['id']], media)
        if k == 0 and crono:
            items = [list(x) for x in eval('[' + crono.group(1) + ']')]
            spec = {'t': 'Expreso Navideño', 's': 'Súbete a la agenda de diciembre', 'i': items, 'f': 'Comunicación Interna - Oficina de Talento Humano'}
            h = f'<div class="xw-crono-src" hidden data-spec="{H.escape(json.dumps(spec, ensure_ascii=False), quote=True)}"></div>' + h
        sub['blocks'] = [{'type': 'html', 'html': h}]
    json.dump(rep, open(out_p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('listo:', out_p, [len(b['blocks'][0]['html']) for b in tab['tabs']])


if __name__ == '__main__':
    main(*sys.argv[1:4])
