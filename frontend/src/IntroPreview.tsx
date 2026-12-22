import { useEffect, useState } from 'react'
import { api, type Json } from './api'
import { setAt } from './editLayer'
import IconPicker from './IconPicker'

const ANIMS: [string, string][] = [['', 'La propia de la sección'], ['red', 'Red de puntos'], ['neuronal', 'Red neuronal'], ['malla', 'Malla'], ['ondas', 'Ondas'], ['pulsos', 'Pulsos'], ['lineas', 'Líneas'], ['hexagonos', 'Hexágonos'], ['ninguna', 'Ninguna']]
const FOTOS: [string, string][] = [['', 'Automática'], ['@palacio:fachada', 'Casa de Nariño · Fachada'], ['@palacio:costado', 'Costado'], ['@palacio:fronton', 'Frontón'], ['@palacio:columnas', 'Columnas'], ['@palacio:escalinata', 'Escalinata'], ['ninguna', 'Sin foto']]

/** Ver y editar la intro de una sección: a la izquierda el informe como lo verá el lector; a la derecha, lo que se puede cambiar. Cada cambio se repite solo. */
export default function IntroPreview({ d, setD, si, onClose }: { d: Json; setD: (d: Json) => void; si: number; onClose: () => void }) {
  const [idx, setIdx] = useState(si)
  const secs: Json[] = d.sections || []
  const conIntro = secs.map((s, i) => [s, i] as [Json, number]).filter(([s]) => s.id !== 'inicio' && s.id !== 'alertas')
  const sec = secs[idx] || conIntro[0]?.[0]; const k = secs.indexOf(sec)
  const th = d.meta.theme
  const [html, setHtml] = useState(''); const [n, setN] = useState(0); const [err, setErr] = useState('')
  const firma = JSON.stringify([th.intros_seccion, sec?.intro_corta, sec?.intro_foto, sec?.intro_estilo, sec?.intro_figura, th.identidad, sec?.fondo_anim, sec?.id, sec?.title, sec?.label, th.palette, th.primary])
  useEffect(() => {
    if (!sec) return
    let vivo = true; setErr('')
    const t = setTimeout(() => {
      const dd = { ...d, meta: { ...d.meta, theme: { ...th, intros_seccion: true } }, sections: secs.map((s, i) => i === k ? { ...s, intro_corta: undefined } : s) }   // la vista siempre muestra la intro para poder editarla
      api.render(dd).then(h => {
        if (!vivo) return
        const js = `<script>try{sessionStorage.setItem('rs-sint','1')}catch(e){}addEventListener('load',function(){setTimeout(function(){var g=document.getElementById('iGo');if(g)g.click();setTimeout(function(){var t=document.querySelector('.tab[data-t="${String(sec.id).replace(/"/g, '')}"]');if(t)t.click()},2300)},400)})</script>`
        setHtml(h.replace('</body>', js + '</body>'))
      }).catch(e => vivo && setErr(e?.message || 'No pude armar la vista'))
    }, 450)
    return () => { vivo = false; clearTimeout(t) }
  }, [n, firma])   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [onClose])
  const put = (campo: string, v: unknown) => setD(setAt(d, `sections.${k}.${campo}`, v === '' ? undefined : v))
  const sube = async (f?: File) => { if (!f) return; try { const r = await api.upload(f); put('intro_foto', r.url) } catch (x: any) { alert('No se pudo subir: ' + x.message) } }
  if (!sec) return null
  const fotoLibre = sec.intro_foto && !FOTOS.some(([v]) => v === sec.intro_foto)
  return <div className="ip-back" onClick={onClose}>
    <div className="ip-box" onClick={e => e.stopPropagation()}>
      <div className="ip-head"><b>Intros de sección</b><span className="mut">Se ve como lo verá el lector. Cambia algo a la derecha y la intro se repite sola.</span>
        <button onClick={() => { setHtml(''); setN(n + 1) }}>↻ Repetir</button><button className="pri" onClick={onClose}>Listo</button></div>
      <div className="ip-body">
        {err ? <div className="ip-msg">{err}</div> : html ? <iframe key={html.length + ':' + n} title="Intro de la sección" srcDoc={html} sandbox="allow-scripts allow-same-origin allow-modals allow-popups" /> : <div className="ip-msg">Preparando…</div>}
        <div className="ip-side">
          <label>Sección<select value={k} onChange={e => setIdx(+e.target.value)}>{conIntro.map(([s, i]) => <option key={s.id} value={i}>{s.label}</option>)}</select></label>
          <label className="ip-chk"><input type="checkbox" checked={th.intros_seccion !== false} onChange={e => setD(setAt(d, 'meta.theme.intros_seccion', e.target.checked))} /> Mostrar intros en todo el informe</label>
          <label className="ip-chk"><input type="checkbox" checked={sec.intro_corta !== false} onChange={e => put('intro_corta', e.target.checked ? '' : false)} /> Intro en «{sec.label}»</label>
          <label>Estilo de la intro<select value={sec.intro_estilo || ''} onChange={e => put('intro_estilo', e.target.value)}><option value="">Automático (puntos con Tricolor, foto en las demás)</option><option value="puntos">Red de puntos tricolor</option><option value="foto">Foto</option></select></label>
          <label>Figura que arman los puntos<IconPicker value={sec.intro_figura || ''} set={v => put('intro_figura', v)} /></label>
          <label>Foto de la intro<select value={fotoLibre ? '__otra' : (sec.intro_foto || '')} onChange={e => put('intro_foto', e.target.value === '__otra' ? sec.intro_foto : e.target.value)}>{FOTOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}{fotoLibre && <option value="__otra">Otra (enlace o foto subida)</option>}</select></label>
          <label>O pega un enlace<input type="text" placeholder="https://…" value={fotoLibre ? sec.intro_foto : ''} onChange={e => put('intro_foto', e.target.value.trim())} /></label>
          <label className="btn" style={{ textAlign: 'center', cursor: 'pointer' }}>📷 Subir foto del computador<input type="file" accept="image/*" hidden onChange={e => { sube(e.target.files?.[0]); e.target.value = '' }} /></label>
          <label>Animación de fondo<select value={sec.fondo_anim || ''} onChange={e => put('fondo_anim', e.target.value)}>{ANIMS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>Título de la sección<input type="text" value={sec.title || ''} onChange={e => put('title', e.target.value)} /></label>
          <label>Nombre en el menú<input type="text" value={sec.label || ''} onChange={e => put('label', e.target.value)} /></label>
          <p className="mut">Los cambios quedan en el informe; guarda como siempre.</p>
        </div>
      </div>
    </div>
  </div>
}
