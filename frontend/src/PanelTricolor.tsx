import { useState } from 'react'
import { type Json } from './api'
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
