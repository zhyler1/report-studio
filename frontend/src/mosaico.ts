import type { Json } from './api'
import { DISENOS_TH } from './piezasTH'

const KIND: Record<string, string> = { barras: 'bar', horizontal: 'hbar', apilada: 'stacked', dona: 'donut', waffle: 'waffle', embudo: 'funnel', linea: 'line', cascada: 'waterfall', radar: 'radar', bullet: 'bullet', medidor: 'gauge' }
/** Barras o gráfico de una zona → casilla de gráfico real (no se pierde el gráfico al pasar a mosaico). */
const zonaGrafico = (z: Json): Json => ({ type: 'chart', ...(z.titulo ? { title: z.titulo } : {}), kind: z.tipo === 'barras' ? 'hbar' : (KIND[z.grafico] || 'donut'), labels: z.puntos.map((p: Json) => p.label || ' '), series: [{ name: z.titulo || 'Valores', values: z.puntos.map((p: Json) => Number(p.valor) || 0) }], ...(z.unidad ? { unit: z.unidad } : {}), show_values: true })
const zonaCifra = (z: Json): Json => ({ type: 'stat_grid', items: [{ value: String(z.valor ?? ''), suffix: (z.sufijo || '').trim(), label: z.titulo || z.texto || 'Indicador' }] })

/** Zona de un Diseño → casillas normales (para poder seguir agregando cualquier casilla en esa zona). */
const zonaACasillas = (z: Json): Json[] => {
  if (z.tipo === 'cifra' && (z.valor || z.titulo || z.texto)) return [zonaCifra(z), ...(z.extras || []).flatMap(zonaACasillas)]
  const graf = (z.tipo === 'barras' || z.tipo === 'grafico') && z.puntos?.length
  const partes: string[] = []
  if (z.titulo && !graf) partes.push('**' + z.titulo + '**')
  if (z.texto) partes.push(z.texto)
  if (z.items?.length) partes.push(z.items.map((x: string, i: number) => (z.tipo === 'pasos' ? `${i + 1}. ` : '- ') + x).join('\n'))
  if (z.puntos?.length && !graf) partes.push(z.puntos.map((p: Json) => `- ${p.label}: ${p.valor}`).join('\n'))
  if (z.luces?.length) partes.push(z.luces.map((l: Json) => `- **${l.titulo || 'Riesgo'}** (${l.nivel}): ${l.situacion || ''}${l.apoyo ? ' · Apoyo: ' + l.apoyo : ''}`).join('\n'))
  const out: Json[] = partes.length ? [{ type: 'text', text: partes.join('\n\n') }] : []
  if (graf) out.unshift(zonaGrafico(z))
  if (z.tipo === 'imagen' && z.imagen) out.unshift({ type: 'media', media: { kind: 'image', src: z.imagen, alt: z.titulo || '' } })
  if (z.tipo === 'video' && z.video) out.unshift({ type: 'media', media: { kind: 'video', src: z.video, alt: z.titulo || '' } })
  for (const x of z.extras || []) out.push(...zonaACasillas(x))   // lo apilado en la zona también pasa como casillas
  return out
}

/** Pasa una pieza «Diseño» (una sola diapositiva) a un mosaico con la misma disposición y fondos; lo escrito queda como casillas de texto o cifras. */
export function disenoAMosaico(b: Json): Json | null {
  const sl = b?.slides?.[0]
  if (b?.type !== 'slides' || !b.solo || sl?.type !== 'diseno') return null
  const d = DISENOS_TH.find(x => x.k === sl.disposicion); if (!d) return null
  const zs: Json[] = sl.zonas || []
  const cols: Json[][] = Array.from({ length: d.z }, (_, i) => (zs[i] ? zonaACasillas(zs[i]) : []))
  const cab: Json[] = []
  if (sl.title) cab.push({ type: 'heading', title: String(sl.title).replace(/\*/g, '') })
  const out: Json = { type: 'grid', disposicion: d.k, columns: cols, fondos: Array.from({ length: d.z }, (_, i) => zs[i]?.fondo || 'tarjeta') }
  for (const k of ['id', 'span', 'hidden']) if (b[k] !== undefined) out[k] = b[k]
  if (cab.length && out.id) out.id = out.id + '-mosaico'   // el contenedor se queda con el id original: dos casillas no pueden compartirlo
  return cab.length ? { type: 'group', blocks: [...cab, out], ...(b.id ? { id: b.id } : {}) } : out
}
