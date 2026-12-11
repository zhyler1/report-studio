// Estructura del informe: secciones, botones y casillas en un árbol para ir a cualquiera, ocultarla, bloquearla o moverla.
import { useState } from 'react'
import { BLOCK } from './labels'
import { getAt, setAt, listOps } from './editLayer'
import type { Json } from './api'

type Props = { d: Json; setD: (v: Json) => void; sel: string | null; go: (path: string) => void; goSection: (sid: string) => void }

/** Nombre corto que se muestra: el título de la casilla o, si no tiene, el comienzo de su texto. */
export const nombreDe = (b: Json): string => {
  const limpia = (s: unknown) => String(s ?? '').replace(/\{\{[^|}]*\|([^}]*)\}\}/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim()
  const cand = [b.title, b.header, b.heading, b.label, b.text, b.items?.[0]?.title, typeof b.items?.[0] === 'string' ? b.items[0] : b.items?.[0]?.text, b.caption]
  for (const c of cand) { const t = limpia(c); if (t) return t.length > 34 ? t.slice(0, 33) + '…' : t }
  return BLOCK[b.type] || b.type || 'Casilla'
}

type Lista = { key: string; titulo?: string; path: string }

/** Las listas de casillas de una sección: directa, por botón y por sub-botón. */
export const listasDe = (s: Json, si: number): Lista[] => {
  const out: Lista[] = []
  if (!s.tabs?.length) out.push({ key: `s${si}`, path: `sections.${si}.blocks` })
  ;(s.tabs || []).forEach((t: Json, ti: number) => {
    out.push({ key: `s${si}t${ti}`, titulo: t.label, path: `sections.${si}.tabs.${ti}.blocks` })
    ;(t.tabs || []).forEach((u: Json, ui: number) => out.push({ key: `s${si}t${ti}u${ui}`, titulo: `${t.label} › ${u.label}`, path: `sections.${si}.tabs.${ti}.tabs.${ui}.blocks` }))
  })
  return out
}

export default function Outline({ d, setD, sel, go, goSection }: Props) {
  const [abierta, setAbierta] = useState<Record<string, boolean>>({})
  const [ver, setVer] = useState(true)
  const [dr, setDr] = useState<string | null>(null)
  const [mira, setMira] = useState<{ p: string; after: boolean } | null>(null)
  const soltar = (to: string, after: boolean) => {
    const from = dr; setDr(null); setMira(null)
    if (!from || from === to) return
    if (getAt(d, from)?.locked || getAt(d, to)?.locked) return
    const r = listOps.moveTo(d, from, to, after); if (r) { setD(r.d); go(r.path) }
  }
  const secs: Json[] = d.sections || []
  const selSec = sel ? Number(/^sections\.(\d+)/.exec(sel)?.[1] ?? -1) : -1
  const put = (path: string, patch: Json) => { const b = getAt(d, path); if (b) setD(setAt(d, path, { ...b, ...patch })) }
  const mover = (lista: string, i: number, dir: -1 | 1) => {
    const a = [...(getAt(d, lista) || [])]; const j = i + dir
    if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]
    setD(setAt(d, lista, a))
    go(`${lista}.${j}`)
  }
  return <div className="ol">
    <button className="olh" onClick={() => setVer(!ver)} title="Árbol con las secciones, botones y casillas del informe"><span>{ver ? '▾' : '▸'}</span> Estructura</button>
    {ver && <div className="olb">
      {secs.map((s, si) => {
        const open = abierta['s' + si] ?? si === selSec
        const listas = listasDe(s, si)
        const n = listas.reduce((a, l) => a + (getAt(d, l.path)?.length || 0), 0)
        return <div key={s.id || si}>
          <div className={'olr sec' + (si === selSec ? ' on' : '')} onClick={() => { setAbierta({ ...abierta, ['s' + si]: !open }); goSection(s.id) }} title="Ir a esta sección">
            <span className="car">{open ? '▾' : '▸'}</span><b>{s.label || s.title || s.id}</b><em>{n}</em></div>
          {open && listas.map(l => {
            const arr: Json[] = getAt(d, l.path) || []
            return <div key={l.key}>
              {l.titulo && <div className="olr tab">{l.titulo}</div>}
              {!arr.length && <div className="olr vac">sin casillas</div>}
              {arr.map((b, i) => {
                const p = `${l.path}.${i}`
                return <div key={p} className={'olr blk' + (p === sel ? ' on' : '') + (b.hidden ? ' hid' : '') + (dr === p ? ' drg' : '') + (mira?.p === p ? (mira.after ? ' dn' : ' up') : '')} onClick={() => go(p)} title={(BLOCK[b.type] || b.type) + ' · arrástrala para reordenar'}
                  draggable={!b.locked} onDragStart={e => { setDr(p); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-rs-ob', p) }} onDragEnd={() => { setDr(null); setMira(null) }}
                  onDragOver={e => { if (!dr || dr === p || p.startsWith(dr + '.')) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); const after = e.clientY > r.top + r.height / 2; if (mira?.p !== p || mira.after !== after) setMira({ p, after }) }}
                  onDrop={e => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); soltar(p, e.clientY > r.top + r.height / 2) }}>
                  <span className="nm">{b.locked ? '🔒 ' : ''}{nombreDe(b)}</span>
                  <span className="ac" onClick={e => e.stopPropagation()}>
                    <button title="Subir" disabled={i === 0 || !!b.locked} onClick={() => mover(l.path, i, -1)}>↑</button>
                    <button title="Bajar" disabled={i === arr.length - 1 || !!b.locked} onClick={() => mover(l.path, i, 1)}>↓</button>
                    <button title={b.hidden ? 'Mostrar' : 'Ocultar'} onClick={() => put(p, { hidden: b.hidden ? undefined : true })}>{b.hidden ? '◌' : '●'}</button>
                    <button title={b.locked ? 'Desbloquear' : 'Bloquear'} onClick={() => put(p, { locked: b.locked ? undefined : true })}>{b.locked ? '🔓' : '🔒'}</button>
                  </span></div>
              })}
            </div>
          })}
        </div>
      })}
      {!secs.length && <p className="mut">Este informe aún no tiene secciones.</p>}
    </div>}
  </div>
}
