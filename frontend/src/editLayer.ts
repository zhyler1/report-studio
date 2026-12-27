// Edición directa sobre la vista previa: selección de casillas, barra de acciones y edición de texto con doble clic.
import { BLOCK } from './labels'
type Json = any
export type Host = {
  get(): Json
  put(d: Json): void
  select(p: string | null): void
  sel(): string | null
  add(listPath: string, index?: number): void
  newSection?(): void
  newTab?(secId: string, tabId?: string): void
  dropNew?(list: string, index: number, type: string, side: boolean): void
  dropZona?(bp: string, zi: number, type: string): void
  kinds: string[]
  toast(m: string): void
  openOpts?: () => void
  delNav?: (key: string) => void
  upload(f: File): Promise<string>
  toMosaico?: (bp: string) => void
}

export const topOf = (p: string): string | null => { const m = /^sections\.\d+\.blocks\.\d+/.exec(p); return m ? m[0] : null }
export const getAt = (d: Json, p: string) => p.split('.').filter(Boolean).reduce((o, k) => (o == null ? o : o[k]), d)
export const setAt = (d: Json, p: string, v: Json): Json => {
  const ks = p.split('.').filter(Boolean)
  if (!ks.length) return v
  const rec = (o: Json, i: number): Json => {
    const c = Array.isArray(o) ? [...o] : (o == null && /^\d+$/.test(ks[i])) ? [] : { ...o }   // un campo que aún no existe y se escribe por índice (items.0) es una lista, no un objeto
    c[ks[i]] = i === ks.length - 1 ? v : rec(o[ks[i]], i + 1)
    return c
  }
  return rec(d, 0)
}
/** Corrige una ruta después de quitar el elemento `i` de la lista `list`. */
const adj = (path: string, list: string, i: number): string => {
  const pre = list + '.'
  if (!path.startsWith(pre)) return path
  const rest = path.slice(pre.length).split('.'); const n = Number(rest[0])
  if (n > i) rest[0] = String(n - 1)
  return pre + rest.join('.')
}
const parentOf = (p: string) => { const k = p.split('.'); const i = Number(k.pop()); return { list: k.join('.'), i } }

/** ¿La casilla `p` está bloqueada, o está dentro de otra bloqueada? */
export const lockedAt = (d: Json, p: string | null): boolean => {
  if (!p) return false
  const k = p.split('.'); let acc = ''
  for (const x of k) { acc = acc ? acc + '.' + x : x; if (getAt(d, acc)?.locked === true) return true }
  return false
}

const LISTAS = ['stat_grid', 'row_list', 'note_list', 'card_list', 'numbered_cards', 'step_cards', 'link_cards', 'status_list', 'gallery']
/** ¿Este bloque se puede partir en casillas individuales? */
export const canSplit = (b: Json): boolean => {
  if (!b) return false
  if (LISTAS.includes(b.type)) return (b.items || []).length > 1
  if (b.type === 'proposals') return (b.show || []).length > 1
  if (b.type === 'grid') return (b.columns || []).some((c: Json[]) => c.length > 0)
  return b.type === 'plants' || b.type === 'agreement'
}
const cp = (o: Json): Json => JSON.parse(JSON.stringify(o))
/** Clave de la lista que se puede partir por la mitad (items, rows, steps…), o null. */
export const halfKey = (b: Json): string | null => { if (!b) return null; for (const k of ['items', 'rows', 'steps']) if (Array.isArray(b[k]) && b[k].length > 1) return k; return null }
/** Parte una casilla en dos: la primera mitad se queda, la segunda va en una casilla nueva debajo (y, si es de primer nivel, empieza hoja nueva). */
export const splitHalf = (d: Json, p: string, cols = false): Json => {
  const b = getAt(d, p); const key = halfKey(b); if (!key) return d
  const k = p.split('.'); const i = Number(k.pop()); const list = k.join('.')
  const n = Math.ceil(b[key].length / 2)
  const { id: _id, hoja_nueva: _h, ...rest } = cp(b)
  const a = { ...cp(b), [key]: b[key].slice(0, n) }
  const c: Json = { ...rest, [key]: cp(b[key].slice(n)) }
  if (c.title) c.title = c.title + ' (cont.)'
  if (cols) { a.span = '1/2'; c.span = '1/2'; if (c.title) c.title = b.title ? c.title.replace(' (cont.)', '') : c.title }
  else if (/^sections\.\d+\.blocks$/.test(list)) c.hoja_nueva = true
  const arr = [...getAt(d, list)]; arr.splice(i, 1, a, c)
  return setAt(d, list, arr)
}
const spanN = (n: number) => (n === 2 ? '1/2' : n === 4 ? '1/4' : '1/3')

/** Parte un bloque compuesto en casillas sueltas que se arrastran, intercambian y bloquean una por una. */
export const splitBlock = (d: Json, p: string): Json => {
  const b = getAt(d, p); if (!canSplit(b)) return d
  const k = p.split('.'); const i = Number(k.pop()); const list = k.join('.')
  const { id: _id, tints: _t, ...rest } = cp(b)
  let parts: Json[] = []
  if (b.type === 'plants') {
    if (b.title) parts.push({ type: 'heading', title: b.title })
    for (const pl of b.plants || []) parts.push({ type: 'plant_card', label: pl.label, provistos: pl.provistos, vacantes: pl.vacantes, viz: b.viz || 'bars', span: '1/3' })
    parts.push({ type: 'stat_grid', span: '1/3', items: [{ value: b.procesos, label: b.procesos_label, bind: 'plants.procesos' }] })
    parts.push({ type: 'stat_grid', span: '1/3', items: [{ value: b.posesiones, label: b.posesiones_label, bind: 'plants.posesiones' }] })
    parts.push({ type: 'callout', heading: 'Logro destacado:', text: b.logro, span: '1/3' })
  } else if (b.type === 'agreement') {
    parts.push({ type: 'heading', title: b.heading + (b.cutoff ? ' · ' + b.cutoff : '') })
    parts.push({ type: 'ring_card', value: b.avg, text: b.summary, color: b.color || 'auto', viz: b.viz || 'ring', title: 'Resultado general', span: '1/2' })
    parts.push({ type: 'card_list', style: 'checks', title: 'Principales avances alcanzados', items: cp(b.progress || []), span: '1/2' })
    parts.push({ type: 'card_list', style: 'warn', title: 'Aspectos que requieren seguimiento', items: cp(b.watch || []), span: '1/2' })
    parts.push({ type: 'card_list', style: 'plain', title: 'Próximo hito' + (b.milestone_date ? ': ' + b.milestone_date : ''), items: cp(b.milestone || []), span: '1/2' })
    if (b.table) parts.push({ type: 'table', title: b.table.title, columns: cp(b.table.columns), rows: cp(b.table.rows), span: 'full' })
  } else if (b.type === 'proposals') {
    parts = (b.show as string[]).map(s => ({ ...cp(rest), show: [s], span: 'full' }))
  } else if (b.type === 'grid') {
    const cols: Json[][] = b.columns, n = cols.length, w = spanN(n)
    const rows = Math.max(...cols.map(c => c.length))
    for (let r = 0; r < rows; r++) for (const c of cols) if (c[r]) { const x = cp(c[r]); delete x.id; if (n > 1 && (x.span || 'full') === 'full') x.span = w; parts.push(x) }
  } else {
    const items: Json[] = b.items || [], n = items.length
    const lado = ['stat_grid', 'numbered_cards', 'link_cards', 'gallery'].includes(b.type)
    if (b.type === 'gallery') {
      items.forEach(m => parts.push({ type: 'media', media: cp(m), span: spanN(n) }))
      if (b.side_card) parts.push({ type: 'card_list', style: 'plain', title: b.side_card.title, items: cp(b.side_card.items), span: spanN(n) })
      if (b.title) parts.unshift({ type: 'heading', title: b.title })
    } else {
      items.forEach((it, j) => {
        const x: Json = { ...cp(rest), items: [cp(it)], span: lado ? spanN(n) : 'full' }
        if (j > 0) { delete x.title; if ('header' in x) x.header = ''; delete x.media }
        parts.push(x)
      })
    }
  }
  if (b.type !== 'grid') parts = [{ type: 'group', span: b.span || 'full', blocks: parts }]   // se puede mover entero o por partes
  const a = [...getAt(d, list)]; a.splice(i, 1, ...parts)
  return setAt(d, list, a)
}

/** Deshace un grupo: sus casillas pasan a la lista que lo contiene. */
export const ungroup = (d: Json, p: string): Json => {
  const b = getAt(d, p); if (b?.type !== 'group' && b?.type !== 'popup') return d
  const { list, i } = parentOf(p); const a = [...getAt(d, list)]; a.splice(i, 1, ...(b.blocks || []))
  return setAt(d, list, a)
}
/** Mete la casilla en una ventana emergente: queda una tarjeta que, al hacer clic, abre la casilla original. */
export const toPopup = (d: Json, p: string): Json => {
  const b = getAt(d, p); if (!b || b.type === 'popup') return d
  const nombre = (typeof b.title === 'string' && b.title) || (typeof b.heading === 'string' && b.heading) || 'Ver detalle'
  const { list, i } = parentOf(p); const a = [...getAt(d, list)]
  a.splice(i, 1, { type: 'popup', span: b.span || 'full', label: nombre, teaser: 'Haz clic para abrir', icon: '▤', variant: 'tarjeta', size: 'mediana', blocks: [{ ...b, span: 'full' }] })
  return setAt(d, list, a)
}
/** Junta la casilla con la siguiente en un grupo. */
export const groupNext = (d: Json, p: string): Json => {
  const { list, i } = parentOf(p); const a = [...getAt(d, list)]; if (i + 1 >= a.length) return d
  a.splice(i, 2, { type: 'group', span: 'full', blocks: [a[i], a[i + 1]] })
  return setAt(d, list, a)
}
/** Ruta del bloque que contiene a `p` (un grupo o unas columnas), o null. */
export const parentBlock = (d: Json, p: string): string | null => {
  const k = p.split('.')
  while (k.length > 1) { k.pop(); const q = k.join('.'); if (getAt(d, q)?.type) return q }
  return null
}

export const listOps = {
  move(d: Json, p: string, dx: number): Json {
    const { list, i } = parentOf(p); const a = [...getAt(d, list)]; const j = i + dx
    if (j < 0 || j >= a.length) return d
    ;[a[i], a[j]] = [a[j], a[i]]; return setAt(d, list, a)
  },
  /** Mueve la casilla `p` a antes (after=false) o después de la casilla `to`; puede cambiar de lista, también hacia o desde un grupo. */
  moveTo(d: Json, p: string, to: string, after: boolean): { d: Json; path: string } | null {
    if (p === to || to.startsWith(p + '.')) return null            // no soltar dentro de sí misma
    const s = parentOf(p); const item = getAt(d, p)
    const d1 = setAt(d, s.list, getAt(d, s.list).filter((_: Json, k: number) => k !== s.i))
    const t = parentOf(adj(to, s.list, s.i))                         // el destino puede haber cambiado de índice al sacar la casilla
    const j = t.i + (after ? 1 : 0)
    const dst = [...(getAt(d1, t.list) || [])]; dst.splice(j, 0, item)
    return { d: setAt(d1, t.list, dst), path: t.list + '.' + j }
  },
  dup(d: Json, p: string): Json {
    const { list, i } = parentOf(p); const a = [...getAt(d, list)]
    const sinId = (o: Json): Json => Array.isArray(o) ? o.map(sinId) : (o && typeof o === 'object') ? Object.fromEntries(Object.entries(o).filter(([k]) => !(k === 'id' && 'type' in o)).map(([k, v]) => [k, sinId(v)])) : o
    a.splice(i + 1, 0, sinId(JSON.parse(JSON.stringify(a[i])))); return setAt(d, list, a)   // la copia no lleva id (no choca con el original)
  },
  del(d: Json, p: string): Json {
    const { list, i } = parentOf(p); return setAt(d, list, getAt(d, list).filter((_: Json, k: number) => k !== i))
  },
  insert(d: Json, list: string, i: number, b: Json): Json {
    const a = [...(getAt(d, list) || [])]; a.splice(i, 0, b); return setAt(d, list, a)
  },
}

// ── edición de texto: localizar el dato que originó el texto mostrado ──
const norm = (s: string) => s.replace(/\*\*/g, '').replace(/[\s.,$%]/g, '').toLowerCase()
type Leaf = { path: string; display: string; pre: string; suf: string; num: boolean }
function leaves(o: Json, p = '', out: Leaf[] = []): Leaf[] {
  if (Array.isArray(o)) o.forEach((x, i) => { const q = p ? p + '.' + i : String(i); if (typeof x === 'string') out.push({ path: q, display: x, pre: '', suf: '', num: false }); else leaves(x, q, out) })   // listas de textos sueltos (viñetas)
  else if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o)) {
      if (k === 'type' || k === 'id' || k === 'src' || k === 'url' || k === 'slot' || k === 'poster') continue
      const q = p ? p + '.' + k : k
      if (typeof v === 'string') out.push({ path: q, display: v, pre: '', suf: '', num: false })
      else if (typeof v === 'number') out.push({ path: q, display: (k === 'value' ? (o.prefix || '') : '') + String(v) + (k === 'value' ? (o.suffix || '') : ''), pre: k === 'value' ? o.prefix || '' : '', suf: k === 'value' ? o.suffix || '' : '', num: true })
      else leaves(v, q, out)
      if (typeof v === 'string' && k === 'value' && (o.prefix || o.suffix)) out[out.length - 1].display = (o.prefix || '') + v + (o.suffix || ''), (out[out.length - 1].pre = o.prefix || ''), (out[out.length - 1].suf = o.suffix || '')
    }
  }
  return out
}
export function applyText(d: Json, blockPath: string, old: string, k: number, neu: string): Json | null {
  const b = getAt(d, blockPath)
  const m = leaves(b).filter(l => norm(l.display) === norm(old) || norm(l.display).replace(/\d/g, '') === '' && norm(l.display) === norm(old))
  const l = m[Math.min(k, m.length - 1)]
  if (!l) return null
  let v: Json = neu
  if (l.pre && v.startsWith(l.pre)) v = v.slice(l.pre.length)
  if (l.suf && v.endsWith(l.suf)) v = v.slice(0, -l.suf.length)
  if (l.num) { const n = Number(String(v).replace(/\./g, '').replace(',', '.')); if (Number.isNaN(n)) return null; v = n }
  return setAt(d, blockPath + '.' + l.path, v)
}

// texto con formato parcial: los <span data-rc> se vuelven {{formato|texto}}; formato = #hex (color, clásico) o c:#hex;bg:#hex;s:130;f:georgia;b;i;u;x;a:url
const ser = (x: Node): string => {
  let s = ''
  x.childNodes.forEach(n => {
    if (n.nodeType === 3) s += n.nodeValue
    else if (n.nodeName === 'BR') s += '\n'
    else { const e = n as HTMLElement; const c = e.getAttribute?.('data-rc'); const i = ser(e); s += c ? `{{${c}|${i}}}` : i }
  })
  return s
}
export type Fmt = { c?: string; bg?: string; s?: number; f?: string; b?: 1; i?: 1; u?: 1; x?: 1; a?: string }
const HEX6 = /^#[0-9a-fA-F]{6}$/
export const FUENTES_TX: [string, string][] = [['', 'Letra'], ['public', 'Public Sans'], ['sistema', 'Sistema'], ['georgia', 'Georgia'], ['verdana', 'Verdana'], ['trebuchet', 'Trebuchet'], ['mono', 'Mono']]
/** Lee un formato guardado ({{…|texto}}) como objeto. */
export const parseFmt = (sp: string): Fmt => {
  const o: Fmt = {}
  if (!sp) return o
  if (HEX6.test(sp)) return { c: sp }
  for (const t of sp.split(';')) {
    const i = t.indexOf(':'); const k = i < 0 ? t : t.slice(0, i); const v = i < 0 ? '' : t.slice(i + 1)
    if ((k === 'c' || k === 'bg') && HEX6.test(v)) o[k] = v
    else if (k === 's') { const n = parseInt(v, 10); if (n >= 50 && n <= 300) o.s = n }
    else if (k === 'f') { if (FUENTES_TX.some(f => f[0] === v && v)) o.f = v }
    else if (k === 'a') { let u = v; try { u = decodeURIComponent(v) } catch { /* sin cambios */ } if (/^(https?:\/\/|mailto:)/i.test(u)) o.a = u }
    else if (k === 'b' || k === 'i' || k === 'u' || k === 'x') o[k] = 1
  }
  return o
}
/** Guarda un formato como texto. Solo color → forma clásica {{#hex|…}}, para no cambiar los informes que ya existen. */
export const serFmt = (f: Fmt): string => {
  const k = Object.keys(f).filter(x => (f as Json)[x] !== undefined && (f as Json)[x] !== '')
  if (!k.length) return ''
  if (k.length === 1 && f.c) return f.c
  const p: string[] = []
  if (f.c) p.push('c:' + f.c)
  if (f.bg) p.push('bg:' + f.bg)
  if (f.s && f.s !== 100) p.push('s:' + f.s)
  if (f.f) p.push('f:' + f.f)
  if (f.b) p.push('b'); if (f.i) p.push('i'); if (f.u) p.push('u'); if (f.x) p.push('x')
  if (f.a) p.push('a:' + f.a.replace(/[;|{}%]/g, ch => '%' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')))
  return p.join(';')
}
const isLeaf = (x: Element) => !x.querySelector('*:not(b):not(br):not([data-rc])')
export const VIZ_BUD: [string, string][] = [['donut', 'Dona (original)'], ['gauge', 'Medidor'], ['radialbar', 'Anillo de gráfico'], ['bullet', 'Barra con meta'], ['bar', 'Barra'], ['kpi', 'Cifra grande']]
export const VIZ_PLA: [string, string][] = [['bars', 'Barra apilada (original)'], ['donut', 'Dona'], ['bar', 'Barras'], ['kpi', 'Cifra grande']]
export const VIZ: [string, string][] = [['ring', 'Anillo (original)'], ['gauge', 'Medidor'], ['radialbar', 'Anillo de gráfico'], ['donut', 'Dona'], ['bullet', 'Barra con meta'], ['bar', 'Barra'], ['kpi', 'Cifra grande']]
export const RESALTES = ['#FFF3A3', '#FFD6A5', '#FFC9C9', '#CFF5D8', '#CDE4FF', '#E5D9FF']
export const COLORS = ['#C62828', '#E8711A', '#FDC800', '#2E9E5B', '#1F5FAF', '#7C3AED', '#14243F', '#FFFFFF']

const CSS = `
.rs-add{margin:14px 0;padding:18px;border:2px dashed #9db4d8;border-radius:14px;text-align:center;color:#2160b0;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;background:rgba(33,96,176,.04)}
.mos>.mc{min-height:90px}.mos>.mc>.rs-add{margin:0}.mos>.mf-azul>.rs-add,.mos>.mf-rojo>.rs-add,.mos>.mf-tinta>.rs-add{color:#fff;border-color:rgba(255,255,255,.7);background:rgba(255,255,255,.1)}.mos>.mf-amarillo>.rs-add{color:#0B1E45;border-color:#0B1E45;background:rgba(11,30,69,.06)}
.rs-ctr{display:flex;align-items:center;gap:10px;margin:8px 0 4px;font:600 12px Inter,system-ui,sans-serif;color:#5a6785}.rs-cdel{font:700 12px Inter,system-ui,sans-serif;border:1px solid #e3b3b3;background:#fff4f4;color:#b02121;border-radius:8px;padding:4px 10px;cursor:pointer}.rs-cdel:hover{background:#fde4e4}
.rs-dropNew?: (list: string, index: number, type: string, side: boolean) => void
  add:hover{background:rgba(33,96,176,.12)}
#rsHov,#rsSel{position:absolute;pointer-events:none;border-radius:10px;z-index:99990;display:none}
#rsHov{outline:2px dashed #2160b0;outline-offset:2px}#rsSel{outline:3px solid #E8711A;outline-offset:2px}#rsSel i.rz{position:absolute;background:#E8711A;border:2px solid #fff;border-radius:4px;pointer-events:auto;touch-action:none;z-index:2}#rsSel i.rz[data-rz=se]{right:-12px;bottom:-12px;width:16px;height:16px;cursor:nwse-resize}#rsSel i.rz[data-rz=e]{right:-12px;top:calc(50% - 10px);width:10px;height:20px;cursor:ew-resize}#rsSel i.rz[data-rz=s]{bottom:-12px;left:calc(50% - 10px);width:20px;height:10px;cursor:ns-resize}#rsSel .rzl{position:absolute;right:0;bottom:-34px;background:#0f1b33;color:#fff;font:600 11px Inter,system-ui,sans-serif;padding:3px 8px;border-radius:6px;white-space:nowrap;pointer-events:none}
#rsPlus{font:800 22px/1 Inter,system-ui,sans-serif;width:42px;height:42px;padding:0;border-radius:999px;border:2px dashed #E8711A;background:rgba(232,113,26,.06);color:#E8711A;cursor:pointer;flex:none;transition:all .15s}#rsPlus:hover{background:#E8711A;color:#fff;border-style:solid;transform:scale(1.08)}
#rsGx,#rsGy{position:absolute;background:#E8711A;pointer-events:none;z-index:2147483640;display:none}#rsGx{width:1px}#rsGy{height:1px}.rs-free,.rs-free *{cursor:move!important;user-select:none!important}
#rsHov .rsch{position:absolute;top:8px;left:8px;display:flex;gap:6px;pointer-events:none}
#rsHov u{pointer-events:auto;cursor:pointer;text-decoration:none;background:#475569;color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:6px 10px;border-radius:10px;box-shadow:0 3px 10px rgba(0,0,0,.3)}
.rs-b .step{position:relative}.rs-idup{position:absolute;top:8px;right:8px;z-index:5;display:none;font:700 12px Inter,system-ui,sans-serif;border:0;border-radius:8px;padding:6px 10px;background:#2160b0;color:#fff;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.25)}.rs-b .step:hover .rs-idup{display:block}.rs-idup.rs-iemb{right:150px}
.rs-grp{border:2px dashed #9db4d8;border-radius:14px;padding:12px;margin:8px 0;background:rgba(33,96,176,.03)}
#rsHov b{pointer-events:auto;cursor:grab;touch-action:none;user-select:none;background:#2160b0;color:#fff;font:700 12px Inter,system-ui,sans-serif;padding:6px 12px;border-radius:10px;box-shadow:0 3px 10px rgba(0,0,0,.3);white-space:nowrap}
#rsHov b.lk{background:#475569}
.rs-b[data-lk]{}
#rsBar{position:absolute;z-index:99999;display:none;gap:4px;background:#0f1b33;padding:5px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.35);align-items:center}
#rsBar button,#rsBar select{font:600 12px Inter,system-ui,sans-serif;border:0;border-radius:6px;padding:5px 8px;background:#26385c;color:#fff;cursor:pointer}
#rsBar button:hover{background:#3a5288}#rsBar .x{background:#a82a2a}
#rsBar label{display:inline-flex;align-items:center;gap:5px;color:#cfd8ec;font:600 11px Inter,system-ui,sans-serif;padding:0 2px}
#rsBar input[type=color]{border:2px solid #fff!important;border-radius:7px!important;box-sizing:border-box}
#rsBar .rs-more{position:relative}#rsBar .rs-menu{display:none;position:absolute;right:0;top:calc(100% + 8px);flex-direction:column;gap:3px;min-width:210px;background:#0f1b33;padding:6px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.4)}
#rsBar .rs-more.open .rs-menu{display:flex}#rsBar .rs-more.up .rs-menu{top:auto;bottom:calc(100% + 8px)}#rsBar .rs-menu button{text-align:left;white-space:nowrap;background:transparent}#rsBar .rs-menu button:hover{background:#26385c}
.hbtns{position:relative;padding-top:15px!important}.hbtns:before{content:'Botones del informe publicado (no son del editor)';position:absolute;top:-2px;left:0;font:600 10px Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#8a94a8;white-space:nowrap}
[contenteditable=true]{outline:2px solid #E8711A!important;outline-offset:3px;background:rgba(232,113,26,.08);cursor:text}
#rsDrop{position:absolute;z-index:99998;display:none;background:#E8711A;border-radius:3px;pointer-events:none;box-shadow:0 0 0 3px rgba(232,113,26,.25)}
.rs-tabdrop{outline:3px solid #E8711A!important;outline-offset:2px;background:rgba(232,113,26,.15)!important}
#rsGhost{position:fixed;z-index:100000;pointer-events:none;display:none;background:#E8711A;color:#fff;font:700 13px Inter,system-ui,sans-serif;padding:8px 14px;border-radius:12px;box-shadow:0 10px 28px rgba(0,0,0,.35);transform:translate(14px,14px);white-space:nowrap}
body.rs-dragmode,body.rs-dragmode *{cursor:grabbing!important;user-select:none!important}
body.rs-dragmode .tab{outline:2px dashed #E8711A;outline-offset:2px}
#rsDrop{box-shadow:0 0 0 4px rgba(232,113,26,.28)!important}
#rsDrop em{position:absolute;top:-24px;left:0;background:#E8711A;color:#fff;font:700 11px Inter,system-ui,sans-serif;font-style:normal;padding:3px 9px;border-radius:7px;white-space:nowrap}.rs-drag{cursor:grab!important}.rs-b.rs-dragging{opacity:.45}
#rsTg{position:absolute;z-index:99998;display:none;pointer-events:none;outline:2px dashed #E8711A;border-radius:4px}#rsTx{position:absolute;z-index:99999;display:none;flex-direction:column;gap:6px;background:#0f1b33;padding:7px 9px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.35);color:#fff;font:600 11px Inter,system-ui,sans-serif;max-width:520px}#rsTx .r1,#rsTx .r2{display:flex;gap:5px;align-items:center;flex-wrap:wrap}#rsTx span{opacity:.7;font-size:10px;text-transform:uppercase;letter-spacing:.04em}#rsTx select,#rsTx input[type=text],#rsTx #rsTa{font:600 11px Inter,system-ui,sans-serif;border:0;border-radius:6px;padding:4px 6px;background:#26385c;color:#fff}#rsTx #rsTa{width:130px}#rsTx select option{color:#000}
#rsTx i{width:20px;height:20px;border-radius:50%;border:2px solid #fff;cursor:pointer;display:inline-block}#rsTx i:hover{transform:scale(1.2)}
#rsTx input[type=color],#rsBar input[type=color]{width:26px;height:24px;padding:0;border:0;background:none;cursor:pointer}
#rsTx button{font:600 11px Inter,system-ui,sans-serif;border:0;border-radius:6px;padding:4px 7px;background:#26385c;color:#fff;cursor:pointer}
#rsBar label{display:flex;align-items:center;gap:3px;color:#fff;font:600 11px Inter,system-ui,sans-serif}
.rs-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0f1b33;color:#fff;padding:10px 16px;border-radius:10px;font:600 13px Inter,system-ui,sans-serif;z-index:99999}
`

/** Rutas de las imágenes/videos/audios de un bloque, en el orden en que se dibujan (sin entrar a bloques anidados). */
export const mediaPaths = (b: Json, base: string): string[] => {
  const out: string[] = []
  const w = (o: Json, p: string) => {
    if (!o || typeof o !== 'object') return
    if (Array.isArray(o)) { o.forEach((x, i) => w(x, p + '.' + i)); return }
    if ('src' in o && 'kind' in o && 'slot' in o) { out.push(p); return }
    for (const k of Object.keys(o)) { if (k === 'blocks' || k === 'columns') continue; w(o[k], p + '.' + k) }
  }
  w(b, base); return out
}
const MED = 'img.pimg,video.pimg,audio.mediaa'
/** Puente para la pestaña «Texto» de la botonera: actúa sobre el texto que está seleccionado en la vista previa. */
export const TXT: { hay: () => boolean; run: (a: string, v?: string) => void } = { hay: () => false, run: () => { } }
let MULTI: string[] = []   // casillas sumadas a la selección con Shift + clic (persiste cuando la vista previa se vuelve a dibujar)

export function attach(doc: Document, h: Host) {
  if (!doc.body || doc.getElementById('rsBar')) return
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st)
  const mk = (id: string) => { const e = doc.createElement('div'); e.id = id; doc.body.appendChild(e); return e }
  const hov = mk('rsHov'), sel = mk('rsSel'), bar = mk('rsBar'), tx = mk('rsTx'), tg = mk('rsTg'), drop = mk('rsDrop')
  const win = doc.defaultView!
  const rectOf = (el: Element) => {
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9
    const add = (r: DOMRect) => { if (!r.width && !r.height) return; x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom) }
    Array.from(el.children).forEach(c => add(c.getBoundingClientRect()))
    if (x1 > x2) return null
    return { l: x1 + win.scrollX, t: y1 + win.scrollY, w: x2 - x1, h: y2 - y1 }
  }
  const place = (box: HTMLElement, el: Element | null, label?: string) => {
    const r = el && rectOf(el)
    if (!r) { box.style.display = 'none'; return null }
    Object.assign(box.style, { display: 'block', left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px' })
    if (label !== undefined) { const bp = el!.getAttribute('data-bp') || ''; box.innerHTML = `<div class="rsch"><b title="Agarra y arrastra para mover la casilla">${label.startsWith('🔒') ? label + ' · bloqueada' : '⠿ Mover · ' + label}</b>${parentBlock(h.get(), bp) ? '<u title="Seleccionar el bloque que la contiene (para moverlo entero)">⬆ Contenedor</u>' : ''}</div>` }
    return r
  }
  let hovP: string | null = null
  const blockAt = (p: string | null) => (p ? doc.querySelector(`.rs-b[data-bp="${p}"]`) : null)
  const label = (el: Element) => (el.hasAttribute('data-lk') ? '🔒 ' : '') + (BLOCK[el.getAttribute('data-bt') || ''] || el.getAttribute('data-bt') || '')

  // ── selección múltiple: Shift + clic suma casillas; se mueven juntas (Mover libre) y se alinean o reparten ──
  const mb = mk('rsMb'); const mos: HTMLElement[] = []
  const stm = doc.createElement('style'); stm.textContent = `#rsMb{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;display:none;gap:4px;flex-wrap:wrap;justify-content:center;max-width:94vw;background:#0f1b33;padding:5px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.35);align-items:center}#rsMb button{font:600 12px Inter,system-ui,sans-serif;border:0;border-radius:6px;padding:5px 8px;background:#26385c;color:#fff;cursor:pointer}#rsMb button:hover{background:#3a5288}#rsMb span{color:#fff;font:600 12px Inter,system-ui,sans-serif;padding:0 6px}#rsMb .x{background:#a82a2a}.rsMo{position:absolute;pointer-events:none;border:2px dashed #E8711A;background:rgba(232,113,26,.10);border-radius:8px;z-index:99998}`; doc.head.appendChild(stm)
  const grupo = () => [h.sel(), ...MULTI].filter((x, i, a): x is string => !!x && a.indexOf(x) === i && !!blockAt(x))
  const drawMulti = () => {
    mos.forEach(x => x.remove()); mos.length = 0
    MULTI = MULTI.filter(p => p !== h.sel())
    if (!h.sel()) MULTI = []
    const g = grupo(); if (g.length < 2) { mb.style.display = 'none'; return }
    g.forEach(p => { const r = rectOf(blockAt(p)!); if (!r) return
      if (p !== h.sel()) { const o = doc.createElement('div'); o.className = 'rsMo'; Object.assign(o.style, { left: r.l - 3 + 'px', top: r.t - 3 + 'px', width: r.w + 6 + 'px', height: r.h + 6 + 'px' }); doc.body.appendChild(o); mos.push(o) } })
    mb.innerHTML = `<span>${g.length} casillas</span><button data-m="l" title="Alinear a la izquierda">⇤ Izq.</button><button data-m="c" title="Centrar horizontalmente">↔ Centro</button><button data-m="r" title="Alinear a la derecha">⇥ Der.</button><button data-m="t" title="Alinear arriba">⤒ Arriba</button><button data-m="m" title="Centrar verticalmente">↕ Medio</button><button data-m="b" title="Alinear abajo">⤓ Abajo</button><button data-m="dh" title="Repartir con el mismo espacio entre ellas, de izquierda a derecha">⇔ Repartir</button><button data-m="dv" title="Repartir con el mismo espacio entre ellas, de arriba abajo">⇕ Repartir</button><button class="x" data-m="x" title="Soltar la selección múltiple (Esc)">✕</button>`
    mb.style.display = 'flex'   // fija abajo y al centro: no tapa las casillas que quieres seguir sumando
  }
  const alinear = (m: string) => {
    const it = grupo().filter(p => !lockedAt(h.get(), p)).map(p => ({ p, r: rectOf(blockAt(p)!)!, b: getAt(h.get(), p) })).filter(x => x.r && x.b)
    if (it.length < 2) { h.toast('Necesitas al menos dos casillas sin bloquear'); return }
    const minL = Math.min(...it.map(x => x.r.l)), maxR = Math.max(...it.map(x => x.r.l + x.r.w)), minT = Math.min(...it.map(x => x.r.t)), maxB = Math.max(...it.map(x => x.r.t + x.r.h))
    const dxy = new Map<string, [number, number]>()
    for (const x of it) {
      let dx = 0, dy = 0
      if (m === 'l') dx = minL - x.r.l; else if (m === 'r') dx = maxR - (x.r.l + x.r.w); else if (m === 'c') dx = (minL + maxR) / 2 - (x.r.l + x.r.w / 2)
      else if (m === 't') dy = minT - x.r.t; else if (m === 'b') dy = maxB - (x.r.t + x.r.h); else if (m === 'm') dy = (minT + maxB) / 2 - (x.r.t + x.r.h / 2)
      dxy.set(x.p, [dx, dy])
    }
    if (m === 'dh' || m === 'dv') {
      const H = m === 'dh'; const s = [...it].sort((a, b) => H ? a.r.l - b.r.l : a.r.t - b.r.t)
      const lo = H ? minL : minT, hi = H ? maxR : maxB, tot = s.reduce((a, x) => a + (H ? x.r.w : x.r.h), 0)
      const gap = (hi - lo - tot) / (s.length - 1); let cur = lo
      for (const x of s) { const d0 = cur - (H ? x.r.l : x.r.t); dxy.set(x.p, H ? [d0, 0] : [0, d0]); cur += (H ? x.r.w : x.r.h) + gap }
    }
    const cl = (v: number) => Math.max(-2000, Math.min(2000, Math.round(v)))
    let d = h.get()
    for (const x of it) { const [dx, dy] = dxy.get(x.p)!; d = setAt(d, x.p, { ...x.b, desp_x: cl((x.b.desp_x || 0) + dx) || undefined, desp_y: cl((x.b.desp_y || 0) + dy) || undefined }) }
    h.put(d); h.toast(m === 'dh' || m === 'dv' ? 'Casillas repartidas' : 'Casillas alineadas · se ajusta en Propiedades › Mover')
  }
  mb.addEventListener('click', ev => { const b = (ev.target as HTMLElement).closest('button'); if (!b?.dataset.m) return; ev.stopPropagation(); if (b.dataset.m === 'x') { MULTI = []; drawSel() } else alinear(b.dataset.m) })
  doc.addEventListener('mousedown', ev => { if (ev.shiftKey && h.sel() && (ev.target as HTMLElement).closest?.('.rs-b') && !(ev.target as HTMLElement).closest('[contenteditable=true],input,textarea,select')) { ev.preventDefault(); win.getSelection()?.removeAllRanges() } }, true)   // Shift + clic no debe seleccionar texto de la página
  doc.addEventListener('keydown', ev => { if (ev.key === 'Escape' && MULTI.length && !(ev.target as HTMLElement)?.closest?.('[contenteditable=true],input,textarea,select')) { MULTI = []; drawSel() } }, true)
  function drawSel() { drawSel0(); drawMulti() }

  const drawSel0 = () => {
    const p = h.sel(); const el = blockAt(p)
    // las diapositivas solo reciben el ratón cuando su casilla está elegida (así se puede navegar, abrir ventanas y editar con doble clic)
    doc.querySelectorAll<HTMLElement>('.rs-slides iframe').forEach(f => { f.style.pointerEvents = p && f.closest('[data-bp]')?.getAttribute('data-bp') === p ? 'auto' : 'none' })
    const r = place(sel, el)
    if (!r || !p || !el) { bar.style.display = 'none'; sel.innerHTML = ''; return }
    const t = el.getAttribute('data-bt'); const b = getAt(h.get(), p)
    sel.innerHTML = lockedAt(h.get(), p) ? '' : '<i class="rz" data-rz="e" title="Arrastra para cambiar el ancho"></i><i class="rz" data-rz="s" title="Arrastra para cambiar el alto"></i><i class="rz" data-rz="se" title="Arrastra para cambiar ancho y alto (Shift = mantener proporción)"></i>'
    if (lockedAt(h.get(), p)) {
      bar.innerHTML = b?.locked
        ? `<span style="color:#fff;font:600 12px Inter,system-ui,sans-serif;padding:0 6px">🔒 Casilla bloqueada</span>${b && topOf(p) && getAt(h.get(), topOf(p)!)?.pagina !== 'izquierda' ? (() => { const tb = getAt(h.get(), topOf(p)!); return `<button data-a="hoja" title="Divide la sección en hojas: este bloque y los siguientes pasan a una hoja nueva, que se pasa con las flechas">${tb?.hoja_nueva ? '✕ Quitar salto de hoja' : '📄 Nueva hoja desde aquí'}</button>` })() : ''}<button data-a="lock" title="Quitar el bloqueo">🔓 Desbloquear</button>`
        : `<span style="color:#fff;font:600 12px Inter,system-ui,sans-serif;padding:0 6px">🔒 Dentro de una casilla bloqueada</span>`
      bar.style.display = 'flex'; bar.style.left = Math.max(4, r.l) + 'px'; bar.style.top = Math.max(4, r.t - 42) + 'px'
      return
    }
    const kinds = t === 'chart' ? `<select id="rsK">${h.kinds.map(k => `<option value="${k}"${b?.kind === k ? ' selected' : ''}>${k}</option>`).join('')}</select>` : ''
    const vl = t === 'budget' ? [VIZ_BUD, 'donut'] : t === 'plants' ? [VIZ_PLA, 'bars'] : (t === 'ring_card' || t === 'agreement') ? [VIZ, 'ring'] : null
    const viz = vl ? `<select id="rsV" title="Cómo se dibuja">${(vl[0] as [string, string][]).map(([k, l]) => `<option value="${k}"${(b?.viz || vl[1]) === k ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''
    bar.innerHTML = `<button data-a="drag" class="rs-drag" style="touch-action:none" title="Arrastra para mover la casilla">⠿ Arrastrar</button><button data-a="free" style="touch-action:none" title="Arrastra para colocarla donde quieras, con guías de alineación (Alt = sin imán · Shift = un solo eje). Se guarda como desplazamiento.">✥ Mover libre</button><button data-a="up" title="Subir">↑</button><button data-a="down" title="Bajar">↓</button><button data-a="dup" title="Duplicar">⧉ Duplicar</button><button data-a="add" title="Agregar casilla debajo">＋ Debajo</button><button data-a="opts" title="Abre el panel con todas las opciones de esta casilla">⚙ Opciones</button><label title="Color de fondo de la casilla">Fondo<input type="color" id="rsBg" value="${b?.bg || '#ffffff'}"></label><label title="Color del texto dentro de la casilla">Texto<input type="color" id="rsFg" value="${b?.fg || '#14243f'}"></label>${kinds}${viz}<span class="rs-more"><button data-more="1" title="Más acciones de esta casilla">⋯ Más</button><div class="rs-menu">${mediaPaths(b, p).length ? '<button data-a="img" title="Sube una imagen, video o audio desde tu equipo (también puedes arrastrar el archivo sobre la imagen, pegarlo, o hacer doble clic en ella)">🖼 Subir imagen</button>' : ''}${b && !b.embed && !['media', 'gallery', 'grid', 'group'].includes(b.type) ? '<button data-a="embed" title="Incrusta una imagen, video o audio en esta casilla">🖼 ＋ Imagen/video</button>' : ''}<button data-a="clr" title="Quitar colores de la casilla">Sin color</button>${halfKey(b) ? '<button data-a="cols" title="Parte la casilla en dos columnas lado a lado: la lista se reparte por la mitad (luego puedes mover elementos entre ellas)">⫼ En 2 columnas</button><button data-a="half" title="Parte esta casilla en dos mitades: la segunda queda en una casilla nueva (y, si es de primer nivel, en una hoja nueva)">✂ Dividir en 2 hojas</button>' : ''}${canSplit(b) ? '<button data-a="split" title="Convierte el bloque en casillas sueltas: cada parte se arrastra e intercambia sola">⧉ Separar en casillas</button>' : ''}${parentBlock(h.get(), p) ? '<button data-a="parent" title="Seleccionar el bloque que contiene a esta casilla">⬆ Contenedor</button>' : ''}${b?.type === 'popup' ? '<button data-a="ungroup" title="Saca las casillas de la ventana emergente">Sacar de la ventana</button>' : (b ? '<button data-a="topopup" title="Convierte esta casilla en una ventana emergente: se abre al hacer clic">🪟 En ventana</button>' : '')}${b?.type === 'group' ? '<button data-a="ungroup" title="Suelta las casillas del grupo">Desagrupar</button>' : '<button data-a="groupnext" title="Junta esta casilla con la siguiente en un grupo">Agrupar con la siguiente</button>'}${b && topOf(p) && String(h.get()?.meta?.theme?.layout || '').startsWith('superejecutivo') ? (() => { const tb = getAt(h.get(), topOf(p)!); return `<button data-a="pg" title="Cambia el bloque de página: debajo del título (izquierda) o en la página de contenido (derecha)">${tb?.pagina === 'izquierda' ? '▶ A la página derecha' : '◀ A la página izquierda'}</button>` })() : ''}</div></span><button data-a="lock" title="Bloquear: nadie la mueve, edita ni borra por accidente">🔒</button><button data-a="del" class="x" title="Eliminar">✕</button>`
    bar.style.display = 'flex'
    bar.style.left = Math.max(4, r.l) + 'px'; bar.style.top = Math.max(4, r.t - 42) + 'px'
  }

  // ── imágenes: doble clic, arrastrar un archivo encima, pegar, o botón de la barra ──
  const medOf = (t: EventTarget | null) => {
    const el = t as HTMLElement | null; if (!el?.closest) return null
    const sl = el.closest('.slot') as HTMLElement | null
    const m = sl ? sl.previousElementSibling : el.closest(MED)
    if (!m || !m.matches(MED)) return null
    const blk = m.closest('[data-bp]'); if (!blk) return null
    const all = [...blk.querySelectorAll(MED)].filter(x => x.closest('[data-bp]') === blk)
    return { bp: blk.getAttribute('data-bp')!, idx: all.indexOf(m), n: all.length, srcs: all.map(x => !!x.getAttribute('src')) }
  }
  const putMedia = async (bp: string, idx: number, n: number, f: File) => {
    const d = h.get(); const ps = mediaPaths(getAt(d, bp), bp)
    if (lockedAt(d, bp)) { h.toast('Casilla bloqueada 🔒: desbloquéala para cambiarla'); return }
    if (ps.length !== n || !ps[idx]) { h.toast('No pude ubicar la imagen aquí: cámbiala desde el panel de la casilla'); return }
    if (!/^(image|video|audio)\//.test(f.type)) { h.toast('Ese archivo no es una imagen, video ni audio'); return }
    h.toast('Subiendo…')
    try {
      const url = await h.upload(f)
      const kind = f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'image'
      const cur = getAt(h.get(), ps[idx]); h.put(setAt(h.get(), ps[idx], { ...cur, src: url, kind })); h.toast('Archivo subido ✓')
    } catch (x: any) { h.toast('No se pudo subir: ' + (x?.message || x)) }
  }
  const pickFile = (cb: (f: File) => void) => {
    const i = doc.createElement('input'); i.type = 'file'; i.accept = 'image/*,video/*,audio/*'
    i.onchange = () => { const f = i.files?.[0]; if (f) cb(f) }; i.click()
  }
  doc.addEventListener('dblclick', e => {
    const m = medOf(e.target); if (!m) return
    e.preventDefault(); e.stopImmediatePropagation()
    pickFile(f => putMedia(m.bp, m.idx, m.n, f))
  }, true)
  doc.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files') && medOf(e.target)) e.preventDefault() })
  doc.addEventListener('drop', e => {
    const m = medOf(e.target), f = e.dataTransfer?.files?.[0]
    e.preventDefault(); if (!m || !f) return
    putMedia(m.bp, m.idx, m.n, f)
  })
  doc.addEventListener('paste', e => {
    if (doc.querySelector('[contenteditable=true]')) return
    const f = [...(e.clipboardData?.files || [])].find(x => /^(image|video)\//.test(x.type)); const p = h.sel(); if (!f || !p) return
    const blk = doc.querySelector(`[data-bp="${p}"]`); if (!blk) return
    const all = [...blk.querySelectorAll(MED)].filter(x => x.closest('[data-bp]') === blk)
    if (!all.length) return
    e.preventDefault(); const i = Math.max(0, all.findIndex(x => !x.getAttribute('src')))
    putMedia(p, i, all.length, f)
  })
  const act = (a: string) => {
    const p = h.sel(); if (!p) return
    if (a === 'opts') { h.openOpts?.(); return }
    if (a === 'img') {
      const blk = doc.querySelector(`[data-bp="${p}"]`); const all = blk ? [...blk.querySelectorAll(MED)].filter(x => x.closest('[data-bp]') === blk) : []
      if (all.length) { const i = Math.max(0, all.findIndex(x => !x.getAttribute('src'))); pickFile(f => putMedia(p, i, all.length, f)) }
      return
    }
    const d = h.get()
    if (a === 'embed') { h.put(setAt(d, p + '.embed', { kind: 'image', slot: 'imagen-adjunta.jpg', src: '', alt: '', caption: '', zoom: true, height: 220 })); h.toast('Recuadro agregado: arrastra la imagen o el video encima, o usa «Subir imagen». Posición en Todas las opciones.'); return }
    if (a === 'hoja') { const tp = topOf(p) || p; const on = !getAt(d, tp)?.hoja_nueva; h.put(setAt(d, tp + '.hoja_nueva', on || undefined)); h.toast(on ? 'Desde esta casilla empieza una hoja nueva' : 'Salto de hoja quitado'); return }
    if (a === 'pg') { const tp = topOf(p) || p; const izq = getAt(d, tp)?.pagina === 'izquierda'; h.put(setAt(d, tp + '.pagina', izq ? undefined : 'izquierda')); h.toast(izq ? 'La casilla pasó a la página derecha' : 'La casilla pasó a la página izquierda, bajo el título'); return }
    if (a === 'lock') { h.put(setAt(d, p + '.locked', !getAt(d, p)?.locked)); h.toast(getAt(d, p)?.locked ? 'Casilla desbloqueada' : 'Casilla bloqueada 🔒'); return }
    if (lockedAt(d, p)) { h.toast('Casilla bloqueada 🔒: desbloquéala para cambiarla'); return }
    if (a === 'parent') { const q = parentBlock(d, p); if (q) h.select(q); return }
    if (a === 'ungroup') { h.put(ungroup(d, p)); h.select(null); h.toast('Grupo deshecho'); return }
    if (a === 'topopup') { h.put(toPopup(d, p)); h.toast('Ahora es una ventana emergente: la casilla quedó adentro'); return }
    if (a === 'groupnext') { h.put(groupNext(d, p)); h.toast('Agrupada con la siguiente: se mueven juntas, o por partes'); return }
    if (a === 'cols') { h.put(splitHalf(d, p, true)); h.select(null); h.toast('Dos columnas lado a lado: edita cada una; ajusta el ancho en Casilla › Ancho'); return }
    if (a === 'half') { h.put(splitHalf(d, p)); h.select(null); h.toast('Dividida en dos: la segunda mitad quedó en una casilla nueva'); return }
    if (a === 'split') { h.put(splitBlock(d, p)); h.select(null); h.toast('Separada en casillas: ahora cada parte se arrastra sola'); return }
    if (a === 'up') h.put(listOps.move(d, p, -1)); else if (a === 'down') h.put(listOps.move(d, p, 1))
    else if (a === 'dup') h.put(listOps.dup(d, p))
    else if (a === 'clr') h.put(setAt(setAt(d, p + '.bg', ''), p + '.fg', ''))
    else if (a === 'del') { if (win.confirm('¿Eliminar esta casilla?')) { h.put(listOps.del(d, p)); h.select(null) } }
    else if (a === 'add') { const { list, i } = parentOf(p); h.add(list, i + 1) }
    // la selección sigue al movimiento
    if (a === 'up' || a === 'down') { const { list, i } = parentOf(p); h.select(list + '.' + (i + (a === 'up' ? -1 : 1))) }
  }
  bar.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (b?.dataset.more) { e.stopPropagation(); const w = b.parentElement; w?.classList.toggle('open'); if (w?.classList.contains('open')) { const r = b.getBoundingClientRect(); w.classList.toggle('up', r.bottom + 250 > (doc.defaultView?.innerHeight || 800) && r.top > 250) } return } if (b?.dataset.a) { e.stopPropagation(); act(b.dataset.a) } })
  bar.addEventListener('change', e => { const s = e.target as HTMLSelectElement; const p0 = h.sel(); if (p0 && (s.id === 'rsBg' || s.id === 'rsFg')) { h.put(setAt(h.get(), p0 + (s.id === 'rsBg' ? '.bg' : '.fg'), s.value)); return } if (s.id === 'rsV') { const p = h.sel(); if (p) h.put(setAt(h.get(), p + '.viz', s.value)); return } if (s.id === 'rsK') { const p = h.sel(); if (p) h.put(setAt(h.get(), p + '.kind', s.value)) } })

  doc.addEventListener('mousemove', e => {
    const t = e.target as HTMLElement; if (e.buttons || t.closest('#rsBar') || t.closest('#rsSel') || t.closest('#rsHov') || doc.querySelector('[contenteditable=true]')) return
    const el = t.closest('.rs-b'); if (!el) { hov.style.display = 'none'; return }
    hovP = el.getAttribute('data-bp'); place(hov, el, label(el))
  })
  doc.addEventListener('click', e => {
    if (Date.now() - dragEnd < 350) { e.preventDefault(); e.stopPropagation(); return }
    const t = e.target as HTMLElement
    if (t.closest('#rsBar') || t.closest('#rsMb') || t.closest('#rsSel') || t.closest('[contenteditable=true]')) return
    const du = t.closest('[data-idup]') as HTMLElement | null
    if (du) { e.preventDefault(); e.stopPropagation(); h.put(listOps.dup(h.get(), du.dataset.idup!)); h.toast('Paso duplicado: cámbiale el título, la fecha y el texto'); return }
    const cd = t.closest('[data-cdel]') as HTMLElement | null
    if (cd) {
      e.preventDefault(); e.stopPropagation()
      if (cd.dataset.vacio === '1' || confirm('Este contenedor tiene casillas. ¿Quitarlo con todo su contenido? Puedes deshacer con Ctrl+Z.')) { h.put(listOps.del(h.get(), cd.dataset.cdel!)); h.toast('Contenedor quitado · Ctrl+Z para deshacer') }
      return
    }
    const em = t.closest('[data-iemb]') as HTMLElement | null
    if (em) {
      e.preventDefault(); e.stopPropagation(); const ip = em.dataset.iemb!
      pickFile(async f => {
        if (!/^(image|video|audio)\//.test(f.type)) { h.toast('Ese archivo no es una imagen, video ni audio'); return }
        h.toast('Subiendo…')
        try {
          const url = await h.upload(f); const kind = f.type.startsWith('video') ? 'video' : f.type.startsWith('audio') ? 'audio' : 'image'
          const cur = getAt(h.get(), ip)?.embed || { slot: 'imagen-paso.jpg', alt: '', caption: '', zoom: true, height: 220 }
          h.put(setAt(h.get(), ip + '.embed', { ...cur, kind, src: url })); h.toast('Archivo subido ✓ debajo del texto del paso')
        } catch (x: any) { h.toast('No se pudo subir: ' + x.message) }
      })
      return
    }
    const ad = t.closest('.rs-add') as HTMLElement | null
    if (ad) { e.preventDefault(); const l = ad.dataset.addto!; h.add(l, (getAt(h.get(), l) || []).length); return }
    const el = t.closest('.rs-b'); if (!el) return
    if (t.closest('a')) e.preventDefault()
    const bp0 = el.getAttribute('data-bp')!
    if (e.shiftKey && h.sel() && h.sel() !== bp0) {   // Shift + clic: suma o quita esta casilla de la selección múltiple
      e.preventDefault(); e.stopPropagation()
      MULTI = MULTI.includes(bp0) ? MULTI.filter(x => x !== bp0) : [...MULTI, bp0]
      drawSel(); if (MULTI.length === 1) h.toast('Shift + clic suma más casillas · «Mover libre» las mueve juntas · la barra de abajo alinea y reparte · Esc suelta')
      return
    }
    MULTI = []
    h.select(bp0)
  }, true)
  // ── color de texto o cifra al seleccionar ──
  type Seg = { t: string; c: string }
  type Pend = { fp?: string; bp: string; text: string; kt: number; old: string; k: number; s0: number; e0: number; whole: boolean; plain: boolean; segs: Seg[] }
  let pend: Pend | null = null
  const hideTx = () => { tx.style.display = 'none'; tg.style.display = 'none'; pend = null }
  const sw = (cls: string, list: string[]) => list.map(c => `<i data-${cls}="${c}" style="background:${c}" title="${c}"></i>`).join('')
  tx.innerHTML = `<div class="r1"><button data-f="b" title="Negrilla"><b>B</b></button><button data-f="i" title="Cursiva"><span style="font-style:italic;font-weight:700">I</span></button><button data-f="u" title="Subrayado"><u>U</u></button><button data-f="x" title="Tachado"><s>S</s></button><button data-f="s-" title="Texto más pequeño">A−</button><button data-f="s+" title="Texto más grande">A+</button><select id="rsTf" title="Letra">${FUENTES_TX.map(f => `<option value="${f[0]}">${f[1]}</option>`).join('')}</select><input id="rsTa" placeholder="🔗 https://…" title="Enlace: escribe la dirección y pulsa Enter (vacío = quitar)"><button data-f="clr" title="Quita todo el formato de lo seleccionado">Sin formato</button></div>`
    + `<div class="r2"><span>Texto</span>${sw('c', COLORS)}<input type="color" id="rsTc" title="Otro color de texto"><button data-c="">Sin color</button></div><div class="r2"><span>Resalte</span>${sw('bg', RESALTES)}<input type="color" id="rsTb" title="Otro color de resalte"><button data-bg="">Sin resalte</button></div>`
  /** Formato actual de cada tramo que toca la selección. */
  const selFmts = (): Fmt[] => {
    const p = pend; if (!p) return []
    const out: Fmt[] = []; let pos = 0
    for (const sg of p.segs) { const a = pos, b2 = pos + sg.t.length; pos = b2; if (Math.max(a, p.s0) < Math.min(b2, p.e0)) out.push(parseFmt(sg.c)) }
    return out
  }
  /** Cambia el color de una cifra o texto completo (por casilla, como siempre). */
  const colorWhole = (c: string) => {
    const p = pend; if (!p) return
    const d = h.get(); const b = getAt(d, p.bp)
    const l = (b.tints || []).filter((x: Json) => !(x.t === p.text && x.k === p.kt)); if (c) l.push({ t: p.text, k: p.kt, c })
    h.put(setAt(d, p.bp + '.tints', l)); hideTx()
  }
  /** Aplica `patch` al formato de cada tramo seleccionado y guarda el texto con las marcas {{…|…}}. */
  const applyFmt = (patch: (f: Fmt) => Fmt) => {
    const p = pend; if (!p) return
    const out: Seg[] = []; let pos = 0
    for (const sg of p.segs) {
      const a = pos, b2 = pos + sg.t.length; pos = b2
      const i0 = Math.max(a, p.s0), i1 = Math.min(b2, p.e0)
      if (i0 >= i1) { out.push(sg); continue }
      if (i0 > a) out.push({ t: sg.t.slice(0, i0 - a), c: sg.c })
      out.push({ t: sg.t.slice(i0 - a, i1 - a), c: serFmt(patch(parseFmt(sg.c))) })
      if (i1 < b2) out.push({ t: sg.t.slice(i1 - a), c: sg.c })
    }
    const m: Seg[] = []
    for (const sg of out) { if (!sg.t) continue; const l = m[m.length - 1]; if (l && l.c === sg.c) l.t += sg.t; else m.push({ ...sg }) }
    const neu = m.map(sg => (sg.c ? `{{${sg.c}|${sg.t}}}` : sg.t)).join('')
    if (p.fp) { const d0 = h.get(); if (getAt(d0, p.fp) !== p.old) { h.toast('Ese texto se calcula o viene de otro dato; edítalo en su panel'); return } h.put(setAt(d0, p.fp, neu)); hideTx(); return }
    const r = applyText(h.get(), p.bp, p.old, p.k, neu)
    if (r) { h.put(r); hideTx() } else h.toast('Ese texto se calcula o viene de otro dato; edítalo en el panel')
  }
  /** Los ajustes de estilo no aplican a cifras ni a textos con salto de línea (se ajustan por casilla en el panel). */
  const needText = (): boolean => { if (pend && pend.whole && !pend.plain) { h.toast('En cifras solo se cambia el color aquí; el tamaño y el estilo se ajustan por casilla en el panel'); return false } return !!pend }
  const setKey = (f: Fmt, k: keyof Fmt, v: Fmt[keyof Fmt] | undefined): Fmt => { const g: Json = { ...f }; if (v === undefined || v === '' || v === null) delete g[k]; else g[k] = v; return g }
  const setColor = (k: 'c' | 'bg', c: string) => { if (k === 'c' && pend && pend.whole && !pend.fp) { colorWhole(c); return } if (k === 'bg' && !needText()) return; applyFmt(f => setKey(f, k, c)) }
  tx.addEventListener('mousedown', e => { const t = e.target as HTMLElement; if (t.tagName !== 'INPUT' && t.tagName !== 'SELECT' && t.tagName !== 'OPTION') e.preventDefault() })
  tx.addEventListener('click', e => {
    const t = e.target as HTMLElement
    const c = t.closest('[data-c]') as HTMLElement | null; if (c) { setColor('c', c.dataset.c!); return }
    const bg = t.closest('[data-bg]') as HTMLElement | null; if (bg) { setColor('bg', bg.dataset.bg!); return }
    const fb = t.closest('[data-f]') as HTMLElement | null; if (!fb || !needText()) return
    const a = fb.dataset.f!
    if (a === 'b' || a === 'i' || a === 'u' || a === 'x') { const on = !selFmts().every(f => f[a]); applyFmt(f => setKey(f, a, on ? 1 : undefined)) }
    else if (a === 's+' || a === 's-') applyFmt(f => setKey(f, 's', Math.max(50, Math.min(300, (f.s || 100) + (a === 's+' ? 10 : -10)))))
    else if (a === 'clr') applyFmt(() => ({}))
  })
  tx.addEventListener('change', e => {
    const i = e.target as HTMLInputElement
    if (i.id === 'rsTc') setColor('c', i.value)
    else if (i.id === 'rsTb') setColor('bg', i.value)
    else if (i.id === 'rsTf' && needText()) applyFmt(f => setKey(f, 'f', i.value))
  })
  tx.addEventListener('keydown', e => {
    const i = e.target as HTMLInputElement; if (i.id !== 'rsTa' || e.key !== 'Enter') return
    e.preventDefault(); if (!needText()) return
    let u = i.value.trim(); if (u && !/^(https?:\/\/|mailto:)/i.test(u)) u = /@/.test(u) ? 'mailto:' + u : 'https://' + u
    applyFmt(f => setKey(f, 'a', u))
  })
  // si no hay un texto «preparado» pero sí una selección viva en la página (p. ej. tras doble clic para escribir), se usa esa selección
  const desdeSel = () => {
    if (pend) return
    const ed = doc.querySelector('[contenteditable=true]') as HTMLElement | null
    const s = win.getSelection()
    if (ed) {   // estaba escribiendo (doble clic): se cierra la edición y se prepara lo seleccionado (o todo el texto) para dar formato
      let a0 = 0, b0 = (ed.textContent || '').length
      if (s && s.rangeCount && !s.isCollapsed && ed.contains(s.anchorNode)) {
        const rg = s.getRangeAt(0), p0 = doc.createRange(); p0.selectNodeContents(ed); p0.setEnd(rg.startContainer, rg.startOffset)
        a0 = p0.toString().length; b0 = a0 + rg.toString().length
      }
      const d0 = h.get(); ed.blur()
      if (h.get() !== d0) { h.toast('Texto actualizado. Elígelo otra vez para darle formato.'); return }
      const tn = ed.firstChild; if (!tn || tn.nodeType !== 3) return
      const r = doc.createRange(); r.setStart(tn, Math.min(a0, (tn.nodeValue || '').length)); r.setEnd(tn, Math.min(b0, (tn.nodeValue || '').length))
      fromRange(r, false); return
    }
    if (s && s.rangeCount && !s.isCollapsed) fromRange(s.getRangeAt(0), false)
  }
  TXT.hay = () => { desdeSel(); return !!pend }
  TXT.run = (a, v = '') => {
    desdeSel()
    if (!pend) { h.toast('Primero selecciona un texto en la página, arrastrando el mouse sobre él'); return }
    if (a === 'c') { setColor('c', v); return }
    if (a === 'bg') { setColor('bg', v); return }
    if (!needText()) return
    if (a === 'b' || a === 'i' || a === 'u' || a === 'x') { const on = !selFmts().every(f => f[a]); applyFmt(f => setKey(f, a, on ? 1 : undefined)) }
    else if (a === 's+' || a === 's-') applyFmt(f => setKey(f, 's', Math.max(50, Math.min(300, (f.s || 100) + (a === 's+' ? 10 : -10)))))
    else if (a === 'f') applyFmt(f => setKey(f, 'f', v))
    else if (a === 'a') { let u = v.trim(); if (u && !/^(https?:\/\/|mailto:)/i.test(u)) u = /@/.test(u) ? 'mailto:' + u : 'https://' + u; applyFmt(f => setKey(f, 'a', u)) }
    else if (a === 'clr') applyFmt(() => ({}))
  }
  doc.addEventListener('mousedown', e => { if (!(e.target as HTMLElement).closest('#rsTx')) hideTx() })
  /** Prepara el texto de `r` para la pestaña «Texto»; con `show` también abre la barra flotante. */
  const fromRange = (r: Range, show: boolean) => {
    const n = r.commonAncestorContainer; let el = (n.nodeType === 3 ? n.parentElement : n) as HTMLElement | null
    if (!el || el.closest('[contenteditable=true],svg,.rs-chart,#rsBar,#rsTx,.rs-rich')) return
    const fpEl = el.closest('[data-fp]') as HTMLElement | null
    const blk = el.closest('.rs-b') as HTMLElement | null
    if (fpEl && !blk) { el = fpEl } else if (!blk || lockedAt(h.get(), blk.getAttribute('data-bp'))) return
    while (blk && el !== blk && el.parentElement && el.parentElement !== blk && !el.hasAttribute('data-to') && (/^(B|I|STRONG|EM)$/.test(el.tagName) || el.hasAttribute('data-rc'))) el = el.parentElement
    if (blk && (el === blk || !isLeaf(el))) { if (el === blk || el.querySelector('div,p,li,table,figure,h3,h4,ul')) return }
    const text = (el.textContent || '').trim(); if (!text) return
    const whole = r.toString().trim() === text || el.hasAttribute('data-to') || /^[\d.,\s%$]+$/.test(text) || !!el.querySelector('br')
    const segs: { t: string; c: string }[] = []
    const walk = (x: Node, c: string) => x.childNodes.forEach(m => { if (m.nodeType === 3) segs.push({ t: m.nodeValue || '', c }); else if ((m as HTMLElement).hasAttribute?.('data-rc')) walk(m, (m as HTMLElement).getAttribute('data-rc')!); else if (/^(B|STRONG)$/.test((m as HTMLElement).nodeName)) walk(m, serFmt({ ...parseFmt(c), b: 1 })); else walk(m, c) })
    walk(el, '')
    const r0 = doc.createRange(); r0.selectNodeContents(el); r0.setEnd(r.startContainer, r.startOffset)
    const r1 = doc.createRange(); r1.selectNodeContents(el); r1.setEnd(r.endContainer, r.endOffset)
    const old = ser(el)
    const same = blk ? Array.from(blk.querySelectorAll('*')).filter(x => isLeaf(x) && ser(x) === old) : []
    const sameT = blk ? Array.from(blk.querySelectorAll('*')).filter(x => isLeaf(x) && (x.textContent || '').trim() === text) : []
    const plain = !el.hasAttribute('data-to') && !(blk && /^[\d.,\s%$]+$/.test(text)) && !el.querySelector('br')
    pend = { fp: blk ? undefined : fpEl!.getAttribute('data-fp')!, bp: blk ? blk.getAttribute('data-bp')! : '', text, plain, kt: Math.max(0, sameT.indexOf(el)), old, k: Math.max(0, same.indexOf(el)), s0: r0.toString().length, e0: r1.toString().length, whole, segs }
    if (show) {
      const rc = r.getBoundingClientRect()
      tx.style.display = 'flex'
      tx.style.left = Math.max(4, rc.left + win.scrollX) + 'px'; tx.style.top = Math.max(4, rc.top + win.scrollY - 118) + 'px'
    } else {
      const q = el.getBoundingClientRect(); tg.style.display = 'block'; tg.style.left = q.left + win.scrollX - 3 + 'px'; tg.style.top = q.top + win.scrollY - 3 + 'px'; tg.style.width = q.width + 6 + 'px'; tg.style.height = q.height + 6 + 'px'
    }
  }
  doc.addEventListener('mouseup', e => {
    if ((e.target as HTMLElement).closest('#rsTx,#rsBar')) return
    setTimeout(() => { const s = win.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return; fromRange(s.getRangeAt(0), true) }, 280)
  })
  // un clic sobre un texto o cifra lo deja listo para la pestaña «Texto» (color, resalte…), sin tener que arrastrar el mouse
  doc.addEventListener('click', e => {
    const t = e.target as HTMLElement; if (e.detail > 1 || e.shiftKey || e.altKey || t.closest('#rsTx,#rsBar,#rsMb,#rsSel,#rsHov,a,button,input,select,textarea,svg,.rs-chart,.rs-rich,[contenteditable=true],.tab')) return
    const s = win.getSelection(); if (s && !s.isCollapsed) return
    const x = (t.closest('[data-to]') || t) as HTMLElement; if (!x.closest('.rs-b,[data-fp]') || !(x.textContent || '').trim()) return
    const r = doc.createRange(); r.selectNodeContents(x); fromRange(r, false)
  })
  // Ctrl/Cmd + clic sobre un botón o pestaña elige su texto para la pestaña «Texto» sin cambiar de sección
  doc.addEventListener('click', e => {
    if (!(e.ctrlKey || e.metaKey)) return
    const x = (e.target as HTMLElement).closest('button[data-fp]') as HTMLElement | null; if (!x) return
    e.preventDefault(); e.stopPropagation()
    const r = doc.createRange(); r.selectNodeContents(x); fromRange(r, false)
  }, true)
  doc.addEventListener('dblclick', e => {
    hideTx()
    const t = e.target as HTMLElement
    if (t.closest('svg') || t.closest('.rs-chart') || t.closest('#rsBar')) { if (t.closest('.rs-chart')) h.toast('Los datos del gráfico se editan en el panel de la derecha'); return }
    if (t.closest('.rs-rich')) { h.toast('Este texto tiene formato: edítalo en el panel de la derecha («Opciones de la casilla» → Texto)'); return }
    const fo = t.closest('[data-fp]') as HTMLElement | null
    if (fo && !fo.closest('.rs-b') && fo.tagName !== 'BUTTON') {
      const fpp = fo.getAttribute('data-fp')!, o = ser(fo)
      if (getAt(h.get(), fpp) !== o) { h.toast('Ese texto se edita en su panel'); return }
      fo.contentEditable = 'true'; fo.focus(); win.getSelection()?.selectAllChildren(fo)
      const fin2 = (ok: boolean) => {
        fo.removeEventListener('blur', ob2); fo.removeEventListener('keydown', ok3); fo.contentEditable = 'false'; fo.removeAttribute('contenteditable')
        const neu = (fo.querySelector('[data-rc]') ? ser(fo) : (fo.innerText || fo.textContent || '')).replace(/\n+$/, '')
        if (!ok || neu === o) { fo.textContent = o; return }
        h.put(setAt(h.get(), fpp, neu))
      }
      const ob2 = () => fin2(true)
      const ok3 = (ev: KeyboardEvent) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); fo.blur() } else if (ev.key === 'Escape') { ev.preventDefault(); fin2(false) } }
      fo.addEventListener('blur', ob2); fo.addEventListener('keydown', ok3)
      return
    }
    const blk = t.closest('.rs-b'); if (!blk || !t.textContent?.trim()) return
    if (lockedAt(h.get(), blk.getAttribute('data-bp'))) { h.toast('Casilla bloqueada 🔒: desbloquéala para editarla'); return }
    const fx = t.closest('[data-tx]') as HTMLElement | null
    let el: HTMLElement = fx || t
    if (fx) {
      const key = fx.dataset.tx!, old0 = fx.textContent || ''
      fx.contentEditable = 'true'; fx.focus(); win.getSelection()?.selectAllChildren(fx)
      const fin = (ok: boolean) => {
        fx.removeEventListener('blur', ob); fx.removeEventListener('keydown', ok2); fx.contentEditable = 'false'; fx.removeAttribute('contenteditable')
        let neu = (fx.innerText || fx.textContent || '').replace(/\n+$/, '')
        if (old0.startsWith(' ') && !neu.startsWith(' ')) neu = ' ' + neu
        if (!ok || neu === old0) { fx.textContent = old0; return }
        const d0 = h.get(); h.put({ ...d0, meta: { ...d0.meta, texts: { ...(d0.meta.texts || {}), [key]: neu } } })
      }
      const ob = () => fin(true)
      const ok2 = (ev: KeyboardEvent) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); fx.blur() } else if (ev.key === 'Escape') { ev.preventDefault(); fin(false) } }
      fx.addEventListener('blur', ob); fx.addEventListener('keydown', ok2)
      return
    }
    while (el !== blk && el.parentElement && el.parentElement !== blk && (/^(B|I|STRONG|EM)$/.test(el.tagName) || el.hasAttribute('data-rc')) && !/^(DIV|TD|TH)$/.test(el.parentElement.tagName)) el = el.parentElement
    if (el.querySelector('div,p,li,table,figure,h3')) { h.toast('Haz doble clic directamente sobre el texto'); return }
    const old = ser(el)
    const same = Array.from(blk.querySelectorAll('*')).filter(x => isLeaf(x) && ser(x) === old)
    const k = Math.max(0, same.indexOf(el))
    el.contentEditable = 'true'; el.focus()
    win.getSelection()?.selectAllChildren(el)
    const done = (ok: boolean) => {
      el.removeEventListener('blur', onBlur); el.removeEventListener('keydown', onKey); el.contentEditable = 'false'; el.removeAttribute('contenteditable')
      const neu = (el.querySelector('[data-rc]') ? ser(el) : (el.innerText || el.textContent || '')).replace(/\n+$/, '')
      if (!ok || neu === old) { el.textContent = old; return }
      const r = applyText(h.get(), blk.getAttribute('data-bp')!, old, k, neu)
      if (r) h.put(r); else { el.textContent = old; h.toast('Ese texto se calcula o viene de otro dato; edítalo en el panel') }
    }
    const onBlur = () => done(true)
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); el.blur() } else if (ev.key === 'Escape') { ev.preventDefault(); done(false) } }
    el.addEventListener('blur', onBlur); el.addEventListener('keydown', onKey)
  })
  // ── arrastrar casillas (eventos de puntero: ratón y táctil, con fantasma, guía y desplazamiento automático) ──
  type Drop = { kind: 'block'; to: string; after: boolean; side: boolean; swap?: boolean } | { kind: 'tab'; id: string; el: HTMLElement } | { kind: 'list'; list: string; el: HTMLElement }
  const ghost = mk('rsGhost')
  let dragP: string | null = null, dropAt: Drop | null = null, last = { x: 0, y: 0 }, raf = 0, dragEnd = 0
  const clearMarks = () => doc.querySelectorAll('.rs-tabdrop').forEach(x => x.classList.remove('rs-tabdrop'))
  const stopDrag = () => {
    dragP = null; dropAt = null; dragEnd = Date.now(); cancelAnimationFrame(raf)
    drop.style.display = 'none'; ghost.style.display = 'none'; clearMarks()
    doc.body.classList.remove('rs-dragmode')
    doc.querySelectorAll('.rs-dragging').forEach(x => x.classList.remove('rs-dragging'))
    doc.removeEventListener('pointermove', onMove, true); doc.removeEventListener('pointerup', onUp, true)
    doc.removeEventListener('pointercancel', onCancel, true); doc.removeEventListener('keydown', onEsc, true)
  }
  const hint = (t: string, tone = '') => { drop.innerHTML = `<em>${t}</em>`; drop.dataset.tone = tone }
  const resolve = () => {
    if (!dragP) return
    const { x, y } = last
    const tgt = doc.elementFromPoint(x, y) as HTMLElement | null
    clearMarks(); drop.style.display = 'none'; dropAt = null
    if (!tgt) return
    const tab = tgt.closest('.tab') as HTMLElement | null
    if (tab) { tab.classList.add('rs-tabdrop'); dropAt = { kind: 'tab', id: tab.getAttribute('data-t') || '', el: tab }; return }
    const ad = tgt.closest('.rs-add') as HTMLElement | null
    if (ad && ad.dataset.addto) { ad.classList.add('rs-tabdrop'); dropAt = { kind: 'list', list: ad.dataset.addto, el: ad }; return }
    const el = tgt.closest('.rs-b') as HTMLElement | null
    if (!el) return
    const to = el.getAttribute('data-bp')!
    if (to === dragP || to.startsWith(dragP + '.')) return
    const r = rectOf(el); if (!r) return
    const cx = x + win.scrollX, cy = y + win.scrollY
    const tspan = getAt(h.get(), to)?.span || 'full'
    const fx = (cx - r.l) / r.w, fy = (cy - r.t) / r.h
    const ok = !lockedAt(h.get(), to) && !lockedAt(h.get(), dragP) && !to.startsWith(dragP + '.') && !dragP.startsWith(to + '.')
    let side: boolean, after: boolean, swap = false
    if (tspan !== 'full') { side = true; after = fx > 0.5; if (ok && fx > 0.3 && fx < 0.7) { swap = true } }        // en una fila: bordes = antes/después, centro = intercambiar
    else if (fx < 0.22 || fx > 0.78) { side = true; after = fx > 0.5 }                                           // bordes de un bloque ancho: lado a lado
    else if (fy > 0.3 && fy < 0.7 && ok) { side = false; after = false; swap = true }                              // centro: intercambiar
    else { side = false; after = fy > 0.5 }                                                                       // arriba / abajo
    dropAt = { kind: 'block', to, after, side, swap }
    if (swap) {
      hint('Intercambiar ⇄')
      Object.assign(drop.style, { display: 'block', left: r.l - 4 + 'px', top: r.t - 4 + 'px', width: r.w + 8 + 'px', height: r.h + 8 + 'px', background: 'rgba(232,113,26,.14)', border: '3px dashed #E8711A', borderRadius: '12px', boxShadow: 'none' })
      return
    }
    Object.assign(drop.style, { background: '#E8711A', border: '0', borderRadius: '3px', boxShadow: '' })
    hint(side ? (after ? 'Al lado ▶' : '◀ Al lado') : (after ? 'Debajo' : 'Arriba'))
    Object.assign(drop.style, side
      ? { display: 'block', top: r.t + 'px', height: r.h + 'px', left: (after ? r.l + r.w + 2 : r.l - 8) + 'px', width: '7px' }
      : { display: 'block', left: r.l + 'px', width: r.w + 'px', top: (after ? r.t + r.h + 2 : r.t - 8) + 'px', height: '7px' })
  }
  const loop = () => {
    if (!dragP) return
    const m = 110, H = win.innerHeight
    if (last.y < m) win.scrollBy(0, -Math.ceil((m - last.y) / 3)); else if (last.y > H - m) win.scrollBy(0, Math.ceil((last.y - (H - m)) / 3))
    resolve(); raf = requestAnimationFrame(loop)
  }
  const onMove = (e: PointerEvent) => { e.preventDefault(); last = { x: e.clientX, y: e.clientY }; ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px' }
  const onCancel = () => stopDrag()
  const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') stopDrag() }
  const onUp = (e: PointerEvent) => {
    e.preventDefault(); last = { x: e.clientX, y: e.clientY }; resolve()
    const from = dragP, at = dropAt; stopDrag()
    if (from && at) applyDrop(from, at, e.altKey)
  }
  const startDrag = (p: string, e: PointerEvent) => {
    if (lockedAt(h.get(), p)) { h.toast('Casilla bloqueada 🔒: desbloquéala para moverla'); return }
    dragP = p; last = { x: e.clientX, y: e.clientY }
    const el = blockAt(p); el?.classList.add('rs-dragging')
    ghost.textContent = '⠿ ' + (el ? label(el) : 'Casilla'); ghost.style.display = 'block'
    ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'
    hov.style.display = 'none'; win.getSelection()?.removeAllRanges()
    doc.body.classList.add('rs-dragmode')
    doc.addEventListener('pointermove', onMove, true); doc.addEventListener('pointerup', onUp, true)
    doc.addEventListener('pointercancel', onCancel, true); doc.addEventListener('keydown', onEsc, true)
    raf = requestAnimationFrame(loop)
  }
  // ── soltar una casilla nueva arrastrada desde el panel «Elementos» (HTML5 drag and drop desde fuera del iframe) ──
  const EL = 'application/x-rs-el'
  const esExt = (ev: DragEvent) => !!ev.dataTransfer?.types?.includes(EL)
  let ext: { list: string; index: number; side: boolean } | null = null
  let extZ: { bp: string; zi: number } | null = null; let zEl: HTMLElement | null = null
  const zClear = () => { extZ = null; if (zEl) { zEl.style.outline = ''; zEl.style.outlineOffset = ''; zEl = null } }
  const extClear = () => { ext = null; zClear(); drop.style.display = 'none'; clearMarks() }
  doc.addEventListener('dragover', ev => {
    if (!esExt(ev)) return
    ev.preventDefault(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy'
    extClear()
    const tgt = doc.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null
    const ad = tgt?.closest('.rs-add') as HTMLElement | null
    if (ad?.dataset.addto) { ad.classList.add('rs-tabdrop'); ext = { list: ad.dataset.addto, index: (getAt(h.get(), ad.dataset.addto) || []).length, side: false }; return }
    const el = tgt?.closest('.rs-b') as HTMLElement | null; if (!el) return
    const to = el.getAttribute('data-bp')!
    // sobre una lámina «Diseño»: se suelta DENTRO de la zona que está debajo del cursor
    const fi = el.querySelector('iframe.efr-if') as HTMLIFrameElement | null, bd = getAt(h.get(), to)
    if (fi && bd?.type === 'slides' && bd.solo && bd.slides?.[0]?.type === 'diseno' && !lockedAt(h.get(), to)) {
      const fr = fi.getBoundingClientRect()
      if (ev.clientX >= fr.left && ev.clientX <= fr.right && ev.clientY >= fr.top && ev.clientY <= fr.bottom) {
        const sc = fr.width / (fi.clientWidth || fr.width)
        const zd = (fi.contentDocument?.elementFromPoint((ev.clientX - fr.left) / sc, (ev.clientY - fr.top) / sc) as HTMLElement | null)?.closest('.dz') as HTMLElement | null
        if (zd && zd.dataset.z !== undefined) {
          zEl = zd; zd.style.outline = '4px solid #E8711A'; zd.style.outlineOffset = '-4px'
          extZ = { bp: to, zi: Number(zd.dataset.z) }; hint('Soltar dentro de esta zona'); return
        }
      }
    }
    const r = rectOf(el); if (!r) return
    const { list, i } = parentOf(to)
    if (lockedAt(h.get(), list)) return
    const fx = (ev.clientX + win.scrollX - r.l) / r.w, fy = (ev.clientY + win.scrollY - r.t) / r.h
    const tspan = getAt(h.get(), to)?.span || 'full'
    const side = tspan !== 'full' || fx < 0.22 || fx > 0.78
    const after = side ? fx > 0.5 : fy > 0.5
    ext = { list, index: i + (after ? 1 : 0), side }
    Object.assign(drop.style, { background: '#E8711A', border: '0', borderRadius: '3px', boxShadow: '' })
    hint(side ? (after ? 'Nueva al lado ▶' : '◀ Nueva al lado') : (after ? 'Nueva debajo' : 'Nueva arriba'))
    Object.assign(drop.style, side
      ? { display: 'block', top: r.t + 'px', height: r.h + 'px', left: (after ? r.l + r.w + 2 : r.l - 8) + 'px', width: '7px' }
      : { display: 'block', left: r.l + 'px', width: r.w + 'px', top: (after ? r.t + r.h + 2 : r.t - 8) + 'px', height: '7px' })
  })
  doc.addEventListener('dragleave', ev => { if (esExt(ev) && !ev.relatedTarget) extClear() })
  doc.addEventListener('drop', ev => {
    if (!esExt(ev)) return
    ev.preventDefault(); ev.stopPropagation()
    const t = ev.dataTransfer?.getData(EL) || ''; const at = ext; const az = extZ; extClear()
    if (t && az) { h.dropZona?.(az.bp, az.zi, t); return }
    if (t) h.dropNew?.(at?.list || '', at?.index ?? 0, t, !!at?.side)
  }, true)
  const sinIds = (o: Json): Json => Array.isArray(o) ? o.map(sinIds) : (o && typeof o === 'object') ? Object.fromEntries(Object.entries(o).filter(([k]) => !(k === 'id' && 'type' in o)).map(([k, v]) => [k, sinIds(v)])) : o
  /** Alt + soltar: deja la casilla original donde está y pone una copia en el destino. */
  const copyDrop = (from: string, at: Drop) => {
    const d0 = h.get(); const src = getAt(d0, from); if (!src) return
    const item = sinIds(cp(src)); delete item.locked
    if (at.kind === 'tab' || at.kind === 'list') {
      let tl: string
      if (at.kind === 'tab') { const si = (d0.sections || []).findIndex((x: Json) => x.id === at.id); if (si < 0) { h.toast('Esa pestaña no es una sección editable'); return } tl = `sections.${si}.blocks`; dragEnd = 0; at.el.click() } else tl = at.list
      if (lockedAt(d0, tl)) { h.toast('Esa casilla está bloqueada: no se puede soltar dentro'); return }
      const dst = [...(getAt(d0, tl) || []), { ...item, span: 'full' }]
      h.put(setAt(d0, tl, dst)); h.select(tl + '.' + (dst.length - 1)); h.toast('Copia creada'); return
    }
    if (at.swap) { h.toast('Para copiar, suéltala arriba, abajo o al lado de otra casilla'); return }
    const q = parentOf(at.to); if (lockedAt(d0, q.list)) { h.toast('Esa casilla está bloqueada: no se puede soltar dentro'); return }
    const tt = getAt(d0, at.to); const idx = q.i + (at.after ? 1 : 0)
    let d: Json
    if (at.side) {
      const w = (tt?.span && tt.span !== 'full') ? tt.span : '1/2'
      d = listOps.insert(d0, q.list, idx, { ...item, span: w })
      if (!tt?.span || tt.span === 'full') d = setAt(d, at.to + '.span', w)
    } else d = listOps.insert(d0, q.list, idx, { ...item, span: 'full' })
    h.put(d); h.select(q.list + '.' + idx); h.toast('Copia creada (Alt + arrastrar)')
  }
  const applyDrop = (from: string, at: Drop, copy = false) => {
    if (copy) { copyDrop(from, at); return }
    const d0 = h.get(); const sp = parentOf(from)
    const tgtPath = at.kind === 'block' ? parentOf(at.to).list : at.kind === 'list' ? at.list : ''
    if (tgtPath && lockedAt(d0, tgtPath)) { h.toast('Esa casilla está bloqueada: no se puede soltar dentro'); return }
    if (at.kind === 'tab' || at.kind === 'list') {
      let tl: string, name = ''
      if (at.kind === 'tab') {
        const si = (d0.sections || []).findIndex((x: Json) => x.id === at.id)
        if (si < 0) { h.toast('Esa pestaña no es una sección editable'); return }
        tl = `sections.${si}.blocks`; name = d0.sections[si].label || d0.sections[si].title || at.id
      } else tl = at.list
      if (tl === from || tl.startsWith(from + '.')) { h.toast('No se puede soltar ahí'); return }
      const item = { ...getAt(d0, from), span: 'full' }
      const d1 = setAt(d0, sp.list, getAt(d0, sp.list).filter((_: Json, k: number) => k !== sp.i))
      const tl2 = adj(tl, sp.list, sp.i)
      const dst = [...(getAt(d1, tl2) || []), item]
      if (at.kind === 'tab') { dragEnd = 0; at.el.click() }
      h.put(setAt(d1, tl2, dst)); h.select(tl2 + '.' + (dst.length - 1))
      if (name) h.toast('Movida a «' + name + '»')
      return
    }
    if (at.swap) {
      const A = getAt(d0, from), B = getAt(d0, at.to)
      if (lockedAt(d0, from) || lockedAt(d0, at.to) || at.to.startsWith(from + '.') || from.startsWith(at.to + '.')) { h.toast('No se pueden intercambiar esas casillas'); return }
      let d = setAt(d0, from, { ...B, span: A.span || 'full' })       // cada hueco conserva su ancho
      d = setAt(d, at.to, { ...A, span: B.span || 'full' })
      h.put(d); h.select(at.to); h.toast('Casillas intercambiadas'); return
    }
    const tt = getAt(d0, at.to)
    const r = listOps.moveTo(d0, from, at.to, at.after)
    if (!r) { h.toast('No se puede soltar ahí'); return }
    let d = r.d
    if (at.side) {
      const w = (tt?.span && tt.span !== 'full') ? tt.span : '1/2'
      d = setAt(d, r.path + '.span', w)
      if (!tt?.span || tt.span === 'full') { const q = parentOf(r.path); d = setAt(d, q.list + '.' + (at.after ? q.i - 1 : q.i + 1) + '.span', w) }
    } else d = setAt(d, r.path + '.span', 'full')
    h.put(d); h.select(r.path)
  }
  // agarrar: etiqueta «Mover» (aparece dentro de la casilla), botón de la barra, o mantener pulsado ~½ s sobre cualquier casilla
  hov.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('u') || !hovP) return; const q = parentBlock(h.get(), hovP); if (q) { e.stopPropagation(); h.select(q) } })
  hov.addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest('b'); if (!b || !hovP) return; e.preventDefault(); e.stopPropagation(); startDrag(hovP, e) })
  bar.addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest('button[data-a="drag"]'); const p = h.sel(); if (!b || !p) return; e.preventDefault(); startDrag(p, e) })
  doc.addEventListener('pointerdown', e => {
    if (e.button !== 0 || dragP || e.pointerType === 'touch') return
    const t = e.target as HTMLElement
    if (t.closest('#rsBar,#rsMb,#rsTx,#rsHov,#rsSel,[contenteditable=true],input,select,textarea,.rs-add,a,button,.tab,svg')) return
    const el = t.closest('.rs-b'); if (!el) return
    const p = el.getAttribute('data-bp')!, x0 = e.clientX, y0 = e.clientY
    const end = () => { clearTimeout(timer); doc.removeEventListener('pointermove', mv, true); doc.removeEventListener('pointerup', end, true) }
    const mv = (ev: PointerEvent) => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) end() }
    const timer = setTimeout(() => { end(); startDrag(p, e) }, 480)
    doc.addEventListener('pointermove', mv, true); doc.addEventListener('pointerup', end, true)
  }, true)
  // ── redimensionar la casilla seleccionada arrastrando las manijas: guarda ancho_px y/o alto_min ──
  sel.addEventListener('pointerdown', e => {
    const m = (e.target as HTMLElement).closest('i.rz') as HTMLElement | null; const p = h.sel()
    if (!m || !p || e.button !== 0) return
    e.preventDefault(); e.stopPropagation()
    const kind = m.dataset.rz!; const el = blockAt(p); const r0 = el && rectOf(el); if (!r0) return
    const x0 = e.clientX, y0 = e.clientY; const w0 = r0.w, h0 = r0.h
    let w = w0, hh = h0
    const lab = doc.createElement('div'); lab.className = 'rzl'; sel.appendChild(lab)
    m.setPointerCapture?.(e.pointerId)
    const mv = (ev: PointerEvent) => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0
      w = kind === 's' ? w0 : Math.max(60, Math.round(w0 + dx))
      hh = kind === 'e' ? h0 : Math.max(24, Math.round(h0 + dy))
      if (kind === 'se' && ev.shiftKey) hh = Math.max(24, Math.round(w * h0 / w0))
      sel.style.width = w + 'px'; sel.style.height = hh + 'px'
      lab.textContent = `${kind === 's' ? '' : 'Ancho ' + w + ' px'}${kind === 'se' ? ' · ' : ''}${kind === 'e' ? '' : 'Alto ' + hh + ' px'}`
    }
    const up = () => {
      doc.removeEventListener('pointermove', mv, true); doc.removeEventListener('pointerup', up, true); lab.remove()
      dragEnd = Date.now()
      const b = getAt(h.get(), p); if (!b || (w === w0 && hh === h0)) { drawSel(); return }
      const patch: Json = {}
      if (kind !== 's' && w !== w0) patch.ancho_px = Math.min(2400, w)
      if (kind !== 'e' && hh !== h0) patch.alto_min = Math.min(2000, hh)
      h.put(setAt(h.get(), p, { ...b, ...patch })); h.toast('Medidas guardadas · se pueden ajustar o quitar en la pestaña Casilla')
    }
    doc.addEventListener('pointermove', mv, true); doc.addEventListener('pointerup', up, true)
  })

  // ── mover libre: desplaza la casilla (desp_x / desp_y) con guías de alineación respecto a las demás ──
  const gx = mk('rsGx'), gy = mk('rsGy')
  bar.addEventListener('pointerdown', e => {
    const btn = (e.target as HTMLElement).closest('button[data-a="free"]'); const p = h.sel()
    if (!btn || !p || e.button !== 0) return
    e.preventDefault(); e.stopPropagation()
    const el = blockAt(p); const r0 = el && rectOf(el); const b0 = getAt(h.get(), p); if (!el || !r0 || !b0) return
    if (lockedAt(h.get(), p)) { h.toast('Casilla bloqueada 🔒: desbloquéala para moverla'); return }
    const ox = b0.desp_x || 0, oy = b0.desp_y || 0, x0 = e.clientX, y0 = e.clientY
    // líneas de las demás casillas visibles (bordes y centro) para pegarse a ellas
    const otros: { l: number; t: number; w: number; h: number }[] = []
    doc.querySelectorAll('.rs-b').forEach(o => {
      const q = o.getAttribute('data-bp') || ''; if (q === p || q.startsWith(p + '.') || p.startsWith(q + '.')) return
      const r = rectOf(o); if (r && r.w > 8 && r.h > 8) otros.push(r)
    })
    const kids = [...el.children] as HTMLElement[]
    const mates = MULTI.filter(q => q !== p && !lockedAt(h.get(), q)).map(q => { const me = blockAt(q), mbk = getAt(h.get(), q); return me && mbk ? { q, ox: mbk.desp_x || 0, oy: mbk.desp_y || 0, kids: [...me.children] as HTMLElement[] } : null }).filter((x): x is { q: string; ox: number; oy: number; kids: HTMLElement[] } => !!x)
    let nx = ox, ny = oy
    doc.body.classList.add('rs-free'); hov.style.display = 'none'
    const mv = (ev: PointerEvent) => {
      let dx = ev.clientX - x0, dy = ev.clientY - y0
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0 }
      let lx: number | null = null, ly: number | null = null
      if (!ev.altKey) {
        const TOL = 6
        const mx = [r0.l + dx, r0.l + r0.w / 2 + dx, r0.l + r0.w + dx], my = [r0.t + dy, r0.t + r0.h / 2 + dy, r0.t + r0.h + dy]
        let bx: { d: number; t: number } | null = null, by: { d: number; t: number } | null = null
        for (const o of otros) {
          for (const tx of [o.l, o.l + o.w / 2, o.l + o.w]) for (const m of mx) { const d = tx - m; if (Math.abs(d) <= TOL && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, t: tx } }
          for (const ty of [o.t, o.t + o.h / 2, o.t + o.h]) for (const m of my) { const d = ty - m; if (Math.abs(d) <= TOL && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, t: ty } }
        }
        if (bx) { dx += bx.d; lx = bx.t }
        if (by) { dy += by.d; ly = by.t }
      }
      nx = Math.max(-2000, Math.min(2000, Math.round(ox + dx))); ny = Math.max(-2000, Math.min(2000, Math.round(oy + dy)))
      kids.forEach(k => { k.style.transform = `translate(${nx}px,${ny}px)` })
      mates.forEach(m => { const mx = Math.max(-2000, Math.min(2000, Math.round(m.ox + dx))), my = Math.max(-2000, Math.min(2000, Math.round(m.oy + dy))); m.kids.forEach(k => { k.style.transform = `translate(${mx}px,${my}px)` }) })
      const H = doc.documentElement.scrollHeight, W = doc.documentElement.scrollWidth
      Object.assign(gx.style, lx === null ? { display: 'none' } : { display: 'block', left: lx + 'px', top: '0px', height: H + 'px' })
      Object.assign(gy.style, ly === null ? { display: 'none' } : { display: 'block', top: ly + 'px', left: '0px', width: W + 'px' })
      const rr = rectOf(el); if (rr) place(sel, el)
      drop.innerHTML = `<em>${nx} , ${ny} px</em>`; drop.dataset.tone = ''
      Object.assign(drop.style, { display: 'block', background: 'transparent', border: '0', boxShadow: '', left: (r0.l + dx) + 'px', top: (r0.t + dy) + 'px', width: '1px', height: '1px' })
    }
    const up = () => {
      doc.removeEventListener('pointermove', mv, true); doc.removeEventListener('pointerup', up, true)
      doc.body.classList.remove('rs-free'); gx.style.display = 'none'; gy.style.display = 'none'; drop.style.display = 'none'
      dragEnd = Date.now()
      const b = getAt(h.get(), p); if (!b || (nx === ox && ny === oy)) { kids.forEach(k => { k.style.transform = '' }); mates.forEach(m => m.kids.forEach(k => { k.style.transform = '' })); drawSel(); return }
      const ddx = nx - ox, ddy = ny - oy; let dn = setAt(h.get(), p, { ...b, desp_x: nx || undefined, desp_y: ny || undefined })
      for (const m of mates) { const mbk = getAt(dn, m.q); if (mbk) dn = setAt(dn, m.q, { ...mbk, desp_x: Math.max(-2000, Math.min(2000, Math.round(m.ox + ddx))) || undefined, desp_y: Math.max(-2000, Math.min(2000, Math.round(m.oy + ddy))) || undefined }) }
      h.put(dn); h.toast(mates.length ? `${mates.length + 1} casillas movidas juntas` : `Movida a ${nx}, ${ny} px · se puede ajustar o quitar en Propiedades`)
    }
    doc.addEventListener('pointermove', mv, true); doc.addEventListener('pointerup', up, true)
  })

  // ── «✕» sobre cualquier botón (Inicio, secciones, sub-botones): lo quita, con confirmación ──
  if (h.delNav) {
    const dx = doc.createElement('button'); dx.type = 'button'; dx.id = 'rsDelNav'; dx.textContent = '✕'; dx.setAttribute('aria-label', 'Quitar este botón'); dx.title = 'Quitar este botón'
    dx.setAttribute('style', 'position:fixed;display:none;z-index:2147483000;width:20px;height:20px;padding:0;border-radius:50%;border:2px solid #fff;background:#C8102E;color:#fff;font:800 11px/1 system-ui;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.35)')
    doc.body.appendChild(dx)
    let cur: { key: string } | null = null, hideT = 0
    const keyOf = (b: HTMLElement): string | null => {
      const fp = b.getAttribute('data-fp'); if (fp && /^sections\.\d+(\.tabs\.\d+){0,2}\.label$/.test(fp)) return fp
      const t = b.getAttribute('data-t'); if (b.classList.contains('tab') && (t === 'inicio' || t === 'alertas')) return '#' + t
      return null
    }
    const show = (b: HTMLElement, key: string) => {
      clearTimeout(hideT); cur = { key }
      const r = b.getBoundingClientRect(); dx.style.display = 'block'; dx.style.left = Math.round(r.right - 12) + 'px'; dx.style.top = Math.round(r.top - 8) + 'px'
    }
    const hide = () => { hideT = win.setTimeout(() => { dx.style.display = 'none'; cur = null }, 350) }
    doc.addEventListener('mouseover', ev => {
      const b = (ev.target as HTMLElement).closest?.('#tabs .tab, .subnav .sbtn, .snav2 .sbtn') as HTMLElement | null
      if (!b || b.classList.contains('rsPlusT')) return
      const k = keyOf(b); if (k) show(b, k)
    })
    doc.addEventListener('mouseout', ev => { if ((ev.target as HTMLElement).closest?.('#tabs .tab, .subnav .sbtn, .snav2 .sbtn, #rsDelNav')) hide() })
    dx.addEventListener('mouseenter', () => clearTimeout(hideT)); dx.addEventListener('mouseleave', hide)
    dx.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); if (cur) h.delNav!(cur.key); dx.style.display = 'none'; cur = null })
  }
  // ── «+» junto al último botón: crea otro botón y su sección ──
  const tabsEl = doc.getElementById('tabs')
  if (tabsEl && h.newSection && !doc.getElementById('rsPlus')) {
    const pb = doc.createElement('button'); pb.id = 'rsPlus'; pb.type = 'button'; pb.textContent = '+'; pb.setAttribute('aria-label', 'Nueva sección'); pb.title = 'Nueva sección: crea otro botón con su sección y su tarjeta en Inicio'
    tabsEl.appendChild(pb)
    pb.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); h.newSection!() })
  }
  // ── «+» al final de cada fila de botones de una sección (y de sub-botones): agrega otro botón ahí mismo ──
  if (h.newTab) {
    doc.querySelectorAll<HTMLElement>('.subnav, .snav2').forEach(nav => {
      if (nav.querySelector('.rsPlusT')) return
      const sec = (nav.closest('.panel') as HTMLElement | null)?.id.replace(/^p-/, ''); if (!sec) return
      const tabId = nav.classList.contains('snav2') ? nav.getAttribute('data-sn2') || undefined : undefined
      const b = doc.createElement('button'); b.type = 'button'; b.className = 'sbtn rsPlusT'; b.textContent = '+'
      b.title = tabId ? 'Nuevo sub-botón' : 'Nuevo botón en esta sección'; b.setAttribute('aria-label', b.title)
      b.setAttribute('style', 'border:2px dashed #E8711A;background:rgba(232,113,26,.06);color:#E8711A;padding:8px 14px;font-weight:800')
      nav.appendChild(b); b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); h.newTab!(sec, tabId) })
    })
  }
  // textos de las diapositivas editados con doble clic dentro de su marco
  win.addEventListener('message', ev => {
    const d = ev.data; if (!d || !d.rsSlides) return
    const fr = Array.from(doc.querySelectorAll('iframe.efr-if')).find(f => (f as HTMLIFrameElement).contentWindow === ev.source)
    const bp = fr?.closest('[data-bp]')?.getAttribute('data-bp'); if (!bp) return
    if (d.mosaico) { if (lockedAt(h.get(), bp)) { h.toast('Casilla bloqueada 🔒: desbloquéala para cambiarla'); return } h.toMosaico?.(bp); return }
    if (typeof d.path !== 'string') return
    if (lockedAt(h.get(), bp)) { h.toast('Casilla bloqueada 🔒: desbloquéala para cambiarla'); return }
    let v = String(d.value ?? '')
    if (d.pi != null && d.pi !== '') {   // un párrafo o una viñeta dentro de un texto más largo
      const full = String(getAt(h.get(), bp + '.' + d.path) ?? ''), line = d.sep === 'line'
      const parts = line ? full.split('\n') : full.split(/\n\s*\n/)
      let k = -1, idx = -1; parts.forEach((x, i) => { if (x.trim()) { k++; if (k === Number(d.pi)) idx = i } })
      if (idx < 0) return
      if (v.trim()) parts[idx] = v; else parts.splice(idx, 1)
      v = parts.join(line ? '\n' : '\n\n')
    }
    h.put(setAt(h.get(), bp + '.' + d.path, v))
  })
  win.addEventListener('resize', drawSel)
  const redraw = () => drawSel()
  ;(doc as any).__rsRedraw = redraw
  setTimeout(redraw, 700); setTimeout(redraw, 1800)
}
