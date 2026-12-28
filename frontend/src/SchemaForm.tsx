import IconPicker from './IconPicker'
import { STARTERS } from './starters'
import { ask } from './dialogs'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { BLOCK, CHART_FIELDS, LONG, OPT, SERIES_FIELDS, label } from './labels'
import { api } from './api'
import { DISENOS_TH } from './piezasTH'
import { disenoAMosaico } from './mosaico'

type S = any
export const Defs = { current: {} as Record<string, S> }

const deref = (s: S): S => { let x = s; while (x?.$ref) x = Defs.current[x.$ref.split('/').pop()!]; return x }
const isNull = (x: S) => x?.type === 'null'

/** Resuelve $ref y anyOf [X, null] -> {s: X, nullable: true}. */
function norm(s: S): { s: S; nullable: boolean } {
  s = deref(s)
  if (s?.anyOf) {
    const rest = s.anyOf.filter((x: S) => !isNull(x)), nullable = rest.length !== s.anyOf.length
    if (rest.length === 1) return { s: { ...deref(rest[0]), title: s.title, default: s.default }, nullable }
    return { s: { ...s, anyOf: rest }, nullable }
  }
  return { s, nullable: false }
}

/** Valor nuevo en blanco para un esquema (usa defaults y campos obligatorios). */
export function blank(raw: S): any {
  const { s } = norm(raw)
  if (!s) return ''
  if (s.default !== undefined && !(s.type === 'object' && s.properties)) return JSON.parse(JSON.stringify(s.default))
  if (s.const !== undefined) return s.const
  if (s.enum) return s.enum[0]
  if (s.anyOf) return blank(s.anyOf[0])
  switch (s.type) {
    case 'string': return ''
    case 'integer': case 'number': return 0
    case 'boolean': return false
    case 'array': return s.prefixItems ? s.prefixItems.map(blank) : []
    case 'object': {
      const o: any = {}
      for (const [k, p] of Object.entries<S>(s.properties || {})) {
        const n = norm(p)
        if (n.s?.const !== undefined) o[k] = n.s.const
        else if (p.default !== undefined) o[k] = JSON.parse(JSON.stringify(p.default))
        else if ((s.required || []).includes(k)) o[k] = blank(p)
      }
      return o
    }
  }
  return ''
}

const isDisc = (items: S) => !!(items?.discriminator || items?.oneOf)
const short = (v: any): string => {
  if (v == null || typeof v !== 'object') return ''
  for (const k of ['title', 'label', 'name', 'text', 'measure', 'header', 'heading', 'group', 'n']) {
    const x = v[k]; if (typeof x === 'string' && x) return x.slice(0, 60); if (typeof x === 'number') return String(x)
  }
  return ''
}

function Row({ children, onUp, onDown, onDel, onDup, head, defaultOpen = false }: { children: any; onUp?: () => void; onDown?: () => void; onDel: () => void; onDup?: () => void; head: any; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return <div className="sub-card">
    <div className="sub-head"><span onClick={() => setOpen(!open)} style={{ flex: 1, cursor: 'pointer' }}>{open ? '▾' : '▸'} {head}</span>
      {onUp && <button onClick={onUp} aria-label="Subir">↑</button>}{onDown && <button onClick={onDown} aria-label="Bajar">↓</button>}
      {onDup && <button onClick={onDup} aria-label="Duplicar">⧉</button>}<button className="danger" onClick={onDel} aria-label="Eliminar">✕</button></div>
    {open && <div className="sub-body">{children}</div>}</div>
}

function Text({ k, v, set, num }: { k: string; v: any; set: (v: any) => void; num?: boolean }) {
  const long = LONG.has(k) || (typeof v === 'string' && (v.length > 70 || v.includes('\n')))
  if (long) return <textarea value={v ?? ''} onChange={e => set(e.target.value)} />
  return <input value={v ?? ''} onChange={e => { const t = e.target.value; set(num && /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : t) }} />
}

function Media({ v, set }: { v: any; set: (v: any) => void }) {
  const [busy, setBusy] = useState(false)
  return <div style={{ display: 'flex', gap: 6 }}><input value={v ?? ''} onChange={e => set(e.target.value)} placeholder="https://… o sube un archivo" />
    <label className="upl">{busy ? '…' : 'Subir'}<input type="file" hidden accept="image/*,video/*,audio/*" onChange={async e => {
      const f = e.target.files?.[0]; if (!f) return; setBusy(true)
      try { set((await api.upload(f)).url) } catch (x: any) { alert('No se pudo subir: ' + x.message) } finally { setBusy(false); e.target.value = '' }
    }} /></label>{/^https?:\/\//.test(v || '') && <button type="button" title="Descarga el archivo y lo guarda en tu equipo, para que el informe no dependa del enlace y se exporte completo" disabled={busy} onClick={async () => {
      setBusy(true); try { set((await api.fromUrl(v)).url) } catch (x: any) { alert((x.issues || [x.message]).join('\n')) } finally { setBusy(false) }
    }}>Guardar copia</button>}</div>
}

const FOTOS_PALACIO: [string, string][] = [['costado', 'Costado (foto original del informe)'], ['fachada', 'Fachada completa'], ['fronton', 'Frontón'], ['columnas', 'Columnas'], ['escalinata', 'Escalinata']]

// Fotos de la Casa de Nariño incluidas en la herramienta (se guardan como «@palacio:clave» y se incrustan al exportar) o una propia.
function FotoPalacio({ v, set }: { v: any; set: (v: any) => void }) {
  const inc = typeof v === 'string' && v.startsWith('@palacio:')
  return <div style={{ display: 'grid', gap: 6 }}>
    <select value={inc ? v : ''} onChange={e => set(e.target.value)}>
      <option value="">Otra foto (dirección o archivo)</option>
      {FOTOS_PALACIO.map(([k, l]) => <option key={k} value={'@palacio:' + k}>Casa de Nariño · {l}</option>)}
    </select>
    {!inc && <Media v={v} set={set} />}</div>
}

/** Elegir cómo se reparten las zonas de un diseño viendo la forma de cada disposición (el contenido no cambia, solo su lugar). */
function DisposicionPicker({ value, zonas, set }: { value: string | null | undefined; zonas: number; set: (v: string) => void }) {
  const act = DISENOS_TH.find(x => x.k === value)
  return <div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(64px,1fr))', gap: 6 }}>
      {DISENOS_TH.map(x => <button key={x.k} type="button" onClick={() => set(x.k)} title={x.n + ' · ' + x.d + ' · ' + x.z + ' zonas'}
        style={{ padding: 4, border: '2px solid ' + (x.k === value ? '#003893' : '#d5d9e0'), borderRadius: 6, background: x.k === value ? '#eaf2fc' : '#fff', cursor: 'pointer' }}>
        <div style={{ display: 'grid', gridTemplateColumns: x.cols, gridTemplateRows: x.rows, gridTemplateAreas: x.areas.map(a => `"${a}"`).join(' '), gap: 2, height: 38 }}>
          {Array.from({ length: x.z }, (_, i) => <i key={i} style={{ gridArea: 'z' + (i + 1), background: i < zonas ? (i === 0 ? '#003893' : '#FCD116') : '#e4e7ec', borderRadius: 2, display: 'block' }} />)}
        </div>
        <small style={{ display: 'block', fontSize: 10, lineHeight: 1.15, marginTop: 3 }}>{x.n}</small>
      </button>)}
    </div>
    {act && <small className="mut">{act.n}: {act.d}. {`Tiene ${act.z} zonas.`}</small>}
  </div>
}

export function Field({ k, schema, value, set, parent }: { k: string; schema: S; value: any; set: (v: any) => void; parent?: any }) {
  const { s, nullable } = norm(schema)
  if (s?.const !== undefined) return null
  const name = k === 'tipo' && parent && 'fondo' in parent && 'sufijo' in parent ? 'Qué muestra esta casilla' : k === 'source' && parent && 'target' in parent ? 'Origen' : k === 'target' && parent && 'source' in parent && 'value' in parent ? 'Destino' : label(k)
  if (nullable && s.type === 'boolean') return <label style={{ display: 'flex', gap: 6, alignItems: 'center', textTransform: 'none' }}><input type="checkbox" style={{ width: 'auto' }} checked={!!value} onChange={e => set(e.target.checked ? true : null)} /> {name}</label>
  if (nullable) {
    const on = value !== null && value !== undefined
    return <div><label><input type="checkbox" style={{ width: 'auto' }} checked={on} onChange={e => set(e.target.checked ? blank(s) : null)} /> {name} <span className="mut">(opcional)</span></label>
      {on && <Inner k={k} s={s} value={value} set={set} parent={parent} />}</div>
  }
  const simple = s.type === 'boolean'
  if (simple) return <label style={{ display: 'flex', gap: 6, alignItems: 'center', textTransform: 'none' }}><input type="checkbox" style={{ width: 'auto' }} checked={!!value} onChange={e => set(e.target.checked)} /> {name}</label>
  return <div><label>{name}</label><Inner k={k} s={s} value={value} set={set} parent={parent} /></div>
}

function Inner({ k, s, value, set, parent }: { k: string; s: S; value: any; set: (v: any) => void; parent?: any }) {
  if (s.enum) return <select value={value ?? s.enum[0]} onChange={e => set(e.target.value)}>{s.enum.map((o: string) => <option key={o} value={o}>{OPT[o] || o}</option>)}</select>
  if (s.anyOf) return <Text k={k} v={value} set={set} num />
  if (s.type === 'string' && s['x-iconos']) return <IconPicker value={value ?? ''} set={set} />
  if (s.type === 'string') return (k === 'image' || k === 'palace_url') ? <FotoPalacio v={value} set={set} /> : (k === 'src' || k === 'poster') ? <Media v={value} set={set} /> : <Text k={k} v={value} set={set} />
  if (s.type === 'integer' || s.type === 'number') return <input type="number" step={s.type === 'integer' ? 1 : 'any'} value={value ?? 0} onChange={e => set(e.target.value === '' ? 0 : Number(e.target.value))} />
  if (s.type === 'array') return <ArrayField k={k} s={s} value={value ?? []} set={set} parent={parent} />
  if (k === 'bloque' && value?.type) {   // pieza del informe metida en una zona (podio, gráfico…): se edita con su propio formulario
    const d = Object.values(Defs.current).find((x: any) => x?.properties?.type?.const === value.type) as S | undefined
    if (d) return <ObjectField s={d} value={value} set={set} bare />
  }
  if (s.type === 'object') return <ObjectField s={s} value={value ?? {}} set={set} />
  return null
}

const ORDER_LAST = new Set(['id', 'hidden'])
const KindCtx = createContext('')

const num = (s: string) => { const n = parseFloat(s.replace(/[%$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isNaN(n) ? 0 : n }
const iso = (s: string) => { s = s.trim(); const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s }

/** Convierte celdas copiadas de Excel (separadas por tabulación) en datos del gráfico. */
function applyPaste(c: any, text: string): any {
  const rows = text.replace(/\r/g, '').split('\n').filter(r => r.trim()).map(r => r.split('\t'))
  if (rows.length < 2) throw new Error('Pega al menos la fila de títulos y una fila de datos.')
  const head = rows[0], body = rows.slice(1), k = c.kind
  if (k === 'sankey') return { ...c, links: body.map(r => ({ source: r[0] || '', target: r[1] || '', value: num(r[2] || '0') })) }
  if (k === 'calendar') return { ...c, events: body.map(r => ({ label: r[2] || r[0] || '', start: iso(r[0] || ''), end: '', text: '', color: 'auto', done: null, value: r[1] ? num(r[1]) : null })) }
  if (k === 'histogram') { const v = rows.map(r => num(r[0] || '')).filter((_, i) => i > 0 || !isNaN(parseFloat((rows[0][0] || '').replace(',', '.')))); return { ...c, series: [{ ...(c.series[0] || { name: 'Datos', color: 'auto', kind: null, points: [], ohlc: [] }), values: v }] } }
  if (k === 'timeline' || k === 'gantt') return { ...c, events: body.map(r => ({ label: r[0] || '', start: iso(r[1] || ''), end: iso(r[2] || ''), text: '', color: 'auto', done: r[3] ? num(r[3]) : null })) }
  if (k === 'scatter' || k === 'bubble') return { ...c, series: [{ ...(c.series[0] || { name: head[1] || 'Serie', color: 'auto', values: [], kind: null, ohlc: [] }), points: body.map(r => ({ x: num(r[0]), y: num(r[1]), r: num(r[2] || '0'), label: r[3] || '' })) }] }
  if (k === 'candles') return { ...c, labels: body.map(r => r[0]), series: [{ ...(c.series[0] || { name: 'Serie', color: 'auto', values: [], kind: null, points: [] }), ohlc: body.map(r => [num(r[1]), num(r[2]), num(r[3]), num(r[4])]) }] }
  const names = head.slice(1).filter(x => x.trim()), single = ['pie', 'donut', 'treemap', 'funnel', 'radialbar', 'gauge', 'bullet', 'waterfall'].includes(k)
  const series = (single ? names.slice(0, 1) : names).map((n, i) => ({ ...(c.series[i] || { color: 'auto', kind: null, points: [], ohlc: [] }), name: n, values: body.map(r => num(r[i + 1] || '0')) }))
  return { ...c, labels: k === 'gauge' ? c.labels : body.map(r => r[0]), series }
}

function ExcelPaste({ chart, set }: { chart: any; set: (v: any) => void }) {
  const [on, setOn] = useState(false), [txt, setTxt] = useState(''), [err, setErr] = useState('')
  const help: Record<string, string> = { sankey: 'Origen · Destino · Valor', calendar: 'Fecha · Valor (opcional) · Etiqueta', histogram: 'una sola columna con los datos', timeline: 'Etiqueta · Inicio · Fin (opcional)', gantt: 'Etiqueta · Inicio · Fin · Avance %', scatter: 'x · y · tamaño · nombre', bubble: 'x · y · tamaño · nombre', candles: 'Etiqueta · Apertura · Máximo · Mínimo · Cierre' }
  const cols = help[chart.kind] || 'Etiqueta · Serie 1 · Serie 2 … (la primera fila son los títulos)'
  return <div className="card" style={{ background: '#F0F6FF' }}>
    <button onClick={() => setOn(!on)}>📋 {on ? 'Cerrar' : 'Pegar datos desde Excel'}</button>
    {on && <><p className="mut">Copia las celdas en Excel o Google Sheets y pégalas aquí. Columnas: {cols}</p>
      <textarea value={txt} onChange={e => setTxt(e.target.value)} placeholder={'\tVentas\tMeta\nEnero\t10\t12\nFebrero\t14\t12'} style={{ minHeight: 110, fontFamily: 'ui-monospace,monospace', fontSize: 12 }} />
      {err && <div className="issues">{err}</div>}
      <button className="pri" onClick={() => { try { set(applyPaste(chart, txt)); setErr(''); setOn(false); setTxt('') } catch (e: any) { setErr(e.message) } }}>Reemplazar los datos del gráfico</button></>}
  </div>
}

const escH = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const textToHtml = (t: string) => t.split(/\n\s*\n/).filter(x => x.trim()).map(p => '<p>' + escH(p).replace(/\*\*(.+?)\*\*/gs, '<b>$1</b>').replace(/\n/g, '<br>') + '</p>').join('')

/** Editor de texto con formato (negrilla, cursiva, listas, color, tamaño, enlaces…) para la casilla Texto. */
function RichEditor({ value, set }: { value: any; set: (v: any) => void }) {
  const ref = useRef<HTMLDivElement>(null), last = useRef(''), sel = useRef<Range | null>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const h = value.html || textToHtml(value.text || '')
    if (h !== last.current && document.activeElement !== el) { el.innerHTML = h; last.current = h }
  }, [value.html, value.text])
  const emit = () => { const el = ref.current; if (!el) return; const h = el.innerHTML; last.current = h; set({ ...value, html: h, text: el.innerText.replace(/\n{3,}/g, '\n\n').trim() || ' ' }) }
  const keep = () => { const s = window.getSelection(); if (s && s.rangeCount && ref.current?.contains(s.anchorNode)) sel.current = s.getRangeAt(0).cloneRange() }
  const run = (c: string, v?: string) => {
    const el = ref.current; if (!el) return
    el.focus()
    if (sel.current) { const s = window.getSelection(); s?.removeAllRanges(); s?.addRange(sel.current) }
    document.execCommand('styleWithCSS', false, 'true'); document.execCommand(c, false, v); keep(); emit()
  }
  const B = (l: React.ReactNode, c: string, title: string, v?: string, st?: React.CSSProperties) =>
    <button type="button" className="rtb" title={title} style={st} onMouseDown={e => e.preventDefault()} onClick={() => run(c, v)}>{l}</button>
  return <div className="rte">
    <div className="rtbar">
      {B(<b>N</b>, 'bold', 'Negrilla (Ctrl+B)')}{B(<i>K</i>, 'italic', 'Cursiva (Ctrl+I)')}{B(<u>S</u>, 'underline', 'Subrayado (Ctrl+U)')}{B(<s>T</s>, 'strikeThrough', 'Tachado')}
      <span className="rtsep" />
      {B('H1', 'formatBlock', 'Título dentro del texto', 'h3')}{B('H2', 'formatBlock', 'Subtítulo', 'h4')}{B('¶', 'formatBlock', 'Párrafo normal', 'p')}{B('❝', 'formatBlock', 'Cita destacada', 'blockquote')}
      <span className="rtsep" />
      {B('• Lista', 'insertUnorderedList', 'Lista con viñetas')}{B('1. Lista', 'insertOrderedList', 'Lista numerada')}
      <span className="rtsep" />
      {B('⯇', 'justifyLeft', 'Alinear a la izquierda')}{B('≡', 'justifyCenter', 'Centrar')}{B('⯈', 'justifyRight', 'Alinear a la derecha')}{B('☰', 'justifyFull', 'Justificar')}
      <span className="rtsep" />
      <select className="rtsel" title="Tamaño de la letra" defaultValue="" onMouseDown={keep} onChange={e => { if (e.target.value) run('fontSize', e.target.value); e.target.value = '' }}>
        <option value="">Tamaño</option><option value="2">Pequeño</option><option value="3">Normal</option><option value="4">Mediano</option><option value="5">Grande</option><option value="6">Muy grande</option><option value="7">Enorme</option></select>
      <label className="rtcol" title="Color del texto seleccionado">A<input type="color" defaultValue="#c62828" onMouseDown={keep} onChange={e => run('foreColor', e.target.value)} /></label>
      <label className="rtcol hl" title="Resaltar con color">▇<input type="color" defaultValue="#ffe08a" onMouseDown={keep} onChange={e => run('hiliteColor', e.target.value)} /></label>
      <span className="rtsep" />
      <button type="button" className="rtb" title="Convertir el texto seleccionado en enlace" onMouseDown={e => { e.preventDefault(); keep() }} onClick={async () => { const u = await ask({ title: 'Enlace', label: 'Dirección del enlace', placeholder: 'https://…', ok: 'Poner enlace' }); if (u) run('createLink', u) }}>🔗</button>
      {B('⌫', 'removeFormat', 'Quitar el formato del texto seleccionado')}{B('↶', 'undo', 'Deshacer')}{B('↷', 'redo', 'Rehacer')}
    </div>
    <div ref={ref} className="rtbody" contentEditable suppressContentEditableWarning spellCheck lang="es" onInput={emit} onBlur={() => { keep(); emit() }} onMouseUp={keep} onKeyUp={keep}
      onPaste={e => { e.preventDefault(); const t = e.clipboardData.getData('text/plain'); document.execCommand('insertText', false, t); emit() }} />
    <p className="mut" style={{ margin: '4px 0 0', fontSize: 12 }}>Selecciona el texto y usa los botones. Pega siempre como texto limpio.</p>
  </div>
}

const ESTILO = new Set(['locked', 'span', 'bg', 'fg', 'tints', 'embed', 'embed_pos', 'font', 'look', 'num_color', 'escala', 'text_align', 'ancho_px', 'alto_min', 'desp_x', 'desp_y', 'capa', 'relleno', 'radio', 'borde', 'borde_color', 'sombra', 'alinear'])
export function ObjectField({ s, value, set, bare }: { s: S; value: any; set: (v: any) => void; bare?: boolean }) {
  const kind = useContext(KindCtx)
  // pieza Tricolor suelta (una sola diapositiva dentro de la página): se edita su contenido directo, sin la lista de diapositivas ni los campos de presentación
  if (value?.type === 'slides' && value.solo && value.slides?.length === 1) {
    const sl = value.slides[0]
    const sdef = Object.values(Defs.current).find((x: any) => x?.properties?.type?.const === sl.type) as S | undefined
    if (sdef) {
      const ajustes = Object.entries<S>(s.properties || {}).filter(([k]) => k === 'estilo' || ESTILO.has(k))
      return <div className={bare ? '' : 'obj'}>
        {sl.type === 'diseno' && <div style={{ background: '#fff8dc', border: '1px solid #f0d36a', borderRadius: 8, padding: 8, marginBottom: 8 }}>
          <small>¿Quieres meter cualquier tipo de casilla en cada zona (tablas, gráficos, calendario, video…)? Conviértelo en mosaico: queda con «+ Agregar casilla» en cada zona y lo que ya escribiste pasa a casillas.</small>
          <button type="button" className="primary" style={{ width: '100%', marginTop: 6 }} onClick={() => { const m = disenoAMosaico(value); if (m) set(m) }}>Convertir en mosaico: agregar cualquier casilla</button></div>}
        <ObjectField s={sdef} value={sl} set={v => set({ ...value, slides: [v] })} bare />
        <details className="sty"><summary>🎨 Estilo de la pieza y de la casilla</summary>
          {ajustes.map(([k, p]) => <Field key={k} k={k} schema={p} value={value[k]} parent={value} set={v => set({ ...value, [k]: v })} />)}</details>
      </div>
    }
  }
  const isChart = s.title === 'Chart', isSeries = s.title === 'Series'
  let props = Object.entries<S>(s.properties || {}).filter(([k, p]) => (k !== 'type' || norm(p).s.const === undefined) && !(value.type === 'text' && k === 'html'))
  if (isChart) { const keep = CHART_FIELDS[value.kind]; if (keep) props = props.filter(([k]) => keep.includes(k)).sort((a, b) => keep.indexOf(a[0]) - keep.indexOf(b[0])) }
  if (isSeries) { const keep = SERIES_FIELDS(kind); props = props.filter(([k]) => keep.includes(k)).sort((a, b) => keep.indexOf(a[0]) - keep.indexOf(b[0])) }
  const mixed = s.title === 'Section' && value.tabs?.length > 0
  if (mixed) props = props.filter(([k]) => k !== 'blocks')
  const esBloque = !!s.properties?.type && norm(s.properties.type).s.const !== undefined && s.properties?.span !== undefined
  const estilo = esBloque ? props.filter(([k]) => ESTILO.has(k)) : []   // en una casilla, lo de formato va plegado al final y el contenido queda arriba
  const rest = esBloque ? props.filter(([k]) => !ESTILO.has(k)) : props
  const sorted = [...rest.filter(([k]) => !ORDER_LAST.has(k)), ...rest.filter(([k]) => ORDER_LAST.has(k))]
  const zonaVacia = (i: number): any => ({ tipo: 'texto', fondo: i === 0 ? 'azul' : i === 2 ? 'amarillo' : 'tarjeta', titulo: '', texto: '' })
  const esMos = value.type === 'grid'
  const mk = ([k, p]: [string, S]) => {
    if (value.type === 'diseno' && k === 'disposicion') {   // cambiar la disposición: las zonas se ajustan solas (se agregan vacías las que falten; las que sobran se conservan)
      const zs: any[] = value.zonas || []
      return <div key={k}><label>Disposición (cómo se reparten las zonas)</label><DisposicionPicker value={value.disposicion} zonas={zs.length}
        set={v => { const z = DISENOS_TH.find(x => x.k === v)!.z; const n = [...zs]; while (n.length < z) n.push(zonaVacia(n.length)); set({ ...value, disposicion: v, zonas: n }) }} /></div>
    }
    if (esMos && k === 'disposicion') {   // casilla de columnas: con una disposición pasa a ser un mosaico donde cada zona recibe casillas de cualquier tipo
      const cs: any[][] = value.columns || []
      return <div key={k}><label>Disposición del mosaico</label>
        <small className="mut">Cada zona recibe casillas de cualquier tipo con «+ Agregar casilla» en la página. Al cambiar de disposición, las casillas se acomodan solas.</small>
        <DisposicionPicker value={value.disposicion} zonas={cs.length}
          set={v => { const z = DISENOS_TH.find(x => x.k === v)!.z; const n = cs.map(c => [...c]); while (n.length < z) n.push([]); while (n.length > z) { const ex = n.pop()!; n[z - 1] = [...n[z - 1], ...ex] }; set({ ...value, disposicion: v, columns: n }) }} />
        {value.disposicion && <div style={{ marginTop: 6 }}>
          <label>Fondo de cada zona</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(110px,1fr))', gap: 4 }}>
            {Array.from({ length: DISENOS_TH.find(x => x.k === value.disposicion)?.z || 0 }, (_, i) => <label key={i} style={{ fontSize: 12 }}>Zona {i + 1}
              <select value={(value.fondos || [])[i] || 'tarjeta'} onChange={e => { const f = [...(value.fondos || [])]; while (f.length <= i) f.push('tarjeta'); f[i] = e.target.value; set({ ...value, fondos: f }) }}>
                {['tarjeta', 'plano', 'azul', 'amarillo', 'rojo', 'tinta'].map(x => <option key={x} value={x}>{x}</option>)}</select></label>)}
          </div>
          <button type="button" style={{ marginTop: 6 }} onClick={() => set({ ...value, disposicion: null, fondos: null })}>Volver a columnas normales</button></div>}
      </div>
    }
    if (esMos && value.disposicion && (k === 'fondos' || k === 'columns' || k === 'ratio')) return null
    return mk0([k, p])
  }
  const mk0 = ([k, p]: [string, S]) => (value.type === 'text' && k === 'text') ? <div key={k}><label>Texto</label><RichEditor value={value} set={set} /></div> : <Field key={k} k={k} schema={p} value={value[k]} parent={value} set={v => set({ ...value, [k]: v })} />
  const fields = sorted.map(mk)
  if (estilo.length) fields.push(<details key="__estilo" className="sty"><summary>🎨 Estilo y formato de la casilla</summary>{estilo.map(mk)}</details>)
  const fix = mixed ? <div className="issues" style={{ background: '#fff8e6', borderColor: '#e8c36a', color: '#6b4e00' }}>
    Esta sección usa pestañas internas: las casillas van dentro de cada pestaña (o con «+ Agregar casilla» en la vista previa).
    {value.blocks?.length > 0 && <> Hay {value.blocks.length} casilla(s) sueltas que no deberían estar aquí. <button onClick={() => set({ ...value, blocks: [], tabs: value.tabs.map((t: any, i: number) => (i === 0 ? { ...t, blocks: [...t.blocks, ...value.blocks] } : t)) })}>Moverlas a la primera pestaña</button> <button className="danger" onClick={() => set({ ...value, blocks: [] })}>Borrarlas</button></>}</div> : null
  const body0 = isChart ? <KindCtx.Provider value={value.kind}>{fields.slice(0, 1)}<ExcelPaste chart={value} set={set} />{fields.slice(1)}</KindCtx.Provider> : <>{fields}</>
  const body = mixed ? <>{fix}{body0}</> : body0
  return bare ? body : <div className="obj">{body}</div>
}

function mv<T>(a: T[], i: number, d: number): T[] { const b = [...a], j = i + d; if (j < 0 || j >= b.length) return b;[b[i], b[j]] = [b[j], b[i]]; return b }

function ArrayField({ k, s, value, set, parent }: { k: string; s: S; value: any[]; set: (v: any[]) => void; parent?: any }) {
  const add = (x: any) => set([...value, x])
  if (s.prefixItems) return <div style={{ display: 'flex', gap: 6 }}>{s.prefixItems.map((p: S, i: number) =>
    <div key={i} style={{ flex: 1 }}><Inner k={k} s={norm(p).s} value={value[i]} set={v => set(value.map((x, j) => (j === i ? v : x)))} /></div>)}</div>
  const it = norm(s.items).s
  if (isDisc(it)) return <BlockList s={it} value={value} set={set} />
  if (it.enum) return <div className="chips">{it.enum.map((o: string) => <label key={o} className="chip"><input type="checkbox" style={{ width: 'auto' }} checked={value.includes(o)} onChange={e => set(e.target.checked ? [...value, o] : value.filter(x => x !== o))} /> {OPT[o] || o}</label>)}</div>
  if (it.type === 'array' && isDisc(norm(it.items).s)) return <div>{value.map((col: any[], i: number) => <Row key={i} defaultOpen head={<b>Columna {i + 1}</b>}
    onUp={() => set(mv(value, i, -1))} onDown={() => set(mv(value, i, 1))} onDel={() => confirm('¿Eliminar esta columna y su contenido?') && set(value.filter((_, j) => j !== i))}>
    <BlockList s={norm(it.items).s} value={col} set={v => set(value.map((y, j) => (j === i ? v : y)))} /></Row>)}<button onClick={() => add([])}>+ Agregar columna</button></div>
  if (it.type === 'array') return <Grid2D value={value} set={set} />
  if (it.type === 'string' || it.type === 'number' || it.type === 'integer') return <div>
    {value.map((x, i) => <div key={i} style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
      <div style={{ flex: 1 }}><Inner k={k} s={it} value={x} set={v => set(value.map((y, j) => (j === i ? v : y)))} /></div>
      <button onClick={() => set(mv(value, i, -1))}>↑</button><button onClick={() => set(mv(value, i, 1))}>↓</button><button className="danger" onClick={() => set(value.filter((_, j) => j !== i))}>✕</button></div>)}
    <button onClick={() => add(blank(it))}>+ Agregar</button></div>
  if (it.type === 'object' && !it.properties && it.additionalProperties) return <TableRows value={value} set={set} cols={parent?.columns || []} />
  return <div>{value.map((x, i) => <Row key={i} head={<>{i + 1}. <b>{short(x)}</b></>} onUp={() => set(mv(value, i, -1))} onDown={() => set(mv(value, i, 1))}
    onDel={() => confirm('¿Eliminar este elemento?') && set(value.filter((_, j) => j !== i))} onDup={() => set([...value.slice(0, i + 1), JSON.parse(JSON.stringify(x)), ...value.slice(i + 1)])}>
    <ObjectField s={it} value={x} set={v => set(value.map((y, j) => (j === i ? v : y)))} bare /></Row>)}
    <button onClick={() => add(blank(it))}>+ Agregar</button></div>
}

function Grid2D({ value, set }: { value: string[][]; set: (v: string[][]) => void }) {
  const w = Math.max(1, ...value.map(r => r.length))
  return <div style={{ overflowX: 'auto' }}><table><tbody>{value.map((r, i) => <tr key={i}>
    {Array.from({ length: w }, (_, c) => <td key={c}><input value={r[c] ?? ''} onChange={e => { const n = value.map(x => [...x]); n[i][c] = e.target.value; set(n) }} /></td>)}
    <td style={{ whiteSpace: 'nowrap' }}><button onClick={() => set(mv(value, i, -1))}>↑</button><button onClick={() => set(mv(value, i, 1))}>↓</button><button className="danger" onClick={() => set(value.filter((_, j) => j !== i))}>✕</button></td></tr>)}</tbody></table>
    <button onClick={() => set([...value, Array.from({ length: w }, () => '')])}>+ Fila</button> <button onClick={() => set(value.map(r => [...r, '']))}>+ Columna</button>
    {w > 1 && <button onClick={() => set(value.map(r => r.slice(0, -1)))}>− Columna</button>}</div>
}

function TableRows({ value, set, cols }: { value: Record<string, any>[]; set: (v: any[]) => void; cols: any[] }) {
  return <div style={{ overflowX: 'auto' }}><table><thead><tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}<th /></tr></thead><tbody>
    {value.map((r, i) => <tr key={i}>{cols.map(c => <td key={c.key}><input value={r[c.key] ?? ''} onChange={e => { const t = e.target.value; set(value.map((x, j) => (j === i ? { ...x, [c.key]: c.format === 'pct_bar' || c.format === 'pct' ? (t === '' || isNaN(Number(t)) ? t : Number(t)) : t } : x))) }} /></td>)}
      <td style={{ whiteSpace: 'nowrap' }}><button onClick={() => set(mv(value, i, -1))}>↑</button><button onClick={() => set(mv(value, i, 1))}>↓</button><button className="danger" onClick={() => set(value.filter((_, j) => j !== i))}>✕</button></td></tr>)}</tbody></table>
    <button onClick={() => set([...value, Object.fromEntries(cols.map(c => [c.key, '']))])}>+ Fila</button>
    {!cols.length && <p className="mut">Primero define las columnas de la tabla.</p>}</div>
}

function BlockList({ s, value, set }: { s: S; value: any[]; set: (v: any[]) => void }) {
  const map: Record<string, string> = s.discriminator?.mapping || Object.fromEntries((s.oneOf || s.anyOf || []).map((x: S) => [deref(x).properties?.type?.const, x.$ref]))
  const [pick, setPick] = useState(Object.keys(map)[0])
  const def = (t: string) => Defs.current[map[t].split('/').pop()!]
  const [fresh, setFresh] = useState(-1)
  const addT = (t: string) => { setFresh(value.length); set([...value, { ...blank(def(t)), ...(STARTERS[t] || {}) }]) }
  return <div>{value.map((b, i) => <Row key={i + ':' + (i === fresh ? 'n' : '')} defaultOpen={i === fresh} head={<><b>{BLOCK[b.type] || b.type}</b> <span className="mut">{short(b)}{b.hidden ? ' · oculto' : ''}</span></>}
    onUp={() => set(mv(value, i, -1))} onDown={() => set(mv(value, i, 1))} onDel={() => confirm('¿Eliminar este bloque?') && set(value.filter((_, j) => j !== i))}
    onDup={() => set([...value.slice(0, i + 1), JSON.parse(JSON.stringify(b)), ...value.slice(i + 1)])}>
    {map[b.type] ? <ObjectField s={def(b.type)} value={b} set={v => set(value.map((y, j) => (j === i ? v : y)))} bare /> : <p className="mut">Tipo desconocido: {b.type}</p>}</Row>)}
    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
      {map.chart && <button className="pri" onClick={() => addT('chart')}>📊 Agregar gráfico</button>}
      {map.media && <button className="pri" onClick={() => addT('media')}>🎬 Agregar imagen / video / audio</button>}</div>
    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><select value={pick} onChange={e => setPick(e.target.value)}>{Object.keys(map).map(t => <option key={t} value={t}>{BLOCK[t] || t}</option>)}</select>
      <button onClick={() => addT(pick)}>+ Agregar otro bloque</button></div></div>
}

export function SectionForm({ section, set }: { section: any; set: (v: any) => void }) {
  return <ObjectField s={Defs.current.Section} value={section} set={set} bare />
}
export function MetaForm({ meta, set }: { meta: any; set: (v: any) => void }) {
  return <ObjectField s={Defs.current.Meta} value={meta} set={set} bare />
}

export function BlockForm({ block, set }: { block: any; set: (v: any) => void }) {
  const def = Object.values(Defs.current).find((x: any) => x?.properties?.type?.const === block.type) as S | undefined
  return def ? <ObjectField s={def} value={block} set={set} bare /> : <p className="mut">Tipo desconocido: {block.type}</p>
}
export function blockTypes(): { type: string; def: S }[] {
  return Object.values(Defs.current).filter((x: any) => x?.properties?.type?.const && x.properties.type.const !== 'media_dummy').map((x: any) => ({ type: x.properties.type.const, def: x }))
}
