import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import MiniSlide from './MiniSlide'
import { api, type Json } from './api'
import { Defs, blank } from './SchemaForm'
import { strip } from './Templates'
import { DISENOS_TH, PIEZAS, zonaEj, type Pieza } from './piezasTH'
export { DISENOS_TH } from './piezasTH'

/** Panel propio de «Presentación TH»: crear la presentación, elegir su estilo y agregar solo las diapositivas de este tema. */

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

/** Primera casilla de diapositivas con tema Tricolor del informe (y la sección que la contiene). */
function hallar(d: Json): { sid: string; si: number } | null {
  const rec = (bl: Json[] | undefined): boolean => (bl || []).some((b: Json) => (b.type === 'slides' && b.tema === 'tricolor') || rec(b.blocks))
  for (let i = 0; i < (d.sections || []).length; i++) {
    const s = d.sections[i]
    if (rec(s.blocks) || (s.tabs || []).some((t: Json) => rec(t.blocks))) return { sid: s.id, si: i }
  }
  return null
}

/** Todos los bloques de diapositivas del informe (presentaciones y piezas sueltas), en cualquier sección. */
function todosSl(d: Json, fn?: (b: Json) => void): Json[] {
  const out: Json[] = []
  const rec = (bl: Json[] | undefined) => (bl || []).forEach((b: Json) => { if (b.type === 'slides') { out.push(b); fn?.(b) } else rec(b.blocks) })
  ;(d.sections || []).forEach((sc: Json) => { rec(sc.blocks); (sc.tabs || []).forEach((t: Json) => rec(t.blocks)) })
  return out
}
const hash = (t: string) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) }

function tocar(d: Json, fn: (b: Json) => void): Json {
  const nd: Json = JSON.parse(JSON.stringify(d)); let hecho = false
  const rec = (bl: Json[] | undefined) => (bl || []).forEach((b: Json) => { if (!hecho && b.type === 'slides' && b.tema === 'tricolor') { fn(b); hecho = true } else rec(b.blocks) })
  nd.sections.forEach((s: Json) => { rec(s.blocks); (s.tabs || []).forEach((t: Json) => rec(t.blocks)) })
  return nd
}

export default function PresentacionTH({ d, setD, newSection, flash, goPreview }: {
  d: Json; setD: (d: Json) => void; newSection: (sec: Json, name: string) => void; flash: (m: string) => void; goPreview: (sid: string) => void
}) {
  const [plantilla, setPlantilla] = useState<Json | null>(null); const [q, setQ] = useState('')
  useEffect(() => { api.templates().then(ts => setPlantilla(ts.find(t => t.id === 'b:presentacion-th') || null)).catch(() => { }) }, [])
  const h = hallar(d)
  const ref: { b: Json | null } = { b: null }
  if (h) tocar(d, b => { ref.b = b })
  const bloque = ref.b
  const estilo = (bloque?.estilo as string) || 'papel'
  const nSl = (bloque?.slides || []).length
  const crear = () => { if (!plantilla) { flash('La plantilla aún no carga; intenta de nuevo'); return } newSection(strip(JSON.parse(JSON.stringify(plantilla.section))), 'Presentación TH') }
  const nTodos = todosSl(d).length
  const nOtros = todosSl(d).filter(b => b.tema !== 'tricolor').length
  const ponerTodo = (e: string, tema = true) => {
    const nd: Json = JSON.parse(JSON.stringify(d)); const n = todosSl(nd, b => { if (tema) b.tema = 'tricolor'; b.estilo = e }).length
    setD(nd); flash('Estilo «' + (ESTILOS_TH.find(x => x[0] === e)?.[1] || e) + '» aplicado a ' + n + (n === 1 ? ' bloque' : ' bloques') + ' de diapositivas · Ctrl+Z para deshacer')
  }
  const piezaDe = (p: Pieza): Json => ({ ...JSON.parse(JSON.stringify(p.s)), type: p.type, nombre: p.n.replace(/^Gráfico · /, 'Gráfico ') })
  const disenoDe = (k: string): Json => { const x = DISENOS_TH.find(v => v.k === k)!; return { type: 'diseno', title: 'Título del *diseño*', disposicion: k, nombre: 'Diseño · ' + x.n, zonas: Array.from({ length: x.z }, (_, i) => zonaEj(i)) } }
  /** Diapositiva que se está viendo en la vista previa (para poner la nueva justo después). */
  const actual = (): number => {
    try {
      for (const f of Array.from(document.querySelectorAll('.prev iframe')) as HTMLIFrameElement[]) {
        if (f.style.visibility === 'hidden') continue
        const w = Array.from(f.contentDocument?.querySelectorAll('iframe') || []).map(i => (i.contentWindow as Window & { __sl?: { get: () => number } }).__sl).find(Boolean)
        if (w) return w.get()
      }
    } catch { /* sin acceso: va al final */ }
    return -1
  }
  const meter = (base: Json, quien: string, pos?: number) => {
    const sl = Defs.current[base.type === 'diseno' ? 'SlDiseno' : (PIEZAS.flatMap(g => g[1]).find(p => p.type === base.type)?.def || '')]
    if (!sl) { flash('El esquema aún no carga; intenta de nuevo'); return }
    const nueva = { ...blank(sl), ...base }
    let donde = 0
    setD(tocar(d, b => { const l = b.slides || []; donde = pos == null || pos < 0 || pos >= l.length ? l.length : pos + 1; b.slides = [...l.slice(0, donde), nueva, ...l.slice(donde)] }))
    flash('«' + quien + '» agregada ' + (donde >= nSl ? 'al final' : 'después de la diapositiva ' + donde) + ' · Ctrl+Z para deshacer')
    if (h) setTimeout(() => goPreview(h.sid), 300)
  }
  const agregar = (p: Pieza) => meter(piezaDe(p), p.n, actual())
  const agregarDiseno = (k: string) => meter(disenoDe(k), 'Diseño · ' + DISENOS_TH.find(v => v.k === k)!.n, actual())
  // arrastrar al lienzo: mientras se arrastra, la vista previa se cubre con una zona de suelta
  const [arr, setArr] = useState<string | null>(null)
  const [sobre, setSobre] = useState(false)
  const arrastra = (id: string, nombre: string) => ({ draggable: true as const, onDragStart: (e: React.DragEvent) => { e.dataTransfer.setData('application/x-rs-th', id); e.dataTransfer.setData('text/plain', nombre); e.dataTransfer.effectAllowed = 'copy'; setTimeout(() => setArr(nombre), 0) }, onDragEnd: () => { setArr(null); setSobre(false) } })
  const soltar = (e: React.DragEvent) => {
    e.preventDefault(); const id = e.dataTransfer.getData('application/x-rs-th'); setArr(null); setSobre(false)
    if (id.startsWith('d:')) agregarDiseno(id.slice(2))
    else { const p = PIEZAS.flatMap(g => g[1]).find(x => x.n === id.slice(2)); if (p) agregar(p) }
  }
  const [dsl, setDsl] = useState<number | null>(null)
  const mover = (de: number, a: number) => { if (de === a) return; setD(tocar(d, b => { const l = [...(b.slides || [])]; const [x] = l.splice(de, 1); l.splice(a, 0, x); b.slides = l })); flash('Diapositiva ' + (de + 1) + ' movida a la posición ' + (a + 1)) }
  const duplicar = (i: number) => { setD(tocar(d, b => { const l = [...(b.slides || [])]; const c = JSON.parse(JSON.stringify(l[i])); c.nombre = (c.nombre || 'Diapositiva') + ' (copia)'; l.splice(i + 1, 0, c); b.slides = l })); flash('Diapositiva ' + (i + 1) + ' duplicada') }
  const quitar = (i: number) => { if (nSl <= 1 || !confirm('¿Quitar la diapositiva ' + (i + 1) + '?')) return; setD(tocar(d, b => { b.slides = (b.slides || []).filter((_: Json, k: number) => k !== i) })); flash('Diapositiva quitada · Ctrl+Z para deshacer') }
  const ir = (i: number) => { try { for (const f of Array.from(document.querySelectorAll('.prev iframe')) as HTMLIFrameElement[]) { if (f.style.visibility === 'hidden') continue; for (const g of Array.from(f.contentDocument?.querySelectorAll('iframe') || [])) (g.contentWindow as Window & { __sl?: { go: (n: number) => void } }).__sl?.go(i) } } catch { /* sin acceso */ } }
  const lienzo = typeof document !== 'undefined' ? document.querySelector('.prev') : null
  const f = q.trim().toLowerCase()
  return <div className="thp">
    {nTodos > 0 && <div className="thp-todo">
      <b>Estilo de todo el informe</b>
      <small>{nTodos} {nTodos === 1 ? 'bloque' : 'bloques'} de diapositivas{nOtros ? ' · ' + nOtros + ' sin tema Tricolor' : ' · todos con tema Tricolor'}</small>
      <div className="thp-est">{ESTILOS_TH.map(([k, n, c]) => <button key={k} className={'thp-e' + (h && estilo === k && !nOtros ? ' on' : '')} onClick={() => ponerTodo(k)} title={n + ' · se aplica a todo el informe'}>
        <span style={{ background: c[0], color: c[1] }}><i style={{ background: c[2] }} />Aa</span><small>{n}</small></button>)}</div>
      {nOtros > 0 && <button className="pri" onClick={() => ponerTodo(estilo)}>Aplicar Tricolor a los {nOtros} que faltan</button>}
    </div>}
    {!h ? <div className="thp-vacio">
      <p>Aquí vive todo lo de la presentación del seguimiento interno: crearla, elegir su estilo y agregar solo las diapositivas de este tema.</p>
      <button className="pri" onClick={crear} disabled={!plantilla}>Crear presentación TH</button>
      <p className="mut">Se agrega como una sección más de este informe, con 27 diapositivas. Si prefieres una página normal con botones y casillas, usa «＋ Informe Tricolor» en la barra lateral de la izquierda.</p>
    </div> : <>
      <div className="thp-top"><b>{nSl} diapositivas</b><button onClick={() => goPreview(h.sid)}>Ir a la presentación</button></div>
      <h4 className="gh">Diapositivas ({nSl})</h4>
      <p className="mut">Arrastra para reordenar. Clic para verla en la vista previa.</p>
      <div className="thp-sl">{((bloque?.slides || []) as Json[]).map((sl, i) => <div key={i} className={'thp-r' + (dsl === i ? ' sob' : '')} draggable
        onDragStart={e => { e.dataTransfer.setData('application/x-rs-sl', String(i)); e.dataTransfer.effectAllowed = 'move' }}
        onDragOver={e => { if (e.dataTransfer.types.includes('application/x-rs-sl')) { e.preventDefault(); setDsl(i) } }} onDragLeave={() => setDsl(null)}
        onDrop={e => { e.preventDefault(); setDsl(null); const de = parseInt(e.dataTransfer.getData('application/x-rs-sl')); if (!isNaN(de)) mover(de, i) }} onDragEnd={() => setDsl(null)}>
        <button className="thp-rb" onClick={() => ir(i)} title="Ver en la vista previa"><MiniSlide id={'l:' + hash(JSON.stringify(sl))} estilo={estilo} slide={sl} w={96} /><span><em>{i + 1}</em>{sl.nombre || sl.title || sl.type}</span></button>
        <button title="Duplicar" onClick={() => duplicar(i)}>⧉</button><button title="Quitar" onClick={() => quitar(i)}>✕</button></div>)}</div>
      <h4 className="gh">Diseños (15 disposiciones)</h4>
      <p className="mut">Haz clic o arrastra al lienzo. Luego cambia el contenido de cada zona, o la disposición, en Propiedades.</p>
      <div className="thp-dg">{DISENOS_TH.map(x => <button key={x.k} className="thp-d" onClick={() => agregarDiseno(x.k)} title={x.d + ' · clic o arrastra al lienzo'} {...arrastra('d:' + x.k, x.n)}>
        <MiniSlide id={'d:' + x.k} estilo={estilo} slide={disenoDe(x.k)} w={124} /><small>{x.n}</small></button>)}</div>
      <h4 className="gh">Agregar diapositiva</h4>
      <input className="els-q" type="search" placeholder="Buscar: tabla, semáforo, radar…" value={q} onChange={e => setQ(e.target.value)} />
      {PIEZAS.map(([g, ps]) => { const r = ps.filter(p => !f || (p.n + ' ' + p.d).toLowerCase().includes(f)); return r.length ? <div key={g} className="gg"><h4>{g}</h4>
        <div className="thp-l">{r.map(p => <button key={p.n} className="thp-p" onClick={() => agregar(p)} title="Clic o arrastra al lienzo" {...arrastra('p:' + p.n, p.n)}><MiniSlide id={'p:' + p.n} estilo={estilo} slide={piezaDe(p)} w={252} /><b>{p.n}</b><small>{p.d}</small></button>)}</div></div> : null })}
    </>}
    {arr && lienzo && createPortal(<div className={'thp-drop' + (sobre ? ' on' : '')} onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setSobre(true) }} onDragLeave={() => setSobre(false)} onDrop={soltar}><b>Suelta aquí para agregar «{arr}»</b><small>Queda después de la diapositiva que estás viendo</small></div>, lienzo)}
  </div>
}
