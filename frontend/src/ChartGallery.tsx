import type { Json } from './api'
import Thumb from './Thumb'
import demos from './chartDemos.json'

export const NOMBRE_TIPO: Record<string, string> = {
  bar: 'Barras', hbar: 'Barras horizontales', stacked: 'Barras apiladas', stacked100: 'Apiladas al 100 %', line: 'Líneas', area: 'Área', stacked_area: 'Área apilada', combo: 'Combinado',
  lollipop: 'Piruleta', pie: 'Torta', donut: 'Dona', radialbar: 'Anillos', gauge: 'Medidor', bullet: 'Frente a la meta', radar: 'Radar', scatter: 'Dispersión', bubble: 'Burbujas',
  waterfall: 'Cascada', funnel: 'Embudo', candles: 'Velas', heatmap: 'Mapa de calor', treemap: 'Mosaico', timeline: 'Línea de tiempo', gantt: 'Cronograma', hstacked: 'Apiladas horizontales',
  step: 'Escalón', pareto: 'Pareto', histogram: 'Histograma', pyramid: 'Pirámide', rose: 'Rosa', waffle: 'Waffle', pictogram: 'Pictograma', slope: 'Pendiente', dumbbell: 'Mancuernas',
  bump: 'Ranking', hemicycle: 'Hemiciclo', kpi: 'Indicadores', calendar: 'Calendario', sankey: 'Flujos',
}
export const DEMOS = demos as Record<string, Json>
export const demoDe = (kind: string): Json => JSON.parse(JSON.stringify(DEMOS[kind] || { kind, title: NOMBRE_TIPO[kind] || kind, labels: ['A', 'B', 'C'], series: [{ name: 'Serie 1', values: [10, 20, 15] }] }))

/** Los tipos de gráfico con vista previa real. `drag` los hace arrastrables a la página. */
export default function ChartGallery({ d, onPick, actual, w = 138, drag, q = '' }: { d: Json; onPick: (kind: string) => void; actual?: string; w?: number; drag?: boolean; q?: string }) {
  return <div className="gl cg">{Object.keys(NOMBRE_TIPO).filter(k => !q.trim() || (NOMBRE_TIPO[k] + ' gráfico').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(q.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase())).map(k => {
    const t = <Thumb id={'c:' + k} w={w} ratio={0.62} section="prev" focus title={NOMBRE_TIPO[k]} on={actual === k} onClick={() => onPick(k)}
      build={() => ({ ...d, sections: [{ id: 'prev', label: 'Gráfico', title: 'Gráfico', hidden: false, blocks: [{ ...demoDe(k), title: '', caption: '' }] }] })} />
    return <div key={k} className="gc" {...(drag ? { draggable: true, onDragStart: (e: React.DragEvent) => { e.dataTransfer.setData('application/x-rs-el', 'chart:' + k); e.dataTransfer.effectAllowed = 'copy' } } : {})}>{t}<b>{NOMBRE_TIPO[k]}</b></div>
  })}</div>
}
