import { useEffect, useMemo, useState } from 'react'
import { api, type Json, type Tpl } from './api'
import Thumb, { recorta } from './Thumb'
import { TEMAS, TEMAS_PROPIOS, TEMAS_PLANTILLAS, TEMAS_PERSONALES, TEMA_BASE, sinEstilosPropios } from './Ribbon'
import { cloneBlocks, strip } from './Templates'
import { ESTILOS20 } from './estilos20'

const grupos: [string, { n: string; d: string; th: Json }[]][] = [['Temas', TEMAS], ['Para proyectar', TEMAS_PROPIOS], ['Plantillas de presentación · sin fotos', TEMAS_PLANTILLAS], ['Estilos personales', TEMAS_PERSONALES], ['Modernos 2026 · 20 estilos nuevos', ESTILOS20]]

/** Galería de plantillas con vista previa real, hecha con el informe abierto. */
export default function Gallery({ d, setD, si, addBlocks, newSection, flash }: {
  d: Json; setD: (d: Json) => void; si: number
  addBlocks: (si: number, blocks: Json[]) => void; newSection: (sec: Json, name: string) => void; flash: (m: string) => void
}) {
  const [tpls, setTpls] = useState<Tpl[]>([]); const [q, setQ] = useState('')
  useEffect(() => { api.templates().then(setTpls).catch(() => { }) }, [])
  const th = d.meta.theme || {}
  // sección que sirve de muestra para los temas: la que estás viendo (o la primera con casillas)
  const muestra = useMemo(() => {
    const ok = (s: Json) => (s?.blocks?.length || s?.tabs?.[0]?.blocks?.length)
    const s = ok(d.sections[si]) ? d.sections[si] : d.sections.find(ok)
    return s ? recorta(s) : null
  }, [d.sections, si])
  const aplicar = (t: Json) => { const nd: Json = { ...d, meta: { ...d.meta, theme: { ...th, identidad: '', ...t } } }; setD({ ...nd, sections: sinEstilosPropios(nd.sections) }); flash('Tema aplicado · Ctrl+Z para deshacer') }
  const igual = (t: Json) => Object.keys(TEMA_BASE).filter(k => ['look', 'palette', 'font', 'cover', 'default', 'layout'].includes(k)).every(k => (t[k] ?? (TEMA_BASE as Json)[k]) === (th[k] ?? (TEMA_BASE as Json)[k])) && (!t.primary || (t.primary === (th.primary || '') && (t.accent || '') === (th.accent || '')))
  const ver = (t: Json): Json => ({ ...d, meta: { ...d.meta, theme: { ...th, identidad: '', ...t } }, sections: muestra ? [muestra] : [] })
  const f = q.trim().toLowerCase()
  const lista = tpls.filter(t => t.cat !== 'Presentación TH').filter(t => !f || (t.name + ' ' + (t.desc || '') + ' ' + (t.cat || '')).toLowerCase().includes(f))
  const cats = Array.from(new Set(lista.map(t => t.cat || 'Mis plantillas')))
  const ses = (t: Tpl): Json => ({ ...d, sections: [{ ...JSON.parse(JSON.stringify(t.section)), id: 'prev', hidden: false }] })
  return <div className="gx">
    <input className="gq" placeholder="Buscar plantillas…" value={q} onChange={e => setQ(e.target.value)} />
    {muestra && grupos.map(([g, arr]) => { const r = arr.filter(t => !f || (t.n + ' ' + t.d).toLowerCase().includes(f)); return r.length ? <div key={g} className="gg">
      <h4>{g}</h4><div className="gl">{r.map(t => <div key={t.n} className="gc">
        <Thumb id={'t:' + t.n + ':' + (muestra.id || '')} build={() => ver(t.th)} section={muestra.id} title={t.d} on={igual(t.th)} onClick={() => aplicar(t.th)} />
        <b>{t.n}</b></div>)}</div></div> : null })}
    {cats.map(c => <div key={c} className="gg"><h4>Casillas listas · {c}</h4><div className="gl one">{lista.filter(t => (t.cat || 'Mis plantillas') === c).map(t => <div key={t.id} className="gc">
      <Thumb id={'s:' + t.id} skip w={284} ratio={t.cat === 'Modernas 2026' ? 1 : 0.5} build={() => ses(t)} section="prev" title={t.desc || t.name} onClick={() => { addBlocks(si, cloneBlocks(t.section)); flash('«' + t.name + '» agregada') }} />
      <b>{t.name}</b><small>{t.desc || `${cloneBlocks(t.section).length} casillas`}</small>
      <span className="gact"><button onClick={() => { addBlocks(si, cloneBlocks(t.section)); flash('«' + t.name + '» agregada') }}>Agregar aquí</button><button onClick={() => newSection(strip(JSON.parse(JSON.stringify(t.section))), t.name)}>Sección nueva</button></span></div>)}</div></div>)}
  </div>
}
