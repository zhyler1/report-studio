import { useState } from 'react'
import { api, type Json } from './api'
import ElementGallery from './ElementGallery'

/** Panel «Tricolor»: las casillas del tema (cifras que cuentan, gráficos, semáforo, tablero, diseños…) para la página, y el estilo de todo el informe. */
export const ESTILOS_TH: [string, string, string[]][] = [
  ['papel', 'Papel', ['#F6F7F9', '#0C1633', '#FCD116']],
  ['noche', 'Noche', ['#0C1633', '#FFFFFF', '#FCD116']],
  ['amarillo', 'Amarillo', ['#FCD116', '#0C1633', '#003893']],
  ['azul', 'Azul', ['#003893', '#FFFFFF', '#FCD116']],
  ['suave', 'Suave', ['#EAF2FC', '#12306B', '#2563C9']],
  ['moderno', 'Moderno', ['#FFFFFF', '#0C1633', '#003893']],
  ['editorial', 'Editorial', ['#F1F2F4', '#0C1633', '#0B2F73']],
  ['afiche', 'Afiche', ['#FFF8D6', '#0C1633', '#CE1126']],
]

/** Todos los bloques de diapositivas del informe (las piezas Tricolor son uno de estos), en cualquier sección. */
function todosSl(d: Json, fn?: (b: Json) => void): Json[] {
  const out: Json[] = []
  const rec = (bl: Json[] | undefined) => (bl || []).forEach((b: Json) => { if (b.type === 'slides') { out.push(b); fn?.(b) } else rec(b.blocks) })
  ;(d.sections || []).forEach((sc: Json) => { rec(sc.blocks); (sc.tabs || []).forEach((t: Json) => rec(t.blocks)) })
  return out
}

const PFX = 'iaprop-'
/** Destinos posibles: cada sección sin pestañas, o cada pestaña de las que sí las tienen. */
function destinos(d: Json): { v: string; n: string }[] {
  const out: { v: string; n: string }[] = []
  ;(d.sections || []).forEach((sc: Json, i: number) => {
    const nm = sc.label || sc.title || 'Sección ' + (i + 1)
    if (sc.tabs?.length) sc.tabs.forEach((t: Json, j: number) => out.push({ v: i + ':' + j, n: nm + ' › ' + (t.label || t.title || 'Pestaña ' + (j + 1)) }))
    else out.push({ v: i + ':-1', n: nm })
  })
  return out
}
const listaDe = (d: Json, v: string): Json[] | null => { const [i, j] = v.split(':').map(Number); const sc = d.sections?.[i]; if (!sc) return null; return j >= 0 ? sc.tabs?.[j]?.blocks ?? null : sc.blocks ?? null }

/** Texto plano → la IA propone varias organizaciones → un desplegable cambia entre ellas dentro de la sección elegida. */
// Texto plano de lo que ya hay en una sección (títulos, textos, cifras con su etiqueta, ítems), para pedirle a la IA otra organización
const CLAVES_TXT = new Set(['title', 'subtitle', 'text', 'label', 'name', 'desc', 'detail', 'note', 'logro', 'situacion', 'status', 'owner', 'date', 'tag', 'kicker', 'caption', 'heading', 'body', 'texto', 'titulo'])
function textoDe(bl: Json[]): string {
  const out: string[] = []
  const walk = (x: any, k = ''): void => {
    if (x == null) return
    if (typeof x === 'string') { const t = (x as string).trim(); if (t && !/^(Escribe aquí|El mensaje que quieres)/.test(t) && CLAVES_TXT.has(k) && !t.startsWith('data:') && !/^https?:/.test(t) && t.length < 600) out.push(t); return }
    if (Array.isArray(x)) { x.forEach(v => (typeof v === 'string' && k === 'items') ? out.push('- ' + v) : walk(v, k)); return }
    if (typeof x === 'object') {
      if (typeof x.value === 'number' && x.label) { out.push(`${x.label}: ${x.prefix || ''}${x.value}${x.suffix || ''}`); return }
      if (typeof x.provistos === 'number') { out.push(`${x.label}: ${x.provistos} provistos, ${x.vacantes} vacantes`); return }
      for (const kk of Object.keys(x)) walk(x[kk], kk)
    }
  }
  bl.forEach(b => { if (b.hidden) return; if (b.title) out.push('## ' + b.title); walk(Object.fromEntries(Object.entries(b).filter(([k]) => k !== 'title'))) })
  return out.join('\n')
}

/** Pasa los bloques sueltos de una sección a pestañas, una por tema. Devuelve cuántas quedaron (0 = no hizo nada). */
function aPestanas(sc: Json): number {
  if (sc.tabs?.length || !(sc.blocks || []).length) return 0
  const gs = agruparPorTema(sc.blocks); const usados = new Set<string>()
  sc.tabs = gs.map((g, k) => { let id = g.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tema'; if (usados.has(id)) id += '-' + (k + 1); usados.add(id); return { id, label: g.label, blocks: g.blocks } })
  sc.blocks = []; return gs.length
}
const tituloDe = (b: Json): string => String(b.title || b.slides?.[0]?.title || b.slides?.[0]?.nombre || '').replace(/[*_`#]/g, '').replace(/\s+/g, ' ').trim()
function agruparPorTema(bl: Json[]): { label: string; blocks: Json[] }[] {
  const gs: { label: string; blocks: Json[] }[] = []
  bl.forEach(b => {
    const t = tituloDe(b)
    if (t || !gs.length) gs.push({ label: (t || 'General').slice(0, 30), blocks: [b] }); else gs[gs.length - 1].blocks.push(b)
  })
  return gs
}
const PLANTILLA_VACIA = /Escribe aquí|\[Indicador \d|El mensaje que quieres/

function Propuestas({ d, setD, flash }: { d: Json; setD: (d: Json) => void; flash: (m: string) => void }) {
  const dest = destinos(d)
  const [txt, setTxt] = useState(''); const [n, setN] = useState(3); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const [run, setRun] = useState(''); const [conTabs, setConTabs] = useState(true); const [dv, setDv] = useState(dest[0]?.v || ''); const [props, setProps] = useState<{ nombre: string; bloques: Json[] }[]>([]); const [sel, setSel] = useState(-1)
  const destV = dest.some(x => x.v === dv) ? dv : dest[0]?.v || ''
  const poner = (i: number, lista = props, v = destV, viejo = run, nuevo = run) => {   // solo se quitan las casillas de ESTA tanda de propuestas: lo demás de la sección no se toca
    const nd: Json = JSON.parse(JSON.stringify(d)); const bl = listaDe(nd, v); if (!bl) { flash('Esa sección ya no existe'); return }
    for (let k = bl.length - 1; k >= 0; k--) if (viejo && String(bl[k].id || '').startsWith(PFX + viejo + '-')) bl.splice(k, 1)
    if (i >= 0 && lista[i]) {   // el resumen va ARRIBA de la sección; el detalle que ya había queda debajo. Los bloques de plantilla vacíos («Escribe aquí») se ocultan, no se borran
      bl.forEach((b: Json) => { if (!String(b.id || '').startsWith(PFX) && PLANTILLA_VACIA.test(JSON.stringify(b))) b.hidden = true })
      bl.unshift(...lista[i].bloques.map((b: Json, k: number) => ({ ...JSON.parse(JSON.stringify(b)), id: PFX + nuevo + '-' + k })))
    }
    setD(nd); setSel(i)
  }
  const generar = async (texto = txt) => {
    setBusy(true); setErr('')
    try {
      const r = await api.aiProponer(texto, dest.find(x => x.v === destV)?.n.split(' › ').pop() || '', n)
      if (!r.propuestas.length) { setErr(r.issues.join(' ') || 'La IA no propuso nada.'); return }
      const nr = Date.now().toString(36); poner(0, r.propuestas, destV, run, nr); setRun(nr); setProps(r.propuestas); flash(r.propuestas.length + ' propuestas listas · cámbialas con el desplegable')
      if (r.issues.length) setErr(r.issues.join(' '))
    } catch (e: any) { setErr(String(e?.message || e).slice(0, 220)) } finally { setBusy(false) }
  }
  const hay = props.length > 0
  return <div className="thp-todo">
    <b>Organizar texto con IA</b>
    <small>Pega la información en texto plano. La IA la acomoda en piezas Tricolor y te da varias formas de organizarla para que compares.</small>
    <textarea value={txt} onChange={e => setTxt(e.target.value)} rows={5} placeholder="Pega aquí lo que quieras mostrar: cifras, logros, riesgos, compromisos…" style={{ width: '100%', marginTop: 6 }} />
    <label style={{ marginTop: 6 }}>Dónde se pone</label>
    <select value={destV} onChange={e => setDv(e.target.value)} disabled={hay} style={{ width: '100%' }}>{dest.map(x => <option key={x.v} value={x.v}>{x.n}</option>)}</select>
    <button className="primary" style={{ marginTop: 6, width: '100%' }} disabled={busy || hay || !destV} title="La IA lee todo lo que ya hay en esa sección y arma un resumen arriba, sin borrar nada" onClick={() => { const t = textoDe(listaDe(d, destV) || []); if (!t.trim()) { flash('Esa sección no tiene texto para usar'); return } setTxt(t.slice(0, 12000)); generar(t.slice(0, 12000)) }}>{busy ? 'Organizando…' : 'Proponer resumen con lo que ya hay en la sección'}</button>
    <button style={{ marginTop: 6, width: '100%' }} disabled={hay || !destV} title="Copia en el cuadro el texto de lo que ya tiene esa sección, sin borrar nada" onClick={() => { const t = textoDe(listaDe(d, destV) || []); if (!t.trim()) { flash('Esa sección no tiene texto para usar'); return } setTxt(t.slice(0, 12000)) }}>Usar el contenido de esta sección</button>
    <div style={{ display: 'flex', gap: 6, marginTop: 6, alignItems: 'center' }}>
      <select value={n} style={{ width: '100%' }} onChange={e => setN(+e.target.value)} disabled={busy}>{[2, 3, 4].map(k => <option key={k} value={k}>{k} propuestas</option>)}</select>
    </div>
    <button className="primary" style={{ marginTop: 6, width: '100%' }} disabled={busy || !txt.trim() || !destV} onClick={() => generar()}>{busy ? 'Organizando…' : hay ? 'Generar otras propuestas' : 'Proponer organización'}</button>
    {err && <small style={{ color: '#b3261e' }}>{err}</small>}
    {hay && <div style={{ marginTop: 8 }}>
      <label style={{ fontWeight: 600 }}>Propuesta en la página</label>
      <select value={sel} onChange={e => poner(+e.target.value)} style={{ width: '100%' }}>
        {props.map((p, i) => <option key={i} value={i}>{i + 1}. {p.nombre} ({p.bloques.length} {p.bloques.length === 1 ? 'pieza' : 'piezas'})</option>)}
        <option value={-1}>— Quitar la propuesta —</option>
      </select>
      <small>Al cambiar, se reemplaza la propuesta anterior en «{dest.find(x => x.v === destV)?.n}». Lo que ya tenías en esa sección no se toca. Ctrl+Z deshace. Cuando elijas una, ya es tuya: edítala como cualquier casilla.</small>
      <button style={{ marginTop: 4 }} onClick={() => {
        const nd: Json = JSON.parse(JSON.stringify(d)); const bl = listaDe(nd, destV)   // las casillas elegidas pasan a ser normales (ya no las reemplaza ninguna propuesta)
        bl?.forEach((b: Json, k: number) => { if (String(b.id || '').startsWith(PFX + run + '-')) b.id = 'ia-' + run + '-' + k })
        const [si, tj] = destV.split(':').map(Number); const nt = conTabs && tj < 0 ? aPestanas(nd.sections[si]) : 0
        setD(nd); setProps([]); setSel(-1); setRun(''); flash(nt ? 'Quedó la propuesta y la sección se separó en ' + nt + ' pestañas, una por tema' : 'Quedó la propuesta elegida como casillas normales') }}>Quedarme con esta y cerrar</button>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}><input type="checkbox" checked={conTabs} onChange={e => setConTabs(e.target.checked)} />Al quedarme, poner cada tema en su propia pestaña</label>
    </div>}
  </div>
}

/** Arma TODO el informe de una vez: por cada sección, la IA propone un resumen con lo que ya tiene y la sección se separa en pestañas por tema. Un solo Ctrl+Z lo deshace. */
function TodoElInforme({ d, setD, flash }: { d: Json; setD: (d: Json) => void; flash: (m: string) => void }) {
  const [busy, setBusy] = useState(false); const [prog, setProg] = useState(''); const [err, setErr] = useState(''); const [conTabs, setConTabs] = useState(true)
  const ir = async () => {
    setBusy(true); setErr('')
    try {
      const nd: Json = JSON.parse(JSON.stringify(d)); let ok = 0; const fallas: string[] = []; const run = Date.now().toString(36)
      for (let i = 0; i < nd.sections.length; i++) {
        const sc = nd.sections[i]; const nom = sc.label || sc.title || 'Sección ' + (i + 1)
        const bl: Json[] = sc.tabs?.length ? (sc.tabs[0].blocks ||= []) : (sc.blocks ||= [])
        const todos: Json[] = sc.tabs?.length ? sc.tabs.flatMap((t: Json) => t.blocks || []) : bl
        const t = textoDe(todos); if (!t.trim()) continue
        setProg('Sección ' + (i + 1) + ' de ' + nd.sections.length + ': ' + nom + '…')
        try {
          const r = await api.aiProponer(t.slice(0, 12000), nom, 2)
          if (!r.propuestas.length) { fallas.push(nom); continue }
          bl.forEach((b: Json) => { if (PLANTILLA_VACIA.test(JSON.stringify(b))) b.hidden = true })
          bl.unshift(...r.propuestas[0].bloques.map((b: Json, k: number) => ({ ...JSON.parse(JSON.stringify(b)), id: 'ia-' + run + '-' + i + '-' + k })))
          if (conTabs) aPestanas(sc)
          ok++
        } catch (e: any) { fallas.push(nom); if (!ok && fallas.length === 1) throw e }
      }
      if (ok) { setD(nd); flash('Listo: ' + ok + ' secciones armadas' + (fallas.length ? ' · fallaron: ' + fallas.join(', ') : '') + ' · Ctrl+Z deshace todo') }
      else setErr('No se pudo armar ninguna sección. ' + (fallas.length ? 'Fallaron: ' + fallas.join(', ') : ''))
    } catch (e: any) { setErr(String(e?.message || e).slice(0, 220)) } finally { setBusy(false); setProg('') }
  }
  return <div className="thp-todo">
    <b>Armar todo el informe con IA</b>
    <small>La IA lee lo que ya cargaste en cada sección y arma un resumen arriba de cada una, y puede dejar cada tema en su propia pestaña. El Inicio no se toca y no se borra nada. Si tienes el informe grande, tarda unos minutos.</small>
    <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6 }}><input type="checkbox" checked={conTabs} onChange={e => setConTabs(e.target.checked)} disabled={busy} />Poner cada tema en su propia pestaña</label>
    <button className="primary" style={{ marginTop: 6, width: '100%' }} disabled={busy} onClick={ir}>{busy ? (prog || 'Armando…') : 'Armar todas las secciones'}</button>
    {err && <small style={{ color: '#b3261e' }}>{err}</small>}
  </div>
}

/** Una pestaña (botón) por tema: cada tema queda en su propia lámina y se hace menos scroll. Los bloques sueltos de la sección pasan a pestañas; el Inicio no se toca. */
function Pestanas({ d, setD, flash }: { d: Json; setD: (d: Json) => void; flash: (m: string) => void }) {
  const secs: { i: number; n: string; con: boolean }[] = (d.sections || []).map((sc: Json, i: number) => ({ i, n: sc.label || sc.title || 'Sección ' + (i + 1), con: !!sc.tabs?.length }))
  const [si, setSi] = useState(secs[0]?.i ?? 0)
  const cur = secs.find(x => x.i === si) || secs[0]
  if (!cur) return null
  const dividir = () => {
    const nd: Json = JSON.parse(JSON.stringify(d)); const k = aPestanas(nd.sections[cur.i])
    if (!k) { flash('Esa sección no tiene casillas para separar'); return }
    setD(nd); flash(k + ' pestañas creadas en «' + cur.n + '» · cámbiales el nombre en Estructura · Ctrl+Z deshace')
  }
  const juntar = () => {
    const nd: Json = JSON.parse(JSON.stringify(d)); const sc = nd.sections[cur.i]
    sc.blocks = (sc.tabs || []).flatMap((t: Json) => t.blocks || []); sc.tabs = []; setD(nd); flash('Pestañas unidas en una sola página · Ctrl+Z deshace')
  }
  return <div className="thp-todo">
    <b>Una pestaña por tema</b>
    <small>Cada tema queda en su propio botón y su propia lámina, para hacer menos scroll. Sirve con lo que ya cargaste o con las propuestas de la IA.</small>
    <select value={cur.i} onChange={e => setSi(+e.target.value)} style={{ width: '100%', marginTop: 6 }}>{secs.map(x => <option key={x.i} value={x.i}>{x.n}{x.con ? ' (ya tiene pestañas)' : ''}</option>)}</select>
    {cur.con
      ? <button style={{ marginTop: 6, width: '100%' }} onClick={juntar}>Unir las pestañas en una sola página</button>
      : <button className="primary" style={{ marginTop: 6, width: '100%' }} onClick={dividir}>Separar en una pestaña por tema</button>}
    <small>Una casilla con título abre un tema nuevo; las que no tienen título se quedan con la anterior.</small>
  </div>
}

export default function PanelTricolor({ d, setD, flash, onPick }: { d: Json; setD: (d: Json) => void; flash: (m: string) => void; onPick: (id: string) => void }) {
  const [q, setQ] = useState('')
  const todos = todosSl(d); const n = todos.length
  const noTri = todos.filter(b => b.tema !== 'tricolor').length
  const actual = todos[0]?.estilo as string | undefined
  const unico = n > 0 && !noTri && todos.every(b => b.estilo === actual)
  const poner = (e: string) => {
    const nd: Json = JSON.parse(JSON.stringify(d)); const k = todosSl(nd, b => { b.tema = 'tricolor'; b.estilo = e }).length
    setD(nd); flash('Estilo «' + (ESTILOS_TH.find(x => x[0] === e)?.[1] || e) + '» aplicado a ' + k + (k === 1 ? ' casilla' : ' casillas') + ' Tricolor · Ctrl+Z para deshacer')
  }
  return <div className="thp">
    <p className="mut">Casillas del tema Tricolor para tu página. Arrástralas a la página o haz clic: funcionan como las demás casillas (moverlas, duplicarlas, cambiar fondo y texto, ponerlas a media columna).</p>
    <Propuestas d={d} setD={setD} flash={flash} />
    <TodoElInforme d={d} setD={setD} flash={flash} />
    <Pestanas d={d} setD={setD} flash={flash} />
    {n > 0 && <div className="thp-todo">
      <b>Estilo de todas las casillas Tricolor</b>
      <small>{n} {n === 1 ? 'casilla' : 'casillas'} en este informe{noTri ? ' · ' + noTri + ' sin tema Tricolor' : ''}</small>
      <div className="thp-est">{ESTILOS_TH.map(([k, nm, c]) => <button key={k} className={'thp-e' + (unico && actual === k ? ' on' : '')} onClick={() => poner(k)} title={nm + ' · se aplica a todas'}>
        <span style={{ background: c[0], color: c[1] }}><i style={{ background: c[2] }} />Aa</span><small>{nm}</small></button>)}</div>
    </div>}
    <input className="els-q" type="search" placeholder="Buscar: semáforo, dona, tabla, diseño…" value={q} onChange={e => setQ(e.target.value)} />
    <ElementGallery d={d} w={138} q={q} solo="Tricolor" onPick={onPick} />
  </div>
}
