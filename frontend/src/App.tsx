import Outline from './Outline'
import PanelTricolor from './PanelTricolor'
import VaciasGallery from './VaciasGallery'
import { disenoAMosaico } from './mosaico'
import Gallery from './Gallery'
import ChartGallery, { demoDe } from './ChartGallery'
import ElementGallery from './ElementGallery'
import AiChat from './AiChat'
import { ask, sure } from './dialogs'
import { elemDe, setMias, type Elem } from './catalogo'
import { strip } from './Templates'
import { Ic } from './Ribbon'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MetaForm, SectionForm, Defs, blank, BlockForm, blockTypes } from './SchemaForm'
import { attachLienzo } from './lienzoEdit'
import { attach, type Host, getAt, setAt, listOps, lockedAt, splitBlock, ungroup, toPopup, groupNext, parentBlock } from './editLayer'
import { BLOCK, ICONOS } from './labels'
import Loader from './Loader'
import AiSettings from './AiSettings'
import Templates from './Templates'
import Ribbon, { type RibTab } from './Ribbon'
import { STARTERS } from './starters'
import { api, type Json, type ReportRow, type Version } from './api'

const LS = {
  get<T>(k: string, def: T): T { try { const v = localStorage.getItem('rs.' + k); return v === null ? def : JSON.parse(v) } catch { return def } },
  set(k: string, v: unknown) { try { localStorage.setItem('rs.' + k, JSON.stringify(v)) } catch { /* sin almacenamiento */ } },
  del(k: string) { try { localStorage.removeItem('rs.' + k) } catch { /* sin almacenamiento */ } },
}
type Prev = { tab: string; sub: (string | null)[]; y: number }
// al recargar la vista previa tras un cambio: sin portada ni animaciones de entrada (se quitan al asentarse)
const QUIET = '<style id="rs-quiet">#intro{display:none!important}*,*::before,*::after{animation-delay:0s!important;animation-duration:.001s!important;transition:none!important}</style>'
const restoreJs = (p: Prev | null, tok: string) => `<script>(function(){var moved=false;['wheel','touchmove','keydown','mousedown'].forEach(function(e){addEventListener(e,function(){moved=true},{passive:true})});addEventListener('load',function(){setTimeout(function(){${p ? `var g=document.getElementById('iGo');if(g)g.click();var t=document.querySelector('.tab[data-t="${p.tab}"]');if(t)t.click();${JSON.stringify(p.sub)}.forEach(function(s){if(!s)return;var n=s.indexOf('2:')===0;var b=document.querySelector(n?'.sbtn[data-s2="'+s.slice(2)+'"]':'.sbtn[data-s="'+s+'"]');if(b)b.click()});var de=document.documentElement;de.style.scrollBehavior='auto';var put=function(){if(!moved&&Math.abs(scrollY-${p.y})>2)scrollTo({top:${p.y},behavior:'instant'})};put();var n=0,iv=setInterval(function(){put();if(++n>24){clearInterval(iv);de.style.scrollBehavior=''}},100);setTimeout(function(){var q=document.getElementById('rs-quiet');if(q)q.remove()},1100);` : ''}setTimeout(function(){parent.postMessage({rsReady:'${tok}'},'*')},300)},60)})})()</script>`
const readPrev = (doc?: Document | null): Prev | null => {
  const a = doc?.querySelector('.tab.active'); if (!doc || !a || doc.getElementById('intro')?.getBoundingClientRect().height) return null
  return { tab: a.getAttribute('data-t') || 'inicio', sub: Array.from(doc.querySelectorAll('.sbtn.on')).map(b => b.hasAttribute('data-s2') ? '2:' + b.getAttribute('data-s2') : b.getAttribute('data-s')).filter(Boolean), y: doc.scrollingElement?.scrollTop || 0 }
}


function General({ d, set, frame }: { d: Json; set: (d: Json) => void; frame: { current: HTMLIFrameElement | null } }) {
  const hs: Json[] | null = d.meta.hero_stats ?? null
  const modo = hs !== null ? 'mano' : d.meta.hero_mode === 'grupos' ? 'grupos' : 'clasico'
  const cambiarModo = (v: string) => { const m = { ...d.meta }; delete m.hero_stats; delete m.hero_mode; if (v === 'grupos') m.hero_mode = 'grupos'; if (v === 'mano') m.hero_stats = deLaVista(); set({ ...d, meta: m }) }
  const setHs = (v: Json[] | null) => { const m = { ...d.meta }; if (v === null) delete m.hero_stats; else m.hero_stats = v; set({ ...d, meta: m }) }
  const deLaVista = (): Json[] => {   // lo que se ve hoy arriba del Inicio, como punto de partida para escribirlo a mano
    const els = Array.from(frame.current?.contentDocument?.querySelectorAll('#heroStats .hstat') || [])
    const r = els.map(e => ({ value: (e.querySelector('.num')?.getAttribute('data-to') || e.querySelector('.num')?.textContent || '').trim(), label: (e.querySelector('.lbl')?.textContent || '').trim(), prefix: '', suffix: '', animate: false, color: 'auto', long: false })).filter(x => x.label)
    return r.length ? r : [{ value: '', label: '', prefix: '', suffix: '', animate: false, color: 'auto', long: false }]
  }
  const upd = (i: number, k: string, v: string) => setHs((hs || []).map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  return <>
    <div className="card">
      <b>Cifras de arriba del Inicio (junto al QR)</b>
      <select style={{ margin: '8px 0' }} value={modo} onChange={e => cambiarModo(e.target.value)}>
        <option value="grupos">Automático: la cifra principal de cada grupo</option>
        <option value="clasico">Automático: planta, procesos, posesiones y presupuesto</option>
        <option value="mano">A mano</option></select>
      {modo === 'grupos' && <p className="mut" style={{ margin: '0 0 6px' }}>Toma la primera cifra de la tarjeta de cada grupo en Inicio (hasta 6). Se actualiza sola cuando cambian esas tarjetas, por ejemplo al cargar un documento.</p>}
      {hs && <>
        {hs.map((x, i) => <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <input style={{ width: 110 }} placeholder="Cifra" value={x.value} onChange={e => upd(i, 'value', e.target.value)} />
          <input style={{ flex: 1 }} placeholder="Qué es (por ejemplo «Planta permanente»)" value={x.label} onChange={e => upd(i, 'label', e.target.value)} />
          <button className="danger" aria-label="Quitar cifra" onClick={() => setHs(hs.filter((_, j) => j !== i))}>✕</button></div>)}
        {hs.length < 6 && <button onClick={() => setHs([...hs, { value: '', label: '', prefix: '', suffix: '', animate: false, color: 'auto', long: false }])}>+ Agregar cifra</button>}</>}
    </div>
    <div className="card"><MetaForm meta={(({ hero_stats, hero_mode, home_hide, home_extra, home_order, alertas_bajo_titulo, ...m }) => m)(d.meta)} set={m => set({ ...d, meta: { ...m, ...(d.meta.home_hide?.length ? { home_hide: d.meta.home_hide } : {}), ...(d.meta.hero_stats != null ? { hero_stats: d.meta.hero_stats } : {}), ...(d.meta.hero_mode ? { hero_mode: d.meta.hero_mode } : {}) } })} /></div></>
}

const sinIdDeep = (o: Json): Json => Array.isArray(o) ? o.map(sinIdDeep) : (o && typeof o === 'object') ? Object.fromEntries(Object.entries(o).filter(([k]) => !(k === 'id' && 'type' in o)).map(([k, v]) => [k, sinIdDeep(v)])) : o
// Botones (pestañas internas) de una sección: agregar, renombrar, mover y quitar. Quitar un botón borra sus casillas.
function Botones({ s, set }: { s: Json; set: (s: Json) => void }) {
  const tabs: Json[] = s.tabs || []
  const [marc, setMarc] = useState<string[]>([])
  const slug = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'boton'
  const put = (t: Json[]) => set({ ...s, tabs: t })
  const add = async () => {
    const label = ((await ask({ title: 'Botón nuevo', label: 'Nombre del botón', placeholder: 'Por ejemplo: Novenas', ok: 'Crear botón' })) || '').trim(); if (!label) return
    let base = tabs.length || !s.blocks?.length ? tabs : [{ id: 'general', label: 'General', blocks: s.blocks }]
    let id = slug(label), n = 2; while (base.some(t => t.id === id)) id = slug(label) + '-' + n++
    set({ ...s, blocks: [], tabs: [...base, { id, label, blocks: [] }] })
  }
  const sinId = (o: Json): Json => Array.isArray(o) ? o.map(sinId) : (o && typeof o === 'object') ? Object.fromEntries(Object.entries(o).filter(([k]) => !(k === 'id' && 'type' in o)).map(([k, v]) => [k, sinId(v)])) : o
  const dup = (i: number) => {   // copia el botón con todas sus casillas, justo después y dentro de la misma sección
    const t = tabs[i]; const label = t.label + ' (copia)'
    let id = slug(label), n = 2; while (tabs.some(x => x.id === id)) id = slug(label) + '-' + n++
    const a = [...tabs]; a.splice(i + 1, 0, { ...sinId(JSON.parse(JSON.stringify(t))), id, label }); put(a)
  }
  const [dest, setDest] = useState('__nuevo'); const [nuevo, setNuevo] = useState(''); const [modo, setModo] = useState<'sub' | 'titulos'>('sub')
  const unir = () => {   // junta los botones marcados en uno: en uno nuevo o en uno de los marcados; cada uno queda como subtítulo con sus casillas debajo
    const ms = tabs.filter(t => marc.includes(t.id)); if (ms.length < 2) return
    const aNuevo = dest === '__nuevo' || !marc.includes(dest)
    const label = aNuevo ? nuevo.trim() : (ms.find(t => t.id === dest)?.label || ''); if (!label) { alert('Escribe el nombre del botón que reúne a los demás.'); return }
    let id = aNuevo ? slug(label) : dest, n = 2; if (aNuevo) while (tabs.some(x => x.id === id && !marc.includes(x.id))) id = slug(label) + '-' + n++
    const first = tabs.findIndex(t => marc.includes(t.id))
    const rest = tabs.filter(t => !marc.includes(t.id))
    if (modo === 'sub') {   // el botón nuevo contiene sus propios botones, uno por cada tema
      const usados = new Set<string>(); const subs: Json[] = []
      const meter = (t: Json) => { let sid = slug(t.label), k = 2; while (usados.has(sid)) sid = slug(t.label) + '-' + k++; usados.add(sid); subs.push({ id: sid, label: t.label, blocks: t.blocks || [] }) }
      ms.forEach(t => { meter(t); (t.tabs || []).forEach(meter) })
      rest.splice(first, 0, { id, label, blocks: [], tabs: subs })
    } else {
      const blocks = ms.flatMap(t => [{ type: 'heading', title: t.label }, ...(t.blocks || [])])
      rest.splice(first, 0, { id, label, blocks })
    }
    put(rest); setMarc([]); setNuevo(''); setDest('__nuevo')
  }
  const putSub = (i: number, sub: Json[], vaciar = false) => put(tabs.map((x, k) => (k === i ? { ...x, tabs: sub, ...(vaciar ? { blocks: [] } : {}) } : x)))
  const mv = (i: number, dx: number) => { const a = [...tabs], j = i + dx; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; put(a) }
  return <>
    <div className="rgl" style={{ margin: '12px 0 6px' }}>Botones de esta sección ({tabs.length})</div>
    {!tabs.length && <p className="mut" style={{ margin: '0 0 6px' }}>Esta sección no tiene botones: sus casillas van seguidas. Agrega un botón para separarlas por tema.</p>}
    {tabs.map((t, i) => <Fragment key={t.id}><div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
      <input type="checkbox" title="Marcar para unir con otros botones" checked={marc.includes(t.id)} onChange={e => setMarc(e.target.checked ? [...marc, t.id] : marc.filter(x => x !== t.id))} />
      <input style={{ flex: 1 }} value={t.label} onChange={e => put(tabs.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} />
      <span className="mut">{t.blocks?.length || 0} casillas</span>
      <button title="Duplicar este botón con todas sus casillas" aria-label={'Duplicar ' + t.label} onClick={() => dup(i)}>⧉</button>
      <button onClick={() => mv(i, -1)} aria-label="Subir botón">↑</button><button onClick={() => mv(i, 1)} aria-label="Bajar botón">↓</button>
      <button className="danger" aria-label={'Quitar ' + t.label} onClick={() => confirm(`¿Quitar el botón «${t.label}» y sus ${t.blocks?.length || 0} casillas${t.tabs?.length ? ' y sus ' + t.tabs.length + ' sub-botones' : ''}? Puedes deshacer con Ctrl+Z.`) && put(tabs.filter((_, k) => k !== i))}>✕</button></div>
      {(t.tabs?.length > 0) && <div style={{ margin: '-2px 0 8px 22px', paddingLeft: 10, borderLeft: '3px solid #cbd2de' }}>
        <div className="mut" style={{ fontSize: 12, marginBottom: 4 }}>Botones dentro de «{t.label}»</div>
        {t.tabs.map((u: Json, j: number) => <div key={u.id} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
          <input style={{ flex: 1 }} value={u.label} onChange={e => putSub(i, t.tabs.map((x: Json, k: number) => (k === j ? { ...x, label: e.target.value } : x)))} />
          <span className="mut">{u.blocks?.length || 0} casillas</span>
          <button onClick={() => { const a = [...t.tabs], q = j - 1; if (q < 0) return; [a[j], a[q]] = [a[q], a[j]]; putSub(i, a) }} aria-label="Subir">↑</button>
          <button onClick={() => { const a = [...t.tabs], q = j + 1; if (q >= a.length) return; [a[j], a[q]] = [a[q], a[j]]; putSub(i, a) }} aria-label="Bajar">↓</button>
          <button title="Sacarlo como botón principal de la sección" onClick={() => { const a = t.tabs.filter((_: Json, k: number) => k !== j); let nid = u.id, n = 2; while (tabs.some(x => x.id === nid)) nid = u.id + '-' + n++; const out = tabs.map((x, k) => (k === i ? { ...x, tabs: a } : x)); out.splice(i + 1, 0, { id: nid, label: u.label, blocks: u.blocks || [] }); put(out) }}>⤴</button>
          <button className="danger" aria-label={'Quitar ' + u.label} onClick={() => confirm(`¿Quitar «${u.label}» y sus ${u.blocks?.length || 0} casillas?`) && putSub(i, t.tabs.filter((_: Json, k: number) => k !== j))}>✕</button></div>)}
        <button onClick={async () => { const label = ((await ask({ title: 'Botón nuevo dentro de «' + t.label + '»', label: 'Nombre del botón', ok: 'Crear botón' })) || '').trim(); if (!label) return; let sid = slug(label), n = 2; while (t.tabs.some((x: Json) => x.id === sid)) sid = slug(label) + '-' + n++; putSub(i, [...t.tabs, { id: sid, label, blocks: [] }]) }}>+ Botón dentro de «{t.label}»</button></div>}
      <div style={{ margin: '-2px 0 8px 22px', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 13 }}>
        <label>Tema <select value={t.tema || ''} onChange={e => put(tabs.map((x, k) => { if (k !== i) return x; const { tema, ...r } = x; return e.target.value ? { ...r, tema: e.target.value } : r }))}>
          <option value="">Normal</option><option value="navidad">✨ Navidad (con animaciones)</option></select></label>
        {t.tema && <label style={{ display: 'flex', gap: 5, alignItems: 'center' }}><input type="checkbox" checked={t.intro !== false} onChange={e => put(tabs.map((x, k) => (k === i ? { ...x, intro: e.target.checked } : x)))} /> Intro animada al abrir</label>}
        {t.tema && (t.tabs || []).length > 0 && <label style={{ display: 'flex', gap: 5, alignItems: 'center' }} title="Los botones de adentro se ven como vagones de un tren; Santa, los renos y los duendes pasan de vagón en vagón"><input type="checkbox" checked={t.tren !== false} onChange={e => put(tabs.map((x, k) => (k === i ? { ...x, tren: e.target.checked } : x)))} /> 🚂 Tren de actividades</label>}
        {t.tema && t.intro !== false && <>
          <input style={{ width: 190 }} placeholder="Título de la intro: Navidad en Presidencia" value={t.intro_titulo || ''} onChange={e => put(tabs.map((x, k) => (k === i ? { ...x, intro_titulo: e.target.value } : x)))} />
          <input style={{ width: 190 }} placeholder={'Subtítulo: ' + t.label} value={t.intro_sub || ''} onChange={e => put(tabs.map((x, k) => (k === i ? { ...x, intro_sub: e.target.value } : x)))} /></>}
      </div>
      {(t.blocks || []).filter((b: Json) => b.type === 'heading' && (b.title || '').trim()).length >= 2 && <div style={{ margin: '-2px 0 8px 22px' }}>
        <button className="pri" style={{ fontSize: 12 }} title="Cada subtítulo de esta página pasa a ser un botón, con las casillas que tiene debajo" onClick={() => {
          const usados = new Set<string>(); const subs: Json[] = []; const antes: Json[] = []; let cur: Json | null = null
          for (const b of t.blocks || []) {
            if (b.type === 'heading' && (b.title || '').trim()) { let sid = slug(b.title), k = 2; while (usados.has(sid)) sid = slug(b.title) + '-' + k++; usados.add(sid); cur = { id: sid, label: b.title.trim(), blocks: [] }; subs.push(cur) }
            else if (cur) cur.blocks.push(b); else antes.push(b)
          }
          put(tabs.map((x, k) => (k === i ? { ...x, blocks: antes, tabs: [...(x.tabs || []), ...subs] } : x)))
        }}>⇉ Convertir los subtítulos de «{t.label}» en botones</button></div>}
      {!(t.tabs?.length > 0) && <div style={{ margin: '-2px 0 8px 22px' }}><button style={{ fontSize: 12 }} title="Este botón pasa a tener botones propios; sus casillas actuales quedan en el primero" onClick={() => { const label = (prompt('Nombre del primer botón dentro de «' + t.label + '»') || '').trim(); if (!label) return; putSub(i, [{ id: slug(label), label, blocks: t.blocks || [] }], true) }}>+ Botones dentro de este botón</button></div>}</Fragment>)}
    <button onClick={add} style={{ marginBottom: 10 }}>+ Agregar botón</button>
    {marc.length > 0 && <div className="card" style={{ margin: '4px 0 10px' }}>
      <div style={{ fontSize: 13, marginBottom: 6 }}>{marc.length < 2 ? 'Marca al menos otro botón para unir con ' : 'Se unen: '}<b>{tabs.filter(t => marc.includes(t.id)).map(t => '«' + t.label + '»').join(' + ')}</b></div>
      {marc.length > 1 && <>
        <label style={{ fontSize: 13 }}>Unirlos en
          <select value={dest} onChange={e => setDest(e.target.value)} style={{ width: '100%', margin: '4px 0 6px' }}>
            <option value="__nuevo">Un botón nuevo</option>
            {tabs.filter(t => marc.includes(t.id)).map(t => <option key={t.id} value={t.id}>El botón «{t.label}» (conserva ese nombre)</option>)}
          </select></label>
        {(dest === '__nuevo' || !marc.includes(dest)) && <input style={{ width: '100%', marginBottom: 6 }} placeholder="Nombre del botón nuevo, por ejemplo: Enciende lo que nos une" value={nuevo} onChange={e => setNuevo(e.target.value)} />}
        <div style={{ fontSize: 13, margin: '2px 0 8px' }}>
          <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}><input type="radio" checked={modo === 'sub'} onChange={() => setModo('sub')} /><span><b>Con sus propios botones</b>: dentro quedan {tabs.filter(t => marc.includes(t.id)).map(t => '«' + t.label + '»').join(', ')} como botones</span></label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start', marginTop: 4 }}><input type="radio" checked={modo === 'titulos'} onChange={() => setModo('titulos')} /><span><b>En una sola página</b>, cada tema como subtítulo</span></label></div>
        <button className="pri" onClick={unir}>⇉ Unir {marc.length} botones</button></>}
      <button style={{ marginLeft: 8 }} onClick={() => setMarc([])}>Cancelar</button></div>}
    <button style={{ marginBottom: 10, marginLeft: 8 }} title="Reemplaza las cifras de la tarjeta de este grupo en Inicio por las de la casilla de cifras del botón «Resumen» o, si no hay, la última casilla de cifras de la sección" onClick={() => {
      const lists: Json[][] = [s.blocks || [], ...(s.tabs || []).map((t: Json) => t.blocks || [])]
      const conCifras = (l: Json[]) => l.filter((b: Json) => b.type === 'stat_grid' && b.items?.length)
      const rt = (s.tabs || []).find((t: Json) => /resumen/i.test(t.label || ''))
      const sg = (rt && conCifras(rt.blocks || [])[0]) || conCifras(lists.flat()).pop()
      if (!sg) { alert('Esta sección no tiene una casilla de cifras de donde tomar el resumen.'); return }
      if ((s.home?.stats || []).some((x: Json) => x.bind) && lists.flat().some((b: Json) => b.type === 'plants')) { alert('El resumen de este grupo se calcula solo de su casilla de planta; no hace falta actualizarlo.'); return }
      const stats = sg.items.slice(0, 3).map((x: Json) => ({ value: x.value, label: x.label, prefix: x.prefix || '', suffix: x.suffix || '', animate: typeof x.value === 'number', color: 'auto', long: String(x.value).length > 9 }))
      const h = s.home || { title: s.label, columns: 0, text: '', tag: '', tag_tone: 'red' }
      set({ ...s, home: { ...h, stats, columns: Math.min(stats.length, 3), text: '' } })
    }}>↻ Actualizar resumen de Inicio</button></>
}

function Secciones({ d, set, focus }: { d: Json; set: (d: Json) => void; focus: (id: string) => void }) {
  const secs: Json[] = d.sections
  const [open, setOpenS] = useState<number | null>(() => LS.get('sec', null))
  const setOpen = (v: number | null) => { setOpenS(v); LS.set('sec', v); if (v !== null && secs[v]) focus(secs[v].id) }
  const put = (i: number, s: Json) => set({ ...d, sections: secs.map((x, k) => (k === i ? s : x)) })
  const move = (i: number, dx: number) => {
    const a = [...secs]; const j = i + dx
    if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]; set({ ...d, sections: a })
  }
  const add = async () => {
    const id = ((await ask({ title: 'Sección nueva', label: 'Identificador corto', placeholder: 'juridica', hint: 'Sin espacios ni tildes. Después puedes cambiar el nombre que se ve.', ok: 'Crear sección' })) || '').trim()
    if (!id) return
    const s = blank(Defs.current.Section); s.id = id; s.label = id; s.title = id
    set({ ...d, sections: [...secs, s] }); setOpen(secs.length)
  }
  return <>{secs.map((s, i) => <div className="card" key={i}>
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <b style={{ flex: 1 }}>{s.label} <span className="mut">· {s.id}{s.hidden ? ' · oculta' : ''}</span></b>
      <button onClick={() => move(i, -1)} aria-label="Subir">↑</button><button onClick={() => move(i, 1)} aria-label="Bajar">↓</button>
      <button onClick={() => setOpen(open === i ? null : i)}>{open === i ? 'Cerrar' : 'Editar'}</button>
      <button className="danger" onClick={() => confirm(`¿Eliminar la sección «${s.label}» con todo su contenido?`) && set({ ...d, sections: secs.filter((_, k) => k !== i) })}>✕</button></div>
    {open === i && <>
      <div className="rgl" style={{ margin: '12px 0 6px' }}>Ícono animado del fondo de esta sección</div>
      <div className="icogrid">{ICONOS.map(([k, e, n]) => <button key={k} className={'icob' + ((s.icon || 'none') === k ? ' on' : '')} title={n} onClick={() => put(i, { ...s, icon: k })}><span>{e}</span><small>{n}</small></button>)}</div>
      <Botones s={s} set={v => put(i, v)} />
      <SectionForm section={s} set={v => put(i, v)} /></>}
  </div>)}<button className="pri" onClick={add}>+ Agregar sección</button></>
}

// Tarjetas de Inicio: mostrar/ocultar cada una y quitar cifras sueltas de una tarjeta
function findWorkflow(o: Json, path: string): string | null {
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const r = findWorkflow(o[i], path + '.' + i); if (r) return r } return null }
  if (o && typeof o === 'object') {
    if (o.type === 'workflow') return path
    for (const k of ['sections', 'blocks', 'tabs', 'columns', 'items']) if (o[k]) { const r = findWorkflow(o[k], path ? path + '.' + k : k); if (r) return r }
  }
  return null
}

// Tarjeta de Inicio copiada de otro informe: solo viaja el contenido (título, cifras, texto, etiqueta); el estilo lo pone el informe donde se pega
const uid = () => 'h' + Math.random().toString(36).slice(2, 8)
function adoptarTarjeta(h: Json, d: Json, go = ''): Json {
  const galeria = d.meta?.theme?.home === 'galeria'
  const ids: string[] = (d.sections || []).map((x: Json) => x.id)
  const stats = (h.stats || []).map((x: Json) => { const { bind: _b, ...r } = x; return { ...r, color: 'auto', long: String(r.value ?? '').length > 9 } })
  const out: Json = { id: uid(), title: h.title || '', stats, text: h.text || '', tag: h.tag || '', tag_tone: h.tag_tone || 'red', columns: Math.min(h.columns || 0, 3), hidden: false, go: ids.includes(go) ? go : '' }
  if (galeria && h.image) out.image = h.image
  for (const k of ['cols_ancho', 'alto_min', 'bg', 'fg', 'radio', 'relleno', 'sombra']) if (h[k] !== undefined) out[k] = h[k]
  if (h.modal) out.modal = JSON.parse(JSON.stringify(h.modal))
  return out
}

function InicioCards({ d, set, openDrawer, select }: { d: Json; set: (d: Json) => void; openDrawer: (k: string) => void; select: (p: string | null) => void }) {
  const secs: Json[] = d.sections
  const hide: string[] = d.meta.home_hide || []
  const putS = (i: number, s: Json) => set({ ...d, sections: secs.map((x, k) => (k === i ? s : x)) })
  const putHome = (i: number, h: Json) => putS(i, { ...secs[i], home: h })
  const setHide = (k: string, on: boolean) => set({ ...d, meta: { ...d.meta, home_hide: on ? Array.from(new Set([...hide, k])) : hide.filter(x => x !== k) } })
  const extras: Json[] = d.meta.home_extra || []
  const wfPath = findWorkflow(d.sections, 'sections')
  const putEx = (k: number, h: Json) => set({ ...d, meta: { ...d.meta, home_extra: extras.map((x, j) => (j === k ? h : x)) } })
  const entradas = [
    ...secs.map((s, i) => ({ s, i })).filter(x => x.s.home).map(({ s, i }) => ({ key: s.id, h: s.home, label: s.label, extra: false, put: (h: Json) => putHome(i, h), quit: () => putS(i, { ...s, home: null }) })),
    ...extras.map((h, k) => ({ key: h.id || 'x' + k, h, label: 'Tarjeta', extra: true, put: (v: Json) => putEx(k, v), quit: () => set({ ...d, meta: { ...d.meta, home_extra: extras.filter((_, j) => j !== k) } }) })),
  ]
  const FIJAS = ['pt', 'pres', 'alertas']
  const base = [...entradas.map(e => e.key), ...FIJAS]
  const guardado: string[] = d.meta.home_order || []
  const orden = [...guardado.filter(k => base.includes(k)), ...base.filter(k => !guardado.includes(k))]
  const por: Record<string, (typeof entradas)[number]> = Object.fromEntries(entradas.map(e => [e.key, e]))
  const mover = (key: string, delta: number) => {
    const i = orden.indexOf(key), j = i + delta; if (i < 0 || j < 0 || j >= orden.length) return
    const ids = extras.map(e => e.id || uid())   // a las tarjetas libres antiguas se les da un id fijo para que no se desordenen
    const ren = (k: string) => (/^x\d+$/.test(k) && !extras.some(e => e.id === k) ? ids[Number(k.slice(1))] ?? k : k)
    const o = orden.map(ren); [o[i], o[j]] = [o[j], o[i]]
    set({ ...d, meta: { ...d.meta, home_extra: extras.map((e, k) => (e.id ? e : { ...e, id: ids[k] })), home_order: o } })
  }
  const flechas = (key: string) => <span style={{ display: 'inline-flex', gap: 2 }}>
    <button title="Subir esta tarjeta" aria-label="Subir" disabled={orden[0] === key} onClick={() => mover(key, -1)}>▲</button>
    <button title="Bajar esta tarjeta" aria-label="Bajar" disabled={orden[orden.length - 1] === key} onClick={() => mover(key, 1)}>▼</button></span>
  const fijo = (key: string) => {
    const nom = { pt: 'Planta transitoria', pres: 'Presupuesto (dona)', alertas: 'Alertas de todos los grupos' }[key as 'pt']
    const on = key === 'alertas' ? !!d.meta.show_alerts : !hide.includes(key)
    return <div className="card" key={key} style={on ? undefined : { opacity: .6 }}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" style={{ width: 'auto' }} checked={on} onChange={e => key === 'alertas' ? set({ ...d, meta: { ...d.meta, show_alerts: e.target.checked } }) : setHide(key, !e.target.checked)} />
        <b style={{ flex: 1 }}>{nom} <span className="mut" style={{ fontWeight: 400, fontSize: 12 }}>· fija</span></b>
        {key === 'pt' && (wfPath ? <button title="Abre los pasos, el título y el texto de la planta transitoria" onClick={e => { e.preventDefault(); select(wfPath) }}>✎ Editar pasos</button> : <span className="mut" style={{ fontSize: 12 }}>(sin flujo en el informe)</span>)}
        {flechas(key)}</label>
      {key === 'alertas' && on && <label className="mut" style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '8px 0 0', fontSize: 13 }}><input type="checkbox" style={{ width: 'auto' }} checked={!!d.meta.alertas_bajo_titulo} onChange={e => set({ ...d, meta: { ...d.meta, alertas_bajo_titulo: e.target.checked } })} />Mostrarlas como franja bajo el título de Inicio (en vez de tarjeta)</label>}</div>
  }
  const [clip, setClip] = useState<Json[]>(() => LS.get<Json[]>('homeclip', []) || [])
  const [aviso, setAviso] = useState('')
  const say = (t: string) => { setAviso(t); setTimeout(() => setAviso(''), 3500) }
  const copiar = (hs: Json[], _k = '', go = '') => { const v = JSON.parse(JSON.stringify(hs.map(h => ({ ...h, go: h.go ?? go })))); LS.set('homeclip', v); setClip(v); say(v.length === 1 ? 'Tarjeta copiada · abre otro informe y pulsa «Pegar tarjeta»' : v.length + ' tarjetas copiadas · abre otro informe y pulsa «Pegar»') }
  const nuevas = (hs: Json[]) => set({ ...d, meta: { ...d.meta, home_extra: [...extras, ...hs] } })
  const duplicar = (h: Json, go: string) => { nuevas([{ ...adoptarTarjeta(h, d, go), title: (h.title || 'Tarjeta') + ' (copia)' }]); say('Tarjeta duplicada al final de la lista') }
  const pegar = () => { if (!clip.length) return; nuevas(clip.map(h => adoptarTarjeta(h, d, h.go || ''))); say(clip.length === 1 ? 'Tarjeta pegada con el estilo de este informe ✓' : clip.length + ' tarjetas pegadas con el estilo de este informe ✓') }
  return <>
    <label className="mut" style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '0 0 8px', fontWeight: 700 }}><input type="checkbox" style={{ width: 'auto' }} checked={d.meta.show_home !== false} onChange={e => set({ ...d, meta: { ...d.meta, show_home: e.target.checked ? undefined : false } })} />Mostrar el botón Inicio (si no, el informe abre en la primera sección)</label>
    <p className="mut" style={{ marginTop: 0 }}>Cambia a mano lo que dice cada tarjeta de Inicio (cifras, texto y etiqueta), súbelas o bájalas con ▲▼ para ordenarlas, o quita lo que te sobre. Ocultar una tarjeta no borra la sección: su botón sigue ahí.</p>
    {orden.map(key => { const c = por[key]; if (!c) return fijo(key); const h = c.h; const stats: Json[] = h.stats || []
      return <div className="card" key={c.key} style={h.hidden ? { opacity: .6 } : undefined}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" style={{ width: 'auto' }} checked={!h.hidden} onChange={e => c.put({ ...h, hidden: !e.target.checked })} /><b style={{ flex: 1 }}>{h.title || c.label}</b>
          {flechas(c.key)}
          <button title="Copiar esta tarjeta para pegarla en otro informe (toma el estilo del informe destino)" onClick={() => copiar([c.h], c.key, c.extra ? '' : c.key)}>Copiar</button>
          <button title="Duplicar esta tarjeta en este informe" onClick={() => duplicar(c.h, c.extra ? (c.h.go || '') : c.key)}>Duplicar</button>
          <button className="danger" title="Quitar la tarjeta de Inicio" onClick={() => { if (confirm('¿Quitar la tarjeta «' + (h.title || c.label) + '» de Inicio?' + (c.extra ? '' : ' La sección sigue; puedes volver a agregarla.'))) c.quit() }}>Quitar</button></label>
        {stats.map((x, k) => <div key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6 }}>
          <span style={{ flex: 1, fontSize: 13 }}><b>{(x.prefix || '') + String(x.value ?? '') + (x.suffix || '')}</b> <span className="mut">{x.label}</span></span>
          <button className="danger" title="Quitar esta cifra de la tarjeta" onClick={() => c.put({ ...h, stats: stats.filter((_, j) => j !== k), columns: Math.min(Math.max(stats.length - 1, 1), 3) })}>✕</button></div>)}
        {!stats.length && <p className="mut" style={{ margin: '6px 0 0', fontSize: 13 }}>Sin cifras{h.text ? ': muestra solo el texto.' : '.'}</p>}
        {(h.tag || h.text) && <p className="mut" style={{ margin: '6px 0 0', fontSize: 12.5 }}>{h.text && <>Texto: «{h.text.slice(0, 50)}» </>}{h.tag && <>· Etiqueta: «{h.tag.slice(0, 40)}»</>}</p>}
        <details style={{ marginTop: 8 }} open={c.extra && !h.title ? true : undefined}><summary style={{ cursor: 'pointer', fontWeight: 700, color: '#2160b0' }}>✎ Editar a mano esta tarjeta</summary>
          {c.extra && <><label>Al hacer clic lleva a</label><select value={h.go || ''} onChange={ev => c.put({ ...h, go: ev.target.value })}><option value="">(a ningún lado)</option>{secs.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select></>}
          <label>Título de la tarjeta</label><input value={h.title || ''} placeholder={c.label} onChange={e => c.put({ ...h, title: e.target.value })} />
          {h.modal && (() => {
            const bl: Json[] = h.modal.blocks || []
            const hm: string = bl[0]?.html || ''
            const m = hm.match(/<iframe[^>]*\ssrc="([^"]+)"/i)
            const incrustada = /srcdoc=/i.test(hm)
            const poner = (url: string) => {
              const u = url.trim().replace(/"/g, '%22')
              const html = u ? `<iframe class="efr-if" title="${(h.modal.modal_title || h.title || 'Presentación').replace(/"/g, '')}" src="${u}" style="width:100%;height:calc(100vh - 165px);min-height:420px;border:0;display:block;border-radius:12px;background:#fff" allowfullscreen></iframe>` : ''
              c.put({ ...h, modal: { ...h.modal, blocks: [{ ...(bl[0] || { type: 'html' }), type: 'html', html }, ...bl.slice(1)] } })
            }
            // Archivo HTML de la presentación: se guarda DENTRO del informe (como srcdoc), igual que las presentaciones anteriores, y la ventana se abre a pantalla casi completa
            const desdeArchivo = async (f?: File) => {
              if (!f) return
              const txt = await f.text()
              const esc = txt.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
              const ttl = (h.modal.modal_title || h.title || 'Presentación').replace(/"/g, '')
              const html = `<iframe class="efr-if" title="${ttl}" style="width:100%;height:calc(100vh - 165px);min-height:420px;border:0;display:block;border-radius:12px;background:#fff" allowfullscreen srcdoc="${esc}"></iframe><script>(function(){var s=document.currentScript,f=s.previousElementSibling;if(!f||s.getAttribute("data-done"))return;s.setAttribute("data-done","1");window.addEventListener("keydown",function(e){if(!f.offsetParent)return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();e.stopImmediatePropagation();try{f.contentWindow.postMessage({efr:e.key==="ArrowRight"?"next":"prev"},"*")}catch(x){}}},true)})();</` + `script>`
              c.put({ ...h, modal: { ...h.modal, size: 'completa', blocks: [{ ...(bl[0] || { type: 'html' }), type: 'html', html }, ...bl.slice(1)] } })
            }
            return <><label>Presentación que abre el botón «{h.modal.label || 'Ver'}» (enlace)</label>
              <input value={m ? m[1] : ''} placeholder="https://…/presentacion.html" onChange={e => poner(e.target.value)} />
              <label style={{ marginTop: 6 }}>…o elige el archivo HTML de la presentación (queda guardado dentro del informe)</label>
              <input type="file" accept=".html,.htm,text/html" onChange={e => { void desdeArchivo(e.target.files?.[0]); e.target.value = '' }} />
              <p className="mut" style={{ margin: '4px 0 0', fontSize: 12.5 }}>{incrustada ? 'Ahora el botón abre una presentación guardada dentro del informe. Si pegas un enlace, la reemplaza y se abre en la misma ventana. Ctrl+Z lo deshace.' : m ? 'Se abre dentro de la misma ventana, sin pestaña aparte.' : 'Pega aquí el enlace de la presentación; se abre dentro de la misma ventana.'}</p></>
          })()}
          <label>Cifras</label>
          {stats.map((x, k) => { const up = (patch: Json) => c.put({ ...h, stats: stats.map((y, j) => (j === k ? { ...y, ...patch } : y)) })
            return <div key={k} className="card" style={{ padding: 8, margin: '4px 0' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                <input style={{ width: 52 }} placeholder="antes" title="Símbolo antes del número (ej. $)" value={x.prefix || ''} onChange={e => up({ prefix: e.target.value })} />
                <input style={{ flex: 1 }} placeholder="Número" disabled={!!x.bind} title={x.bind ? 'Este número se calcula solo desde los datos del informe' : 'El número que se muestra'} value={x.bind ? String(x.value ?? '') + ' (automático)' : String(x.value ?? '')} onChange={e => up({ value: /^-?\d+(\.\d+)?$/.test(e.target.value.trim()) ? Number(e.target.value.trim()) : e.target.value })} />
                <input style={{ width: 52 }} placeholder="después" title="Símbolo después del número (ej. %)" value={x.suffix || ''} onChange={e => up({ suffix: e.target.value })} />
              </div>
              <input placeholder="Lo que significa el número" value={x.label || ''} onChange={e => up({ label: e.target.value })} style={{ marginTop: 4 }} /></div> })}
          <button onClick={() => c.put({ ...h, stats: [...stats, { value: 0, label: 'Nueva cifra' }], columns: Math.min(stats.length + 1, 3) })}>+ Agregar cifra</button>
          <label>Texto bajo las cifras</label><textarea rows={2} value={h.text || ''} onChange={e => c.put({ ...h, text: e.target.value })} />
          <label>Etiqueta (déjala vacía para quitarla)</label>
          <div style={{ display: 'flex', gap: 6 }}><input style={{ flex: 1 }} value={h.tag || ''} onChange={e => c.put({ ...h, tag: e.target.value })} />
            <select style={{ width: 90 }} value={h.tag_tone || 'red'} onChange={e => c.put({ ...h, tag_tone: e.target.value })}><option value="red">Roja</option><option value="green">Verde</option></select>
            {h.tag && <button className="danger" title="Quitar la etiqueta" onClick={() => c.put({ ...h, tag: '' })}>✕</button>}</div>
          <label style={{ marginTop: 10 }}>Medidas y colores de la tarjeta (vacío = automático)</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <select style={{ width: 120 }} title="Columnas que ocupa en Inicio" value={h.cols_ancho || ''} onChange={e => c.put({ ...h, cols_ancho: e.target.value ? +e.target.value : undefined })}><option value="">1 columna</option><option value="2">2 columnas</option><option value="3">3 columnas</option></select>
            {([['alto_min', 'Alto mín. px', 1200], ['relleno', 'Relleno px', 80], ['radio', 'Redondeo px', 80]] as [string, string, number][]).map(([k, ph, mx]) =>
              <input key={k} type="number" min={0} max={mx} style={{ width: 96 }} placeholder={ph} title={ph} value={h[k] ?? ''} onChange={e => c.put({ ...h, [k]: e.target.value === '' ? undefined : Math.max(0, Math.min(mx, Math.round(+e.target.value))) })} />)}
            <select style={{ width: 120 }} title="Sombra" value={h.sombra || ''} onChange={e => c.put({ ...h, sombra: e.target.value || undefined })}><option value="">Sin sombra propia</option><option value="suave">Sombra suave</option><option value="media">Sombra media</option><option value="fuerte">Sombra fuerte</option></select>
            <label style={{ margin: 0 }} title="Color de fondo de la tarjeta">Fondo <input type="color" value={h.bg || '#ffffff'} onChange={e => c.put({ ...h, bg: e.target.value })} />{h.bg && <button title="Quitar color" onClick={() => c.put({ ...h, bg: undefined })}>✕</button>}</label>
            <label style={{ margin: 0 }} title="Color del texto de la tarjeta">Texto <input type="color" value={h.fg || '#14243f'} onChange={e => c.put({ ...h, fg: e.target.value })} />{h.fg && <button title="Quitar color" onClick={() => c.put({ ...h, fg: undefined })}>✕</button>}</label>
            <button title="Vuelve a las medidas y colores del diseño" onClick={() => { const { cols_ancho: _a, alto_min: _b, relleno: _c, radio: _d, sombra: _e, bg: _f, fg: _g, ...r } = h; c.put(r) }}>Quitar medidas</button></div>
        </details>
      </div> })}
    <div className="card"><div className="rgl" style={{ margin: '0 0 6px' }}>Copiar y pegar entre informes</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button onClick={() => copiar(entradas.map(e => ({ ...e.h, go: e.h.go ?? (e.extra ? '' : e.key) })))}>Copiar todas</button>
        <button className="pri" disabled={!clip.length} onClick={pegar}>Pegar{clip.length ? ' (' + clip.length + ')' : ' tarjeta'}</button></div>
      <p className="mut" style={{ margin: '6px 0 0', fontSize: 12.5 }}>{clip.length ? 'Copiado: ' + clip.map(h => '«' + (h.title || 'Tarjeta') + '»').join(', ').slice(0, 120) + '. Al pegar, la tarjeta toma el diseño y los colores de este informe.' : 'Pulsa «Copiar» en una tarjeta, abre otro informe y pega aquí.'}</p>
      {aviso && <p style={{ margin: '6px 0 0', fontSize: 13, color: '#1a7f4b', fontWeight: 600 }}>{aviso}</p>}</div>
    <div className="card"><button onClick={() => set({ ...d, meta: { ...d.meta, home_extra: [...extras, { id: uid(), title: 'Nueva tarjeta', stats: [], text: '', tag: '', tag_tone: 'red', columns: 0, hidden: false, go: '' }] } })}>+ Nueva tarjeta</button></div>
    {secs.some(s => !s.home) && <div className="card"><div className="rgl" style={{ margin: '0 0 6px' }}>Agregar tarjeta a Inicio</div>
      {secs.filter(s => !s.home).map(s => { const i = secs.indexOf(s)
        return <div key={s.id} style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}><span style={{ flex: 1, fontSize: 13 }}>{s.label}</span>
          <button onClick={() => putHome(i, { title: s.label, stats: [], text: '', tag: '', tag_tone: 'red', columns: 0, hidden: false })}>+ Agregar</button></div> })}</div>}
    <div className="card"><div className="rgl" style={{ margin: '0 0 6px' }}>Cifras grandes de arriba</div>
      <button onClick={() => openDrawer('general')}>Editar en General →</button></div>
  </>
}

function Textos({ d, set }: { d: Json; set: (d: Json) => void }) {
  const [cat, setCat] = useState<{ key: string; default: string; group: string }[]>([])
  useEffect(() => { api.texts().then(setCat) }, [])
  const tx: Record<string, string> = d.meta.texts || {}
  const put = (k: string, v: string) => { const n = { ...tx }; if (v) n[k] = v; else delete n[k]; set({ ...d, meta: { ...d.meta, texts: n } }) }
  const groups = Array.from(new Set(cat.map(c => c.group)))
  return <div className="card"><p className="mut" style={{ marginTop: 0 }}>Los rótulos que traen las casillas especiales (planta, presupuesto, acuerdo, actividades…). Escribe el que quieras; en blanco vuelve al original. También puedes darles doble clic en la vista previa.</p>
    {groups.map(g => <div key={g}><h4 style={{ margin: '14px 0 6px' }}>{g}</h4>{cat.filter(c => c.group === g).map(c => <div key={c.key} style={{ marginBottom: 6 }}>
      <input value={tx[c.key] ?? ''} placeholder={c.default} onChange={e => put(c.key, e.target.value)} /></div>)}</div>)}</div>
}

function Alertas({ d, set }: { d: Json; set: (d: Json) => void }) {
  const al: Json[] = d.alerts
  const groups = d.sections.map((s: Json) => s.id)
  const put = (i: number, a: Json) => set({ ...d, alerts: al.map((x, k) => (k === i ? a : x)) })
  return <div className="card"><table><thead><tr><th>Grupo</th><th>Nivel</th><th>Alerta</th><th></th></tr></thead><tbody>
    {al.map((a, i) => <tr key={i}>
      <td style={{ width: 120 }}><select value={a.group} onChange={e => put(i, { ...a, group: e.target.value })}>{groups.map((g: string) => <option key={g}>{g}</option>)}</select></td>
      <td style={{ width: 90 }}><select value={a.level} onChange={e => put(i, { ...a, level: e.target.value })}><option value="alto">Alto</option><option value="medio">Medio</option><option value="bajo">Bajo</option></select></td>
      <td><textarea value={a.text} onChange={e => put(i, { ...a, text: e.target.value })} /></td>
      <td><button className="danger" onClick={() => set({ ...d, alerts: al.filter((_, k) => k !== i) })}>✕</button></td></tr>)}
  </tbody></table>
    <button style={{ marginTop: 10 }} onClick={() => set({ ...d, alerts: [...al, { group: groups[0], level: 'medio', text: '' }] })}>+ Agregar alerta</button></div>
}

function JsonEditor({ d, set }: { d: Json; set: (d: Json) => void }) {
  const [txt, setTxt] = useState(() => JSON.stringify(d, null, 2))
  const [err, setErr] = useState('')
  const last = useRef(d)
  useEffect(() => { if (d !== last.current) { setTxt(JSON.stringify(d, null, 2)); last.current = d } }, [d])
  return <div className="card">{err && <div className="issues">{err}</div>}
    <textarea className="json" spellCheck={false} value={txt} onChange={e => {
      setTxt(e.target.value)
      try { const v = JSON.parse(e.target.value); setErr(''); last.current = v; set(v) } catch (x: any) { setErr('JSON inválido: ' + x.message) }
    }} /></div>
}

function Versiones({ id, onRestore, refreshKey }: { id: number; onRestore: () => void; refreshKey: number }) {
  const [vs, setVs] = useState<Version[]>([])
  useEffect(() => { api.versions(id).then(setVs) }, [id, refreshKey])
  return <div className="card">{vs.map(v => <div key={v.n} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
    <b>v{v.n}</b><span className="mut" style={{ flex: 1 }}>{new Date(v.created).toLocaleString('es-CO')} · {v.note || 'sin nota'}</span>
    {v.n !== vs[0]?.n && <button onClick={async () => { if (confirm(`¿Restaurar la versión ${v.n}? Se guarda como una versión nueva.`)) { await api.restore(id, v.n); onRestore() } }}>Restaurar</button>}</div>)}</div>
}

type Rail = 'th' | 'plantillas' | 'elementos' | 'estructura' | 'ia' | 'casilla'
export default function App({ esAdmin = true }: { servidorPersonal?: boolean; esAdmin?: boolean }) {
  const [rows, setRows] = useState<ReportRow[]>([])
  const [qL, setQL] = useState(''); const [ordL, setOrdL] = useState<'reciente' | 'nombre'>(() => LS.get<'reciente' | 'nombre'>('ordl', 'reciente'))
  const rowsVis = useMemo(() => {
    const q = qL.trim().toLowerCase()
    const l = rows.filter(r => !q || r.title.toLowerCase().includes(q))
    return ordL === 'nombre' ? [...l].sort((a, b) => a.title.localeCompare(b.title, 'es') || b.id - a.id) : [...l].sort((a, b) => (b.updated || '').localeCompare(a.updated || '') || b.id - a.id)
  }, [rows, qL, ordL])
  const repetido = useMemo(() => { const c: Record<string, number> = {}; rows.forEach(r => { c[r.title] = (c[r.title] || 0) + 1 }); return c }, [rows])
  const [id, setId] = useState<number | null>(null)
  const [d, setDRaw] = useState<Json | null>(null)
  const [saved, setSaved] = useState('')
  const [rib, setRib] = useState<RibTab>('secciones')
  const [rail, setRailS] = useState<Rail | null>(() => LS.get<string | null>('drawer', null) ? null : 'plantillas')   // un solo panel lateral a la vez
  const keepRail = useRef(false)
  const [drawer, setDrawer] = useState<string | null>(() => LS.get<string | null>('drawer', null))
  const openDrawer = (k: string | null) => { setDrawer(k); LS.set('drawer', k); if (k) setRailS(null) }
  const setRail = (f: Rail | null | ((r: Rail | null) => Rail | null)) => setRailS(r => { const n = typeof f === 'function' ? f(r) : f; if (n) { setDrawer(null); LS.set('drawer', null) } return n })
  const [issues, setIssues] = useState<string[]>([])
  const [slots, setSlots] = useState<[string, string]>(['', ''])   // dos vistas previas: la nueva se arma por detrás y se muestra cuando está lista (sin parpadeo)
  const [front, setFront] = useState(0)
  const fA = useRef<HTMLIFrameElement>(null), fB = useRef<HTMLIFrameElement>(null)
  const pend = useRef<{ slot: number; tok: string } | null>(null)
  const frontRef = useRef(0)
  const [msg, setMsg] = useState('')
  const [vk, setVk] = useState(0)
  const [ready, setReady] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const seen = useRef(false)
  const [sel, setSelS] = useState<string | null>(null)
  const [picker, setPicker] = useState<{ list: string; index: number; side?: boolean } | null>(null)
  const [toast, setToast] = useState('')
  const [loader, setLoader] = useState<number | null>(null)
  const dRef = useRef<Json | null>(null); dRef.current = d
  // historial para deshacer / rehacer (Ctrl/Cmd+Z, Mayús+Z o Ctrl+Y); los cambios seguidos en <0,7 s cuentan como uno
  const past = useRef<Json[]>([]), future = useRef<Json[]>([]), lastPush = useRef(0)
  const [hn, setHn] = useState({ u: 0, r: 0 })
  const sync = () => setHn({ u: past.current.length, r: future.current.length })
  const setD = (v: Json | null) => {
    const cur = dRef.current
    if (cur && v && v !== cur) {
      const now = Date.now()
      if (now - lastPush.current > 700 || !past.current.length) { past.current.push(cur); if (past.current.length > 100) past.current.shift() }
      lastPush.current = now; future.current = []; sync()
    }
    dRef.current = v; setDRaw(v)
  }
  const loadD = (v: Json | null) => { past.current = []; future.current = []; sync(); dRef.current = v; setDRaw(v) }
  const undo = () => { const u = past.current.pop(); if (!u) return; if (dRef.current) future.current.push(dRef.current); lastPush.current = 0; dRef.current = u; setDRaw(u); sync(); flash('Cambio deshecho') }
  const redo = () => { const u = future.current.pop(); if (!u) return; if (dRef.current) past.current.push(dRef.current); lastPush.current = 0; dRef.current = u; setDRaw(u); sync(); flash('Cambio rehecho') }
  const undoRef = useRef({ undo, redo }); undoRef.current = { undo, redo }
  const keyAct = useRef<(a: string) => void>(() => { })
  const onKey = useCallback((e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null
    if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return
    const k = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? undoRef.current.redo() : undoRef.current.undo() }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); undoRef.current.redo() }
    else if ((e.ctrlKey || e.metaKey) && (k === 'c' || k === 'x') && selRef.current && (el?.ownerDocument?.getSelection?.()?.isCollapsed ?? true)) { e.preventDefault(); keyAct.current(k === 'c' ? 'copy' : 'cut') }
    else if ((e.ctrlKey || e.metaKey) && k === 'v') { e.preventDefault(); keyAct.current('paste') }
    else if (selRef.current && (e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); keyAct.current('dup') }
    else if (selRef.current && (k === 'delete' || k === 'backspace') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); keyAct.current('del!') }
    else if (selRef.current && e.altKey && (k === 'arrowup' || k === 'arrowdown')) { e.preventDefault(); keyAct.current(k === 'arrowup' ? 'up' : 'down') }
    else if (selRef.current && k === 'escape') { keyAct.current('desel') }
  }, [])
  useEffect(() => { window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [onKey])
  const selRef = useRef<string | null>(null); selRef.current = sel
  const select = useCallback((p: string | null) => { setSelS(p); if (p) setDrawer(cur => { const v = cur && ['secciones', 'general', 'textos', 'inicio', 'alertas'].includes(cur) ? 'casilla' : cur; if (v !== cur) LS.set('drawer', v); return v }); if (keepRail.current) keepRail.current = false; else setRail(r => (p ? 'casilla' : r === 'casilla' ? 'estructura' : r)); setTimeout(() => (frame.current?.contentDocument as any)?.__rsRedraw?.(), 60) }, [])
  useEffect(() => { if (sel) document.querySelector('.drawer')?.scrollTo?.({ top: 0 }) }, [sel])
  const flash = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(''), 3500) }, [])
  const kinds = useMemo(() => { const k: any = Defs.current?.Chart?.properties?.kind; const r = k?.$ref ? Defs.current[k.$ref.split('/').pop()] : k; return (r?.enum || []) as string[] }, [id, ready])
  const goAfter = useRef<string | null>(null)
  const onLoad = () => {
    const doc = frame.current?.contentDocument; if (!doc) return
    doc.addEventListener('keydown', onKey)
    const hostObj: Host = { toMosaico: (bp: string) => { const dd = dRef.current; if (!dd) return; const m = disenoAMosaico(getAt(dd, bp)); if (!m) { flash('Esta casilla no se puede convertir'); return } setD(setAt(dd, bp, m)); flash('Ahora es un mosaico: cada zona tiene «+ Agregar casilla» (Ctrl+Z deshace)') }, get: () => dRef.current, put: v => setD(v), newSection: () => seccionNueva(), newTab: (s: string, t?: string) => newTab(s, t), delNav, dropZona: (bp, zi, type) => {
      const dd = dRef.current; if (!dd) return; const b = armar(type); if (!b) return
      const sl = getAt(dd, bp)
      if (sl?.type === 'slides' && sl.slides?.[0]?.type === 'diseno' && sl.slides[0].zonas?.[zi]) {   // lámina Diseño: la pieza entra en ESA zona y las demás quedan como están
        const { id: _i, ...pieza } = b as Json
        const zp = bp + '.slides.0.zonas.' + zi, z = sl.slides[0].zonas[zi]
        const vacia = (x: Json) => !(x.titulo || x.texto || x.items?.length || x.puntos?.length || x.luces?.length || x.valor || x.imagen || x.video || x.bloque?.type)
        const extras = (z.extras || []).filter((x: Json) => !vacia(x))
        const nueva: Json = { tipo: 'bloque', fondo: z.fondo || 'tarjeta', bloque: pieza }
        if (vacia(z) || z.tipo === 'bloque') setD(setAt(dd, zp, { ...z, ...nueva, extras }))
        else setD(setAt(dd, zp + '.extras', [...extras, nueva]))
        select(bp); flash('Listo: quedó en esa zona y lo demás de la lámina no cambió · Ctrl+Z deshace')
        return
      }
      const m = disenoAMosaico(sl); if (!m) { flash('Esa lámina no se puede abrir para agregar cosas'); return }
      const gp = m.type === 'group' ? bp + '.blocks.' + (m.blocks.length - 1) : bp
      const g = m.type === 'group' ? m.blocks[m.blocks.length - 1] : m
      if (!g.columns[zi]) { flash('Esa zona no existe'); return }
      const lp = gp + '.columns.' + zi, k = g.columns[zi].length
      setD(listOps.insert(setAt(dd, bp, m), lp, k, b)); select(lp + '.' + k); flash('Agregado en esa zona (la lámina ahora es un mosaico · Ctrl+Z deshace)')
    }, dropNew: (list, index, type, side) => { if (list) doInsert(list, index, type, side); else { const w = where(); if (w) doInsert(w.list, w.index, type) } }, select, sel: () => selRef.current, add: (list, index = 0) => setPicker({ list, index }), kinds, toast: flash, openOpts: () => openDrawer('casilla'), upload: async f => (await api.upload(f)).url }
    attach(doc, hostObj); attachLienzo(doc, hostObj)
    const g = goAfter.current   // sección recién creada: ir a ella en cuanto la vista previa ya la tenga
    if (g) setTimeout(() => {
      const [gs, gt, gu] = g.split('|')   // «sección|botón|sub-botón»: además de la sección, abre el botón recién creado
      if (doc.querySelector(`.tab[data-t="${gs}"]`)) {
        goAfter.current = null; goPreview(gs)
        if (gt) setTimeout(() => { (doc.querySelector(`#sn-${gs} .sbtn[data-s="${gt}"]`) as HTMLElement | null)?.click(); if (gu) setTimeout(() => (doc.querySelector(`.sbtn[data-s2="${gu}"]`) as HTMLElement | null)?.click(), 250) }, 350)
      }
    }, 500)
  }
  const mostrar = (slot: number) => {   // la vista nueva ya está lista: pasa al frente y recibe la capa de edición
    const el = (slot === 0 ? fA : fB).current; if (!el) return
    ;(frame as { current: HTMLIFrameElement | null }).current = el
    frontRef.current = slot; pend.current = null; setFront(slot)
    onLoad()
  }
  const mostrarRef = useRef(mostrar); mostrarRef.current = mostrar
  useEffect(() => {
    const m = (e: MessageEvent) => { const pd = pend.current; if (pd && e.data && e.data.rsReady === pd.tok) mostrarRef.current(pd.slot) }
    addEventListener('message', m)
    const t = setInterval(() => { const pd = pend.current; if (pd && !(pd as { t?: number }).t) (pd as { t?: number }).t = Date.now(); else if (pd && Date.now() - ((pd as { t?: number }).t || 0) > 5000) mostrarRef.current(pd.slot) }, 1000)   // si la vista nueva no avisa, se muestra igual
    return () => { removeEventListener('message', m); clearInterval(t) }
  }, [])
  useEffect(() => { api.schema().then(s => { Defs.current = s.$defs; setReady(true) }) }, [])
  const dirty = useMemo(() => d !== null && JSON.stringify(d) !== saved, [d, saved])

  const refresh = useCallback(() => api.list().then(setRows), [])
  useEffect(() => { refresh() }, [refresh])
  const [oscuro, setOscuro] = useState(() => { try { return localStorage.getItem('rs-tema') === 'dark' } catch { return false } })
  useEffect(() => { document.documentElement.dataset.theme = oscuro ? 'dark' : 'light'; try { localStorage.setItem('rs-tema', oscuro ? 'dark' : 'light') } catch { /* sin almacenamiento */ } }, [oscuro])
  const [qEl, setQEl] = useState('')   // buscador del panel Elementos
  const [, setMiasV] = useState(0)
  const cargarMias = useCallback(() => api.templates().then(l => { setMias(l.filter(t => t.section?.subtitle === '#casilla' && t.section?.blocks?.[0]).map(t => ({ id: 'm:' + t.id, cat: 'Mis casillas', name: t.name, block: t.section.blocks[0] } as Elem))); setMiasV(v => v + 1) }).catch(() => {}), [])
  useEffect(() => { cargarMias() }, [cargarMias])
  const guardarMia = async () => {
    const sp = selRef.current, dd = dRef.current; if (!sp || !dd) { flash('Selecciona una casilla primero'); return }
    const b = getAt(dd, sp); if (!b) return
    const name = ((await ask({ title: 'Guardar en Mis casillas', label: 'Nombre de la casilla', value: b.title || b.heading || b.header || '', ok: 'Guardar' })) || '').trim(); if (!name) return
    try { await api.addTemplate(name, { label: name, title: name, subtitle: '#casilla', icon: 'none', blocks: [strip(JSON.parse(JSON.stringify(b)))] }); await cargarMias(); setRail('elementos'); flash('Guardada en Elementos → Mis casillas ✔') }
    catch (e: any) { flash((e.issues?.length ? e.issues : [e.message]).join(' · ')) }
  }
  const quitarMia = async (id: string) => { try { await api.delTemplate(id.slice(2)); await cargarMias() } catch (e: any) { flash(e.message) } }
  useEffect(() => { const i = setInterval(() => { const p = readPrev(frame.current?.contentDocument); if (p) LS.set('prev', p) }, 1000); return () => clearInterval(i) }, [])
  useEffect(() => {  // al recargar, volver al informe que se estaba editando (con su borrador si lo había)
    const rid = LS.get<number | null>('id', null)
    if (rid === null) return
    api.get(rid).then(r => {
      const draft = LS.get<Json | null>('draft.' + rid, null)
      setId(rid); setSaved(JSON.stringify(r.data))
      if (draft) { loadD(draft); setMsg('Borrador sin guardar recuperado') } else loadD(r.data)
    }).catch(() => LS.del('id'))
  }, [])
  useEffect(() => {  // guarda el borrador mientras haya cambios sin guardar
    if (id === null || d === null) return
    if (dirty) LS.set('draft.' + id, d); else LS.del('draft.' + id)
  }, [d, id, dirty])

  const open = useCallback(async (rid: number) => {
    if (dirty && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) return
    const r = await api.get(rid); setId(rid); LS.set('id', rid); LS.del('prev'); seen.current = false; loadD(LS.get<Json | null>('draft.' + rid, null) ?? r.data); setSaved(JSON.stringify(r.data)); setMsg(''); setVk(k => k + 1)
  }, [dirty])

  useEffect(() => {  // vista previa en vivo con retraso
    if (!d) return
    const t = setTimeout(async () => {
      const v = await api.validate(d).catch((e: any) => { setIssues(['No se pudo validar el informe: ' + e.message + '. Revisa la terminal donde corre el servidor.']); return null })
      if (!v) return
      setIssues(v.issues)
      {
        let h = await api.render(d, true).catch((e: any) => { setIssues(['No se pudo generar la vista previa: ' + e.message + '. Revisa la terminal donde corre el servidor.']); return '' })
        const doc = frame.current?.contentDocument
        const prev = (seen.current ? readPrev(doc) : null) || LS.get<Prev | null>('prev', null)
        if (!h) return
        const tok = Math.random().toString(36).slice(2), slot = 1 - frontRef.current
        if (prev) h = h.replace('</head>', QUIET + '</head>')
        h = h.replace('</body>', restoreJs(prev, tok) + '</body>')
        seen.current = true
        pend.current = { slot, tok }
        setSlots(x => (slot === 0 ? [h, x[1]] : [x[0], h]) as [string, string])
      }
    }, 700)
    return () => clearTimeout(t)
  }, [d])

  /** Arma la casilla nueva de un elemento arrastrado (con sus datos de ejemplo); null si no se puede. */
  const armar = (type: string): Json | null => {
    const dd = dRef.current; if (!dd) return null
    const kindG = type.startsWith('chart:') ? type.slice(6) : ''   // gráfico elegido en la galería: viene con datos de ejemplo de ese tipo
    const el = type.startsWith('el:') ? elemDe(type.slice(3)) : undefined   // casilla del catálogo, con sus datos de ejemplo
    const def = blockTypes().find(x => x.type === (kindG ? 'chart' : el ? el.block.type : type))?.def; if (!def) return null
    const b: Json = kindG ? { ...blank(def), ...strip(demoDe(kindG)) } : el ? { ...blank(def), ...strip(JSON.parse(JSON.stringify(el.block))) } : { ...blank(def), ...(STARTERS[type] || {}) }
    if (b.type === 'activities') { const ids = new Set<string>(); const rec = (o: any) => { if (Array.isArray(o)) o.forEach(rec); else if (o && typeof o === 'object') { if (o.type === 'activities' && o.id) ids.add(o.id); Object.values(o).forEach(rec) } }; rec(dd.sections); let n = 'actividades', k = 2; while (ids.has(n)) n = 'actividades-' + k++; b.id = n }   // las de presupuesto y calendario leen de una casilla de actividades por su id
    if (b.type === 'budget' || b.type === 'calendar') {
      let src = ''; const rec = (o: any) => { if (src) return; if (Array.isArray(o)) o.forEach(rec); else if (o && typeof o === 'object') { if (o.type === 'activities' && o.id) { src = o.id; return } Object.values(o).forEach(rec) } }; rec(dd.sections)
      if (!src) { flash('Primero agrega una casilla de «Actividades y medidas»: el presupuesto y el calendario leen de ella'); return null }
      b.source = src
    }
    return b
  }
  const doInsert = (list: string, index: number, type: string, side?: boolean) => {
    const dd = dRef.current; if (!dd) return
    const b = armar(type); if (!b) return
    let nd = dd
    if (side) { b.span = '1/2'; const sp = selRef.current; if (sp && getAt(nd, sp)?.span === 'full') nd = setAt(nd, sp + '.span', '1/2') }
    setD(listOps.insert(nd, list, index, b))
    if (document.querySelector('.rail button.on')?.textContent?.includes('Elementos')) keepRail.current = true   // armando desde el panel de Elementos: que siga abierto para seguir arrastrando
    select(list + '.' + index)
  }
  const insertBlock = (type: string) => { if (!picker) return; doInsert(picker.list, picker.index, type, picker.side); setPicker(null) }
  const where = (): { list: string; index: number; si: number; fb?: boolean } | null => {  // dónde cae una casilla nueva: debajo de la seleccionada o al final de la sección visible
    const dd = dRef.current; if (!dd) return null
    let sp = selRef.current
    if (sp) {   // una casilla seleccionada que ya no está a la vista (otro botón o sección) no cuenta como destino
      const el = frame.current?.contentDocument?.querySelector(`[data-bp="${sp}"]`)
      const visible = !!el && !!el.closest('.panel.active') && (!el.closest('.sub') || !!el.closest('.sub.on')) && (!el.closest('.sub2') || !!el.closest('.sub2.on'))
      if (!visible) sp = null
    }
    if (sp) { const k = sp.split('.'); const i = Number(k.pop()); return { list: k.join('.'), index: i + 1, si: Number(k[1]) || 0 } }
    const doc = frame.current?.contentDocument; const pv = readPrev(doc)
    let fb = false
    let si = dd.sections.findIndex((s: Json) => s.id === pv?.tab)
    if (si < 0) { si = dd.sections.findIndex((s: Json) => !s.hidden); if (si < 0) return null; fb = true }   // en Inicio (p. ej. un informe en blanco) la casilla cae en la primera sección y la vista te lleva ahí
    const s = dd.sections[si]
    let list = `sections.${si}.blocks`
    if (s.tabs?.length) {
      const sid = doc?.querySelector(`#sn-${s.id} .sbtn.on`)?.getAttribute('data-s'); const ti = Math.max(0, s.tabs.findIndex((x: Json) => x.id === sid)); list = `sections.${si}.tabs.${ti}.blocks`
      const t = s.tabs[ti]
      if (t?.tabs?.length) { const uid = doc?.querySelector(`#p-${s.id} .sub.on .snav2 .sbtn.on`)?.getAttribute('data-s2'); const ui = Math.max(0, t.tabs.findIndex((x: Json) => x.id === uid)); list = `sections.${si}.tabs.${ti}.tabs.${ui}.blocks` }
    }
    return { list, index: (getAt(dd, list) || []).length, si, fb }
  }
  const insert = (type: string, side?: boolean) => {
    const w = where()
    if (!w) { flash('Abre una sección en la vista previa (o selecciona una casilla) y vuelve a intentarlo'); return }
    if (type === '__doc') { setLoader(w.si); return }
    if (type === '__pick') { setPicker({ list: w.list, index: w.index, side }); return }
    if (w.fb) goAfter.current = dRef.current?.sections[w.si]?.id || null
    doInsert(w.list, w.index, type, side)
  }
  const copyBlock = (cut: boolean) => {   // copia (o corta) la casilla seleccionada al portapapeles de la herramienta, para pegarla en otro botón o sección
    const sp = selRef.current, dd = dRef.current; if (!sp || !dd) { flash('Selecciona una casilla en la vista previa'); return }
    const b = getAt(dd, sp); if (!b) return
    if (cut && lockedAt(dd, sp)) { flash('Casilla bloqueada 🔒: desbloquéala para cortarla'); return }
    LS.set('clip', [sinIdDeep(JSON.parse(JSON.stringify(b)))])
    if (cut) { setD(listOps.del(dd, sp)); select(null); flash('Casilla cortada · ve al botón o sección destino y pulsa Pegar (Ctrl+V)') } else flash('Casilla copiada · ve al botón o sección destino y pulsa Pegar (Ctrl+V)')
  }
  const pasteBlock = () => {
    const clip = LS.get<Json[]>('clip', []) || []
    if (!clip.length) { flash('No hay nada copiado: selecciona una casilla y pulsa Copiar'); return }
    const w = where(); if (!w) { flash('Abre un botón o sección en la vista previa (o selecciona una casilla) y vuelve a intentarlo'); return }
    let nd = dRef.current; if (!nd) return
    clip.forEach((b, k) => { nd = listOps.insert(nd, w.list, w.index + k, JSON.parse(JSON.stringify(b))) })
    setD(nd); select(w.list + '.' + w.index); flash('Pegada ✓')
  }
  const limpiarVacios = () => {   // quita todos los grupos y columnas vacíos (y los que queden vacíos al quitar otros)
    const dd = dRef.current; if (!dd) return
    let n = 0
    const vacio = (b: Json): boolean => (b.type === 'group' && !(b.blocks || []).length) || (b.type === 'grid' && !(b.columns || []).some((c: Json[]) => c.length))
    const limpia = (l: Json[]): Json[] => {
      const out: Json[] = []
      for (const b of l || []) {
        const c = b.type === 'group' ? { ...b, blocks: limpia(b.blocks) } : b.type === 'grid' ? { ...b, columns: (b.columns || []).map((x: Json[]) => limpia(x)) } : b
        if (vacio(c)) { n++; continue }
        out.push(c)
      }
      return out
    }
    const nd = { ...dd, sections: dd.sections.map((s: Json) => ({ ...s, blocks: limpia(s.blocks), tabs: (s.tabs || []).map((t: Json) => ({ ...t, blocks: limpia(t.blocks), tabs: (t.tabs || []).map((u: Json) => ({ ...u, blocks: limpia(u.blocks) })) })) })) }
    if (!n) { flash('No hay contenedores vacíos'); return }
    setD(nd); select(null); flash(`${n} contenedor${n > 1 ? 'es' : ''} vacío${n > 1 ? 's' : ''} quitado${n > 1 ? 's' : ''} · Ctrl+Z para deshacer`)
  }
  const variarEstilos = (quitar: boolean) => {   // reparte estilos predeterminados (o los quita) en la lista visible, bajando a grupos y columnas
    const dd = dRef.current, w = where(); if (!dd || !w) return
    const SEQ = ['degradado', 'suave', 'cinta', 'acento', 'cristal', 'oceano', 'menta', 'tapa', 'atardecer', 'hielo', 'doble', 'miel', 'aurora', 'rosado', 'sello', 'solido', 'bosque', 'puntos', 'dorado', 'neon', 'derecha', 'vino', 'rayas', 'esquinas']
    const APLICA = new Set(['stat_grid', 'card_list', 'callout', 'text', 'note_list', 'numbered_cards', 'ring_card', 'status_list', 'link_cards', 'step_cards', 'row_list', 'agreement', 'plant_card'])
    let k = 0, n = 0
    const rec = (l: Json[]): Json[] => (l || []).map((b: Json) => {
      if (b.type === 'group' || b.type === 'popup') return { ...b, blocks: rec(b.blocks) }
      if (b.type === 'grid') return { ...b, columns: (b.columns || []).map((c: Json[]) => rec(c)) }
      if (quitar) { if (b.look) { n++; return { ...b, look: '' } } return b }
      if (APLICA.has(b.type) && !b.look && !b.bg) { n++; return { ...b, look: SEQ[k++ % SEQ.length] } }
      return b
    })
    const cur = getAt(dd, w.list); if (!Array.isArray(cur)) return
    if (!n && !cur.length) return
    const nl = rec(cur)
    if (!n) { flash(quitar ? 'Ninguna casilla tenía estilo' : 'No hay casillas sin estilo en esta lista'); return }
    setD(setAt(dd, w.list, nl)); flash(quitar ? `Estilos quitados en ${n} casilla${n > 1 ? 's' : ''} · Ctrl+Z para deshacer` : `Estilos repartidos en ${n} casilla${n > 1 ? 's' : ''} · Ctrl+Z para deshacer`)
  }
  const op = (a: string) => {
    if (a === 'variar') { variarEstilos(false); return }
    if (a === 'sinestilo') { variarEstilos(true); return }
    if (a === 'clean') { limpiarVacios(); return }
    if (a === 'copy' || a === 'cut') { copyBlock(a === 'cut'); return }
    if (a === 'paste') { pasteBlock(); return }
    if (a === 'guardarmia') { guardarMia(); return }
    const sp = selRef.current, dd = dRef.current; if (!sp || !dd) return
    const k = sp.split('.'); const i = Number(k.pop()); const list = k.join('.')
    if (a === 'desel') { select(null); return }
    if (a === 'lock') { const cur = !!getAt(dd, sp)?.locked; setD(setAt(dd, sp + '.locked', !cur)); flash(cur ? 'Casilla desbloqueada' : 'Casilla bloqueada 🔒'); return }
    if (lockedAt(dd, sp)) { flash('Casilla bloqueada 🔒: desbloquéala para cambiarla'); return }
    if (a === 'up' || a === 'down') { setD(listOps.move(dd, sp, a === 'up' ? -1 : 1)); select(list + '.' + Math.max(0, i + (a === 'up' ? -1 : 1))) }
    else if (a === 'dup') { setD(listOps.dup(dd, sp)); select(list + '.' + (i + 1)) }
    else if (a === 'del' && confirm('¿Quitar esta casilla?')) { setD(listOps.del(dd, sp)); select(null) }
    else if (a === 'parent') { const q = parentBlock(dd, sp); if (q) select(q) }
    else if (a === 'ungroup') { setD(ungroup(dd, sp)); select(null); flash('Grupo deshecho') }
    else if (a === 'topopup') { setD(toPopup(dd, sp)); flash('Ahora es una ventana emergente: la casilla quedó adentro') }
    else if (a === 'groupnext') { setD(groupNext(dd, sp)); flash('Agrupada con la siguiente: se mueven juntas, o por partes') }
    else if (a === 'split') { setD(splitBlock(dd, sp)); flash('Separada en casillas: ahora cada parte se arrastra sola'); select(null) }
    else if (a === 'del!') { setD(listOps.del(dd, sp)); select(null); flash('Casilla quitada · Ctrl+Z para deshacer') }
  }
  keyAct.current = op
  const [tpl, setTpl] = useState<{ si: number } | null>(null)
  const openTpl = () => { const w = where(); setTpl({ si: w ? w.si : -1 }) }
  const seccionNueva = () => {   // el «+» de la barra de botones: otro botón y su sección, con una casilla de texto para empezar
    const dd = dRef.current; if (!dd) return
    const labels: string[] = dd.sections.map((x: Json) => x.label); let name = 'Nueva sección', k = 2; while (labels.includes(name)) name = 'Nueva sección ' + k++
    const def = blockTypes().find(x => x.type === 'card_list')?.def
    newSection({ label: name, title: name, subtitle: '', blocks: def ? [{ ...blank(def), ...(STARTERS.card_list || {}) }] : [] }, name)
  }
  const delNav = async (key: string) => {   // «✕» sobre un botón de la vista previa: Inicio, Alertas, una sección, un botón o un sub-botón
    const dd = dRef.current; if (!dd) return
    if (key === '#inicio') { if (await sure({ title: '¿Quitar el botón Inicio?', text: 'El informe abrirá directo en la primera sección. Para volver a mostrarlo: Tarjetas de Inicio › «Mostrar el botón Inicio», o Deshacer.', ok: 'Quitar Inicio' })) { setD({ ...dd, meta: { ...dd.meta, show_home: false } }); flash('Botón Inicio quitado') } return }
    if (key === '#alertas') { if (await sure({ title: '¿Quitar el botón Alertas?', ok: 'Quitar Alertas' })) { setD({ ...dd, meta: { ...dd.meta, show_alerts: false } }); flash('Botón Alertas quitado') } return }
    const m = /^sections\.(\d+)(?:\.tabs\.(\d+))?(?:\.tabs\.(\d+))?\.label$/.exec(key); if (!m) return
    const si = +m[1], ti = m[2] != null ? +m[2] : -1, ui = m[3] != null ? +m[3] : -1
    const s = dd.sections[si]; if (!s) return
    const nombre = ui >= 0 ? s.tabs?.[ti]?.tabs?.[ui]?.label : ti >= 0 ? s.tabs?.[ti]?.label : s.label
    if (!(await sure({ title: `¿Quitar el botón «${nombre}»?`, text: 'Se quita también todo lo que tiene adentro. Si te equivocas, usa Deshacer.', ok: 'Quitar botón' }))) return
    if (ui >= 0) setD(setAt(dd, `sections.${si}.tabs.${ti}`, { ...s.tabs[ti], tabs: s.tabs[ti].tabs.filter((_: Json, j: number) => j !== ui) }))
    else if (ti >= 0) setD(setAt(dd, `sections.${si}`, { ...s, tabs: s.tabs.filter((_: Json, j: number) => j !== ti) }))
    else setD({ ...dd, sections: dd.sections.filter((_: Json, j: number) => j !== si) })
    flash(`Botón «${nombre}» quitado · Deshacer lo trae de vuelta`)
  }
  const newTab = async (secId: string, tabId?: string) => {   // «+» al final de una fila de botones: agrega un botón (o un sub-botón) y lo abre
    const dd = dRef.current; if (!dd) return
    const si = dd.sections.findIndex((x: Json) => x.id === secId); if (si < 0) return
    const label = ((await ask({ title: tabId ? 'Sub-botón nuevo' : 'Botón nuevo', label: 'Nombre del botón', placeholder: 'Por ejemplo: Novenas', ok: 'Crear botón' })) || '').trim(); if (!label) return
    const slug = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'boton'
    const uniq = (l: Json[]) => { let id = slug(label), n = 2; while (l.some(t => t.id === id)) id = slug(label) + '-' + n++; return id }
    const s = dd.sections[si]; const tabs: Json[] = s.tabs || []
    if (!tabId) {
      const id = uniq(tabs); setD(setAt(dd, 'sections.' + si, { ...s, tabs: [...tabs, { id, label, blocks: [] }] })); goAfter.current = secId + '|' + id; return
    }
    const ti = tabs.findIndex(t => t.id === tabId); if (ti < 0) return
    const t = tabs[ti]; const subs: Json[] = t.tabs || []
    const base = subs.length || !t.blocks?.length ? subs : [{ id: 'general', label: 'General', blocks: t.blocks }]   // si el botón tenía casillas, pasan a un primer sub-botón «General»
    const id = uniq(base)
    setD(setAt(dd, `sections.${si}.tabs.${ti}`, { ...t, blocks: [], tabs: [...base, { id, label, blocks: [] }] })); goAfter.current = secId + '|' + tabId + '|' + id
  }
  const newSection = (sec: Json, name: string) => {
    const dd = dRef.current; if (!dd) return
    const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'seccion'
    const ids: string[] = dd.sections.map((x: Json) => x.id); let nid = slug, n = 2; while (ids.includes(nid)) nid = slug + '-' + n++
    const label = sec.label || name
    const sg = (sec.blocks || []).find((b: Json) => b.type === 'stat_grid')   // tarjeta de Inicio: nombre, hasta 3 cifras de la primera casilla de cifras y el subtítulo
    const home = { title: label, columns: 0, text: sec.subtitle || '', tag: '', tag_tone: 'red',
      stats: ((sg?.items || []) as Json[]).slice(0, 3).map(i => ({ value: i.value, label: i.label, prefix: i.prefix || '', suffix: i.suffix || '', animate: true, color: 'auto', long: false })) }
    setD({ ...dd, sections: [...dd.sections, { ...sec, id: nid, label, home, hidden: false }] })
    flash('Sección «' + label + '» creada, con su tarjeta en Inicio · cambia el nombre en Datos › Secciones'); goAfter.current = nid
  }
  const addSectionsAI = (ss: { label: string; title: string; blocks: Json[] }[]) => {
    const dd = dRef.current; if (!dd) return
    const ids: string[] = dd.sections.map((x: Json) => x.id); const nuevas: Json[] = []
    ss.forEach(sec => {
      const slug = sec.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'seccion'
      let nid = slug, n = 2; while (ids.includes(nid)) nid = slug + '-' + n++; ids.push(nid)
      const sg = sec.blocks.find(b => b.type === 'stat_grid')
      const home = { title: sec.label, columns: 0, text: '', tag: '', tag_tone: 'red', stats: ((sg?.items || []) as Json[]).slice(0, 3).map(i => ({ value: i.value, label: i.label, prefix: i.prefix || '', suffix: i.suffix || '', animate: true, color: 'auto', long: false })) }
      nuevas.push({ id: nid, label: sec.label, title: sec.title, subtitle: '', blocks: sec.blocks, home, hidden: false })
    })
    setD({ ...dd, sections: [...dd.sections, ...nuevas] }); flash(nuevas.length + ' sección(es) creadas, con su tarjeta en Inicio')
  }
  const addLoaded = (si: number, blocks: Json[], ti = 0, porTema = false, dudas: string[] = [], inicio: Json | null = null, reemplazar = false) => {
    if (dudas.length) setTimeout(() => alert('Quedó cargado. Revisa estos puntos que la IA no pudo resolver:\n\n' + dudas.map(x => '• ' + x.replace(/^Revisar:\s*/i, '')).join('\n')), 300)
    const dd = dRef.current; if (!dd) return
    const s = dd.sections[si]
    const keep = (b: Json) => ['activities', 'budget', 'calendar'].includes(b.type)   // «reemplazar» no borra los bloques de datos (actividades) ni los que dependen de ellos
    const conHome = (sec: Json): Json => {   // tarjeta-resumen de Inicio con las cifras nuevas (si las cifras actuales son calculadas de una casilla de planta y llega otra, se respetan)
      if (!inicio?.stats?.length) return sec
      const calc = (sec.home?.stats || []).some((x: Json) => x.bind) && blocks.some(b => b.type === 'plants')
      if (calc) return sec
      const stats = inicio.stats.slice(0, 4).map((x: Json) => ({ value: x.value, label: x.label, prefix: x.prefix || '', suffix: x.suffix || '', animate: typeof x.value === 'number', color: 'auto', long: String(x.value).length > 9 }))
      const h = sec.home || { title: sec.label, columns: 0, text: '', tag: '', tag_tone: 'red' }
      return { ...sec, home: { ...h, stats, columns: Math.min(stats.length, 3), tag: inicio.tag || h.tag, text: stats.length ? '' : h.text } }
    }
    if (porTema) {   // un botón (pestaña interna) por cada tema del documento; si ya existe una con ese nombre, se agrega ahí
      const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
      const slug = (x: string) => norm(x).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'tema'
      let tabs: Json[] = (s.tabs || []).map((t: Json) => ({ ...t, blocks: [...t.blocks] }))
      const limpios = new Set<string>()   // con «reemplazar», cada botón se vacía una sola vez antes de recibir lo nuevo
      if (!tabs.length && s.blocks?.length) tabs = [{ id: 'general', label: 'General', blocks: [...s.blocks] }]
      blocks.forEach(b => {
        const { _tema, ...blk } = b; const label = String(_tema || 'General')
        let t = tabs.find(x => norm(x.label) === norm(label))
        if (!t) { let id = slug(label), n = 2; while (tabs.some(x => x.id === id)) id = slug(label) + '-' + n++; t = { id, label, blocks: [] }; tabs.push(t) }
        if (reemplazar && !limpios.has(t.id)) { t.blocks = t.blocks.filter(keep); limpios.add(t.id) }
        t.blocks.push(blk)
      })
      setD({ ...dd, sections: dd.sections.map((x: Json, k: number) => k === si ? conHome({ ...x, tabs, blocks: [] }) : x) }); setLoader(null)
      goPreview(s.id); return
    }
    const list = s.tabs?.length ? `sections.${si}.tabs.${Math.min(ti, s.tabs.length - 1)}.blocks` : `sections.${si}.blocks`
    blocks = blocks.map(({ _tema, ...b }) => b)
    const base = reemplazar ? setAt(dd, list, (getAt(dd, list) || []).filter(keep)) : dd
    const at = (getAt(base, list) || []).length
    const nd = blocks.reduce((acc, b, k) => listOps.insert(acc, list, at + k, b), base)
    setD(inicio?.stats?.length ? { ...nd, sections: nd.sections.map((x: Json, k: number) => k === si ? conHome(x) : x) } : nd); setLoader(null)
    goPreview(s.id); select(list + '.' + at)
  }
  const openLoaded = async (data: Json) => {
    try { const r = await api.create(data, 'Importado desde HTML'); setLoader(null); await refresh(); open(r.id) } catch (e: any) { alert((e.issues?.length ? e.issues : [e.message]).join('\n')) }
  }
  const goPreview = (sid: string) => {  // llevar la vista previa a la sección que se edita
    const doc = frame.current?.contentDocument
    if (!doc) return
    const g = doc.getElementById('iGo') as HTMLElement | null
    if (g && doc.getElementById('intro')?.getBoundingClientRect().height) g.click()
    ;(doc.querySelector(`.tab[data-t="${sid}"]`) as HTMLElement | null)?.click()
  }
  const goTo = (path: string) => {  // desde el árbol de Estructura: lleva la vista previa a la casilla y la selecciona
    const m = /^sections\.(\d+)(?:\.tabs\.(\d+))?(?:\.tabs\.(\d+))?\.blocks\.\d+/.exec(path); const doc = frame.current?.contentDocument
    if (!m || !d || !doc) return
    const sec = d.sections[+m[1]]; const tab = m[2] !== undefined ? sec?.tabs?.[+m[2]] : null; const sub = m[3] !== undefined ? tab?.tabs?.[+m[3]] : null
    if (!sec) return
    goPreview(sec.id)
    setTimeout(() => {
      if (tab) (doc.querySelector(`.sbtn[data-s="${tab.id}"]`) as HTMLElement | null)?.click()
      if (sub) (doc.querySelector(`.sbtn[data-s2="${sub.id}"]`) as HTMLElement | null)?.click()
      setTimeout(() => { keepRail.current = true; select(path); (doc.querySelector(`.rs-b[data-bp="${path}"]`) as HTMLElement | null)?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 150)
    }, 150)
  }
  const save = async () => {
    if (!d || id === null) return
    const note = (await ask({ title: 'Guardar versión', label: '¿Qué cambió? (opcional)', placeholder: 'Por ejemplo: actualicé las cifras de nómina', ok: 'Guardar', secondary: 'Guardar sin nota', hint: 'Esc o clic fuera para no guardar todavía.' }))
    if (note === null) return
    try { const r = await api.save(id, d, note); setSaved(JSON.stringify(r.data)); setMsg('Guardado como versión ' + r.version); setVk(k => k + 1); refresh() }
    catch (e: any) { setIssues(e.issues?.length ? e.issues : [e.message]) }
  }
  const create = async () => {
    if (!d) { alert('Importa un JSON para crear el primer informe; luego podrás duplicarlo.'); return }
    const copy = JSON.parse(JSON.stringify(d))
    const r = await api.create(copy, 'Copia'); await refresh(); setId(r.id); LS.set('id', r.id); loadD(r.data); setSaved(JSON.stringify(r.data))
  }
  const newPersonal = async () => {
    try { const r = await api.fromStarter('personal'); await refresh(); setId(r.id); LS.set('id', r.id); loadD(r.data); setSaved(JSON.stringify(r.data)) } catch (x: any) { alert(x.message) }
  }
  const newSeguimiento = async () => {   // informe en blanco que ya trae la guía de la reunión de seguimiento (estado, alertas, riesgos, requerimientos, compromisos)
    try {
      const [r, tpls] = await Promise.all([api.fromStarter('personal'), api.templates()])
      const t = tpls.find(x => x.id === 'b:seguimiento'); if (!t) throw new Error('No encontré la plantilla de seguimiento')
      const sec = strip(JSON.parse(JSON.stringify(t.section)))
      const sg = (sec.blocks || []).find((b: Json) => b.type === 'stat_grid')
      const home = { title: sec.label, columns: 0, text: sec.subtitle || '', tag: '', tag_tone: 'red', stats: ((sg?.items || []) as Json[]).slice(0, 3).map(i => ({ value: i.value, label: i.label, prefix: i.prefix || '', suffix: i.suffix || '', animate: true, color: 'auto', long: false })) }
      const data = { ...r.data, sections: [...r.data.sections, { ...sec, id: 'seguimiento', label: sec.label, home, hidden: false }] }
      const s = await api.save(r.id, data, 'Informe de seguimiento'); await refresh(); setId(r.id); LS.set('id', r.id); loadD(s.data); setSaved(JSON.stringify(s.data)); flash('Informe de seguimiento listo: cambia el nombre del grupo y llena cada casilla')
    } catch (x: any) { alert((x.issues?.length ? x.issues : [x.message]).join('\n')) }
  }
  const newTricolor = async () => {   // informe en blanco, de página normal (secciones, botones, casillas), con la identidad Tricolor y las piezas Tricolor en Elementos
    try {
      const r = await api.fromStarter('personal')
      const base = JSON.parse(JSON.stringify(r.data.sections[0] || {})); delete base.tabs
      const sec = { ...base, id: 'seccion-1', label: 'Mi primera sección', title: 'Mi primera sección', subtitle: '', blocks: [], hidden: false, home: { title: 'Mi primera sección', columns: 0, text: '', tag: '', tag_tone: 'red', stats: [] } }
      const meta = { ...r.data.meta, title: 'Informe Tricolor', subtitle: '', show_alerts: false, theme: { ...(r.data.meta.theme || {}), identidad: 'tricolor', cover: 'pixeles' } }
      const s = await api.save(r.id, { ...r.data, meta, sections: [sec] }, 'Informe Tricolor'); await refresh(); setId(r.id); LS.set('id', r.id); loadD(s.data); setSaved(JSON.stringify(s.data)); setRail('th')
      flash('Informe Tricolor en blanco: arrastra casillas desde el panel «Tricolor»')
    } catch (x: any) { alert((x.issues?.length ? x.issues : [x.message]).join('\n')) }
  }
  const [ren, setRen] = useState<{ id: number; text: string } | null>(null)   // renombrar con doble clic en la barra lateral
  const renAt = useRef(0)
  const startRen = (r: { id: number; title: string }) => { renAt.current = Date.now(); setRen({ id: r.id, text: r.title }) }
  const commitRename = async () => {
    if (!ren) return
    const r = ren; setRen(null)
    const row = rows.find(x => x.id === r.id); const name = r.text.trim()
    if (!row || name === row.title) return
    try {
      await api.rename(r.id, name)
      if (r.id === id && d) {   // el informe abierto lleva el nombre nuevo sin marcar cambios pendientes que no existían
        const put = (j: Json) => { const m = { ...j, meta: { ...j.meta } }; if (name) m.meta.name = name; else delete m.meta.name; return m }
        setD(put(d)); try { setSaved(JSON.stringify(put(JSON.parse(saved)))) } catch { /* sin base guardada */ }
      }
      refresh()
    } catch (x: any) { alert(x.message || 'No se pudo renombrar') }
  }
  const removeRow = async (r: { id: number; title: string }) => {   // eliminar desde la barra lateral cualquier informe de la lista
    if (!confirm('¿Eliminar «' + r.title + '» y todas sus versiones? Esto no se puede deshacer.')) return
    try { await api.remove(r.id) } catch (x: any) { alert(x.message || 'No se pudo eliminar'); return }
    LS.del('draft.' + r.id)
    if (r.id === id) { LS.del('id'); LS.del('prev'); setId(null); loadD(null) }
    refresh()
  }
  const remove = async () => { if (id !== null) { const r = rows.find(x => x.id === id); await removeRow(r || { id, title: 'este informe' }) } }


  return <div className="app">
    <aside className="side"><h1>Report Studio</h1>
      <button className="tema-btn" title={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} onClick={() => setOscuro(o => !o)}>{oscuro ? '☀' : '☾'}</button>
      <button className="pri" style={{ width: '100%', marginBottom: 8 }} title="Un informe en blanco con portada genérica, sin textos de ningún área" onClick={newPersonal}>＋ Nuevo informe</button>
      <button style={{ width: '100%', marginBottom: 8 }} title="Un informe en blanco que ya trae la guía de la reunión de seguimiento: estado general, alertas y riesgos, alertas nuevas, requerimientos y compromisos" onClick={newSeguimiento}>＋ Informe de seguimiento</button>
      <button style={{ width: '100%', marginBottom: 8 }} title="Un informe en blanco, como una página normal, con la cara Tricolor y las piezas Tricolor (cifras que cuentan, gráficos, semáforo, tablero, diseños…) para arrastrar" onClick={newTricolor}>＋ Informe Tricolor</button>
      <div className="side-mini">
        {d && <button className="lnk" title="Copia el informe que tienes abierto" onClick={create}>Duplicar</button>}
        <label className="lnk" title="Abre un paquete .rsz (con sus imágenes) o un JSON suelto">Importar…<input type="file" accept=".rsz,.zip,application/json,.json" style={{ display: 'none' }} onChange={async e => {
          const f = e.target.files?.[0]; if (!f) return
          try { const r = await api.importFile(f); await refresh(); open(r.id) } catch (x: any) { alert((x.issues || [x.message]).join('\n')) }
          e.target.value = ''
        }} /></label>
      </div>
      <div className="side-find">
        <input type="search" placeholder="Buscar…" title={'Buscar entre ' + rows.length + ' informes'} value={qL} onChange={e => setQL(e.target.value)} />
        <select value={ordL} title="Orden de la lista" onChange={e => { const v = e.target.value as 'reciente' | 'nombre'; setOrdL(v); LS.set('ordl', v) }}><option value="reciente">Recientes</option><option value="nombre">A–Z</option></select>
      </div>
      {rowsVis.map(r => <div key={r.id} className={'item' + (r.id === id ? ' on' : '')} onClick={e => { if (e.detail < 2 && ren?.id !== r.id) open(r.id) }} onDoubleClick={() => startRen(r)} title="Doble clic para cambiar el nombre"><button className="itedit" title="Cambiar el nombre" aria-label={'Renombrar ' + r.title} onClick={e => { e.stopPropagation(); startRen(r) }}>✎</button><button className="itdel" title="Eliminar este informe" aria-label={'Eliminar ' + r.title} onClick={e => { e.stopPropagation(); removeRow(r) }}>✕</button>{ren?.id === r.id ? <input className="itren" autoFocus value={ren.text} onClick={e => e.stopPropagation()} onChange={e => setRen({ id: r.id, text: e.target.value })} onFocus={e => e.target.select()} onBlur={() => { if (Date.now() - renAt.current > 400) commitRename() }} onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRen(null) }} /> : r.title}<small>v{r.version} · {new Date(r.updated).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}{repetido[r.title] > 1 ? ' · n.º ' + r.id : ''}</small></div>)}
      {!!rows.length && !rowsVis.length && <p className="mut">Ningún informe coincide con «{qL}».</p>}
      {!rows.length && <p className="mut">Aún no hay informes. Importa el JSON del seed para empezar.</p>}
    </aside>
    {ready && d && id !== null ? <div className="main2">
      <Ribbon d={d} setD={setD} undo={undo} redo={redo} nu={hn.u} nr={hn.r} sel={sel} rib={rib} setRib={setRib} dirty={dirty} blocked={issues.length > 0} msg={msg} id={id} save={save} remove={remove}
        admin={esAdmin} openDrawer={openDrawer} insert={insert} openTpl={openTpl} openCatalog={() => setRail('elementos')} op={op} kinds={kinds} />
      {issues.length > 0 && <div className="issues" style={{ margin: '6px 12px' }}><b>Avisos (para guardar hay que corregirlos):</b><ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{issues.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
      <div className="work">
        <nav className="rail">{([['th', 'present', 'Tricolor'], ['plantillas', 'layers', 'Plantillas'], ['elementos', 'plus', 'Elementos'], ['estructura', 'list', 'Estructura'], ['ia', 'spark', 'IA']] as [Rail, string, string][]).concat(sel ? [['casilla', 'sliders', 'Casilla']] : []).map(([k, i, l]) =>
          <button key={k} className={rail === k ? 'on' : ''} title={l} onClick={() => setRail(r => r === k ? null : k)}><Ic n={i} /><span>{l}</span></button>)}</nav>
        {rail && <div className="gal">
          <div className="galh"><b>{({ th: 'Casillas Tricolor', plantillas: 'Plantillas', elementos: 'Elementos', estructura: 'Estructura del informe', ia: 'Asistente de IA', casilla: 'Propiedades' } as Record<Rail, string>)[rail]}</b><button title="Cerrar el panel" onClick={() => setRail(null)}>✕</button></div>
          <div className="galb">
            {rail === 'th' && <PanelTricolor d={d} setD={setD} flash={flash} onPick={id => insert('el:' + id)} />}
            {rail === 'plantillas' && <Gallery d={d} setD={setD} si={(() => { const w = where(); return w ? w.si : 0 })()} addBlocks={(si, bl) => addLoaded(si, bl)} newSection={newSection} flash={flash} />}
            {rail === 'elementos' && <div className="els"><p className="mut">Arrastra una casilla a la página, o haz clic para agregarla debajo de la seleccionada o al final de la sección que ves.</p>
              <input className="els-q" type="search" placeholder="Buscar: cifra, alerta, tabla, dona…" value={qEl} onChange={e => setQEl(e.target.value)} />
              <ElementGallery d={d} w={138} q={qEl} onPick={id => insert('el:' + id)} onDelMia={quitarMia} />
              <h4 className="gh">Gráficos con vista previa</h4><ChartGallery d={d} drag w={138} q={qEl} onPick={k => insert('chart:' + k)} /><VaciasGallery q={qEl} onPick={t => insert(t)} /></div>}
            {rail === 'estructura' && <Outline d={d} setD={setD} sel={sel} go={goTo} goSection={goPreview} />}
            {rail === 'ia' && <AiChat d={d} sel={sel} w={250} apply={(p, bl) => { setD(setAt(d, p, bl)); flash('Cambio aplicado') }} addBlocks={bs => { const w0 = where(); const dd = dRef.current; if (!w0 || !dd) { flash('Abre una sección para agregar las casillas'); return } let nd = dd; bs.forEach((b, i) => { nd = listOps.insert(nd, w0.list, w0.index + i, b) }); setD(nd); flash(bs.length + ' casilla(s) agregadas') }} applyMany={es => { let nd = d; es.forEach(e => { nd = setAt(nd, e.path, e.value) }); setD(nd); flash(es.length + ' cambio(s) aplicados') }} addSections={ss => addSectionsAI(ss)} replaceAll={(rep, n) => { setD(rep); flash(n + ' acción(es) de la IA aplicadas') }} goAjustes={() => { if (esAdmin) openDrawer('ia'); else flash('Pídele al administrador que elija el motor de IA (Publicar → Motor de IA)') }} />}
            {rail === 'casilla' && <div id="rs-prop" className="prop" />}
          </div>
        </div>}
        <div className="prev">{[0, 1].map(i => <iframe key={i} ref={i ? fB : fA} title={front === i ? 'Vista previa' : 'Vista previa (cargando)'} srcDoc={slots[i]} style={{ visibility: front === i ? 'visible' : 'hidden', zIndex: front === i ? 2 : 1 }} sandbox="allow-scripts allow-same-origin allow-modals allow-popups" />)}</div>
        {drawer && <div className="drawer">
          <div className="dhead"><b style={{ flex: 1 }}>{({ casilla: 'Opciones de la casilla', general: 'General', textos: 'Textos fijos', secciones: 'Secciones', inicio: 'Tarjetas de Inicio', alertas: 'Alertas', json: 'JSON', ia: 'Motor de IA', versiones: 'Versiones' } as Record<string, string>)[drawer]}</b><button onClick={() => openDrawer(null)}>Cerrar ✕</button></div>
          {drawer === 'casilla' && (sel && getAt(d, sel) ? <div className="card"><p className="mut" style={{ marginTop: 0 }}>Doble clic sobre cualquier texto de la vista previa para editarlo ahí mismo.</p>
            <BlockForm block={getAt(d, sel)} set={v => setD(setAt(d, sel, v))} /></div> : <div className="card"><p className="mut">Haz clic en una casilla de la vista previa.</p></div>)}
          {drawer === 'general' && <General d={d} set={setD} frame={frame} />}
          {drawer === 'inicio' && <InicioCards d={d} set={setD} openDrawer={openDrawer} select={select} />}
          {drawer === 'secciones' && <Secciones d={d} set={setD} focus={goPreview} />}
          {drawer === 'textos' && <Textos d={d} set={setD} />}
          {drawer === 'alertas' && <Alertas d={d} set={setD} />}
          {drawer === 'json' && <JsonEditor d={d} set={setD} />}
          {drawer === 'ia' && esAdmin && <AiSettings />}
          {drawer === 'versiones' && <Versiones id={id} refreshKey={vk} onRestore={async () => { const r = await api.get(id); setD(r.data); setSaved(JSON.stringify(r.data)); setVk(k => k + 1); refresh() }} />}
        </div>}
      </div>
      {tpl && <Templates current={tpl.si >= 0 ? d.sections[tpl.si] : null} flash={flash} onClose={() => setTpl(null)}
        onAdd={blocks => { const si = tpl.si >= 0 ? tpl.si : 0; addLoaded(si, blocks) }} onNew={newSection} />}
      {picker && <div className="modal" onClick={() => setPicker(null)}><div className="modal-b" onClick={e => e.stopPropagation()}>
        <h2 style={{ marginTop: 0 }}>¿Qué quieres poner aquí?</h2>
        <div className="tiles">{([['text', '✍️', 'Texto (escribir un párrafo)'], ['link', '🔗', 'Enlace o botón (hipervínculo)'], ['agenda', '📅', 'Calendario (desde texto plano)'], ['popup', '🪟', 'Ventana emergente (abre un panel)'], ['chart', '📊', 'Gráfico'], ['media', '🎬', 'Video, audio o imagen'], ['stat_grid', '🔢', 'Cifras destacadas'], ['card_list', '📝', 'Texto con lista'], ['table', '▦', 'Tabla'], ['grid', '◫', 'Columnas (poner cosas lado a lado)'], ['__doc', '📥', 'Desde un documento o texto']] as const).map(([k, i, l]) =>
          <button key={k} className="tile" onClick={() => k === '__doc' ? (setLoader(Number(picker.list.split('.')[1]) || 0), setPicker(null)) : insertBlock(k)}><span style={{ fontSize: 30 }}>{i}</span>{l}</button>)}</div>
        <p className="mut" style={{ marginBottom: 4 }}>Otros tipos</p>
        <select defaultValue="" onChange={e => e.target.value && insertBlock(e.target.value)}><option value="">Elegir…</option>{blockTypes().map(x => <option key={x.type} value={x.type}>{BLOCK[x.type] || x.type}</option>)}</select>
        <div style={{ textAlign: 'right', marginTop: 12 }}><button onClick={() => setPicker(null)}>Cancelar</button></div></div></div>}
      {loader !== null && <Loader sections={d.sections} defSection={loader} onAdd={addLoaded} onOpenReport={openLoaded} onClose={() => setLoader(null)} />}
      {toast && <div className="toast">{toast}</div>}
    </div> : <div className="empty">Elige un informe de la izquierda o importa uno.</div>}
  </div>
}
