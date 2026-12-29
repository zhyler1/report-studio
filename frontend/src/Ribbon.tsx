import { LookPicker } from './Looks'
import { useState, useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import ChartGallery from './ChartGallery'
import { getAt, setAt, VIZ, canSplit, parentBlock, topOf, TXT, COLORS, RESALTES, FUENTES_TX } from './editLayer'
import { api, type Json } from './api'
import IntroPreview from './IntroPreview'
import { ask } from './dialogs'
import GaleriaEstilos from './GaleriaEstilos'

export type RibTab = 'secciones' | 'texto' | 'insertar' | 'temas' | 'variantes' | 'portada' | 'diseno' | 'publicar'
export const PALETAS: { k: string; n: string; c: [string, string, string] }[] = [
  { k: 'presidencia', n: 'Presidencia', c: ['#1F5FAF', '#FDC800', '#C62828'] },
  { k: 'oceano', n: 'Océano', c: ['#0E7490', '#38BDF8', '#E39A0B'] },
  { k: 'bosque', n: 'Bosque', c: ['#2F7D4F', '#A3E635', '#C98A0B'] },
  { k: 'vino', n: 'Vino', c: ['#9F1D3A', '#F4B860', '#D9822B'] },
  { k: 'grafito', n: 'Grafito', c: ['#475569', '#FBBF24', '#D97706'] },
  { k: 'atardecer', n: 'Atardecer', c: ['#7C3AED', '#FDBA74', '#EA580C'] },
]
const FUENTES: [string, string][] = [['public', 'Public Sans (original)'], ['sistema', 'Sistema'], ['georgia', 'Georgia (con serifa)'], ['verdana', 'Verdana'], ['trebuchet', 'Trebuchet'], ['mono', 'Monoespaciada']]
const ESTILOS_PROPIOS = ['look', 'bg', 'fg', 'num_color', 'font']
/** Quita el estilo, colores y letra propios de cada casilla (menos las bloqueadas) para que tomen los del tema. */
export function sinEstilosPropios(x: Json): Json {
  if (Array.isArray(x)) return x.map(sinEstilosPropios)
  if (x && typeof x === 'object') {
    const o: Json = {}
    const casilla = 'type' in x && 'span' in x && !x.locked
    for (const [k, v] of Object.entries(x)) { if (casilla && ESTILOS_PROPIOS.includes(k)) continue; o[k] = sinEstilosPropios(v) }
    return o
  }
  return x
}
const FOTOS: [string, string][] = [['costado', 'Costado'], ['fachada', 'Fachada completa'], ['fronton', 'Frontón'], ['columnas', 'Columnas'], ['escalinata', 'Escalinata']]
const GAMAS_SE: [string, string, string][] = [
  ['Azul y oro', '#1B3A6B', '#C99A2E'], ['Verde y ámbar', '#0F5B46', '#D4A63A'], ['Vino y miel', '#6D1F3A', '#D9A441'],
  ['Grafito y turquesa', '#2F3B4C', '#14A3A3'], ['Petróleo y coral', '#0B5C7A', '#F26B4F'],
]
const VAR_PLANOS: [string, string][] = [
  ['estandar', '1 · Estándar: como viene el diseño'], ['v2', '2 · Título a la izquierda, contenido a la derecha'],
  ['v3', '3 · Título a la derecha, contenido a la izquierda'], ['v4', '4 · Título en banda de color arriba'], ['v5', '5 · Dos columnas de tarjetas y filas'],
]
const VAR_SALA: [string, string][] = [
  ['estandar', '1 · Estándar: título fijo a la izquierda'], ['v2', '2 · Título a la derecha'],
  ['v3', '3 · Título arriba, con el número al lado'], ['v4', '4 · Título angosto, contenido ancho'], ['v5', '5 · Dos columnas de tarjetas y filas'],
]
const VAR_PLIEGO: [string, string][] = [
  ['estandar', '1 · Estándar: pliego 40 / 60'], ['v2', '2 · Equilibrado: mitad y mitad'],
  ['estrecho', ''], ['v3', '3 · Estrecho: título angosto'], ['v4', '4 · Banda: título arriba, contenido debajo'], ['v5', '5 · Invertido: título a la derecha'],
].filter(x => x[1]) as [string, string][]
const variantesDe = (l: string) => l === 'ejecutivo' ? VAR_SALA : (l === 'libro' || l === 'trend') ? VAR_PLIEGO : VAR_PLANOS
const ANCHOS_PAG: [string, string, string][] = [['estandar', 'Estándar', 'El ancho propio de cada plantilla (hasta ~1400 px)'], ['amplio', 'Amplio', 'Hasta 1680 px'], ['extra', 'Extra amplio', 'Hasta 1920 px'], ['completo', 'Todo el ancho', 'Ocupa toda la pantalla, con un margen mínimo']]
const corto = (l: string) => l.split(/[:,]/)[0]
const DISP_SE: [string, string][] = [
  ['pliego', '1 · Pliego: título a la izquierda (38 %)'], ['equilibrado', '2 · Equilibrado: mitad y mitad'],
  ['estrecho', '3 · Estrecho: título angosto, contenido ancho'], ['banda', '4 · Banda: título arriba, contenido debajo'],
  ['invertido', '5 · Invertido: título a la derecha'],
]
const ANIMS: [string, string][] = [['', 'Sin animación'], ['aparecer', 'Aparecer'], ['subir', 'Subir'], ['bajar', 'Bajar'], ['izquierda', 'Entrar por la izquierda'], ['derecha', 'Entrar por la derecha'], ['zoom', 'Zoom'], ['girar', 'Girar']]
const ANCHOS: [string, string][] = [['full', 'Ancho completo'], ['1/2', 'Mitad (1/2)'], ['1/3', 'Un tercio (1/3)'], ['2/3', 'Dos tercios (2/3)'], ['1/4', 'Un cuarto (1/4)'], ['3/4', 'Tres cuartos (3/4)']]
const DISENOS: [string, string][] = [['clasico', 'Clásico: pestañas arriba (original)'], ['lateral', 'Menú lateral fijo'], ['editorial', 'Editorial: estilo revista'], ['tablero', 'Tablero denso'], ['continuo', 'Página continua con menú fijo'], ['ejecutivo', 'Ejecutivo · Sala: escenario oscuro para proyectar'], ['libro', 'Libro: doble página con lomo, como un flipbook'], ['cartilla', 'Cartilla: infografía sobre papel beige'], ['resumen', 'Resumen: una página con cabecera diagonal y línea de tiempo'], ['trend', 'Trend: libro negro editorial con durazno'], ['superejecutivo', 'Super ejecutivo: pliego claro que se voltea, con barra de páginas'], ['superejecutivo2', 'Super ejecutivo · Informe: corte diagonal, círculos y banda de pie'], ['superejecutivo3', 'Super ejecutivo · Duotono: foto en un solo color y barra oscura'], ['superejecutivo4', 'Super ejecutivo · Propuesta: portada azul con líneas y tarjetas macizas']]
const ESTILOS: [string, string][] = [['institucional', 'Institucional (original)'], ['aire', 'Aire: blanco y líneas finas'], ['vidrio', 'Vidrio: cristal sobre luz'], ['audaz', 'Audaz: bordes gruesos y sombra dura'], ['suave', 'Suave: redondeado y pastel'], ['revista', 'Revista: papel y serifa']]
const IDENTIDADES: [string, string][] = [['', 'Estándar (la de siempre)'], ['piedra', 'Piedra y oro: sobria, serif y greca dorada'], ['moderno', 'Moderno: letra enorme y marcador amarillo'], ['arena', 'Arena y oro: Beige, oro y gris'], ['monocromo', 'Monocromo corporativo: Grises, negro grueso y diagonales'], ['trio', 'Trío verde: Verde, arena y pizarra'], ['turquesa', 'Turquesa y lima: Turquesa, lima y pizarra'], ['violeta', 'Violeta y menta: Violeta, menta y azul pizarra'], ['lila', 'Lila limpio: Lila y pizarra'], ['petroleo', 'Petróleo y celeste: Fondo petróleo, celeste y blanco'], ['corporativo', 'Azul corporativo: Bandas azules a todo lo ancho'], ['cian', 'Cian plano: Cian y pizarra'], ['celeste', 'Celeste limpio: Celeste suave, letra fina y filetes grises'], ['tricolor', 'Tricolor: bandera en franjas, letra ancha y pesada']]
const PORTADAS: [string, string][] = [['foto', 'Palacio (predeterminada)'], ['pixeles', 'Colombia en píxeles: mapa que se arma, Casa de Nariño y texto'], ['palacio', 'Palacio cinematográfica: telón y luz'], ['clasica', 'Clásica: partículas'], ['aurora', 'Aurora'], ['ondas', 'Ondas'], ['malla', 'Malla 3D']]
// Tema predeterminado: el original de la plantilla. Los demás son combinaciones completas (paleta + fuente + portada + modo).
export const TEMA_BASE = { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'foto', default: 'light', layout: 'clasico', identidad: '', flipbook: false, intros_seccion: true, red_fondo: true, variante: 'estandar' }
export const TEMAS: { n: string; d: string; th: Json }[] = [
  { n: 'Predeterminado', d: 'Presidencia · claro · portada con foto', th: TEMA_BASE },
  { n: 'Océano nocturno', d: 'Menú lateral · azul petróleo · oscuro · aurora', th: { look: 'institucional', palette: 'oceano', primary: '', accent: '', font: 'sistema', cover: 'aurora', default: 'dark' , layout: 'lateral' } },
  { n: 'Bosque institucional', d: 'Estilo revista · verde · claro · ondas', th: { look: 'institucional', palette: 'bosque', primary: '', accent: '', font: 'georgia', cover: 'ondas', default: 'light' , layout: 'editorial' } },
  { n: 'Vino ejecutivo', d: 'Página continua · granate · oscuro · malla 3D', th: { look: 'institucional', palette: 'vino', primary: '', accent: '', font: 'trebuchet', cover: 'malla', default: 'dark' , layout: 'continuo' } },
  { n: 'Grafito sobrio', d: 'Tablero denso · gris · claro · partículas', th: { look: 'institucional', palette: 'grafito', primary: '', accent: '', font: 'verdana', cover: 'clasica', default: 'light' , layout: 'tablero' } },
  { n: 'Atardecer creativo', d: 'Violeta y naranja · claro · aurora', th: { look: 'institucional', palette: 'atardecer', primary: '', accent: '', font: 'public', cover: 'aurora', default: 'light' , layout: 'clasico' } },
]
export const TEMAS_PROPIOS: { n: string; d: string; th: Json }[] = [
  { n: 'Sala · ejecutivo', d: 'Escenario oscuro, número de sección gigante, sin tarjetas · para proyectar', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'palacio', default: 'dark', layout: 'ejecutivo', identidad: '' } },
  { n: 'Piedra y oro nocturno', d: 'Sobrio · oscuro · menú clásico', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'palacio', default: 'dark', layout: 'clasico', identidad: 'piedra' } },
]
export const TEMAS_PLANTILLAS: { n: string; d: string; th: Json }[] = [
  { n: 'Arena y oro', d: 'Beige, oro y gris · letra condensada · triángulos', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'arena' } },
  { n: 'Monocromo corporativo', d: 'Grises, negro grueso y diagonales · botones de contorno', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'monocromo' } },
  { n: 'Trío verde', d: 'Verde, arena y pizarra · banda tricolor · letra fina', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'trio' } },
  { n: 'Turquesa y lima', d: 'Turquesa, lima y pizarra · bloques planos · pestaña de página', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'turquesa' } },
  { n: 'Violeta y menta', d: 'Violeta, menta y azul pizarra · filete punteado bajo el título', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'violeta' } },
  { n: 'Lila limpio', d: 'Lila y pizarra · versión limpia · filete fino', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'lila' } },
  { n: 'Petróleo y celeste', d: 'Fondo petróleo, celeste y blanco · filetes dobles', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'dark', layout: 'clasico', identidad: 'petroleo' } },
  { n: 'Azul corporativo', d: 'Bandas azules a todo lo ancho · fondo gris suave', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'corporativo' } },
  { n: 'Cian plano', d: 'Cian y pizarra · diseño plano · banda segmentada abajo', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'cian' } },
  { n: 'Celeste limpio', d: 'Celeste suave, letra fina y filetes grises', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico', identidad: 'celeste' } },
  { n: 'Tricolor', d: 'Bandera en franjas 2:1:1 · letra ancha y pesada · amarillo, azul y rojo', th: { look: 'institucional', palette: 'presidencia', primary: '', accent: '', font: 'public', cover: 'pixeles', default: 'light', layout: 'clasico', identidad: 'tricolor' } },
]
export const TEMAS_PERSONALES: { n: string; d: string; th: Json }[] = [
  { n: 'Aire', d: 'Minimalista · blanco · grafito · líneas finas', th: { look: 'aire', palette: 'grafito', primary: '', accent: '', font: 'sistema', cover: 'clasica', default: 'light', layout: 'clasico' } },
  { n: 'Vidrio', d: 'Cristal sobre luz · azul petróleo · oscuro · aurora · menú lateral', th: { look: 'vidrio', palette: 'oceano', primary: '', accent: '', font: 'sistema', cover: 'aurora', default: 'dark', layout: 'lateral' } },
  { n: 'Audaz', d: 'Bordes gruesos · violeta y naranja · claro · malla 3D', th: { look: 'audaz', palette: 'atardecer', primary: '', accent: '', font: 'trebuchet', cover: 'malla', default: 'light', layout: 'clasico' } },
  { n: 'Suave', d: 'Redondeado y pastel · verde · claro · ondas', th: { look: 'suave', palette: 'bosque', primary: '', accent: '', font: 'public', cover: 'ondas', default: 'light', layout: 'clasico' } },
  { n: 'Revista', d: 'Papel y serifa · granate · claro · estilo editorial', th: { look: 'revista', palette: 'vino', primary: '', accent: '', font: 'georgia', cover: 'clasica', default: 'light', layout: 'editorial' } },
]
const TKEYS = ['look', 'palette', 'primary', 'accent', 'font', 'cover', 'default', 'layout', 'identidad']
const loadTemas = (): { n: string; th: Json }[] => { try { return JSON.parse(localStorage.getItem('rs.themes') || '[]') } catch { return [] } }

// íconos de trazo (24×24)
const P: Record<string, string> = {
  present: 'M3 5h18v11H3zM8 20h8M12 16v4M10.2 8.4l4 2.1-4 2.1z',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', import: 'M12 3v12m0 0-4-4m4 4 4-4M5 21h14',
  html: 'M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14', pdf: 'M6 3h9l4 4v14H6zM14 3v5h5M9 14h6M9 17h4',
  window: 'M3 5h18v14H3zM3 9h18M6 7h0M9 7h0',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M12 14h2M16 14h0',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', chart: 'M4 20V10m6 10V4m6 16v-7M3 20h18',
  film: 'M4 5h16v14H4zM4 9h16M4 15h16M8 5v14M16 5v14', table: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14',
  hash: 'M5 9h14M5 15h14M10 4 8 20M16 4l-2 16', text: 'M5 6h14M12 6v13M9 19h6', columns: 'M3 5h18v14H3zM12 5v14',
  file: 'M6 3h9l4 4v14H6zM14 3v5h5', left: 'M15 18l-6-6 6-6', right: 'M9 6l6 6-6 6', copy: 'M9 9h11v11H9zM5 15V4h11',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', plus: 'M12 5v14M5 12h14', side: 'M3 5h8v14H3zM13 5h8v14h-8z',
  layers: 'M12 3 3 8l9 5 9-5zM3 13l9 5 9-5', alert: 'M12 3 2 20h20zM12 10v4M12 17v.5', braces: 'M8 4C5 4 6 9 4 12c2 3 1 8 4 8M16 4c3 0 2 5 4 8-2 3-1 8-4 8',
  history: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v5l3 2', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.5',
  type: 'M4 7V5h16v2M12 5v14M9 19h6', spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', unlock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.5-1.5', save2: 'M12 4v10m0 0-4-4m4 4 4-4M5 20h14',
}
export const Ic = ({ n }: { n: string }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n] || P.file} /></svg>

export type RibProps = {
  d: Json; setD: (d: Json) => void; sel: string | null; rib: RibTab; setRib: (t: RibTab) => void
  undo: () => void; redo: () => void; nu: number; nr: number
  dirty: boolean; blocked: boolean; msg: string; id: number
  save: () => void; remove: () => void; admin?: boolean; openDrawer: (t: string) => void
  insert: (type: string, side?: boolean) => void; openTpl: () => void; openCatalog: () => void; op: (a: string) => void; kinds: string[]
}

const Btn = ({ i, l, onClick, cls, title, disabled }: { i: string; l: string; onClick: () => void; cls?: string; title?: string; disabled?: boolean }) =>
  <button className={'rb ' + (cls || '')} onClick={onClick} title={title} disabled={disabled}><span className="ri"><Ic n={i} /></span><span>{l}</span></button>
const Grp = ({ t, children }: { t: string; children: ReactNode }) => <div className="rg"><div className="rgi">{children}</div><div className="rgt">{t}</div></div>

/** Sección plegable del panel de la casilla. */
const Sec = ({ t, closed, children }: { t: string; closed?: boolean; children: ReactNode }) => <details className="psec" open={!closed}><summary>{t}</summary><div className="pbody">{children}</div></details>

const hx = (h: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0; return [n >> 16 & 255, n >> 8 & 255, n & 255] }
const mixHex = (a: string, b: string, t: number) => '#' + hx(a).map((v, i) => Math.round(v * (1 - t) + hx(b)[i] * t).toString(16).padStart(2, '0')).join('')
const oscuro = (h: string) => { const [r, g, b] = hx(h); return (0.299 * r + 0.587 * g + 0.114 * b) < 140 }
/** Colores de fondo para tarjetas sacados de la gama de la plantilla: tonos claros, el color pleno y el oscuro. */
const tonosGama = (p: string, a: string): [string, string][] => [
  ['Blanco', '#ffffff'], ['Principal muy suave', mixHex(p, '#ffffff', 0.92)], ['Principal suave', mixHex(p, '#ffffff', 0.82)],
  ['Acento muy suave', mixHex(a, '#ffffff', 0.88)], ['Acento suave', mixHex(a, '#ffffff', 0.7)], ['Acento', a], ['Principal', p], ['Principal oscuro', mixHex(p, '#000000', 0.4)],
]

/** Número en px con "Auto" cuando está vacío. */
function Medida({ label, value, onChange, max, title }: { label: string; value: number | undefined | null; onChange: (v: number | undefined) => void; max: number; title?: string }) {
  return <div className="fld" title={title}><label>{label}</label>
    <input type="number" min={0} max={max} step={2} value={value ?? ''} placeholder="Auto" style={{ width: 70, padding: '6px 8px', borderRadius: 9, fontSize: 12.5 }}
      onChange={e => { const v = e.target.value; onChange(v === '' ? undefined : Math.max(0, Math.min(max, Math.round(+v)))) }} /></div>
}
/** Número en px que admite negativos (desplazamiento libre). */
function Desp({ label, value, onChange, title }: { label: string; value: number | undefined | null; onChange: (v: number | undefined) => void; title?: string }) {
  return <div className="fld" title={title}><label>{label}</label>
    <input type="number" min={-2000} max={2000} step={2} value={value ?? ''} placeholder="0" style={{ width: 70, padding: '6px 8px', borderRadius: 9, fontSize: 12.5 }}
      onChange={e => { const v = e.target.value; onChange(v === '' || +v === 0 ? undefined : Math.max(-2000, Math.min(2000, Math.round(+v)))) }} /></div>
}
const SOMBRAS: [string, string][] = [['', 'Sin sombra propia'], ['suave', 'Suave'], ['media', 'Media'], ['fuerte', 'Fuerte']]
const ALINEAR_CAJA: [string, string][] = [['', 'Automática'], ['izquierda', 'Izquierda'], ['centro', 'Centro'], ['derecha', 'Derecha']]
const MEDIDAS = ['ancho_px', 'alto_min', 'relleno', 'radio', 'borde', 'borde_color', 'sombra', 'alinear', 'desp_x', 'desp_y', 'capa']

function Color({ label, value, onChange, fallback }: { label: string; value: string; onChange: (v: string) => void; fallback: string }) {
  return <label className="rcol"><span>{label}</span><span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
    <input type="color" value={value || fallback} onChange={e => onChange(e.target.value)} />
    {value && <button className="rx" title="Quitar color propio" onClick={() => onChange('')}>✕</button>}</span></label>
}

export const INSERTAR: [string, string, string][] = [['chart', 'chart', 'Gráfico'], ['media', 'film', 'Video / imagen'], ['table', 'table', 'Tabla'], ['stat_grid', 'hash', 'Cifras'], ['card_list', 'text', 'Texto y listas'], ['link', 'link', 'Enlace'], ['agenda', 'calendar', 'Calendario'], ['popup', 'window', 'Ventana'], ['banner', 'film', 'Banner'], ['slides', 'film', 'Diapositivas'], ['grid', 'columns', 'Columnas'], ['heading', 'text', 'Título']]
/** Tres pasos; cada uno agrupa las pestañas de siempre con nombres en lenguaje normal. */
const PASOS: { k: string; n: string; ayuda: string; tabs: [RibTab, string][] }[] = [
  { k: 'contenido', n: 'Contenido', ayuda: 'Escribe, agrega y ordena lo que va en el informe.', tabs: [['secciones', 'Secciones y textos'], ['texto', 'Texto'], ['insertar', 'Agregar casillas']] },
  { k: 'diseno', n: 'Diseño', ayuda: 'Cómo se ve: tema, colores, letra y portada.', tabs: [['temas', 'Temas'], ['variantes', 'Variantes'], ['portada', 'Portada'], ['diseno', 'Colores y letra']] },
  { k: 'publicar', n: 'Publicar', ayuda: 'Guarda, exporta y revisa versiones.', tabs: [['publicar', 'Guardar y exportar']] },
]

export default function Ribbon(p: RibProps) {
  const { d, setD, sel, rib, setRib } = p
  const th = d.meta.theme
  const [limpiar, setLimpiar] = useState(true)
  const [verIntro, setVerIntro] = useState(false)
  const [verGal, setVerGal] = useState(false)
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => { const h = document.getElementById('rs-prop'); if (h !== host) setHost(h) })
  const [sinPort, setSinPort] = useState(false)
  const qp = sinPort ? '?portada=0' : ''
  const setTh = (patch: Json) => setD(setAt(d, 'meta.theme', { ...th, ...patch }))
  // cambiar de tema, estructura, estilo o identidad: además, las casillas sueltan lo que traían del tema anterior
  const aplicarTema = (patch: Json) => {
    const nd = setAt(d, 'meta.theme', { ...th, ...patch })
    setD(limpiar ? { ...nd, sections: sinEstilosPropios(nd.sections) } : nd)
  }
  const b = sel ? getAt(d, sel) : null
  const putB = (patch: Json) => sel && setD(setAt(d, sel, { ...b, ...patch }))
  const [temas, setTemas] = useState(loadTemas)
  const [fsec, setFsec] = useState<number | null>(null)
  const secs: Json[] = d.sections || []
  const si = Math.min(fsec ?? (sel && /^sections\.(\d+)/.test(sel) ? +(sel.match(/^sections\.(\d+)/) as RegExpMatchArray)[1] : 0), Math.max(secs.length - 1, 0))
  const fo: Json = secs[si]?.fondo || {}
  const setFo = (patch: Json) => setD(setAt(d, `sections.${si}.fondo`, { src: '', opacidad: 40, desenfoque: 0, posicion: 'center', ajuste: 'cover', color1: '', color2: '', angulo: 180, opacidad_degradado: 70, ...fo, ...patch }))
  const saveTemas = (l: { n: string; th: Json }[]) => { setTemas(l); try { localStorage.setItem('rs.themes', JSON.stringify(l)) } catch { /* sin almacenamiento */ } }
  const cur = Object.fromEntries(TKEYS.map(k => [k, th[k] ?? (TEMA_BASE as Json)[k]]))
  const same = (a: Json) => TKEYS.every(k => (a[k] ?? '') === (cur[k] ?? ''))
  const pal = PALETAS.find(x => x.k === th.palette) || PALETAS[0]
  const sw = (x: Json) => { const q = PALETAS.find(z => z.k === x.palette) || PALETAS[0]; return [x.primary || q.c[0], x.accent || q.c[1], q.c[2]] }
  const Th = ({ n, d: dd, t, on, del }: { n: string; d?: string; t: Json; on: boolean; del?: () => void }) =>
    <span className="thw"><button className={'thc' + (on ? ' on' : '')} title={dd || n} onClick={() => aplicarTema({ identidad: '', ...t })}>
      <span className="sws">{sw(t).map(c => <i key={c} style={{ background: c }} />)}</span><b>{n}</b></button>
      {del && <button className="rx thx" title="Borrar este tema" onClick={del}>✕</button>}</span>
  const paso = PASOS.find(x => x.tabs.some(([k]) => k === rib)) || PASOS[0]
  const subtabs = paso.tabs
  const ir = (x: typeof PASOS[number]) => setRib(x.tabs[0][0])
  return <div className="ribbon">
    {verIntro && secs[si] && createPortal(<IntroPreview d={d} setD={setD} si={si} onClose={() => setVerIntro(false)} />, document.body)}
    {verGal && createPortal(<GaleriaEstilos d={d} secId={(secs.find((x: Json) => !x.hidden && x.id !== 'inicio') || secs[0] || {}).id || ''} aplicar={t => aplicarTema({ identidad: '', ...t })} onClose={() => setVerGal(false)} />, document.body)}
    <div className="rtop">
      <div className="steps">{PASOS.map((x, i) => <button key={x.k} className={'step' + (x === paso ? ' on' : '')} onClick={() => ir(x)}><i>{i + 1}</i>{x.n}</button>)}</div>
      <span className="rhelp">{paso.ayuda}</span>
      <span className="rstat">{p.dirty ? <><i className="dot" />Cambios sin guardar</> : p.msg}</span>
      <button className="ubtn" title="Ctrl/Cmd + Z" onClick={p.undo} disabled={!p.nu}>↶ Deshacer{p.nu ? ` (${p.nu})` : ''}</button>
      <button className="ubtn" title="Ctrl/Cmd + Mayús + Z" onClick={p.redo} disabled={!p.nr}>↷ Rehacer</button>
      <button className={'pri gsave'} onClick={p.save}>{p.dirty && !p.blocked ? '● Guardar' : 'Guardar'}</button>
    </div>
    <div className="rtabs">{subtabs.map(([k, l]) => <button key={k} className={rib === k ? 'on' : ''} onClick={() => setRib(k)}>{l}</button>)}</div>   {/* siempre se dibuja, aunque haya una sola: así la pantalla no salta de altura al cambiar de paso */}
    <div className={'rbody'} onMouseDown={e => { if (rib === 'texto' && !(e.target as HTMLElement).closest('input,select,option,textarea,label')) e.preventDefault() }}>   {/* los botones de Texto no le quitan el foco ni la selección a la página */}
      {rib === 'secciones' && <>
        <Grp t="Limpiar"><Btn i="trash" l="Quitar vacíos" title="Quita de todo el informe los grupos y columnas que no tienen nada" onClick={() => p.op('clean')} /></Grp>
        <Grp t="Inicio"><Btn i="sliders" l="Tarjetas de Inicio" title="Ocultar tarjetas o quitar cifras del botón Inicio" onClick={() => p.openDrawer('inicio')} /></Grp>
        <Grp t="Secciones"><Btn i="layers" l="Botones y secciones" title="Agregar, renombrar, mover o quitar botones de una sección, y las secciones mismas" onClick={() => p.openDrawer('secciones')} /></Grp>
        <Grp t="Datos generales"><Btn i="info" l="General" onClick={() => p.openDrawer('general')} /><Btn i="type" l="Textos fijos" onClick={() => p.openDrawer('textos')} /></Grp>
        <Grp t="Contenido"><Btn i="alert" l="Alertas" onClick={() => p.openDrawer('alertas')} /></Grp>
        <span className="rmut"><Ic n="info" /> Para dar color a un texto o cifra: haz un clic sobre él y ve a la pestaña Texto. Doble clic es para escribir.</span>
      </>}
      {rib === 'texto' && <>
        <Grp t="Texto seleccionado en la página">
          <div className="tx-row">
            <button className="tx-b" title="Negrilla" onClick={() => TXT.run('b')}><b>B</b></button>
            <button className="tx-b" title="Cursiva" onClick={() => TXT.run('i')}><i>I</i></button>
            <button className="tx-b" title="Subrayado" onClick={() => TXT.run('u')}><u>U</u></button>
            <button className="tx-b" title="Tachado" onClick={() => TXT.run('x')}><s>S</s></button>
            <button className="tx-b" title="Texto más pequeño" onClick={() => TXT.run('s-')}>A−</button>
            <button className="tx-b" title="Texto más grande" onClick={() => TXT.run('s+')}>A+</button>
            <select title="Letra" defaultValue="" onChange={e => { TXT.run('f', e.target.value); e.target.value = '' }}>{FUENTES_TX.map(f => <option key={f[0]} value={f[0]}>{f[0] ? f[1] : 'Letra…'}</option>)}</select>
            <button className="tx-b" title="Quita todo el formato de lo seleccionado" onClick={() => TXT.run('clr')}>Sin formato</button>
          </div>
          <div className="tx-row"><span className="tx-l">Color</span>{COLORS.map(c => <i key={c} className="tx-sw" style={{ background: c }} title={c} onClick={() => TXT.run('c', c)} />)}
            <input type="color" title="Otro color de texto" onChange={e => TXT.run('c', e.target.value)} /><button className="tx-b" onClick={() => TXT.run('c', '')}>Sin color</button></div>
          <div className="tx-row"><span className="tx-l">Resalte</span>{RESALTES.map(c => <i key={c} className="tx-sw" style={{ background: c }} title={c} onClick={() => TXT.run('bg', c)} />)}
            <input type="color" title="Otro color de resalte" onChange={e => TXT.run('bg', e.target.value)} /><button className="tx-b" onClick={() => TXT.run('bg', '')}>Sin resalte</button>
            <input type="text" className="tx-url" placeholder="🔗 enlace y Enter" title="Escribe la dirección y pulsa Enter (vacío = quitar el enlace)" onKeyDown={e => { if (e.key === 'Enter') TXT.run('a', (e.target as HTMLInputElement).value) }} /></div>
        </Grp>
        <Grp t={b ? 'Toda la casilla seleccionada' : 'Casilla (selecciona una)'}>
          <div className="tx-row">
            <select disabled={!b} title="Letra de toda la casilla" value={b?.font || ''} onChange={e => putB({ font: e.target.value })}>{FUENTES_TX.map(f => <option key={f[0]} value={f[0]}>{f[0] ? f[1] : 'Letra del informe'}</option>)}</select>
            <select disabled={!b} title="Tamaño del texto de toda la casilla" value={b?.escala || 100} onChange={e => putB({ escala: +e.target.value })}>{[50, 60, 70, 80, 90, 100, 115, 130, 150, 175, 200, 250].map(z => <option key={z} value={z}>{z === 100 ? 'Tamaño normal' : z + ' %'}</option>)}</select>
            {([['left', 'Izquierda', '⇤'], ['center', 'Centro', '↔'], ['right', 'Derecha', '⇥']] as const).map(([k, t, ic]) => <button key={k} disabled={!b} className={'tx-b' + (b?.text_align === k ? ' on' : '')} title={'Alinear a la ' + t.toLowerCase()} onClick={() => putB({ text_align: b?.text_align === k ? '' : k })}>{ic}</button>)}
          </div>
          <div className="tx-row">{b && <>
            <Color label="Color del texto" value={b.fg || ''} onChange={v => putB({ fg: v })} fallback="#14213D" />
            <Color label="Color de cifras" value={b.num_color || ''} onChange={v => putB({ num_color: v })} fallback="#1F4E9C" /></>}</div>
        </Grp>
        <Grp t="Todo el informe"><Btn i="type" l="Letra y colores" title="La letra y los colores generales del informe" onClick={() => setRib('diseno')} /><Btn i="type" l="Textos fijos" title="Títulos y textos que se repiten en el informe" onClick={() => p.openDrawer('textos')} /></Grp>
        <span className="rmut"><Ic n="info" /> Haz clic en una cifra o un texto de la página (queda con un recuadro naranja), o arrastra el mouse para una parte del texto, y usa estos botones. En botones y pestañas, Ctrl/Cmd + clic. Después de aplicar, vuelve a elegirlo para otro cambio.</span>
      </>}
      {rib === 'publicar' && <>
        <Grp t="Exportar"><a href={`/api/reports/${p.id}/export.rsz`} title="Para seguir editando en otro computador: el informe y sus imágenes en un solo archivo"><Btn i="save" l="Paquete (.rsz)" onClick={() => { }} /></a><a href={`/api/reports/${p.id}/export.html${qp}`}><Btn i="html" l="Exportar HTML" onClick={() => { }} /></a><Btn i="html" l="HTML + imágenes" title="HTML liviano y la carpeta de imágenes aparte, para subir al servidor. Puedes poner la dirección donde quedarán las imágenes" onClick={() => { const b = window.prompt('Dirección donde quedará la carpeta de imágenes (déjalo vacío si el HTML y la carpeta «imagenes» van juntos):', ''); if (b === null) return; window.location.href = `/api/reports/${p.id}/export.zip` + (b.trim() ? `?base=${encodeURIComponent(b.trim())}` + (sinPort ? '&portada=0' : '') : qp); }} /><a href={`/api/reports/${p.id}/export.pdf${qp}`}><Btn i="pdf" l="Exportar PDF" onClick={() => { }} /></a><a href={`/api/reports/${p.id}/export.pptx`}><Btn i="pdf" l="Exportar PowerPoint" onClick={() => { }} /></a><label className="rmut" style={{ display: 'flex', gap: 5, alignItems: 'center', fontWeight: 700 }} title="Solo para HTML, HTML + imágenes y PDF: el informe abre directo, sin la portada animada"><input type="checkbox" style={{ width: 'auto' }} checked={sinPort} onChange={e => setSinPort(e.target.checked)} />Exportar sin la portada animada</label></Grp>
        <Grp t="Versiones y avanzado"><Btn i="braces" l="JSON" onClick={() => p.openDrawer('json')} /><Btn i="history" l="Versiones" onClick={() => p.openDrawer('versiones')} />{p.admin && <Btn i="sliders" l="Motor de IA" title="Clave de la API de Claude para cargar documentos (solo administrador)" onClick={() => p.openDrawer('ia')} />}</Grp>
        <Grp t="Otros"><Btn i="trash" l="Eliminar informe" cls="danger" onClick={p.remove} /></Grp>
      </>}
      {rib === 'insertar' && <>
        <Grp t="Todas las casillas"><Btn i="layers" l="Ver todas con vista previa" title="Abre el catálogo del panel izquierdo: cifras, destacados, listas, gráficos, plantas, actividades… con su miniatura; clic o arrastre a la página" onClick={p.openCatalog} /></Grp>
        <Grp t="Casillas">{INSERTAR.map(([k, i, l]) => <Btn key={k} i={i} l={l} onClick={() => p.insert(k)} />)}</Grp>
        <Grp t="Desde archivo"><Btn i="import" l="Desde documento" onClick={() => p.insert('__doc')} /><Btn i="copy" l="Pegar casilla" title="Pega la última casilla copiada o cortada (Ctrl/Cmd + V)" onClick={() => p.op('paste')} /></Grp>
        <Grp t="Plantillas"><Btn i="layers" l="Plantillas de sección" title="Inserta un arreglo de casillas listo o guarda la sección actual como plantilla" onClick={p.openTpl} /></Grp>
        <span className="rmut"><Ic n="info" /> {sel ? 'Se agrega debajo de la casilla seleccionada.' : 'Se agrega al final de la sección que estás viendo.'}</span>
      </>}
      {rib === 'portada' && <>
        <Grp t="Animación de la portada"><div className="fld"><label>Estilo</label><select value={th.cover} onChange={e => setTh({ cover: e.target.value })}>{PORTADAS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div className="fld"><label className="btn" style={{ display: 'inline-block', cursor: 'pointer' }} title="Sube una foto desde tu computador para la portada (se reduce sola)">📷 Subir foto de la portada<input type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { const r = await api.upload(f); setTh({ palace_url: r.url }) } catch (x: any) { alert('No se pudo subir: ' + x.message) } }} /></label></div>
          <div className="fld"><label title="Vacío = la fachada de la Casa de Nariño. Puedes pegar un enlace o usar @palacio:fachada">Foto (enlace)</label><input type="text" placeholder="vacío = Casa de Nariño" value={th.palace_url || ''} onChange={e => setTh({ palace_url: e.target.value.trim() })} /></div></Grp>
        <Grp t="Foto y letra">
          <div className="fld"><label>Oscurecer la foto: {th.portada_velo ?? 75} %</label><input type="range" min={0} max={100} step={5} value={th.portada_velo ?? 75} onChange={e => setTh({ portada_velo: +e.target.value })} /></div>
          <div className="fld"><label><input type="checkbox" checked={th.portada_entrada !== false} onChange={e => setTh({ portada_entrada: e.target.checked ? undefined : false })} /> Mostrar la portada animada al abrir el informe</label></div>
          <div className="fld"><label><input type="checkbox" checked={th.portada_puntos !== false} onChange={e => setTh({ portada_puntos: e.target.checked })} /> Puntos animados sobre la portada</label></div>
          <div className="fld"><label>Tamaño de la palabra: {th.portada_tam ?? 100} %</label><input type="range" min={20} max={150} step={5} value={th.portada_tam ?? 100} onChange={e => setTh({ portada_tam: +e.target.value })} /></div>
          <span className="rmut">La palabra siempre se ajusta sola para caber en la pantalla.</span></Grp>
        <Grp t="Textos de la portada">
          <div className="fld"><label>Palabra grande</label><input type="text" value={th.intro_word || ''} onChange={e => setTh({ intro_word: e.target.value })} /></div>
          <div className="fld"><label>Entidad</label><input type="text" value={d.meta.org || ''} onChange={e => setD(setAt(d, 'meta.org', e.target.value))} /></div>
          <div className="fld"><label>Subtítulo</label><input type="text" value={d.meta.subtitle || ''} onChange={e => setD(setAt(d, 'meta.subtitle', e.target.value))} /></div>
          <div className="fld"><label>Cargo</label><input type="text" value={d.meta.boss_role || ''} onChange={e => setD(setAt(d, 'meta.boss_role', e.target.value))} /></div>
          <div className="fld"><label>Nombre</label><input type="text" value={d.meta.boss || ''} onChange={e => setD(setAt(d, 'meta.boss', e.target.value))} /></div></Grp>
        <span className="rmut"><Ic n="info" /> Ver la portada: botón <b>Portada</b> del encabezado del informe.</span>
      </>}
      {rib === 'variantes' && <>
        <Grp t="Plantilla actual"><div className="fld"><label>Estilo de plantilla</label><select value={th.look || 'institucional'} onChange={e => aplicarTema({ look: e.target.value })}>{ESTILOS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></Grp>
        <Grp t="Ancho de la página">
          <div className="vbtns">{ANCHOS_PAG.map(([k, l, tt]) => <button key={k} title={tt} className={'vb' + ((th.ancho || 'estandar') === k ? ' on' : '')} onClick={() => setTh({ ancho: k })}>{l}</button>)}</div>
        </Grp>
        <Grp t="Gama de color">
          <div className="pals">{GAMAS_SE.map(([n, p, ac]) => <button key={n} className={'pal' + (th.primary === p && th.accent === ac ? ' on' : '')} title={n} onClick={() => setTh({ primary: p, accent: ac })}><i style={{ background: p }} /><i style={{ background: ac }} /><span>{n}</span></button>)}</div>
        </Grp>
        {th.layout.startsWith('superejecutivo')
          ? <Grp t="Disposición de los elementos">
              <div className="vbtns">{DISP_SE.map(([k, l]) => <button key={k} title={l} className={'vb' + ((th.se_disposicion || 'pliego') === k ? ' on' : '')} onClick={() => setTh({ se_disposicion: k })}>{corto(l)}</button>)}</div>
            </Grp>
          : <Grp t="Disposición de los elementos">
              <div className="vbtns">{variantesDe(th.layout).map(([k, l]) => <button key={k} title={l} className={'vb' + ((th.variante || 'estandar') === k ? ' on' : '')} onClick={() => setTh({ variante: k })}>{corto(l)}</button>)}</div>
            </Grp>}
        <Grp t="Animación de fondo">
          <div className="fld"><label title="Puntos que se enlazan y se mueven despacio detrás del contenedor, en todas las secciones"><input type="checkbox" checked={th.red_fondo !== false} onChange={e => setTh({ red_fondo: e.target.checked })} /> Animación de fondo</label></div>
          <div className="fld"><label title="Cada sección trae la suya; aquí puedes cambiar la de «esta sección»">Estilo en «{secs[si]?.label || ''}»</label><select value={secs[si]?.fondo_anim || ''} onChange={e => setD(setAt(d, `sections.${si}.fondo_anim`, e.target.value || undefined))}>{[['', 'La propia de la sección'], ['red', 'Red de puntos'], ['neuronal', 'Red neuronal'], ['malla', 'Malla'], ['ondas', 'Ondas'], ['pulsos', 'Pulsos'], ['lineas', 'Líneas'], ['hexagonos', 'Hexágonos'], ['ninguna', 'Ninguna']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        </Grp>
        <Grp t="Intro de cada sección">
          <div className="fld"><button className="btn" title="Abre la sección elegida como la verá el lector y reproduce su intro" onClick={() => setVerIntro(true)}>▶ Ver intro de «{secs[si]?.label || ''}»</button></div>
          <div className="fld"><label title="Animación corta (≈2 s) relacionada con la sección, antes de mostrar la información"><input type="checkbox" checked={th.intros_seccion !== false} onChange={e => setTh({ intros_seccion: e.target.checked })} /> Mostrar intros de sección</label></div>
          <div className="fld"><label><input type="checkbox" checked={secs[si]?.intro_corta !== false} onChange={e => setD(setAt(d, `sections.${si}.intro_corta`, e.target.checked ? undefined : false))} /> En «{secs[si]?.label || ''}»</label></div>
          <div className="fld"><label title="Vacío = foto automática de la sección. Puedes pegar un enlace, usar @palacio:fachada, o escribir ninguna">Foto de la intro</label><input type="text" placeholder="automática · https://… · @palacio:fachada · ninguna" value={secs[si]?.intro_foto || ''} onChange={e => setD(setAt(d, `sections.${si}.intro_foto`, e.target.value.trim() || undefined))} /></div>
          <div className="fld"><label className="btn" style={{ display: 'inline-block', cursor: 'pointer' }} title="Sube una foto desde tu computador y la usa como foto de la intro de esta sección">📷 Subir foto desde el computador<input type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { const r = await api.upload(f); setD(setAt(d, `sections.${si}.intro_foto`, r.url)) } catch (x: any) { alert('No se pudo subir: ' + x.message) } }} /></label></div>
        </Grp>
        <Grp t="Páginas de título (Super ejecutivo)">
          <div className="fld"><label>Foto de todas</label><select value={th.titulo_foto || ''} onChange={e => setTh({ titulo_foto: e.target.value })}>
            <option value="">Casa de Nariño · Fachada (por defecto)</option>{FOTOS.filter(([k]) => k !== 'fachada').map(([k, l]) => <option key={k} value={'@palacio:' + k}>Casa de Nariño · {l}</option>)}<option value="ninguna">Sin foto</option></select></div>
          <div className="fld"><label title="Las cifras de la tarjeta de esta sección en Inicio, bajo el título"><input type="checkbox" checked={secs[si]?.cifras_titulo === true} onChange={e => setD(setAt(d, `sections.${si}.cifras_titulo`, e.target.checked ? true : undefined))} /> Repetir en el título las cifras de Inicio de clave de «{secs[si]?.label || ''}»</label></div>
        </Grp>
        <span className="rmut"><Ic n="info" /> Aquí cambias el color (5 gamas) y la disposición (5 variaciones) de la plantilla elegida, sin perder el contenido.</span>
      </>}
      {rib === 'temas' && <>
        <span className="rmut"><Ic n="info" /> Gama de color, variaciones de disposición e intros de sección: pestaña <b>Variantes</b>.</span>
        <Grp t="Diseño de la plantilla"><div className="fld"><label>Estilo</label><select value={th.look || 'institucional'} onChange={e => aplicarTema({ look: e.target.value })}>{ESTILOS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div><div className="fld"><label>Estructura</label><select value={th.layout || 'clasico'} onChange={e => aplicarTema({ layout: e.target.value })}>{DISENOS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div><div className="fld"><label>Identidad</label><select value={th.identidad || ''} onChange={e => aplicarTema({ identidad: e.target.value })}>{IDENTIDADES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div><div className="fld"><label>Flipbook</label><label title="La hoja se voltea al cambiar de página, con flechas laterales y barra de páginas, sobre cualquier diseño (Super ejecutivo ya lo trae)"><input type="checkbox" checked={!!th.flipbook} onChange={e => setTh({ flipbook: e.target.checked })} /> Voltear la hoja</label></div><div className="fld"><label title="Al elegir un tema o una estructura, las casillas dejan el estilo, los colores y la letra propios que traían (menos las bloqueadas) y toman los del tema. Se deshace con Ctrl/Cmd + Z"><input type="checkbox" checked={limpiar} onChange={e => setLimpiar(e.target.checked)} /> Casillas toman el estilo del tema</label>
          <button className="rb" title="Quita ahora el estilo, colores y letra propios de todas las casillas (menos las bloqueadas)" onClick={() => setD({ ...d, sections: sinEstilosPropios(d.sections) })}>Restablecer casillas</button></div></Grp>
        <Grp t="Fondo de la página">
          <div className="fld"><label>Página</label><select value={si} onChange={e => setFsec(+e.target.value)}>{secs.map((x, i) => <option key={i} value={i}>{x.label || x.title}</option>)}</select></div>
          <div className="fld"><label>Foto</label><select value={FOTOS.some(([k]) => fo.src === '@palacio:' + k) ? fo.src : (fo.src ? '__otra' : '')} onChange={e => e.target.value !== '__otra' && setFo({ src: e.target.value })}>
            <option value="">Sin foto</option>{FOTOS.map(([k, l]) => <option key={k} value={'@palacio:' + k}>Casa de Nariño · {l}</option>)}<option value="__otra">Enlace propio…</option></select></div>
          <div className="fld"><label>Enlace</label><input type="text" placeholder="https://… (foto propia)" value={FOTOS.some(([k]) => fo.src === '@palacio:' + k) ? '' : (fo.src || '')} onChange={e => setFo({ src: e.target.value })} /></div>
          <div className="fld"><label>Opacidad foto {fo.opacidad ?? 40}%</label><input type="range" min={0} max={100} value={fo.opacidad ?? 40} onChange={e => setFo({ opacidad: +e.target.value })} /></div>
          <div className="fld"><label>Desenfoque {fo.desenfoque ?? 0}px</label><input type="range" min={0} max={30} value={fo.desenfoque ?? 0} onChange={e => setFo({ desenfoque: +e.target.value })} /></div>
        </Grp>
        <Grp t="Degradado de la página">
          <Color label="Desde" value={fo.color1 || ''} fallback="#0B1F4A" onChange={v => setFo({ color1: v })} />
          <Color label="Hasta" value={fo.color2 || ''} fallback="#C99A2E" onChange={v => setFo({ color2: v })} />
          <div className="fld"><label>Ángulo {fo.angulo ?? 180}°</label><input type="range" min={0} max={360} value={fo.angulo ?? 180} onChange={e => setFo({ angulo: +e.target.value })} /></div>
          <div className="fld"><label>Opacidad degradado {fo.opacidad_degradado ?? 70}%</label><input type="range" min={0} max={100} value={fo.opacidad_degradado ?? 70} onChange={e => setFo({ opacidad_degradado: +e.target.value })} /></div>
          <Btn i="trash" l="Quitar fondo" title="Esta página vuelve a su fondo normal" onClick={() => setD(setAt(d, `sections.${si}`, { ...secs[si], fondo: undefined }))} disabled={!secs[si]?.fondo} />
        </Grp>
        <Grp t="Temas"><div className="thl"><button className="btn pri" style={{ width: '100%', marginBottom: 6 }} onClick={() => setVerGal(true)}>🎨 Galería de 20 estilos</button>
          {TEMAS.map(x => <Th key={x.n} n={x.n} d={x.d} t={x.th} on={same(x.th)} />)}</div></Grp>
        <Grp t="Identidades propias"><div className="thl">
          {[...TEMAS_PROPIOS, ...TEMAS_PLANTILLAS].map(x => <Th key={x.n} n={x.n} d={x.d} t={x.th} on={same(x.th)} />)}</div></Grp>
        <Grp t="Presentaciones personales"><div className="thl">
          {TEMAS_PERSONALES.map(x => <Th key={x.n} n={x.n} d={x.d} t={x.th} on={same(x.th)} />)}</div></Grp>
        <Grp t="Mis temas"><div className="thl">
          {temas.map((x, i) => <Th key={'u' + i} n={x.n} t={x.th} on={same(x.th)} del={() => saveTemas(temas.filter((_, j) => j !== i))} />)}
          <button className="thc add" title="Guarda paleta, colores, fuente y portada actuales como tema propio" onClick={async () => { const n = await ask({ title: 'Guardar tema', label: 'Nombre del tema', placeholder: 'Mi tema', ok: 'Guardar' }); if (n && n.trim()) saveTemas([...temas.filter(x => x.n !== n.trim()), { n: n.trim(), th: cur }]) }}><Ic n="plus" /><b>Guardar tema</b></button></div></Grp>
      </>}
      {rib === 'diseno' && <>
        <Grp t="Inicio"><div className="fld"><label>Estilo de Inicio</label><select value={th.home || 'clasico'} onChange={e => setTh({ home: e.target.value })}><option value="clasico">Tarjetas (clásico)</option><option value="galeria">Galería de paneles con foto</option></select></div></Grp>
        <Grp t="Colores"><div className="pals">{PALETAS.map(x => <button key={x.k} className={'pal' + (th.palette === x.k && !th.primary && !th.accent ? ' on' : '')} title={x.n} onClick={() => setTh({ palette: x.k, primary: '', accent: '' })}>
          <span className="sws">{x.c.map(c => <i key={c} style={{ background: c }} />)}</span><small>{x.n}</small></button>)}</div>
          <Color label="Principal" value={th.primary} fallback={pal.c[0]} onChange={v => setTh({ primary: v })} /><Color label="Acento" value={th.accent} fallback={pal.c[1]} onChange={v => setTh({ accent: v })} /></Grp>
        <Grp t="Texto"><div className="fld"><label>Fuente</label><select value={th.font} onChange={e => setTh({ font: e.target.value })}>{FUENTES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div className="fld"><label>Al abrir</label><select value={th.default} onChange={e => setTh({ default: e.target.value })}><option value="light">Claro</option><option value="dark">Oscuro</option></select></div></Grp>
        <Grp t="Secciones"><Btn i="layers" l="Íconos de sección" title="Elige entre 20 íconos animados para cada sección" onClick={() => p.openDrawer('secciones')} /></Grp>
      </>}
      {b && host && createPortal(<div className="pane"><div className="phead"><b>Casilla seleccionada</b><span>{b.type}</span></div><button className="mine-btn" title="Guarda esta casilla tal como está (textos, colores, tamaños) para reusarla desde Elementos → Mis casillas" onClick={() => p.op('guardarmia')}>★ Guardar en mis casillas</button>
        {b.locked ? <>
        <Grp t="Bloqueo"><Btn i="unlock" l="Desbloquear" title="Quita el bloqueo para poder cambiarla" onClick={() => p.op('lock')} /></Grp>
        <span className="rmut"><Ic n="lock" /> Esta casilla está bloqueada: no se mueve, edita ni borra, y los líderes no pueden cambiarla.</span>
        </> : <>
        <Sec t="Texto y letra">
        <Grp t="Letra de la casilla"><div className="fld"><label>Tipo</label><select value={b.font || ''} onChange={e => putB({ font: e.target.value })}><option value="">La del informe</option>{FUENTES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div className="fld"><label>Tamaño</label><select value={b.escala || 100} onChange={e => putB({ escala: +e.target.value })}>{[70, 80, 90, 100, 115, 130, 150, 175, 200].map(z => <option key={z} value={z}>{z === 100 ? 'Normal (100 %)' : z + ' %'}</option>)}</select></div>
          <div className="fld"><label>Alineación</label><select value={b.text_align || ''} onChange={e => putB({ text_align: e.target.value })}><option value="">Automática</option><option value="left">Izquierda</option><option value="center">Centro</option><option value="right">Derecha</option></select></div></Grp>
        </Sec>
        <Sec t="Color y fondo">
        <Grp t="Estilo predeterminado"><LookPicker value={b.look || ''} onPick={k => putB({ look: k })} pal={pal.c} />
          <Btn i="layers" l="Variar estilos de la lista" title="Reparte estilos distintos entre las casillas sin estilo de esta pestaña, usando los colores del tema" onClick={() => p.op('variar')} />
          <Btn i="trash" l="Quitar estilos de la lista" title="Quita el estilo predeterminado de todas las casillas de esta pestaña" onClick={() => p.op('sinestilo')} /></Grp>
        <Grp t="Fondo con colores de la gama"><div className="gtones">{tonosGama(th.primary || pal.c[0], th.accent || pal.c[1] || pal.c[0]).map(([n, c]) => <button key={n} className={'gt' + (b.bg?.toLowerCase() === c ? ' on' : '')} title={n} style={{ background: c }} onClick={() => putB({ bg: c, fg: oscuro(c) ? '#ffffff' : '' })} />)}<button className="gt gx" title="Quitar el color de fondo" onClick={() => putB({ bg: '', fg: '' })}>✕</button></div></Grp>
        <Grp t="Color de la casilla"><Color label="Fondo" value={b.bg} fallback="#ffffff" onChange={v => putB({ bg: v })} /><Color label="Texto" value={b.fg} fallback="#14243f" onChange={v => putB({ fg: v })} /><Color label="Cifras" value={b.num_color} fallback={pal.c[0]} onChange={v => putB({ num_color: v })} /></Grp>
        {b.type === 'media' && (b.media?.kind || 'image') === 'image' && <Grp t="Imagen"><div className="fld"><label>Cómo se ve</label><select value={b.media?.size || 'auto'} onChange={e => putB({ media: { ...b.media, size: e.target.value } })}><option value="pequena">Pequeña (hasta 200 px)</option><option value="auto">Automática (hasta 360 px)</option><option value="grande">Grande (hasta 560 px)</option><option value="xl">Muy grande (hasta 700 px)</option><option value="xxl">Extra grande (hasta 900 px)</option><option value="completa">Completa (sin límite)</option></select></div>
          <div className="fld"><label>Posición</label><select value={b.media?.align || 'center'} onChange={e => putB({ media: { ...b.media, align: e.target.value } })}><option value="left">Izquierda</option><option value="center">Centro</option><option value="right">Derecha</option></select></div></Grp>}
        </Sec>
        <Sec t="Tamaño y posición" closed>
        <Grp t="Tamaño"><div className="fld"><label>Ancho</label><select value={b.span || 'full'} onChange={e => putB({ span: e.target.value })}>{ANCHOS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <Btn i="side" l="Casilla al lado" title="Agrega otra casilla a la derecha de esta" onClick={() => p.insert('__pick', true)} /></Grp>
        <Grp t="Medidas de la casilla">
          <Medida label="Ancho (px)" value={b.ancho_px} max={2400} title="Ancho fijo en píxeles. Nunca pasa del espacio disponible. Vacío = el del diseño" onChange={v => putB({ ancho_px: v || undefined })} />
          <Medida label="Alto mín. (px)" value={b.alto_min} max={2000} title="Alto mínimo en píxeles. Vacío = el del contenido" onChange={v => putB({ alto_min: v || undefined })} />
          <Medida label="Relleno (px)" value={b.relleno} max={120} title="Espacio entre el borde de la casilla y su contenido" onChange={v => putB({ relleno: v })} />
          <Medida label="Redondeo (px)" value={b.radio} max={80} title="Redondeo de las esquinas" onChange={v => putB({ radio: v })} />
          <Medida label="Borde (px)" value={b.borde} max={12} title="Grosor del borde propio de la casilla" onChange={v => putB({ borde: v || undefined })} />
          <Color label="Color del borde" value={b.borde_color} fallback="#14243f" onChange={v => putB({ borde_color: v || undefined })} />
          <div className="fld"><label>Sombra</label><select value={b.sombra || ''} onChange={e => putB({ sombra: e.target.value || undefined })}>{SOMBRAS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div className="fld"><label>Posición (con ancho propio)</label><select value={b.alinear || ''} onChange={e => putB({ alinear: e.target.value || undefined })}>{ALINEAR_CAJA.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <Desp label="Mover → (px)" value={b.desp_x} title="Desplazamiento libre hacia la derecha (negativo = izquierda). No mueve a las otras casillas. También puedes usar «✥ Mover libre» sobre la casilla" onChange={v => putB({ desp_x: v })} />
          <Desp label="Mover ↓ (px)" value={b.desp_y} title="Desplazamiento libre hacia abajo (negativo = arriba)" onChange={v => putB({ desp_y: v })} />
          <Medida label="Capa (1-50)" value={b.capa} max={50} title="Orden cuando se encima con otra casilla: mayor = por delante. Vacío = el normal" onChange={v => putB({ capa: v || undefined })} />
          <Btn i="trash" l="Quitar medidas" title="Vuelve a las medidas del diseño" onClick={() => putB(Object.fromEntries(MEDIDAS.map(k => [k, undefined])))} /></Grp>
        <Grp t="Página y hojas">
          {(() => { const tp = sel ? topOf(sel) : null; const tb = tp ? getAt(d, tp) : null; const put = (patch: Json) => tp && setD(setAt(d, tp, { ...tb, ...patch })); return <>
            {th.layout.startsWith('superejecutivo') && <div className="fld"><label>Página (Super ejecutivo)</label><select value={tb?.pagina || ''} disabled={!tb} onChange={e => put({ pagina: e.target.value || undefined })}><option value="">Derecha (contenido)</option><option value="izquierda">Izquierda (bajo el título)</option></select></div>}
            <div className="fld"><label title="Divide la sección en hojas: este bloque y los siguientes pasan a una hoja nueva, que se pasa con las flechas"><input type="checkbox" disabled={!tb || tb.pagina === 'izquierda'} checked={!!tb?.hoja_nueva} onChange={e => put({ hoja_nueva: e.target.checked || undefined })} /> Empieza una hoja nueva aquí</label></div>
          </> })()}
        </Grp>
        <Grp t="Organizar"><Btn i="left" l="Antes" title="Alt + ↑" onClick={() => p.op('up')} /><Btn i="right" l="Después" title="Alt + ↓" onClick={() => p.op('down')} /><Btn i="copy" l="Duplicar" title="Ctrl/Cmd + D" onClick={() => p.op('dup')} /></Grp>
        </Sec>
        <Sec t="Gráfico, partes y animación" closed>
        {b.type === 'chart' && <Grp t="Gráfico"><div className="fld"><label>Tipo</label><select value={b.kind} onChange={e => putB({ kind: e.target.value })}>{p.kinds.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
          <details className="cgd"><summary>Ver los tipos con vista previa</summary><ChartGallery d={p.d} w={128} actual={b.kind} onPick={k => putB({ kind: k })} /><p className="mut">Cambia solo el tipo: tus datos se quedan. Si el nuevo tipo pide otra forma de datos (flujos, calendario…), edítalos en «Todas las opciones».</p></details></Grp>}
        {(b.type === 'ring_card' || b.type === 'agreement') && <Grp t="Visualización"><div className="fld"><label>Cómo se dibuja</label>
          <select value={b.viz || 'ring'} onChange={e => putB({ viz: e.target.value })}>{VIZ.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></Grp>}
        {canSplit(b) && <Grp t="Partes"><Btn i="columns" l="Separar en casillas" title="Cada parte pasa a ser una casilla que se arrastra, intercambia y bloquea sola" onClick={() => p.op('split')} /></Grp>}
        <Grp t="Agrupar">{b.type !== 'popup' ? <Btn i="window" l="Ventana emergente" title="Convierte esta casilla en una tarjeta que, al hacer clic, abre la casilla en una ventana" onClick={() => p.op('topopup')} /> : <Btn i="columns" l="Sacar de ventana" title="Saca las casillas de la ventana emergente" onClick={() => p.op('ungroup')} />}{b.type === 'group' ? <Btn i="columns" l="Desagrupar" title="Suelta las casillas del grupo" onClick={() => p.op('ungroup')} /> : <Btn i="layers" l="Unir con siguiente" title="Juntas se mueven como un bloque, y cada una se puede mover sola" onClick={() => p.op('groupnext')} />}{sel && parentBlock(d, sel) && <Btn i="left" l="Contenedor" title="Selecciona el bloque que contiene a esta casilla" onClick={() => p.op('parent')} />}</Grp>
        <Grp t="Animación de entrada"><div className="fld"><label>Al abrir la página</label><select value={b.anim || ''} onChange={e => putB({ anim: e.target.value || undefined })}>{ANIMS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></Grp>
        </Sec>
        <Sec t="Copiar, bloquear y quitar" closed>
        <Grp t="Entre botones y secciones"><Btn i="copy" l="Copiar" title="Ctrl/Cmd + C: copia la casilla para pegarla en otro botón o sección" onClick={() => p.op('copy')} /><Btn i="trash" l="Cortar" title="Ctrl/Cmd + X: la mueve a otro botón o sección" onClick={() => p.op('cut')} /><Btn i="import" l="Pegar" title="Ctrl/Cmd + V: pega debajo de la casilla seleccionada o al final del botón que estás viendo" onClick={() => p.op('paste')} /><Btn i="layers" l="Guardar en mis casillas" title="Guarda esta casilla tal como está (textos, colores, tamaños) para reusarla desde Elementos → Mis casillas" onClick={() => p.op('guardarmia')} /></Grp>
        <Grp t="Más"><Btn i="sliders" l="Todas las opciones" onClick={() => p.openDrawer('casilla')} /><Btn i="lock" l="Bloquear" title="Nadie la mueve, edita ni borra por accidente" onClick={() => p.op('lock')} /><Btn i="trash" l="Quitar" cls="danger" title="Supr" onClick={() => p.op('del')} /></Grp>
        </Sec>
        </>}
      </div>, host)}
    </div>
  </div>
}
