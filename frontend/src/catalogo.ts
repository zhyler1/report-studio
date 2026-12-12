import { STARTERS } from './starters'
import type { Json } from './api'

/** Catálogo de casillas para arrastrar: cada una trae datos de ejemplo (se ven en la miniatura y quedan al insertarla). */
export type Elem = { id: string; cat: string; name: string; block: Json }

const S = (t: string): Json => ({ type: t, ...STARTERS[t] })

export const CATEGORIAS = ['Cifras importantes', 'Destacados y títulos', 'Listas y pasos', 'Datos', 'Multimedia e interacción', 'Diseño'] as const

export const CATALOGO: Elem[] = [
  // ── Cifras importantes
  { id: 'stat3', cat: 'Cifras importantes', name: 'Tres cifras', block: { type: 'stat_grid', items: [{ label: 'Funcionarios', value: 320 }, { label: 'Actividades ejecutadas', value: 48 }, { label: 'Cumplimiento', value: 92, suffix: '%' }] } },
  { id: 'stat1', cat: 'Cifras importantes', name: 'Una cifra clave', block: { type: 'stat_grid', items: [{ label: 'Descripción de la cifra clave', value: 100, suffix: '%', color: 'green' }], min_width: 320 } },
  { id: 'ring', cat: 'Cifras importantes', name: 'Anillo de %', block: { type: 'ring_card', value: 78, text: 'Avance del **plan anual**', viz: 'ring' } },
  { id: 'gauge', cat: 'Cifras importantes', name: 'Medidor', block: { type: 'ring_card', value: 64, text: 'Cumplimiento de la meta', viz: 'gauge' } },
  { id: 'kpi', cat: 'Cifras importantes', name: 'Indicador (KPI)', block: { type: 'ring_card', value: 85, text: 'Satisfacción de los usuarios', viz: 'kpi' } },
  { id: 'bullet', cat: 'Cifras importantes', name: 'Frente a la meta', block: { type: 'ring_card', value: 55, text: 'Ejecución frente a lo programado', viz: 'bullet' } },
  { id: 'status', cat: 'Cifras importantes', name: 'Estados con cifra', block: { type: 'status_list', items: [{ value: 12, text: 'Ejecutadas', color: 'green' }, { value: 5, text: 'En proceso', color: 'orange' }, { value: 2, text: 'Con alerta', color: 'red' }] } },
  // ── Destacados y títulos
  { id: 'logro', cat: 'Destacados y títulos', name: 'Logro destacado', block: { type: 'callout', heading: 'Logro destacado:', text: 'Escribe aquí el resultado más importante del periodo.' } },
  { id: 'alerta', cat: 'Destacados y títulos', name: 'Atención', block: { type: 'callout', heading: 'Atención:', text: 'Escribe aquí lo que la jefatura debe tener presente.' } },
  { id: 'titulo', cat: 'Destacados y títulos', name: 'Título', block: S('heading') },
  { id: 'banner', cat: 'Destacados y títulos', name: 'Banner', block: S('banner') },
  { id: 'texto', cat: 'Destacados y títulos', name: 'Texto libre', block: S('text') },
  // ── Listas y pasos
  { id: 'lista', cat: 'Listas y pasos', name: 'Tarjeta con lista', block: S('card_list') },
  { id: 'checks', cat: 'Listas y pasos', name: 'Lista con checks', block: { type: 'card_list', title: 'Logros', style: 'checks', items: ['Primer logro', 'Segundo logro', 'Tercer logro'] } },
  { id: 'warn', cat: 'Listas y pasos', name: 'Lista de alertas', block: { type: 'card_list', title: 'Alertas', style: 'warn', items: ['Primera alerta', 'Segunda alerta'] } },
  { id: 'notas', cat: 'Listas y pasos', name: 'Observaciones', block: { type: 'note_list', header: 'OBSERVACIONES', items: ['Primera observación', 'Segunda observación'] } },
  { id: 'acciones', cat: 'Listas y pasos', name: 'Acciones con evidencia', block: { type: 'row_list', header: 'ACCIONES DE GESTIÓN', columns: ['Acción', 'Evidencia'], items: [{ n: 1, title: 'Primera acción', text: 'Qué se hizo', evidence: 'Dónde verificarlo', bar_pct: 80, bar_color: 'green' }, { n: 2, title: 'Segunda acción', text: 'Qué se hizo', evidence: 'Dónde verificarlo', bar_pct: 40, bar_color: 'orange' }] } },
  { id: 'numeradas', cat: 'Listas y pasos', name: 'Tarjetas numeradas', block: { type: 'numbered_cards', items: [{ n: '01', text: 'Primer punto importante' }, { n: '02', text: 'Segundo punto importante' }, { n: '03', text: 'Tercer punto importante' }] } },
  { id: 'pasos', cat: 'Listas y pasos', name: 'Pasos con fecha', block: { type: 'step_cards', header: 'RUTA', items: [{ n: '1', tag: 'Hecho', date: '15 dic', title: 'Primer paso', text: 'Descripción del paso' }, { n: '2', tag: 'Próximo', date: '20 dic', title: 'Segundo paso', text: 'Descripción del paso' }] } },
  { id: 'compromisos', cat: 'Listas y pasos', name: 'Tarjetas con botón', block: { type: 'link_cards', items: [{ n: '1', title: 'Título', text: 'Descripción breve', button: { label: 'Abrir' } }] } },
  // ── Datos
  { id: 'tabla', cat: 'Datos', name: 'Tabla', block: S('table') },
  // ── Multimedia e interacción
  { id: 'media', cat: 'Multimedia e interacción', name: 'Video / imagen', block: S('media') },
  { id: 'popup', cat: 'Multimedia e interacción', name: 'Ventana emergente', block: S('popup') },
  { id: 'agenda', cat: 'Multimedia e interacción', name: 'Calendario', block: S('agenda') },
  { id: 'enlace', cat: 'Multimedia e interacción', name: 'Enlace / botón', block: S('link') },
  // ── Diseño
  { id: 'cols', cat: 'Diseño', name: 'Dos columnas', block: { type: 'grid', columns: [[{ type: 'text', text: 'Columna 1' }], [{ type: 'text', text: 'Columna 2' }]] } },
]
export const elemDe = (id: string): Elem | undefined => CATALOGO.find(e => e.id === id)
