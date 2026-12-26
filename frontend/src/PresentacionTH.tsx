import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { api, type Json } from './api'
import { Defs, blank } from './SchemaForm'
import { strip } from './Templates'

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

const it = (label: string, valor: number, extra: Json = {}) => ({ label, valor, ...extra })
const pt3 = [it('Uno', 60), it('Dos', 30), it('Tres', 10)]


/** Las 15 disposiciones del tema: deben coincidir con DISENOS de backend/app/slides.py (hay una prueba que lo vigila). */
export const DISENOS_TH: { k: string; n: string; d: string; cols: string; rows: string; areas: string[]; z: number }[] = [
  { k: 'dos-columnas', n: 'Dos columnas', d: 'Dos bloques iguales', cols: '1fr 1fr', rows: '1fr', areas: ['z1 z2'], z: 2 },
  { k: 'tres-columnas', n: 'Tres columnas', d: 'Tres bloques iguales', cols: '1fr 1fr 1fr', rows: '1fr', areas: ['z1 z2 z3'], z: 3 },
  { k: 'cuatro-cuadros', n: 'Cuatro cuadros', d: 'Cuadrícula de 2 por 2', cols: '1fr 1fr', rows: '1fr 1fr', areas: ['z1 z2', 'z3 z4'], z: 4 },
  { k: 'destacado-izquierda', n: 'Destacado a la izquierda', d: 'Uno grande y dos pequeños', cols: '1.6fr 1fr', rows: '1fr 1fr', areas: ['z1 z2', 'z1 z3'], z: 3 },
  { k: 'destacado-derecha', n: 'Destacado a la derecha', d: 'Dos pequeños y uno grande', cols: '1fr 1.6fr', rows: '1fr 1fr', areas: ['z2 z1', 'z3 z1'], z: 3 },
  { k: 'barra-lateral', n: 'Barra lateral', d: 'Columna angosta y contenido ancho', cols: '1fr 2.4fr', rows: '1fr', areas: ['z1 z2'], z: 2 },
  { k: 'banda-superior', n: 'Banda superior', d: 'Mensaje ancho arriba, dos abajo', cols: '1fr 1fr', rows: '.8fr 1.2fr', areas: ['z1 z1', 'z2 z3'], z: 3 },
  { k: 'banda-inferior', n: 'Banda inferior', d: 'Dos arriba, franja ancha abajo', cols: '1fr 1fr', rows: '1.2fr .8fr', areas: ['z1 z2', 'z3 z3'], z: 3 },
  { k: 'cabecera-y-tres', n: 'Cabecera y tres', d: 'Mensaje ancho y tres bloques', cols: '1fr 1fr 1fr', rows: '.75fr 1.25fr', areas: ['z1 z1 z1', 'z2 z3 z4'], z: 4 },
  { k: 'seis-mosaico', n: 'Mosaico de seis', d: 'Seis bloques en 3 por 2', cols: '1fr 1fr 1fr', rows: '1fr 1fr', areas: ['z1 z2 z3', 'z4 z5 z6'], z: 6 },
  { k: 'mosaico-asimetrico', n: 'Mosaico asimétrico', d: 'Uno alto y tres de distinto tamaño', cols: '1.3fr 1fr 1fr', rows: '1fr 1fr', areas: ['z1 z2 z3', 'z1 z4 z4'], z: 4 },
  { k: 'centro-y-lados', n: 'Centro y lados', d: 'Grande al centro, uno a cada lado', cols: '1fr 1.7fr 1fr', rows: '1fr', areas: ['z2 z1 z3'], z: 3 },
  { k: 'enfoque-y-franja', n: 'Enfoque y franja', d: 'Un bloque grande y una franja', cols: '1fr', rows: '2fr .8fr', areas: ['z1', 'z2'], z: 2 },
  { k: 'esquinas', n: 'Esquinas', d: 'Damero de anchos y angostos', cols: 'repeat(5,1fr)', rows: '1fr 1fr', areas: ['z1 z1 z1 z2 z2', 'z3 z3 z4 z4 z4'], z: 4 },
  { k: 'escalera', n: 'Escalera', d: 'Tres bloques que bajan en diagonal', cols: 'repeat(5,1fr)', rows: 'repeat(3,1fr)', areas: ['z1 z1 z1 . .', '. z2 z2 z2 .', '. . z3 z3 z3'], z: 3 },
]
const zonaEj = (i: number): Json => {
  const t = i % 6
  if (t === 0) return { tipo: 'cifra', valor: 0, sufijo: ' %', titulo: 'Indicador', texto: 'Qué mide esta cifra.', fondo: 'azul' }
  if (t === 1) return { tipo: 'lista', titulo: 'Puntos clave', items: ['Primer punto', 'Segundo punto', 'Tercer punto'], fondo: 'tarjeta' }
  if (t === 2) return { tipo: 'tarjeta', icon: 'star', titulo: 'Compromiso', texto: 'Responsable y fecha.', fondo: 'amarillo' }
  if (t === 3) return { tipo: 'barras', titulo: 'Por grupo', unidad: ' %', puntos: [it('Uno', 60), it('Dos', 40), it('Tres', 20)], fondo: 'tarjeta' }
  if (t === 4) return { tipo: 'cita', texto: 'Una frase que resume el mensaje.', titulo: 'Quién la dice', fondo: 'tinta' }
  return { tipo: 'pasos', titulo: 'Cómo se hace', items: ['Primero', 'Después', 'Al final'], fondo: 'tarjeta' }
}

type Pieza = { type: string; def: string; n: string; d: string; s: Json }
const PIEZAS: [string, Pieza[]][] = [
  ['Estructura', [
    { type: 'portada', def: 'SlPortada', n: 'Portada', d: 'Franjas de la bandera y título grande', s: { kicker: 'Rótulo', title: 'Título de la\n*presentación*', text: 'Subtítulo', meta: 'Equipo · fecha' } },
    { type: 'cambios', def: 'SlCambios', n: 'Tarjetas con ícono', d: 'De 2 a 8 tarjetas: ideas, cambios, preguntas', s: { title: 'Cuatro *ideas*', items: [1, 2, 3, 4].map(n => ({ n: String(n), icon: 'star', title: 'Idea ' + n, text: 'Describe la idea.' })) } },
    { type: 'canales', def: 'SlCanales', n: 'Mapa de nodos', d: 'Centro y nodos; detalle al tocar', s: { title: 'Un *mapa*', centro: 'Centro', items: ['Uno', 'Dos', 'Tres', 'Cuatro'].map(x => ({ nombre: x, icon: 'star', etiqueta: 'Etiqueta', texto: 'Describe este nodo.' })) } },
    { type: 'necesidades', def: 'SlNecesidades', n: 'Lo que se necesita', d: 'Tarjetas y lista de pendientes', s: { title: 'Lo que *se necesita*', items: ['Personal', 'Presupuesto', 'Normativo'].map(x => ({ icon: 'star', etiqueta: x, title: x, text: 'Describe la necesidad.' })), pendientes: [{ title: 'Pendiente', text: 'Descríbelo.' }] } },
  ]],
  ['Cifras y gráficos', [
    { type: 'cifras', def: 'SlCifras', n: 'Cifras que cuentan', d: 'Números grandes que suben de cero a su valor', s: { title: 'Cifras *clave*', items: ['Uno', 'Dos', 'Tres'].map(x => ({ valor: 0, label: x, icon: 'star' })) } },
    ...(['barras', 'horizontal', 'apilada', 'dona', 'waffle', 'embudo', 'linea', 'cascada', 'radar', 'bullet', 'medidor'] as const).map(t => ({
      type: 'grafico', def: 'SlGrafico', n: 'Gráfico · ' + ({ barras: 'barras', horizontal: 'barras horizontales', apilada: 'barra apilada', dona: 'dona', waffle: 'waffle', embudo: 'embudo', linea: 'línea', cascada: 'cascada', radar: 'radar', bullet: 'bullet (contra meta)', medidor: 'medidor' })[t], d: 'Datos de ejemplo: cámbialos',
      s: { tipo: t, title: 'Gráfico', nota: 'Datos de ejemplo.', unidad: t === 'dona' || t === 'waffle' || t === 'apilada' ? '' : ' %',
        items: t === 'bullet' ? [it('Uno', 80, { meta: 90 }), it('Dos', 95, { meta: 90 }), it('Tres', 30, { meta: 60 })] : t === 'cascada' ? [it('Inicio', 100), it('Suben', 12), it('Bajan', -8)] : t === 'embudo' ? [it('Paso 1', 120), it('Paso 2', 84), it('Paso 3', 51)] : t === 'radar' ? [it('Uno', 80), it('Dos', 65), it('Tres', 50), it('Cuatro', 70)] : pt3 } })),
    { type: 'calor', def: 'SlCalor', n: 'Mapa de calor', d: 'Filas contra columnas, más oscuro = más alto', s: { title: 'Mapa de *calor*', filas: ['Grupo A', 'Grupo B', 'Grupo C'], columnas: ['Oct', 'Nov', 'Dic'], valores: [[3, 5, 2], [1, 2, 4], [0, 1, 1]] } },
  ]],
  ['Seguimiento y riesgos', [
    { type: 'alertas', def: 'SlAlertas', n: 'Alertas y riesgos', d: 'Filtro por nivel y detalle con avance', s: { title: 'Alertas y *riesgos*', items: [{ titulo: 'Alerta uno', nivel: 'alto' }, { titulo: 'Alerta dos', nivel: 'medio' }, { titulo: 'Alerta tres', nivel: 'bajo' }] } },
    { type: 'semaforo', def: 'SlSemaforos', n: 'Semáforo de riesgos', d: 'La luz cambia al tocar la tarjeta', s: { title: 'Riesgo por *grupo*', items: ['Grupo A', 'Grupo B', 'Grupo C'].map(x => ({ titulo: x, nivel: 'medio', situacion: 'Describe la situación.' })) } },
    { type: 'gantt', def: 'SlGantt', n: 'Cronograma (Gantt)', d: 'Barras por actividad con avance y raya de hoy', s: { title: 'Cronograma de *cierre*', periodos: ['Oct', 'Nov', 'Dic', 'Ene'], hoy: 3, items: [{ label: 'Actividad uno', desde: 1, hasta: 3, avance: 60 }, { label: 'Actividad dos', desde: 2, hasta: 4, avance: 30 }] } },
    { type: 'checklist', def: 'SlChecklist', n: 'Lista de verificación', d: 'Casillas con avance en vivo', s: { title: 'Lista de *verificación*', items: ['Primer paso', 'Segundo paso', 'Tercer paso'].map(x => ({ texto: x })) } },
  ]],
  ['Compromisos y datos', [
    { type: 'cronologia', def: 'SlCronologia', n: 'Compromisos (línea y tarjetas)', d: 'Cuatro fechas y los requerimientos', s: { title: 'Compromisos y *decisiones*' } },
    { type: 'hitos', def: 'SlHitos', n: 'Línea de tiempo con filtro', d: 'Hitos con fecha; botones por grupo', s: { title: 'Línea de *tiempo*', items: [{ fecha: '12 dic', titulo: 'Hito uno', grupo: 'Grupo A' }, { fecha: '24 dic', titulo: 'Hito dos', grupo: 'Grupo B' }] } },
    { type: 'tabla', def: 'SlTabla', n: 'Tabla con orden y buscador', d: 'Toca el encabezado para ordenar', s: { title: 'Una *tabla*', columnas: ['Nombre', 'Valor', 'Riesgo'], filas: [['Uno', '10', 'Alto'], ['Dos', '25', 'Bajo']] } },
    { type: 'tablero', def: 'SlTablero', n: 'Tablero de actividades', d: 'Columnas por estado; las tarjetas avanzan', s: { title: 'Tablero de *actividades*', columnas: [{ titulo: 'Por hacer', color: 'red', tarjetas: [{ titulo: 'Tarea uno' }] }, { titulo: 'En curso', color: 'yellow', tarjetas: [{ titulo: 'Tarea dos' }] }, { titulo: 'Hecho', color: 'blue', tarjetas: [] }] } },
    { type: 'pestanas', def: 'SlPestanas', n: 'Pestañas con ícono', d: 'Lista a la izquierda y detalle a la derecha', s: { title: 'Varios *frentes*', items: ['Uno', 'Dos', 'Tres'].map(x => ({ titulo: x, icon: 'star', texto: 'Describe este frente.' })) } },
    { type: 'antesdespues', def: 'SlAntesDespues', n: 'Antes y después', d: 'Comparación con selector y diferencia', s: { title: 'Antes y *después*', items: [{ titulo: 'Tema uno', antes: 'Cómo era.', despues: 'Cómo es ahora.' }] } },
  ]],
]


/** Miniatura real de una diapositiva: la dibuja el mismo motor de la presentación. Se pide solo al entrar en pantalla y se guarda. */
const cacheT = new Map<string, Promise<string>>()
let vivos = 0
const fila: (() => void)[] = []
const turnoT = (f: () => Promise<string>): Promise<string> => new Promise((ok, no) => {
  const run = () => { vivos++; f().then(ok, no).finally(() => { vivos--; fila.shift()?.() }) }
  vivos < 2 ? run() : fila.push(run)
})
/** Las cifras de ejemplo valen 0 (para que el usuario ponga las suyas); en la miniatura se ven con valores para que se entienda el gráfico. */
const conVista = (x: Json): Json => {
  let n = 0
  const rec = (v: Json): Json => Array.isArray(v) ? v.map(rec) : v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, (k === 'valor' || k === 'valor_despues') && w === 0 ? [64, 38, 82, 51, 27, 90][n++ % 6] : k === 'valor_antes' && w === 0 ? 40 : rec(w as Json)])) : v
  return rec(x)
}
function MiniSlide({ id, estilo, slide, w = 124 }: { id: string; estilo: string; slide: Json; w?: number }) {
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

/** Primera casilla de diapositivas con tema Tricolor del informe (y la sección que la contiene). */
function hallar(d: Json): { sid: string; si: number } | null {
  const rec = (bl: Json[] | undefined): boolean => (bl || []).some((b: Json) => (b.type === 'slides' && b.tema === 'tricolor') || rec(b.blocks))
  for (let i = 0; i < (d.sections || []).length; i++) {
    const s = d.sections[i]
    if (rec(s.blocks) || (s.tabs || []).some((t: Json) => rec(t.blocks))) return { sid: s.id, si: i }
  }
  return null
}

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
  const poner = (e: string) => { setD(tocar(d, b => { b.estilo = e })); flash('Estilo «' + (ESTILOS_TH.find(x => x[0] === e)?.[1] || e) + '» aplicado · Ctrl+Z para deshacer') }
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
  const lienzo = typeof document !== 'undefined' ? document.querySelector('.prev') : null
  const f = q.trim().toLowerCase()
  return <div className="thp">
    {!h ? <div className="thp-vacio">
      <p>Aquí vive todo lo de la presentación del seguimiento interno: crearla, elegir su estilo y agregar solo las diapositivas de este tema.</p>
      <button className="pri" onClick={crear} disabled={!plantilla}>Crear presentación TH</button>
      <p className="mut">Se agrega como una sección más de este informe, con 27 diapositivas. Para tenerla sola, en un informe aparte, usa «＋ Presentación TH» en la barra lateral de la izquierda.</p>
    </div> : <>
      <div className="thp-top"><b>{nSl} diapositivas</b><button onClick={() => goPreview(h.sid)}>Ir a la presentación</button></div>
      <h4 className="gh">Estilo</h4>
      <div className="thp-est">{ESTILOS_TH.map(([k, n, c]) => <button key={k} className={'thp-e' + (estilo === k ? ' on' : '')} onClick={() => poner(k)} title={n} aria-pressed={estilo === k}>
        <span style={{ background: c[0], color: c[1] }}><i style={{ background: c[2] }} />Aa</span><small>{n}</small></button>)}</div>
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
