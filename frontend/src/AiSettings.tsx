import { useEffect, useState } from 'react'

type St = {
  engine: string | null; source: string; key_hint: string; model: string; choice: string
  engines: Record<string, string>; ready: Record<string, boolean>
  openai: { url: string; model: string; key_hint: string }; ollama: { url: string; model: string }
}
const MODELOS = [
  { id: 'claude-haiku-5-5', n: 'Claude Haiku 5.5 · el más económico' },
  { id: 'claude-sonnet-5-5', n: 'Claude Sonnet 5.5 · equilibrado (recomendado)' },
  { id: 'claude-opus-5-5', n: 'Claude Opus 5.5 · más potente' },
  { id: 'claude-fable-5-2', n: 'Claude Fable 5.2 · el más potente' },
]
const call = async (m: string, body?: unknown) => {
  const r = await fetch('/api/ai' + (m === 'POST' ? '/test' : ''), { method: m === 'POST' ? 'POST' : m, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || 'Error ' + r.status)
  return r.status === 204 ? null : r.json()
}

/** Motor de IA: Claude, uno compatible con OpenAI (OpenAI, Gemini, Groq, LM Studio…) o uno local con Ollama. Solo lo ve el administrador; el servidor nunca devuelve una clave completa. */
export default function AiSettings() {
  const [st, setSt] = useState<St | null>(null)
  const [eng, setEng] = useState('')
  const [key, setKey] = useState(''); const [model, setModel] = useState('')
  const [oUrl, setOUrl] = useState(''); const [oKey, setOKey] = useState(''); const [oModel, setOModel] = useState('')
  const [lUrl, setLUrl] = useState(''); const [lModel, setLModel] = useState('')
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const load = () => call('GET').then((s: St) => {
    setSt(s); setEng(s.choice); setModel(s.model); setOUrl(s.openai.url); setOModel(s.openai.model); setLUrl(s.ollama.url); setLModel(s.ollama.model)
  }).catch(e => setMsg(e.message))
  useEffect(() => { load() }, [])
  const run = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); setMsg(''); try { await f(); setMsg(ok); setKey(''); setOKey(''); await load() } catch (e: any) { setMsg('⚠ ' + e.message) } finally { setBusy(false) } }
  const guardar = () => call('PUT', { engine: eng, key, model: model.trim(), openai_url: oUrl, openai_key: oKey, openai_model: oModel, ollama_url: lUrl, ollama_model: lModel })
  const nombre = (e: string | null) => (e && st?.engines[e]) || 'Sin motor: lectura básica'
  return <div className="card">
    <p className="mut" style={{ marginTop: 0 }}>El motor de IA lee los documentos que cargues y atiende el chat de IA del editor. Puedes dejar varios listos y elegir cuál usar. Sin ninguno, la carga usa la lectura básica. Las claves se guardan solo en este computador y no se suben a GitHub. Con Claude y con los compatibles con OpenAI el contenido sale hacia ese servicio; con Ollama se queda en tu equipo.</p>
    <p><b>Estado:</b> {st === null ? 'consultando…' : nombre(st.engine)}{st?.engine === 'anthropic' && st.key_hint ? ` (clave ${st.key_hint}, en ${st.source})` : ''}</p>
    <div className="fld"><label>Motor a usar</label>
      <select value={eng} onChange={e => setEng(e.target.value)}>
        <option value="">Automático (el primero que esté listo)</option>
        {st && Object.entries(st.engines).map(([k, v]) => <option key={k} value={k}>{v}{st.ready[k] ? ' ✔' : ' (sin configurar)'}</option>)}
      </select></div>
    <details open={eng === 'anthropic' || (!eng && !st?.ready.openai && !st?.ready.ollama)} style={{ marginTop: 8 }}><summary><b>Claude (API de Anthropic)</b></summary>
      {st?.source === 'entorno' && <p className="mut">La clave viene de la variable de entorno del servidor; esa tiene prioridad sobre la que guardes aquí.</p>}
      <div className="fld"><label>Clave de la API de Anthropic</label><input type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} placeholder={st?.key_hint ? 'Ya hay una clave; pega otra solo para reemplazarla' : 'sk-ant-…'} /></div>
      <div className="fld"><label>Modelo de Claude</label>
        <select value={MODELOS.some(m => m.id === model) ? model : model ? '__otro' : 'claude-sonnet-5-5'} onChange={e => setModel(e.target.value === '__otro' ? ' ' : e.target.value)}>
          {MODELOS.map(m => <option key={m.id} value={m.id}>{m.n}</option>)}
          <option value="__otro">Otro (escribir el nombre)</option>
        </select>
        {!MODELOS.some(m => m.id === model) && model !== '' && <input style={{ marginTop: 6 }} value={model.trim()} onChange={e => setModel(e.target.value)} placeholder="nombre exacto del modelo" />}
        <small className="mut">Del más económico al más potente. Con Haiku gastas menos créditos; Sonnet es el punto medio.</small></div>
    </details>
    <details open={eng === 'openai'} style={{ marginTop: 8 }}><summary><b>Compatible con OpenAI</b> <span className="mut">(OpenAI, Gemini, Groq, LM Studio…)</span></summary>
      <div className="fld"><label>Dirección base</label><input value={oUrl} onChange={e => setOUrl(e.target.value)} placeholder="https://api.openai.com/v1" /></div>
      <div className="fld"><label>Clave</label><input type="password" autoComplete="off" value={oKey} onChange={e => setOKey(e.target.value)} placeholder={st?.openai.key_hint ? 'Ya hay una clave; pega otra solo para reemplazarla' : 'sk-… (vacía si el servidor no la pide)'} /></div>
      <div className="fld"><label>Modelo</label><input value={oModel} onChange={e => setOModel(e.target.value)} placeholder="nombre exacto del modelo" /></div>
    </details>
    <details open={eng === 'ollama'} style={{ marginTop: 8 }}><summary><b>Local con Ollama</b> <span className="mut">(sin costo por uso, los datos no salen)</span></summary>
      <div className="fld"><label>Dirección</label><input value={lUrl} onChange={e => setLUrl(e.target.value)} placeholder="http://localhost:11434" /></div>
      <div className="fld"><label>Modelo</label><input value={lModel} onChange={e => setLModel(e.target.value)} placeholder="llama3.1:70b" /></div>
    </details>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
      <button className="pri" disabled={busy} onClick={() => run(guardar, 'Guardado')}>Guardar</button>
      <button disabled={busy || !st?.engine} onClick={() => run(() => call('POST'), '✔ El motor responde')}>Probar el motor en uso</button>
      <button className="danger" disabled={busy} onClick={() => confirm('¿Quitar todos los datos de IA guardados en este computador?') && run(() => call('DELETE'), 'Datos quitados')}>Quitar todo</button>
    </div>
    {msg && <p style={{ marginTop: 10 }}>{msg}</p>}
  </div>
}
