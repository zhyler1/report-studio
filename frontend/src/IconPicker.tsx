import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api'

type Cat = Record<string, { c: string; k: string; d: string }>
let CACHE: Cat | null = null
let PEND: Promise<Cat> | null = null
const carga = (): Promise<Cat> => CACHE ? Promise.resolve(CACHE) : (PEND ||= api.iconos().then(c => (CACHE = c)))
const plano = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export const Ico = ({ d, size = 22 }: { d: string; size?: number }) => <svg viewBox="0 0 256 256" width={size} height={size} fill="currentColor" aria-hidden dangerouslySetInnerHTML={{ __html: d }} />

/** Selector de íconos de la librería propia (dos tonos, sin emojis): busca por nombre o por palabras en español. */
export default function IconPicker({ value, set }: { value: string; set: (v: string) => void }) {
  const [cat, setCat] = useState<Cat | null>(CACHE); const [open, setOpen] = useState(false); const [q, setQ] = useState('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open && !cat) carga().then(setCat).catch(() => setCat({})) }, [open])
  useEffect(() => { if (!open) return; const f = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f) }, [open])
  const lista = useMemo(() => {
    if (!cat) return []
    const t = plano(q.trim())
    return Object.entries(cat).filter(([n, v]) => !t || plano(n).includes(t) || plano(v.k).includes(t) || plano(v.c).includes(t)).slice(0, 120)
  }, [cat, q])
  const actual = cat?.[value]
  return <div className="icp" ref={box}>
    <button type="button" className="icp-b" onClick={() => setOpen(!open)}>{actual ? <Ico d={actual.d} /> : <span className="mut">—</span>}<span>{value || 'Predeterminado'}</span></button>
    {open && <div className="icp-pop">
      <input autoFocus placeholder="Buscar: persona, dinero, meta, alerta…" value={q} onChange={e => setQ(e.target.value)} />
      <div className="icp-g">
        <button type="button" className={'icp-i' + (!value ? ' on' : '')} title="El predeterminado del tipo" onClick={() => { set(''); setOpen(false) }}>∅</button>
        {!cat && <span className="mut">Cargando…</span>}
        {lista.map(([n, v]) => <button type="button" key={n} className={'icp-i' + (n === value ? ' on' : '')} title={n + ' · ' + v.k} onClick={() => { set(n); setOpen(false) }}><Ico d={v.d} size={24} /></button>)}
        {cat && !lista.length && <span className="mut">Sin resultados</span>}
      </div>
    </div>}
  </div>
}
