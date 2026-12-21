import { STARTERS } from './starters'
import type { Json } from './api'

/** Catálogo de casillas para arrastrar: cada una trae datos de ejemplo (se ven en la miniatura y quedan al insertarla). */
export type Elem = { id: string; cat: string; name: string; block: Json }

const S = (t: string): Json => ({ type: t, ...STARTERS[t] })

export const CATEGORIAS = ['Cifras importantes', 'Destacados y títulos', 'Listas y pasos', 'Datos', 'Multimedia e interacción', 'Diseño', 'Gestión y Bienestar'] as const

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
  { id: 'slides', cat: 'Destacados y títulos', name: 'Diapositivas (presentación 16:9)', block: S('slides') },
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
  // ── Gestión y Bienestar (casillas de dominio)
  { id: 'plantas', cat: 'Gestión y Bienestar', name: 'Plantas (provistos y vacantes)', block: { type: 'plants', plants: [{ label: 'Planta global', provistos: 80, vacantes: 20 }, { label: 'Planta temporal', provistos: 30, vacantes: 10 }], procesos: 6, procesos_label: 'Procesos en trámite', posesiones: 4, posesiones_label: 'Posesiones del periodo', logro: 'Escribe aquí el **logro** del periodo.', viz: 'bars' } },
  { id: 'planta1', cat: 'Gestión y Bienestar', name: 'Una planta', block: { type: 'plant_card', label: 'Planta global', provistos: 80, vacantes: 20, viz: 'bars' } },
  { id: 'flujo', cat: 'Gestión y Bienestar', name: 'Flujo de trabajo', block: { type: 'workflow', heading: 'Flujo de trabajo', modal_title: 'Flujo de trabajo', subtitle: 'Pasos del proceso', teaser: 'Haz clic para ver los pasos', button_label: 'Ver el flujo ↗', steps: [{ n: 1, title: 'Primer paso', owner: 'Responsable', status: 'ejecutado' }, { n: 2, title: 'Segundo paso', owner: 'Responsable', status: 'proceso' }, { n: 3, title: 'Tercer paso', owner: 'Responsable', status: 'espera' }] } },
  { id: 'convenio', cat: 'Gestión y Bienestar', name: 'Convenio / acuerdo', block: { type: 'agreement', heading: 'Acuerdo sindical', cutoff: 'Corte: 30 de noviembre', avg: 72, summary: 'Resumen del avance del **acuerdo**.', milestone_date: '15 dic', milestone: ['Hito próximo'], progress: ['Avance realizado'], watch: ['Punto de atención'] } },
  { id: 'actividades', cat: 'Gestión y Bienestar', name: 'Actividades y medidas', block: { type: 'activities', items: [{ measure: 'EFR', name: 'Actividad uno', frequency: 'Mensual', pct: 60, date: '2026-12-10', value: '$ 12.000.000' }, { measure: 'Acuerdo sindical', name: 'Actividad dos', frequency: 'Anual', pct: 30, date: '2026-12-18', value: '$ 8.000.000' }], budget: '$ 40.000.000', total: '', total_label: 'Proyección PAA', efr_measure: 'EFR' } },
  { id: 'presupuesto', cat: 'Gestión y Bienestar', name: 'Presupuesto (de las actividades)', block: { type: 'budget', source: '', viz: 'donut' } },
  { id: 'calact', cat: 'Gestión y Bienestar', name: 'Calendario de actividades', block: { type: 'calendar', source: '' } },
  { id: 'propuestas', cat: 'Gestión y Bienestar', name: 'Propuestas / cotizaciones', block: { type: 'proposals', show: ['ancheta'], ancheta_title: 'PROPUESTAS · Anchetas', ancheta: [['10', '$ 50.000', '$ 500.000'], ['5', '$ 90.000', '$ 450.000']] } },
  { id: 'html', cat: 'Gestión y Bienestar', name: 'HTML a medida', block: { type: 'html', html: '<p>Escribe aquí tu HTML.</p>' } },
]
export const MIAS: Elem[] = []   // «Mis casillas»: casillas que el usuario guardó (viven en la base, como las plantillas)
export const setMias = (l: Elem[]) => { MIAS.splice(0, MIAS.length, ...l) }
export const elemDe = (id: string): Elem | undefined => CATALOGO.find(e => e.id === id) || MIAS.find(e => e.id === id)
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
