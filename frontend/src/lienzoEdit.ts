// Edición por arrastre del «Lienzo libre» dentro de la vista previa: mover, redimensionar, girar flechas, cambiar texto/color/forma.
import { getAt, setAt, lockedAt, type Host } from './editLayer'
type Json = any
const COL: [string, string][] = [['blue', '#1F5FAF'], ['green', '#2E9E5B'], ['orange', '#E8711A'], ['yellow', '#FDC800'], ['red', '#C62828'], ['purple', '#8E63C8'], ['navy', '#14243F']]
const FORMAS: [string, string][] = [['rect', 'Rectángulo'], ['redondeado', 'Redondeado'], ['pastilla', 'Píldora'], ['circulo', 'Círculo'], ['rombo', 'Rombo'], ['hexagono', 'Hexágono'], ['triangulo', 'Triángulo'], ['estrella', 'Estrella'], ['cilindro', 'Cilindro'], ['documento', 'Documento'], ['nube', 'Nube'], ['chevron', 'Chevron']]
const CSS = `#lzSel{position:absolute;z-index:99991;pointer-events:none;display:none;outline:2px solid #E8711A;outline-offset:2px;border-radius:4px}
#lzSel i{position:absolute;width:14px;height:14px;background:#E8711A;border:2px solid #fff;border-radius:50%;pointer-events:auto;touch-action:none;cursor:nwse-resize}
#lzSel i[data-h=se]{right:-9px;bottom:-9px}#lzSel i[data-h=p1],#lzSel i[data-h=p2]{cursor:move;background:#1F5FAF}
#lzTb{position:absolute;z-index:99992;display:none;gap:6px;align-items:center;background:#0f1b33;color:#fff;padding:6px 8px;border-radius:10px;font:600 12px Inter,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);flex-wrap:wrap;max-width:560px}
#lzTb input[type=text],#lzTb select{font:inherit;border:0;border-radius:6px;padding:4px 6px;min-width:0;color:#14243f}#lzTb input[type=text]{width:150px}
#lzTb button{font:inherit;background:#26365a;color:#fff;border:0;border-radius:6px;padding:4px 8px;cursor:pointer}#lzTb button:hover{background:#34487a}#lzTb button.x{background:#9b2020}
#lzTb u{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid #fff;cursor:pointer;text-decoration:none}
.rs-b .lz-flechas g{pointer-events:stroke;cursor:move}.rs-b .lz-i{cursor:move}.rs-b .lz-web{pointer-events:auto}`
let LAST: { bp: string; i: number } | null = null

export function attachLienzo(doc: Document, h: Host) {
  if (doc.getElementById('lzSel')) return
  const win = doc.defaultView!
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st)
  const sel = doc.createElement('div'); sel.id = 'lzSel'; doc.body.appendChild(sel)
  const tb = doc.createElement('div'); tb.id = 'lzTb'; doc.body.appendChild(tb)
  let cur: { bp: string; i: number } | null = null

  const bpOf = (el: Element) => el.closest('.rs-b[data-bp]')?.getAttribute('data-bp') || null
  const canvasOf = (bp: string) => doc.querySelector(`.rs-b[data-bp="${bp}"] .lz`) as HTMLElement | null
  const itemEl = (bp: string, i: number) => canvasOf(bp)?.querySelector(`[data-li="${i}"]`) as Element | null
  const items = (bp: string) => (getAt(h.get(), bp)?.items || []) as Json[]
  const commit = (bp: string, i: number, patch: Json) => { let d = h.get(); const p = `${bp}.items.${i}`; const it = { ...getAt(d, p), ...patch }; d = setAt(d, p, it); h.put(d) }
  const q = (n: number) => Math.round(n * 10) / 10

  function draw() {
    if (!cur) { sel.style.display = 'none'; tb.style.display = 'none'; return }
    const { bp, i } = cur; const el = itemEl(bp, i); const it = items(bp)[i]
    if (!el || !it) { cur = null; return draw() }
    const r = el.getBoundingClientRect()
    Object.assign(sel.style, { display: 'block', left: r.left + win.scrollX + 'px', top: r.top + win.scrollY + 'px', width: r.width + 'px', height: r.height + 'px' })
    sel.innerHTML = it.kind === 'flecha' ? '' : '<i data-h="se"></i>'
    if (it.kind === 'flecha') {
      const c = canvasOf(bp)!.getBoundingClientRect()
      const dot = (n: string, x: number, y: number) => `<i data-h="${n}" style="left:${c.left + c.width * x / 100 - r.left - 9}px;top:${c.top + c.height * y / 100 - r.top - 9}px"></i>`
      sel.innerHTML = dot('p1', it.x, it.y) + dot('p2', it.x2, it.y2)
    }
    const opt = (l: [string, string][], v: string) => l.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('')
    tb.innerHTML = `${it.kind !== 'imagen' ? `<input type="text" data-f="text" value="${(it.text || '').replace(/"/g, '&quot;')}" placeholder="${it.kind === 'web' ? 'Título' : 'Texto'}">` : ''}`
      + (it.kind === 'web' || it.kind === 'imagen' ? `<input type="text" data-f="src" value="${(it.src || '').replace(/"/g, '&quot;')}" placeholder="${it.kind === 'web' ? 'https://…' : 'Dirección de la imagen'}">` : '')
      + (it.kind === 'forma' ? `<select data-f="shape">${opt(FORMAS, it.shape)}</select><button data-a="solid" title="Relleno / solo contorno">${it.solid ? '◼' : '◻'}</button>` : '')
      + (it.kind === 'flecha' ? `<select data-f="curve">${opt([['recta', 'Recta'], ['curva', 'Curva'], ['codo', 'En codo']], it.curve)}</select><select data-f="head">${opt([['fin', '→'], ['ninguna', '—'], ['ambos', '↔']], it.head)}</select><button data-a="dash" title="Línea punteada">┅</button>` : '')
      + (it.kind !== 'imagen' ? COL.map(([k, hex]) => `<u data-c="${k}" style="background:${hex}" title="${k}"></u>`).join('') : '')
      + (it.kind !== 'flecha' ? `<button data-a="rot" title="Girar 15°">⟳</button>` : '')
      + `<button data-a="dup" title="Duplicar">⧉</button><button data-a="front" title="Traer al frente">⤒</button><button data-a="back" title="Enviar al fondo">⤓</button><button class="x" data-a="del" title="Eliminar (Supr)">✕</button>`
    Object.assign(tb.style, { display: 'flex', left: Math.max(8, r.left + win.scrollX) + 'px', top: Math.max(8, r.top + win.scrollY - 46) + 'px' })
  }
  const choose = (bp: string, i: number | null) => { cur = i == null ? null : { bp, i }; LAST = cur; draw() }

  // ── arrastrar / redimensionar ──
  doc.addEventListener('pointerdown', ev => {
    const t = ev.target as HTMLElement
    if (t.closest('#lzTb')) return
    const hnd = t.closest('#lzSel i') as HTMLElement | null
    let bp: string | null = null, i = -1, mode = 'move'
    if (hnd && cur) { bp = cur.bp; i = cur.i; mode = hnd.dataset.h || 'se' } else {
      const li = t.closest('[data-li]'); if (!li || !li.closest('.lz')) { if (cur) choose('', null); return }
      bp = bpOf(li); i = Number(li.getAttribute('data-li'))
      if (!bp || h.sel() !== bp) { cur = null; LAST = { bp: bp || '', i }; return }   // el primer clic solo selecciona la casilla
      if (lockedAt(h.get(), bp)) return
    }
    if (ev.button !== 0 || !bp) return
    ev.preventDefault(); ev.stopPropagation(); (ev as any).stopImmediatePropagation?.()
    const cv = canvasOf(bp)!; const cr = cv.getBoundingClientRect(); const it0 = items(bp)[i]; if (!it0) return
    if (!hnd) choose(bp, i)
    const el = itemEl(bp, i) as HTMLElement; const sx = ev.clientX, sy = ev.clientY; let patch: Json | null = null
    const snap = (v: number, alt: boolean) => alt ? q(v) : Math.round(v / 2.5) * 2.5
    const mv = (e: PointerEvent) => {
      const dx = (e.clientX - sx) / cr.width * 100, dy = (e.clientY - sy) / cr.height * 100
      if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 3 && !patch) return
      if (it0.kind === 'flecha') {
        if (mode === 'p1') patch = { x: snap(it0.x + dx, e.altKey), y: snap(it0.y + dy, e.altKey) }
        else if (mode === 'p2') patch = { x2: snap(it0.x2 + dx, e.altKey), y2: snap(it0.y2 + dy, e.altKey) }
        else patch = { x: q(it0.x + dx), y: q(it0.y + dy), x2: q(it0.x2 + dx), y2: q(it0.y2 + dy) }
        const g = el as unknown as SVGGElement; if (mode === 'move') g.style.transform = `translate(${dx / 100 * cr.width * 1000 / cr.width}px,${dy / 100 * cr.height * (cr.height ? 1 : 0) * 0 + dy / 100 * (1000 * cr.height / cr.width)}px)`
      } else if (mode === 'se') {
        patch = { w: Math.max(2, snap(it0.w + dx, e.altKey)), h: Math.max(2, snap(it0.h + dy, e.altKey)) }
        el.style.width = patch.w + '%'; el.style.height = patch.h + '%'
      } else {
        patch = { x: snap(it0.x + dx, e.altKey), y: snap(it0.y + dy, e.altKey) }
        el.style.left = patch.x + '%'; el.style.top = patch.y + '%'
      }
      if (it0.kind !== 'flecha') draw0()
    }
    const draw0 = () => { const r = el.getBoundingClientRect(); Object.assign(sel.style, { left: r.left + win.scrollX + 'px', top: r.top + win.scrollY + 'px', width: r.width + 'px', height: r.height + 'px' }) }
    const up = () => { win.removeEventListener('pointermove', mv); win.removeEventListener('pointerup', up); if (patch) commit(bp!, i, patch) }
    win.addEventListener('pointermove', mv); win.addEventListener('pointerup', up)
  }, true)

  // ── barra de propiedades ──
  tb.addEventListener('change', e => { if (!cur) return; const t = e.target as HTMLInputElement; const f = t.dataset.f; if (f) commit(cur.bp, cur.i, { [f]: t.value }) })
  tb.addEventListener('click', e => {
    if (!cur) return; const t = e.target as HTMLElement; const { bp, i } = cur; const it = items(bp)[i]
    const c = t.closest('[data-c]') as HTMLElement | null; if (c) return commit(bp, i, { color: c.dataset.c })
    const a = (t.closest('[data-a]') as HTMLElement | null)?.dataset.a; if (!a) return
    const list = items(bp).slice(); let d = h.get()
    if (a === 'solid') return commit(bp, i, { solid: !it.solid })
    if (a === 'dash') return commit(bp, i, { dashed: !it.dashed })
    if (a === 'rot') return commit(bp, i, { rot: ((it.rot || 0) + 15) % 360 })
    if (a === 'del') { list.splice(i, 1); cur = null; LAST = null; d = setAt(d, `${bp}.items`, list); return h.put(d) }
    if (a === 'dup') { const n = { ...it, x: q(it.x + 3), y: q(it.y + 3) }; if (it.kind === 'flecha') { n.x2 = q(it.x2 + 3); n.y2 = q(it.y2 + 3) } list.push(n); cur = { bp, i: list.length - 1 }; LAST = cur; return h.put(setAt(d, `${bp}.items`, list)) }
    if (a === 'front') { list.push(list.splice(i, 1)[0]); cur = { bp, i: list.length - 1 }; LAST = cur; return h.put(setAt(d, `${bp}.items`, list)) }
    if (a === 'back') { list.unshift(list.splice(i, 1)[0]); cur = { bp, i: 0 }; LAST = cur; return h.put(setAt(d, `${bp}.items`, list)) }
  })
  doc.addEventListener('keydown', e => {
    if (!cur || (e.target as HTMLElement).closest?.('input,select,textarea,[contenteditable=true]')) return
    const { bp, i } = cur; const it = items(bp)[i]; if (!it) return
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const l = items(bp).slice(); l.splice(i, 1); cur = null; LAST = null; h.put(setAt(h.get(), `${bp}.items`, l)); return }
    const st = e.shiftKey ? 5 : 1, m: Record<string, [number, number]> = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }
    if (m[e.key]) { e.preventDefault(); const [dx, dy] = m[e.key]; commit(bp, i, it.kind === 'flecha' ? { x: q(it.x + dx), y: q(it.y + dy), x2: q(it.x2 + dx), y2: q(it.y2 + dy) } : { x: q(it.x + dx), y: q(it.y + dy) }) }
    if (e.key === 'Escape') choose('', null)
  }, true)
  win.addEventListener('scroll', () => draw(), { passive: true }); win.addEventListener('resize', () => draw())
  if (LAST && LAST.bp) { cur = LAST; [350, 900, 1700].forEach(t => win.setTimeout(() => { if (cur) draw() }, t)) }
}
