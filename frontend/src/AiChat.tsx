import { useEffect, useRef, useState } from 'react'
import { api, type Json } from './api'
import { getAt } from './editLayer'
import Thumb from './Thumb'
import { AiSeccion, AiInforme } from './AiCrear'

type Msg = { id: number; role: 'user' | 'ai'; text: string; block?: Json; path?: string; estado?: 'pendiente' | 'aplicada' | 'descartada'; aviso?: string[] }
let N = 0
const IDEAS = ['Hazla más corta y clara', 'Ponle un fondo suave del color del tema', 'Pasa el texto a un tono más formal', 'Resalta en rojo las cifras importantes']

/** Chat de IA: propone el cambio de la casilla elegida; se ve en una miniatura y se acepta o se descarta. Nada cambia sin tu «Aplicar». */
export default function AiChat(p: { d: Json; sel: string | null; apply: (path: string, block: Json) => void; addBlocks: (b: Json[]) => void; addSections: (s: { label: string; title: string; blocks: Json[] }[]) => void; goAjustes: () => void; applyMany: (e: { path: string; value: string | number }[]) => void; w?: number }) {
  const [modo, setModo] = useState<'casilla' | 'corregir' | 'seccion' | 'informe'>('casilla')
  return <div className="aic">
    <div className="aic-modos">{([['casilla', 'Casilla'], ['corregir', 'Corregir'], ['seccion', 'Desde texto'], ['informe', 'Informe']] as const).map(([k, l]) => <button key={k} className={modo === k ? 'on' : ''} onClick={() => setModo(k)}>{l}</button>)}</div>
    {modo === 'casilla' && <EditaCasilla {...p} />}
    {modo === 'corregir' && <div className="aic-scroll"><Corrige d={p.d} applyMany={p.applyMany} goAjustes={p.goAjustes} /></div>}
    {modo === 'seccion' && <div className="aic-scroll"><AiSeccion d={p.d} addBlocks={p.addBlocks} goAjustes={p.goAjustes} w={p.w} /></div>}
    {modo === 'informe' && <div className="aic-scroll"><AiInforme d={p.d} addSections={p.addSections} goAjustes={p.goAjustes} w={p.w} /></div>}
  </div>
}

function EditaCasilla({ d, sel, apply, goAjustes, w = 250 }: { d: Json; sel: string | null; apply: (path: string, block: Json) => void; goAjustes: () => void; w?: number }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [txt, setTxt] = useState(''); const [busy, setBusy] = useState(false)
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [msgs.length, busy])
  const b = sel ? getAt(d, sel) : null
  const quien = b ? `${b.title || b.heading || b.type}` : ''
  const enviar = async (t0?: string) => {
    const t = (t0 ?? txt).trim(); if (!t || busy || !b || !sel) return
    setTxt(''); setBusy(true)
    const hist = msgs.slice(-6).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', text: m.text }))
    setMsgs(m => [...m, { id: ++N, role: 'user', text: t }])
    try {
      const r = await api.aiEdit(t, b, hist)
      if (r.block) setMsgs(m => [...m, { id: ++N, role: 'ai', text: r.resumen, block: r.block!, path: sel, estado: 'pendiente' }])
      else setMsgs(m => [...m, { id: ++N, role: 'ai', text: r.issues[0] || 'No pude hacer ese cambio.', aviso: r.issues.slice(1) }])
    } catch (e: any) {
      setMsgs(m => [...m, { id: ++N, role: 'ai', text: '⚠ ' + (e?.message || 'No hubo respuesta de la IA') }])
    } finally { setBusy(false) }
  }
  const marca = (id: number, estado: 'aplicada' | 'descartada') => setMsgs(m => m.map(x => x.id === id ? { ...x, estado } : x))
  return <div className="aic-ed">
    <div className="aic-ctx">{b ? <>Casilla elegida: <b>{quien}</b></> : 'Haz clic en una casilla de la página para pedirle un cambio.'}</div>
    <div className="aic-log">
      {!msgs.length && <div className="aic-ideas"><p className="mut">Dile a la IA qué cambiar de la casilla. Te muestra la propuesta y tú decides.</p>
        {b && IDEAS.map(i => <button key={i} onClick={() => enviar(i)}>{i}</button>)}
        <button className="aic-cfg" onClick={goAjustes}>Elegir el motor de IA…</button></div>}
      {msgs.map(m => <div key={m.id} className={'aic-m ' + m.role}>
        <div>{m.text}</div>
        {m.aviso?.map((a, i) => <div key={i} className="mut">{a}</div>)}
        {m.block && <>
          <Thumb id={'ai' + m.id} w={w} ratio={0.5} section="prev" focus=".ptitle + *" vw={560} title="Así quedaría"
            build={() => ({ ...d, sections: [{ id: 'prev', label: 'Casilla', title: 'Casilla', hidden: false, blocks: [m.block] }] })} />
          {m.estado === 'pendiente' ? <div className="aic-act"><button className="pri" onClick={() => { apply(m.path!, m.block!); marca(m.id, 'aplicada') }}>Aplicar</button><button onClick={() => marca(m.id, 'descartada')}>Descartar</button></div>
            : <div className="mut">{m.estado === 'aplicada' ? '✔ Aplicada (Deshacer la revierte)' : 'Descartada'}</div>}
        </>}
      </div>)}
      {busy && <div className="aic-m ai mut">Pensando…</div>}
      <div ref={fin} />
    </div>
    <div className="aic-in">
      <textarea rows={2} value={txt} placeholder={b ? 'Qué quieres cambiar…' : 'Elige una casilla primero'} disabled={!b || busy} onChange={e => setTxt(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }} />
      <button className="pri" disabled={!b || busy || !txt.trim()} onClick={() => enviar()}>Enviar</button>
    </div>
  </div>
}

type Cambio = { path: string; antes: string | number; despues: string | number; motivo: string; lugar: string }
const mostrar = (v: string | number) => String(v).replace(/\{\{[^|}]*\|([^}]*)\}\}/g, '$1').replace(/\*\*/g, '')

/** Corregir informe: una instrucción con varias correcciones; la IA propone los cambios de todas las secciones y tú eliges cuáles aplicar (un solo paso en «Deshacer»). */
function Corrige({ d, applyMany, goAjustes }: { d: Json; applyMany: (e: { path: string; value: string | number }[]) => void; goAjustes: () => void }) {
  const [txt, setTxt] = useState(''); const [busy, setBusy] = useState(false)
  const [cambios, setCambios] = useState<Cambio[] | null>(null); const [marca, setMarca] = useState<Record<string, boolean>>({})
  const [resumen, setResumen] = useState(''); const [avisos, setAvisos] = useState<string[]>([]); const [hecho, setHecho] = useState(0)
  const pedir = async () => {
    if (!txt.trim() || busy) return
    setBusy(true); setCambios(null); setAvisos([]); setHecho(0)
    try {
      const r = await api.aiFix(txt, d)
      setCambios(r.cambios); setResumen(r.resumen); setAvisos(r.issues); setMarca(Object.fromEntries(r.cambios.map(c => [c.path, true])))
    } catch (e: any) { setAvisos(['⚠ ' + (e?.message || 'No hubo respuesta de la IA')]) } finally { setBusy(false) }
  }
  const sel = (cambios || []).filter(c => marca[c.path])
  const aplicar = () => { applyMany(sel.map(c => ({ path: c.path, value: c.despues }))); setHecho(sel.length); setCambios(null); setTxt('') }
  return <div className="aic-fix">
    <p className="mut">Escribe todas las correcciones juntas, aunque sean de varias secciones. Ejemplo: «El evento se llama X, la fecha es 15 de enero y en Logros cambia 121 por 130». Te muestro cada cambio y tú eliges.</p>
    <textarea rows={5} value={txt} disabled={busy} placeholder="Qué quieres corregir en el informe…" onChange={e => setTxt(e.target.value)} />
    <div className="aic-act"><button className="pri" disabled={busy || !txt.trim()} onClick={pedir}>{busy ? 'Revisando el informe…' : 'Buscar cambios'}</button><button onClick={goAjustes}>Motor de IA…</button></div>
    {hecho > 0 && <div className="mut">✔ {hecho} cambio(s) aplicados (un solo «Deshacer» los revierte)</div>}
    {resumen && cambios && cambios.length > 0 && <div>{resumen}</div>}
    {avisos.map((a, i) => <div key={i} className="mut">{a}</div>)}
    {cambios && cambios.length > 0 && <>
      <div className="aic-cl">{cambios.map(c => <label key={c.path} className="aic-ch">
        <input type="checkbox" checked={!!marca[c.path]} onChange={e => setMarca(m => ({ ...m, [c.path]: e.target.checked }))} />
        <span><b>{c.lugar || c.path}</b>
          <del>{mostrar(c.antes)}</del>
          <ins>{mostrar(c.despues)}</ins>
          {c.motivo && <i className="mut">{c.motivo}</i>}</span></label>)}</div>
      <div className="aic-act"><button className="pri" disabled={!sel.length} onClick={aplicar}>Aplicar {sel.length} cambio(s)</button><button onClick={() => setCambios(null)}>Descartar todo</button></div>
    </>}
  </div>
}
