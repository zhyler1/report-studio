import type { Json } from './api'
import Thumb from './Thumb'
import MiniSlide from './MiniSlide'
import { CATALOGO, CATEGORIAS, MIAS, elemDe, norm, type Elem } from './catalogo'

/** Todas las casillas, por categoría, con vista previa real. Clic o arrastre a la página. «q» filtra por nombre. */
export default function ElementGallery({ d, onPick, onDelMia, q = '', w = 138, solo }: { d: Json; onPick: (id: string) => void; onDelMia?: (id: string) => void; q?: string; w?: number; solo?: string }) {
  const f = norm(q.trim())
  const ok = (e: Elem, cat: string) => !f || norm(e.name).includes(f) || norm(cat).includes(f)
  const tile = (e: Elem, mia?: boolean) => <div key={e.id} className="gc" draggable onDragStart={ev => { ev.dataTransfer.setData('application/x-rs-el', 'el:' + e.id); ev.dataTransfer.effectAllowed = 'copy' }}>
    {e.block.type === 'slides' && e.block.solo ? <button className="thm" title={e.name + ' · clic o arrástrala a la página'} onClick={() => onPick(e.id)} style={{ width: w }}><MiniSlide id={'e:' + e.id} estilo={e.block.estilo || 'papel'} slide={e.block.slides[0]} w={w} /></button> : <Thumb id={'e:' + e.id} w={w} ratio={0.42} section="prev" focus=".ptitle + *" vw={520} title={e.name + ' · clic o arrástrala a la página'} onClick={() => onPick(e.id)}
      build={() => ({ ...d, sections: [{ id: 'prev', label: 'Casilla', title: 'Casilla', hidden: false, blocks: e.block.source !== undefined ? [{ ...e.block, source: 'demo' }, { ...elemDe('actividades')!.block, id: 'demo' }] : [{ ...e.block }] }] })} />}
    <b>{e.name}{mia && onDelMia && <button className="mia-x" title="Quitar de mis casillas" onClick={ev => { ev.stopPropagation(); if (confirm('¿Quitar «' + e.name + '» de tus casillas guardadas?')) onDelMia(e.id) }}>✕</button>}</b></div>
  const sec = (c: string, l: Elem[], mia?: boolean) => { const v = l.filter(e => ok(e, c)); return v.length ? <div key={c}><h4 className="gh">{c}</h4><div className="gl cg">{v.map(e => tile(e, mia))}</div></div> : null }
  return <>{!solo && sec('Mis casillas', MIAS, true)}{CATEGORIAS.filter(c => !solo || c.startsWith(solo)).map(c => sec(c, CATALOGO.filter(e => e.cat === c)))}</>
}
