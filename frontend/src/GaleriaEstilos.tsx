import { useEffect } from 'react'
import { type Json } from './api'
import Thumb from './Thumb'
import { ESTILOS20 } from './estilos20'

const KEYS = ['look', 'palette', 'primary', 'accent', 'font', 'cover', 'default', 'layout']

/** 20 estilos listos, cada uno mostrado con TU informe. Un clic lo aplica. */
export default function GaleriaEstilos({ d, secId, aplicar, onClose }: { d: Json; secId: string; aplicar: (th: Json) => void; onClose: () => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const th = d.meta.theme
  const igual = (t: Json) => KEYS.every(k => (th[k] || '') === (t[k] || ''))
  return <div className="ip-back" onClick={onClose}>
    <div className="ip-box gal20" onClick={e => e.stopPropagation()}>
      <div className="ip-head"><b>Galería de 20 estilos</b><span className="mut">Así se vería tu informe con cada uno. Haz clic en el que te guste; después puedes ajustar colores y letra.</span><button onClick={onClose}>Cerrar</button></div>
      <div className="g20-grid">
        {ESTILOS20.map(x => <div key={x.n} className={'g20' + (igual(x.th) ? ' on' : '')}>
          <Thumb id={`g20-${x.n}-${secId}`} w={270} ratio={0.62} section={secId} vw={1280} title={x.n} on={igual(x.th)}
            build={() => ({ ...d, meta: { ...d.meta, theme: { ...d.meta.theme, identidad: '', ...x.th } } })} onClick={() => { aplicar(x.th); onClose() }} />
          <b>{x.n}</b><span className="mut">{x.d}</span></div>)}
      </div>
    </div>
  </div>
}
