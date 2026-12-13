import { useEffect, useRef, useState } from 'react'
import { api, type Json } from './api'

/** Miniatura real: renderiza el informe con el mismo motor y lo muestra reducido. Se pide solo cuando entra en pantalla. */
const cache = new Map<string, Promise<string>>()
let activos = 0
const cola: (() => void)[] = []
const MAX = 2
const turno = <T,>(f: () => Promise<T>): Promise<T> => new Promise((ok, no) => {
  const run = () => { activos++; f().then(ok, no).finally(() => { activos--; cola.shift()?.() }) }
  activos < MAX ? run() : cola.push(run)
})

export const recorta = (s: Json, n = 4): Json => {
  const c = JSON.parse(JSON.stringify(s))
  if (c.blocks) c.blocks = c.blocks.slice(0, n)
  if (c.tabs?.length) { c.tabs = [c.tabs[0]]; c.tabs[0].blocks = (c.tabs[0].blocks || []).slice(0, n); delete c.tabs[0].tabs }
  return c
}

export default function Thumb({ id, build, section, w = 140, ratio = 0.625, title, on, onClick, focus, vw = 1280, skip }: {
  id: string; build: () => Json; section?: string; w?: number; ratio?: number; title?: string; on?: boolean; onClick?: () => void; focus?: boolean | string; vw?: number; skip?: boolean
}) {   // skip: salta la cabecera común del informe y muestra desde donde empieza la sección (así las miniaturas se distinguen)
  const [fx, setFx] = useState<string | null>(null)   // «focus»: acerca la miniatura a la primera casilla (p. ej. el gráfico) en vez de mostrar toda la página
  const box = useRef<HTMLButtonElement>(null)
  const [vis, setVis] = useState(false)
  const [html, setHtml] = useState<string | null>(null)
  const [fail, setFail] = useState(false)
  useEffect(() => {
    const el = box.current; if (!el) return
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: '120px' })
    io.observe(el); return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!vis || html || fail) return
    let vivo = true
    let p = cache.get(id)
    if (!p) { p = turno(() => api.render(build())); cache.set(id, p) }
    p.then(h => vivo && setHtml(h)).catch(() => { cache.delete(id); vivo && setFail(true) })
    return () => { vivo = false }
  }, [vis, id])  // eslint-disable-line react-hooks/exhaustive-deps
  const VW = vw, VH = Math.round(VW * ratio), k = w / VW
  return <button ref={box} className={'thm' + (on ? ' on' : '')} title={title} onClick={onClick} style={{ width: w }}>
    <span className="thm-f" style={{ width: w, height: Math.round(VH * k) }}>
      {vis && html && <iframe title={title || id} srcDoc={html} sandbox="allow-scripts allow-same-origin" tabIndex={-1}
        style={{ width: VW, height: focus ? 1400 : VH, transform: fx || `scale(${k})` }}
        onLoad={e => { try { const dc = e.currentTarget.contentDocument as Document; dc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); if (section) (dc.querySelector(`.tab[data-t="${section}"]`) as HTMLElement | null)?.click()
          if (skip) setTimeout(() => { try { const pn = dc.querySelector('.panel.active') as HTMLElement | null; const se = dc.scrollingElement; if (pn && se) se.scrollTop = Math.max(0, pn.getBoundingClientRect().top + se.scrollTop - 60) } catch { /* sin acceso */ } }, 450)
          if (focus) setTimeout(() => { try { const e = (dc.querySelector(typeof focus === 'string' ? '.panel.active ' + focus + ', ' + focus : '.panel.active .chart-card, .chart-card') as HTMLElement | null); const e2 = e as HTMLElement | null; const r = e2?.getBoundingClientRect(); if (r && r.width > 40) { const k2 = (w - 6) / r.width; setFx(`translate(${3 - r.left * k2}px,${3 - (r.top + (dc.defaultView?.scrollY || 0)) * k2}px) scale(${k2})`) } } catch { /* sin acceso */ } }, 2200) } catch { /* sin acceso */ } }} />}
      {!html && <span className="thm-w">{fail ? 'Sin vista previa' : '…'}</span>}
    </span>
  </button>
}
