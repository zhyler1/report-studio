import { BLOCK } from './labels'
import { blockTypes } from './SchemaForm'
import { norm } from './catalogo'

/** Casillas vacías de cualquier tipo (sin datos de ejemplo): se arrastran a la página o se agregan con clic, y se llenan a mano o con la IA. */
export default function VaciasGallery({ q = '', onPick }: { q?: string; onPick: (type: string) => void }) {
  const f = norm(q.trim())
  const l = blockTypes().filter(x => x.type !== 'slides' && x.def.properties?.span !== undefined).map(x => ({ t: x.type, n: BLOCK[x.type] || x.type })).sort((a, b) => a.n.localeCompare(b.n, 'es'))
    .filter(x => !f || norm(x.n).includes(f) || f.includes('vac'))
  if (!l.length) return null
  return <div><h4 className="gh">Casillas vacías (sin ejemplo)</h4>
    <div className="vac">{l.map(x => <button key={x.t} className="vac-i" draggable title={x.n + ' vacía · clic o arrástrala a la página'}
      onDragStart={ev => { ev.dataTransfer.setData('application/x-rs-el', x.t); ev.dataTransfer.effectAllowed = 'copy' }} onClick={() => onPick(x.t)}>▫ {x.n}</button>)}</div></div>
}
