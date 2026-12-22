import { useEffect, useRef, useState } from 'react'
import { api, type Json } from './api'
import { getAt } from './editLayer'
import Thumb from './Thumb'
import { AiSeccion, AiInforme, Material } from './AiCrear'

type Msg = { id: number; role: 'user' | 'ai'; text: string; block?: Json; path?: string; estado?: 'pendiente' | 'aplicada' | 'descartada'; aviso?: string[] }
let N = 0
const VOZ_CASILLA = 'Redáctala con la voz de la landing: primero el hecho o el resultado, frases cortas, títulos que nombran el contenido. No cambies cifras, fechas ni nombres.'
const VOZ_DISENAR = 'Reescribe los textos de la sección «…» con la voz de la landing: primero el hecho o el resultado, frases cortas, títulos que nombran el contenido, cada ítem dice qué resulta. No cambies cifras, fechas, nombres ni la estructura.'
const IDEAS = ['Hazla más corta y clara', 'Ponle un fondo suave del color del tema', 'Pasa el texto a un tono más formal', 'Resalta en rojo las cifras importantes']

/** Chat de IA: propone el cambio de la casilla elegida; se ve en una miniatura y se acepta o se descarta. Nada cambia sin tu «Aplicar». */
export default function AiChat(p: { d: Json; sel: string | null; apply: (path: string, block: Json) => void; addBlocks: (b: Json[]) => void; addSections: (s: { label: string; title: string; blocks: Json[] }[]) => void; goAjustes: () => void; replaceAll?: (rep: Json, n: number) => void; applyMany: (e: { path: string; value: string | number }[]) => void; w?: number }) {
  const [modo, setModo] = useState<'casilla' | 'disenar' | 'corregir' | 'seccion' | 'informe'>('casilla')
  return <div className="aic">
    <div className="aic-modos">{([['casilla', 'Casilla'], ['disenar', 'Diseñar'], ['corregir', 'Corregir'], ['seccion', 'Desde texto'], ['informe', 'Informe']] as const).map(([k, l]) => <button key={k} className={modo === k ? 'on' : ''} onClick={() => setModo(k)}>{l}</button>)}</div>
    {modo === 'casilla' && <EditaCasilla {...p} />}
    {modo === 'disenar' && <div className="aic-scroll"><Disena d={p.d} replaceAll={p.replaceAll} goAjustes={p.goAjustes} /></div>}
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
        {b && <button className="aic-voz" onClick={() => enviar(VOZ_CASILLA)}>Redactar con la voz de la landing</button>}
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

type Accion = { op: Json; descr: string; lugar: string }
type Ref = { media_type: string; data: string; url: string }
/** Reduce la imagen en el navegador (lado mayor 1568 px, JPEG) para que pese poco al enviarla a la IA. */
async function reducir(f: File): Promise<Ref> {
  const url = URL.createObjectURL(f)
  const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No pude abrir esa imagen')); i.src = url })
  const k = Math.min(1, 1568 / Math.max(img.width, img.height))
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
  const data = c.toDataURL('image/jpeg', 0.85).split(',')[1]
  return { media_type: 'image/jpeg', data, url }
}

const IDEAS_D = ['Crea una diapositiva con esta tabla', 'Arma una infografía con estas cifras', 'Cambia el tema de la presentación a claro', 'Quita la diapositiva 4', 'Agrega una cronología con estas fechas']

/** Diseñar con IA: crea, cambia, mueve o quita diapositivas y casillas de TODO el informe (infografías incluidas) y cambia el diseño. Ves cada acción y eliges cuáles aplicar; un solo «Deshacer» las revierte. */
function Disena({ d, replaceAll, goAjustes }: { d: Json; replaceAll?: (rep: Json, n: number) => void; goAjustes: () => void }) {
  const [txt, setTxt] = useState(''); const [mat, setMat] = useState(''); const [busy, setBusy] = useState('')
  const [acc, setAcc] = useState<Accion[] | null>(null); const [marca, setMarca] = useState<boolean[]>([])
  const [resumen, setResumen] = useState(''); const [avisos, setAvisos] = useState<string[]>([]); const [hecho, setHecho] = useState('')
  const [hist, setHist] = useState<{ role: string; text: string }[]>([])
  const [refs, setRefs] = useState<Ref[]>([])
  const agregar = async (fs: FileList | File[] | null) => {
    const l = Array.from(fs || []).filter(f => f.type.startsWith('image/')).slice(0, 3 - refs.length)
    if (!l.length) return
    try { const n = await Promise.all(l.map(reducir)); setRefs(r => [...r, ...n].slice(0, 3)) } catch (e: any) { setAvisos(['⚠ ' + (e?.message || 'No pude leer la imagen')]) }
  }
  const pedir = async (t0?: string) => {
    const t = (t0 ?? txt).trim(); if (!t || busy) return
    setBusy('Pensando…'); setAcc(null); setAvisos([]); setHecho('')
    try {
      const r = await api.aiCompose(t, d, mat, hist, refs.map(({ media_type, data }) => ({ media_type, data })))
      setAcc(r.acciones); setMarca(r.acciones.map(() => true)); setResumen(r.resumen); setAvisos(r.issues)
      setHist(h => [...h, { role: 'user', text: t }, { role: 'assistant', text: r.resumen || r.acciones.map(a => a.descr).join('; ') }].slice(-8))
    } catch (e: any) { setAvisos(['⚠ ' + (e?.message || 'No hubo respuesta de la IA')]) } finally { setBusy('') }
  }
  const elegidas = (acc || []).filter((_, i) => marca[i])
  const aplicar = async () => {
    if (!elegidas.length || !replaceAll) return
    setBusy('Aplicando…')
    try {
      const r = await api.aiComposeApply(d, elegidas.map(a => a.op))
      replaceAll(r.report, r.aplicadas); setHecho(`✔ ${r.aplicadas} acción(es) aplicadas (un solo «Deshacer» las revierte)`); setAvisos(r.issues); setAcc(null); setTxt('')
    } catch (e: any) { setAvisos(['⚠ ' + (e?.message || 'No se pudo aplicar')]) } finally { setBusy('') }
  }
  return <div className="aic-fix">
    <p className="mut">Dile qué crear o cambiar en cualquier parte del informe: diapositivas, cifras, cronologías, gráficos, tarjetas, el tema o el logo. Si hay datos, pégalos o sube el documento.</p>
    <textarea rows={4} value={txt} disabled={!!busy} placeholder="Ej.: «Con esta tabla crea una diapositiva de presupuesto después de la de factores»" onChange={e => setTxt(e.target.value)}
      onPaste={e => { const fs = Array.from(e.clipboardData.files).filter(f => f.type.startsWith('image/')); if (fs.length) { e.preventDefault(); agregar(fs) } }} />
    <div className="aic-refs">
      {refs.map((r, i) => <span key={i} className="aic-ref"><img src={r.url} alt={'Imagen de referencia ' + (i + 1)} /><button title="Quitar" aria-label="Quitar imagen" onClick={() => setRefs(x => x.filter((_, j) => j !== i))}>×</button></span>)}
      {refs.length < 3 && <label className="aic-refadd"><input type="file" accept="image/*" multiple hidden disabled={!!busy} onChange={e => { agregar(e.target.files); e.target.value = '' }} />+ Imagen de referencia</label>}
    </div>
    {refs.length > 0 && <div className="mut">La IA imita la estructura y el orden de la imagen; los textos salen de lo que escribas o pegues.</div>}
    <Material text={mat} setText={setMat} nota="Datos o texto de apoyo (opcional): pega una tabla aquí…" />
    {!acc && !hecho && <div className="aic-ideas"><button className="aic-voz" disabled={!!busy} onClick={() => setTxt(VOZ_DISENAR)}>Redactar con la voz de la landing</button>{IDEAS_D.map(i => <button key={i} disabled={!!busy} onClick={() => { setTxt(i) }}>{i}</button>)}</div>}
    <div className="aic-act"><button className="pri" disabled={!!busy || !txt.trim()} onClick={() => pedir()}>{busy || 'Proponer cambios'}</button><button onClick={goAjustes}>Motor de IA…</button></div>
    {hecho && <div className="mut">{hecho}</div>}
    {resumen && acc && acc.length > 0 && <div>{resumen}</div>}
    {avisos.map((a, i) => <div key={i} className="mut">• {a}</div>)}
    {acc && acc.length > 0 && <>
      <div className="aic-cl">{acc.map((a, i) => <label key={i} className="aic-ch"><input type="checkbox" checked={!!marca[i]} onChange={e => setMarca(m => m.map((x, j) => j === i ? e.target.checked : x))} />
        <span><b>{a.lugar || 'Informe'}</b>{a.descr}</span></label>)}</div>
      <div className="mut">Las acciones se aplican en orden; si quitas una, las siguientes pueden no encajar.</div>
      <div className="aic-act"><button className="pri" disabled={!elegidas.length || !!busy} onClick={aplicar}>Aplicar {elegidas.length} acción(es)</button><button onClick={() => setAcc(null)}>Descartar</button></div>
    </>}
  </div>
}
