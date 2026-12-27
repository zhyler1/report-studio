import { STARTERS } from './starters'
import type { Json } from './api'
import { DISENOS_TH, PIEZAS, zonaEj, conVista } from './piezasTH'

/** Catálogo de casillas para arrastrar: cada una trae datos de ejemplo (se ven en la miniatura y quedan al insertarla). */
export type Elem = { id: string; cat: string; name: string; block: Json }

const S = (t: string): Json => ({ type: t, ...STARTERS[t] })

export const CATEGORIAS = ['Tricolor · Estructura', 'Íconos sueltos', 'Tricolor · Cifras y gráficos', 'Tricolor · Seguimiento y riesgos', 'Tricolor · Compromisos y datos', 'Tricolor · Mosaicos (cualquier casilla)', 'Tricolor · Diseños', 'Tricolor · Diseños vacíos', 'Interactivos', 'Lienzo', 'Infografías', 'Cifras importantes', 'Destacados y títulos', 'Listas y pasos', 'Datos', 'Multimedia e interacción', 'Diseño', 'Gestión y Bienestar'] as const

/** Piezas del tema Tricolor como casillas de página: una diapositiva suelta (sin flechas), con datos de ejemplo. */
const pz = (slide: Json): Json => ({ type: 'slides', tema: 'tricolor', estilo: 'papel', solo: true, slides: [conVista(slide)] })
const TRICOLOR: Elem[] = [
  ...PIEZAS.flatMap(([g, ps]) => ps.map((p, i) => ({ id: 'tri-' + g.slice(0, 3).toLowerCase() + '-' + p.type + (p.type === 'grafico' ? '-' + (p.s.tipo as string) : '') + i, cat: 'Tricolor · ' + g, name: p.n, block: pz({ ...JSON.parse(JSON.stringify(p.s)), type: p.type, nombre: p.n.replace(/^Gráfico · /, 'Gráfico ') }) }))),
  ...DISENOS_TH.map(x => ({ id: 'tri-mos-' + x.k, cat: 'Tricolor · Mosaicos (cualquier casilla)', name: x.n, block: { type: 'grid', disposicion: x.k, columns: Array.from({ length: x.z }, () => []), fondos: Array.from({ length: x.z }, (_, i) => (i === 0 ? 'azul' : i === 2 ? 'amarillo' : 'tarjeta')) } as Json })),
  ...DISENOS_TH.map(x => ({ id: 'tri-vac-' + x.k, cat: 'Tricolor · Diseños vacíos', name: x.n + ' (vacío)', block: pz({ type: 'diseno', title: '', disposicion: x.k, nombre: 'Diseño · ' + x.n, zonas: Array.from({ length: x.z }, (_, i) => ({ tipo: 'texto', fondo: i === 0 ? 'azul' : i === 2 ? 'amarillo' : 'tarjeta', titulo: '', texto: '' })) }) })),
  ...DISENOS_TH.map(x => ({ id: 'tri-dis-' + x.k, cat: 'Tricolor · Diseños', name: x.n, block: pz({ type: 'diseno', title: 'Título del *diseño*', disposicion: x.k, nombre: 'Diseño · ' + x.n, zonas: Array.from({ length: x.z }, (_, i) => zonaEj(i)) }) })),
]

export const CATALOGO: Elem[] = [
  ...TRICOLOR,
  // ── Interactivos (se tocan o se abren; se ven con cualquier identidad y mejor con Tricolor)
  { id: 'mn-canales', cat: 'Interactivos', name: 'Mapa de nodos (centro y canales)', block: { type: 'mapa_nodos', centro: 'Información institucional', leyenda_azul: 'Existe', leyenda_amarillo: 'Se refuerza', leyenda_rojo: 'Nuevo', items: [
    { nombre: 'Correo institucional', icono: 'envelope', color: 'blue', etiqueta: 'Existe', texto: 'Comunicaciones formales y mensajes con trazabilidad.' },
    { nombre: 'Intranet', icono: 'browser', color: 'yellow', etiqueta: 'Se refuerza', texto: 'Principal espacio de consulta.' },
    { nombre: 'Bitácora', icono: 'newspaper', color: 'yellow', etiqueta: 'Se refuerza', texto: 'Periódico digital con historias y entrevistas.' },
    { nombre: 'Microsoft Teams', icono: 'video-camera', color: 'blue', etiqueta: 'Existe', texto: 'Reuniones y transmisiones en vivo.' },
    { nombre: 'WhatsApp', icono: 'chat-circle-text', color: 'red', etiqueta: 'Nuevo', texto: 'Alertas y mensajes breves.', punteada: true },
    { nombre: 'Pantallas', icono: 'monitor-play', color: 'red', etiqueta: 'Nuevo', texto: 'Contenido visual en puntos de circulación.', punteada: true }] } },
  { id: 'ac-lineas', cat: 'Interactivos', name: 'Acordeón (título y resultado)', block: { type: 'acordeon', numerar: true, abierto: 0, unico: true, items: [
    { titulo: 'Primera línea de acción', texto: '**Resultado esperado.** Escribe aquí el resultado.' },
    { titulo: 'Segunda línea de acción', texto: '**Resultado esperado.** Escribe aquí el resultado.' },
    { titulo: 'Tercera línea de acción', texto: '**Resultado esperado.** Escribe aquí el resultado.' }] } },
  { id: 'tri-ac-lineas', cat: 'Tricolor · Estructura', name: 'Acordeón numerado (título y resultado)', block: { type: 'acordeon', numerar: true, abierto: 0, unico: true, items: [
    { titulo: 'Primera línea de acción', texto: '**Resultado esperado.** Escribe aquí el resultado.' },
    { titulo: 'Segunda línea de acción', texto: '**Resultado esperado.** Escribe aquí el resultado.' },
    { titulo: 'Tercera línea de acción', texto: '**Resultado esperado.** Escribe aquí el resultado.' }] } },
  // ── Íconos sueltos: se arrastran solos y se cambian de ícono, color, forma y tamaño en el panel
  { id: 'ico-users-three', cat: 'Íconos sueltos', name: 'Ícono · Personas', block: { type: 'icono', icono: 'users-three', color: 'blue', forma: 'circulo', tamano: 'mediano', texto: 'Personas' } },
  { id: 'ico-coins', cat: 'Íconos sueltos', name: 'Ícono · Dinero', block: { type: 'icono', icono: 'coins', color: 'yellow', forma: 'circulo', tamano: 'mediano', texto: 'Dinero' } },
  { id: 'ico-shield-check', cat: 'Íconos sueltos', name: 'Ícono · Seguridad', block: { type: 'icono', icono: 'shield-check', color: 'red', forma: 'circulo', tamano: 'mediano', texto: 'Seguridad' } },
  { id: 'ico-calendar-check', cat: 'Íconos sueltos', name: 'Ícono · Calendario', block: { type: 'icono', icono: 'calendar-check', color: 'blue', forma: 'circulo', tamano: 'mediano', texto: 'Calendario' } },
  { id: 'ico-chat-circle-text', cat: 'Íconos sueltos', name: 'Ícono · Mensajes', block: { type: 'icono', icono: 'chat-circle-text', color: 'yellow', forma: 'circulo', tamano: 'mediano', texto: 'Mensajes' } },
  { id: 'ico-envelope', cat: 'Íconos sueltos', name: 'Ícono · Correo', block: { type: 'icono', icono: 'envelope', color: 'navy', forma: 'circulo', tamano: 'mediano', texto: 'Correo' } },
  { id: 'ico-target', cat: 'Íconos sueltos', name: 'Ícono · Meta', block: { type: 'icono', icono: 'target', color: 'red', forma: 'circulo', tamano: 'mediano', texto: 'Meta' } },
  { id: 'ico-lightbulb', cat: 'Íconos sueltos', name: 'Ícono · Idea', block: { type: 'icono', icono: 'lightbulb', color: 'yellow', forma: 'circulo', tamano: 'mediano', texto: 'Idea' } },
  { id: 'ico-chart-line-up', cat: 'Íconos sueltos', name: 'Ícono · Resultados', block: { type: 'icono', icono: 'chart-line-up', color: 'green', forma: 'circulo', tamano: 'mediano', texto: 'Resultados' } },
  { id: 'ico-folder-open', cat: 'Íconos sueltos', name: 'Ícono · Archivo', block: { type: 'icono', icono: 'folder-open', color: 'blue', forma: 'circulo', tamano: 'mediano', texto: 'Archivo' } },
  { id: 'ico-heart', cat: 'Íconos sueltos', name: 'Ícono · Bienestar', block: { type: 'icono', icono: 'heart', color: 'red', forma: 'circulo', tamano: 'mediano', texto: 'Bienestar' } },
  { id: 'ico-graduation-cap', cat: 'Íconos sueltos', name: 'Ícono · Formación', block: { type: 'icono', icono: 'student', color: 'blue', forma: 'circulo', tamano: 'mediano', texto: 'Formación' } },
  { id: 'ico-libre', cat: 'Íconos sueltos', name: 'Ícono · elige el tuyo', block: { type: 'icono', icono: 'star', color: 'blue', forma: 'circulo', tamano: 'grande', texto: '' } },
  // ── Lienzo libre (se mueve y redimensiona con el ratón en la vista previa)
  { id: 'lz-vacio', cat: 'Lienzo', name: 'Lienzo en blanco', block: { type: 'lienzo', ratio: '16:9', items: [{ kind: 'texto', x: 30, y: 42, w: 40, h: 14, text: 'Haz clic en la casilla y luego en este texto para editarlo', size: 110 }] } },
  { id: 'lz-flujo', cat: 'Lienzo', name: 'Diagrama de flujo', block: { type: 'lienzo', ratio: '16:9', items: [
    { kind: 'forma', shape: 'pastilla', x: 4, y: 38, w: 16, h: 22, text: 'Inicio', color: 'green' },
    { kind: 'forma', shape: 'redondeado', x: 30, y: 38, w: 18, h: 22, text: 'Proceso', color: 'blue' },
    { kind: 'forma', shape: 'rombo', x: 58, y: 34, w: 18, h: 30, text: '¿Aprobado?', color: 'orange' },
    { kind: 'forma', shape: 'pastilla', x: 84, y: 38, w: 13, h: 22, text: 'Fin', color: 'red' },
    { kind: 'flecha', x: 20, y: 49, x2: 30, y2: 49, color: 'navy' }, { kind: 'flecha', x: 48, y: 49, x2: 58, y2: 49, color: 'navy' },
    { kind: 'flecha', x: 76, y: 49, x2: 84, y2: 49, color: 'navy', text: 'Sí' }] } },
  { id: 'lz-red', cat: 'Lienzo', name: 'Mapa de relaciones', block: { type: 'lienzo', ratio: '16:9', items: [
    { kind: 'forma', shape: 'circulo', x: 40, y: 34, w: 20, h: 32, text: 'Oficina TH', color: 'navy' },
    { kind: 'icono', icon: 'users-three', x: 8, y: 8, w: 12, h: 22, text: 'Bienestar', color: 'blue' },
    { kind: 'icono', icon: 'coins', x: 80, y: 8, w: 12, h: 22, text: 'Nómina', color: 'green' },
    { kind: 'icono', icon: 'folder-open', x: 8, y: 68, w: 12, h: 22, text: 'Historias', color: 'orange' },
    { kind: 'icono', icon: 'shield-check', x: 80, y: 68, w: 12, h: 22, text: 'SST', color: 'red' },
    { kind: 'flecha', x: 20, y: 22, x2: 41, y2: 40, curve: 'curva', head: 'ambos' }, { kind: 'flecha', x: 80, y: 22, x2: 59, y2: 40, curve: 'curva', head: 'ambos' },
    { kind: 'flecha', x: 20, y: 76, x2: 41, y2: 60, curve: 'curva', head: 'ambos' }, { kind: 'flecha', x: 80, y: 76, x2: 59, y2: 60, curve: 'curva', head: 'ambos' }] } },
  { id: 'lz-forma', cat: 'Lienzo', name: 'Forma suelta', block: { type: 'lienzo', ratio: '16:9', items: [{ kind: 'forma', shape: 'hexagono', x: 38, y: 30, w: 24, h: 40, text: 'Escribe aquí', color: 'blue' }] } },
  { id: 'lz-web', cat: 'Lienzo', name: 'Elemento web (enlace)', block: { type: 'lienzo', ratio: '21:9', items: [{ kind: 'web', x: 30, y: 30, w: 40, h: 40, src: 'https://www.presidencia.gov.co', text: 'Portal de la Presidencia', color: 'blue' }] } },
  // ── Infografías (íconos propios de dos tonos)
  { id: 'ig-poster', cat: 'Infografías', name: 'Cifras tipo póster', block: { type: 'infografia', kind: 'poster', items: [{ label: 'Funcionarios', value: 869, icon: 'users-three', color: 'blue', extra: 'Planta', text: 'Servidores vinculados' }, { label: 'Posesiones', value: 60, icon: 'user-check', color: 'green', total: 100, text: 'Avance del plan' }, { label: 'Ejecución', value: 65, icon: 'chart-line-up', color: 'orange', total: 100, suffix: ' %' }, { label: 'Alertas', value: 2, icon: 'bell-ringing', color: 'red', extra: 'Urgente' }] } },
  { id: 'ig-medalla', cat: 'Infografías', name: 'Medallas con anillo', block: { type: 'infografia', kind: 'medalla', items: [{ label: 'Cumplimiento', value: 78, icon: 'target', color: 'green', suffix: '%' }, { label: 'Satisfacción', value: 92, icon: 'smiley', color: 'yellow', suffix: '%' }, { label: 'Capacitación', value: 54, icon: 'student', color: 'blue', suffix: '%' }] } },
  { id: 'ig-personas', cat: 'Infografías', name: 'Personas: 7 de cada 10', block: { type: 'infografia', kind: 'personas', items: [{ label: 'Funcionarios capacitados', value: 70, icon: 'person-simple', color: 'blue', text: 'Participaron en el plan' }] } },
  { id: 'ig-cien', cat: 'Infografías', name: '100 personas', block: { type: 'infografia', kind: 'cien', items: [{ label: 'Mujeres', value: 54, color: 'purple' }, { label: 'Hombres', value: 46, color: 'blue' }] } },
  { id: 'ig-pict', cat: 'Infografías', name: 'Pictograma de conteo', block: { type: 'infografia', kind: 'pictograma', items: [{ label: 'Ingresos', value: 12, total: 2, icon: 'user-plus', color: 'green' }, { label: 'Retiros', value: 6, total: 2, icon: 'user-minus', color: 'red' }] } },
  { id: 'ig-recorrido', cat: 'Infografías', name: 'Recorrido con hitos', block: { type: 'infografia', kind: 'recorrido', items: [{ label: 'Diagnóstico', value: 0, extra: 'Ene', color: 'blue' }, { label: 'Diseño', value: 0, extra: 'Mar', icon: 'lightbulb', color: 'orange' }, { label: 'Ejecución', value: 0, extra: 'Jun', icon: 'rocket-launch', color: 'green' }, { label: 'Seguimiento', value: 0, extra: 'Sep', icon: 'eye', color: 'purple' }, { label: 'Cierre', value: 0, extra: 'Dic', icon: 'trophy', color: 'red' }] } },
  { id: 'ig-escalera', cat: 'Infografías', name: 'Escalera de avance', block: { type: 'infografia', kind: 'escalera', items: [{ label: 'Inicio', value: 20, color: 'blue' }, { label: 'Avance', value: 45, color: 'purple' }, { label: 'Consolidación', value: 70, color: 'orange' }, { label: 'Meta', value: 100, color: 'green' }] } },
  { id: 'ig-embudo', cat: 'Infografías', name: 'Embudo ilustrado', block: { type: 'infografia', kind: 'embudo', items: [{ label: 'Postulados', value: 500, color: 'blue' }, { label: 'Entrevistados', value: 220, color: 'purple' }, { label: 'Seleccionados', value: 90, color: 'orange' }, { label: 'Posesionados', value: 60, color: 'green' }] } },
  { id: 'ig-versus', cat: 'Infografías', name: 'Comparativo antes / después', block: { type: 'infografia', kind: 'versus', items: [{ label: '2025', value: 1250, icon: 'calendar-blank', color: 'navy' }, { label: '2026', value: 1480, icon: 'calendar-check', color: 'green' }] } },
  { id: 'ig-termo', cat: 'Infografías', name: 'Termómetros', block: { type: 'infografia', kind: 'termometro', items: [{ label: 'Ejecución', value: 72, color: 'red', icon: 'fire' }, { label: 'Avance', value: 45, color: 'blue', icon: 'drop' }] } },
  { id: 'ig-vaso', cat: 'Infografías', name: 'Vasos que se llenan', block: { type: 'infografia', kind: 'vaso', items: [{ label: 'Presupuesto', value: 65, color: 'blue', icon: 'coins' }, { label: 'Metas', value: 30, color: 'orange' }] } },
  { id: 'ig-velo', cat: 'Infografías', name: 'Velocímetros con semáforo', block: { type: 'infografia', kind: 'velocimetro', items: [{ label: 'Riesgo', value: 35, color: 'red' }, { label: 'Clima laboral', value: 82, color: 'green' }] } },
  { id: 'ig-podio', cat: 'Infografías', name: 'Podio', block: { type: 'infografia', kind: 'podio', items: [{ label: 'Bienestar', value: 92, color: 'blue' }, { label: 'Nómina', value: 85, color: 'green' }, { label: 'SST', value: 78, color: 'orange' }] } },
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
