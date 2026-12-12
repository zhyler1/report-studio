import type { Json } from './api'
import Thumb from './Thumb'
import { CATALOGO, CATEGORIAS, elemDe } from './catalogo'

/** Todas las casillas, por categoría, con vista previa real. Clic o arrastre a la página. */
export default function ElementGallery({ d, onPick, w = 138 }: { d: Json; onPick: (id: string) => void; w?: number }) {
  return <>{CATEGORIAS.map(c => <div key={c}><h4 className="gh">{c}</h4>
    <div className="gl cg">{CATALOGO.filter(e => e.cat === c).map(e =>
      <div key={e.id} className="gc" draggable onDragStart={ev => { ev.dataTransfer.setData('application/x-rs-el', 'el:' + e.id); ev.dataTransfer.effectAllowed = 'copy' }}>
        <Thumb id={'e:' + e.id} w={w} ratio={0.42} section="prev" focus=".ptitle + *" vw={520} title={e.name + ' · clic o arrástrala a la página'} onClick={() => onPick(e.id)}
          build={() => ({ ...d, sections: [{ id: 'prev', label: 'Casilla', title: 'Casilla', hidden: false, blocks: e.block.source !== undefined ? [{ ...e.block, source: 'demo' }, { ...elemDe('actividades')!.block, id: 'demo' }] : [{ ...e.block }] }] })} />
        <b>{e.name}</b></div>)}</div></div>)}</>
}
