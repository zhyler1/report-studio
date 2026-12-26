import { useEffect, useRef, useState } from 'react'
import { api, type Json } from './api'
import { conVista } from './piezasTH'

/** Miniatura real de una diapositiva: la dibuja el mismo motor de la presentación. Se pide solo al entrar en pantalla y se guarda. */
const cacheT = new Map<string, Promise<string>>()
let vivos = 0
const fila: (() => void)[] = []
const turnoT = (f: () => Promise<string>): Promise<string> => new Promise((ok, no) => {
  const run = () => { vivos++; f().then(ok, no).finally(() => { vivos--; fila.shift()?.() }) }
  vivos < 2 ? run() : fila.push(run)
})
export default function MiniSlide({ id, estilo, slide, w = 124 }: { id: string; estilo: string; slide: Json; w?: number }) {
  const box = useRef<HTMLSpanElement>(null)
  const [vis, setVis] = useState(false); const [html, setHtml] = useState<string | null>(null); const [fail, setFail] = useState(false)
  useEffect(() => { const el = box.current; if (!el) return; const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: '160px' }); io.observe(el); return () => io.disconnect() }, [])
  useEffect(() => {
    if (!vis || html || fail) return
    let vivo = true; const key = estilo + '|' + id
    let pr = cacheT.get(key); if (!pr) { pr = turnoT(() => api.slideDoc(estilo, conVista(slide))); cacheT.set(key, pr) }
    pr.then(h => vivo && setHtml(h)).catch(() => { cacheT.delete(key); vivo && setFail(true) })
    return () => { vivo = false }
  }, [vis, estilo, id])  // eslint-disable-line react-hooks/exhaustive-deps
  const VW = 1280, VH = 720, k = w / VW
  return <span ref={box} className="thp-m" style={{ width: w, height: Math.round(VH * k) }}>
    {html ? <iframe title={id} srcDoc={html} sandbox="allow-scripts allow-same-origin" tabIndex={-1} style={{ width: VW, height: VH, transform: `scale(${k})` }} /> : <i>{fail ? 'Sin vista previa' : '…'}</i>}
  </span>
}

