import { useRef, useState } from 'react'
import { api, type Json } from './api'
import Thumb from './Thumb'

const limpia = (bs: Json[]) => bs.map(b => { const { _tema, ...r } = b; return r })
type Sec = { label: string; title: string; purpose: string; on: boolean }

/** Material para la IA: texto pegado o un documento (Word, PDF, Excel…) leído en el servidor. */
export function Material({ text, setText, nota }: { text: string; setText: (t: string) => void; nota: string }) {
  const f = useRef<HTMLInputElement>(null); const [n, setN] = useState(''); const [err, setErr] = useState('')
  const sube = async (file?: File) => {
    if (!file) return; setErr(''); setN('Leyendo…')
    try { const r = await api.extract(file); setText((text ? text + '\n\n' : '') + r.text); setN(`${r.name} · ${r.text.length.toLocaleString('es')} caracteres`) } catch (e: any) { setN(''); setErr(e?.message || 'No pude leer el archivo') }
  }
  return <div className="aic-mat">
    <textarea rows={6} value={text} placeholder={nota} onChange={e => setText(e.target.value)} />
    <div className="aic-matb"><button onClick={() => f.current?.click()}>Subir documento…</button><span className="mut">{err || n}</span>
      <input ref={f} type="file" hidden onChange={e => { sube(e.target.files?.[0]); e.target.value = '' }} /></div>
  </div>
}

/** Nivel 2: de un texto o documento, la IA arma casillas; se ven y tú decides si se agregan donde estás. */
export function AiSeccion({ d, addBlocks, goAjustes, w = 250 }: { d: Json; addBlocks: (b: Json[]) => void; goAjustes: () => void; w?: number }) {
  const [text, setText] = useState(''); const [hint, setHint] = useState(''); const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<{ blocks: Json[]; issues: string[]; engine: string | null } | null>(null)
  const ir = async () => {
    setBusy(true); setRes(null)
    try { const r = await api.propose(text, hint); setRes({ blocks: limpia(r.blocks), issues: r.issues, engine: r.engine }) }
    catch (e: any) { setRes({ blocks: [], issues: ['⚠ ' + (e?.message || 'No hubo respuesta de la IA')], engine: null }) }
    finally { setBusy(false) }
  }
  return <div className="aic-pad">
    <p className="mut">Pega un texto o sube un documento y la IA lo ordena en casillas. Se agregan debajo de la casilla elegida o al final de la sección que estás viendo.</p>
    <Material text={text} setText={setText} nota="Pega aquí el texto…" />
    <input className="aic-hint" value={hint} placeholder="Indicación opcional (p. ej. «es de Nómina, periodo octubre»)" onChange={e => setHint(e.target.value)} />
    <button className="pri" disabled={busy || !text.trim()} onClick={ir}>{busy ? 'Armando casillas…' : 'Proponer casillas'}</button>
    {res && <div className="aic-res">
      {res.engine === null && <div className="aic-m ai">No hay motor de IA: hice una lectura básica. <button className="aic-cfg" onClick={goAjustes}>Elegir el motor…</button></div>}
      {res.issues.map((x, i) => <div key={i} className="mut">• {x}</div>)}
      {res.blocks.length > 0 && <>
        <div className="aic-lst">{res.blocks.slice(0, 8).map((b, i) => <Thumb key={i} id={`s2-${i}-${res.blocks.length}`} w={w} ratio={0.42} section="prev" focus=".ptitle + *" vw={560} title={String(b.title || b.heading || b.type)}
          build={() => ({ ...d, sections: [{ id: 'prev', label: 'Vista', title: 'Vista', hidden: false, blocks: [b] }] })} />)}
          {res.blocks.length > 8 && <div className="mut">…y {res.blocks.length - 8} casillas más</div>}</div>
        <div className="aic-act"><button className="pri" onClick={() => { addBlocks(res.blocks); setRes(null); setText('') }}>Agregar {res.blocks.length} casilla{res.blocks.length > 1 ? 's' : ''}</button><button onClick={() => setRes(null)}>Descartar</button></div>
      </>}
    </div>}
  </div>
}

/** Nivel 3: preguntas → índice que tú ajustas → la IA arma cada sección → tú aceptas. */
export function AiInforme({ d, addSections, goAjustes, w = 250 }: { d: Json; addSections: (s: { label: string; title: string; blocks: Json[] }[]) => void; goAjustes: () => void; w?: number }) {
  const [paso, setPaso] = useState<'datos' | 'indice' | 'hecho'>('datos')
  const [text, setText] = useState(''); const [a, setA] = useState({ tema: '', publico: '', periodo: '', decision: '' })
  const [secs, setSecs] = useState<Sec[]>([]); const [aviso, setAviso] = useState<string[]>([])
  const [busy, setBusy] = useState(''); const [out, setOut] = useState<{ label: string; title: string; blocks: Json[] }[]>([])
  const pid = a.tema || 'este informe'
  const plan = async () => {
    setBusy('Pensando el índice…'); setAviso([])
    try {
      const r = await api.aiPlan(text, a)
      if (!r.sections.length) { setAviso(r.engine === null ? [...r.issues] : r.issues); return }
      setSecs(r.sections.map(s => ({ ...s, on: true }))); setAviso(r.issues); setPaso('indice')
    } catch (e: any) { setAviso(['⚠ ' + (e?.message || 'No hubo respuesta de la IA')]) } finally { setBusy('') }
  }
  const genera = async () => {
    const on = secs.filter(s => s.on && s.title.trim()); const res: typeof out = []; const av: string[] = []
    for (let i = 0; i < on.length; i++) {
      setBusy(`Armando sección ${i + 1} de ${on.length}: ${on[i].title}…`)
      try {
        const r = await api.propose(text, `Informe: ${pid}. ${a.publico ? 'Público: ' + a.publico + '. ' : ''}${a.periodo ? 'Periodo: ' + a.periodo + '. ' : ''}Arma SOLO la sección «${on[i].title}»: ${on[i].purpose}. Usa solo la parte del documento que corresponde a esta sección.`)
        res.push({ label: on[i].label, title: on[i].title, blocks: limpia(r.blocks) }); r.issues.slice(0, 3).forEach(x => av.push(`${on[i].title}: ${x}`))
      } catch (e: any) { av.push(`${on[i].title}: ⚠ ${e?.message || 'sin respuesta'}`) }
    }
    setBusy(''); setOut(res.filter(s => s.blocks.length)); setAviso(av); setPaso('hecho')
  }
  const set = (k: keyof typeof a) => (e: React.ChangeEvent<HTMLInputElement>) => setA({ ...a, [k]: e.target.value })
  if (paso === 'datos') return <div className="aic-pad">
    <p className="mut">Te hago unas preguntas, propongo un índice que tú ajustas, y luego armo cada sección. Nada se agrega hasta que aceptes.</p>
    <label>¿Cómo se llama el informe?<input value={a.tema} onChange={set('tema')} placeholder="Seguimiento interno · Oficina de Talento Humano" /></label>
    <label>¿Quién lo va a leer?<input value={a.publico} onChange={set('publico')} placeholder="Jefe de oficina y coordinadores" /></label>
    <label>¿Qué periodo cubre?<input value={a.periodo} onChange={set('periodo')} placeholder="Octubre a diciembre" /></label>
    <label>¿Qué decisión debe ayudar a tomar?<input value={a.decision} onChange={set('decision')} placeholder="Qué apoyo necesita cada grupo" /></label>
    <Material text={text} setText={setText} nota="Pega el material (reportes, cifras, notas) o sube documentos. La IA solo usa lo que traiga." />
    {aviso.map((x, i) => <div key={i} className="aic-m ai">{x} <button className="aic-cfg" onClick={goAjustes}>Elegir el motor…</button></div>)}
    <button className="pri" disabled={!!busy || !text.trim()} onClick={plan}>{busy || 'Proponer índice'}</button>
  </div>
  if (paso === 'indice') return <div className="aic-pad">
    <p className="mut">Este es el índice propuesto. Quita, renombra o cambia lo que quieras.</p>
    {aviso.map((x, i) => <div key={i} className="mut">• {x}</div>)}
    {secs.map((s, i) => <div key={i} className={'aic-sec' + (s.on ? '' : ' off')}>
      <label className="aic-chk"><input type="checkbox" checked={s.on} onChange={e => setSecs(secs.map((x, j) => j === i ? { ...x, on: e.target.checked } : x))} /><input value={s.title} onChange={e => setSecs(secs.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} /></label>
      <div className="mut">{s.purpose}</div></div>)}
    {busy && <div className="mut">{busy}</div>}
    <div className="aic-act"><button className="pri" disabled={!!busy || !secs.some(s => s.on)} onClick={genera}>Armar el informe</button><button disabled={!!busy} onClick={() => setPaso('datos')}>Volver</button></div>
  </div>
  return <div className="aic-pad">
    <p className="mut">{out.length ? `Listo: ${out.length} sección(es) con ${out.reduce((n, s) => n + s.blocks.length, 0)} casillas.` : 'La IA no logró armar secciones con ese material.'}</p>
    {aviso.map((x, i) => <div key={i} className="mut">• {x}</div>)}
    {out.map((s, i) => <div key={i} className="aic-sec"><b>{s.title}</b> <span className="mut">· {s.blocks.length} casillas</span>
      <Thumb id={`s3-${i}`} w={w} ratio={0.42} section="prev" focus=".ptitle + *" vw={560} title={s.title}
        build={() => ({ ...d, sections: [{ id: 'prev', label: s.label, title: s.title, hidden: false, blocks: s.blocks.slice(0, 2) }] })} /></div>)}
    <div className="aic-act">{out.length > 0 && <button className="pri" onClick={() => { addSections(out); setPaso('datos'); setOut([]); setSecs([]); setText('') }}>Agregar al informe</button>}
      <button onClick={() => { setPaso('indice'); setOut([]) }}>Ajustar índice</button></div>
  </div>
}
