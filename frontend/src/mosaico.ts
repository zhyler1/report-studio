import type { Json } from './api'
import { DISENOS_TH } from './piezasTH'

/** Zona de un Diseño → casillas normales (para poder seguir agregando cualquier casilla en esa zona). */
const zonaACasillas = (z: Json): Json[] => {
  const num = (v: any) => (v === undefined || v === null ? '' : String(v))
  if (z.tipo === 'cifra' && (z.valor || z.titulo || z.texto)) return [{ type: 'stat_grid', items: [{ value: num(z.valor), suffix: (z.sufijo || '').trim(), label: z.titulo || z.texto || 'Indicador' }] }]
  const partes: string[] = []
  if (z.titulo) partes.push('**' + z.titulo + '**')
  if (z.texto) partes.push(z.texto)
  if (z.items?.length) partes.push(z.items.map((x: string, i: number) => (z.tipo === 'pasos' ? `${i + 1}. ` : '- ') + x).join('\n'))
  if (z.puntos?.length) partes.push(z.puntos.map((p: Json) => `- ${p.label}: ${p.valor}`).join('\n'))
  return partes.length ? [{ type: 'text', text: partes.join('\n\n') }] : []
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
  return cab.length ? { type: 'group', blocks: [...cab, out], ...(b.id ? { id: b.id } : {}) } : out
}
