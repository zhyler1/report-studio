import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

type Opts = { title: string; label?: string; placeholder?: string; value?: string; ok?: string; secondary?: string; hint?: string }

function Dlg({ o, fin }: { o: Opts; fin: (v: string | null) => void }) {
  const [v, setV] = useState(o.value || ''); const r = useRef<HTMLInputElement>(null)
  useEffect(() => { r.current?.focus(); r.current?.select() }, [])
  return <div className="dlg-back" onMouseDown={e => { if (e.target === e.currentTarget) fin(null) }}
    onKeyDown={e => { if (e.key === 'Escape') fin(null) }}>
    <form className="dlg" role="dialog" aria-modal="true" aria-label={o.title} onSubmit={e => { e.preventDefault(); fin(v) }}>
      <h3>{o.title}</h3>
      <label>{o.label && <span>{o.label}</span>}<input ref={r} value={v} placeholder={o.placeholder} onChange={e => setV(e.target.value)} /></label>
      {o.hint && <p>{o.hint}</p>}
      <div className="dlg-act">
        <button type="button" onClick={() => o.secondary ? fin('') : fin(null)}>{o.secondary || 'Cancelar'}</button>
        <button type="submit" className="pri">{o.ok || 'Aceptar'}</button>
      </div>
    </form>
  </div>
}

/** Pide un texto con una ventana moderna (reemplaza a prompt). Devuelve null si se cancela. */
export function ask(o: Opts): Promise<string | null> {
  return new Promise(res => {
    const host = document.createElement('div'); document.body.appendChild(host)
    const root = createRoot(host)
    const fin = (v: string | null) => { root.unmount(); host.remove(); res(v) }
    root.render(<Dlg o={o} fin={fin} />)
  })
}

function Sure({ o, fin }: { o: { title: string; text?: string; ok?: string }; fin: (v: boolean) => void }) {
  return <div className="dlg-back" onMouseDown={e => { if (e.target === e.currentTarget) fin(false) }} onKeyDown={e => { if (e.key === 'Escape') fin(false) }}>
    <form className="dlg" role="alertdialog" aria-modal="true" aria-label={o.title} onSubmit={e => { e.preventDefault(); fin(true) }}>
      <h3>{o.title}</h3>{o.text && <p>{o.text}</p>}
      <div className="dlg-act"><button type="button" autoFocus onClick={() => fin(false)}>Cancelar</button><button type="submit" className="danger">{o.ok || 'Quitar'}</button></div>
    </form>
  </div>
}

/** Pide confirmación con una ventana moderna (reemplaza a confirm). Devuelve true si se acepta. */
export function sure(o: { title: string; text?: string; ok?: string }): Promise<boolean> {
  return new Promise(res => {
    const host = document.createElement('div'); document.body.appendChild(host)
    const root = createRoot(host)
    const fin = (v: boolean) => { root.unmount(); host.remove(); res(v) }
    root.render(<Sure o={o} fin={fin} />)
  })
}
