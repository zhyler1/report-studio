// Nombres en español para los campos, tipos de bloque y opciones del esquema.
export const FIELD: Record<string, string> = {
  valor: 'Cifra', tipo: 'Tipo de gráfico (barras, dona, medidor, linea)', unidad: 'Unidad (se escribe después del valor)', maximo: 'Valor que llena el medidor', meta_label: 'Rótulo de la meta', titulo: 'Título', nivel: 'Nivel de riesgo (alto, medio o bajo)', situacion: 'Situación actual', acciones: 'Acciones ejecutadas', avance: 'Avance estimado (0 a 100)', cierre: 'Fecha proyectada de cierre', responsable: 'Responsable', sufijo: 'Después de la cifra (%, +…)', barra: 'Largo de la barra (0 a 100; vacío = proporcional)', etiqueta: 'Etiqueta', centro: 'Texto del centro', leyenda_azul: 'Leyenda del azul', leyenda_amarillo: 'Leyenda del amarillo', leyenda_rojo: 'Leyenda del rojo', resultado: 'Resultado esperado', resultado_label: 'Rótulo del resultado', pendientes: 'Puntos por cerrar', pendientes_titulo: 'Título de los puntos por cerrar', texto: 'Descripción',
  layout: 'Distribución de la galería', cols: 'Fotos por fila (0 = automático)',
  size: 'Cómo se ve (tamaño)', variant: 'Forma del enlace (boton, tarjeta o texto)', look: 'Estilo predeterminado', num_color: 'Color de las cifras', font: 'Letra de la casilla', escala: 'Tamaño del texto (%)', text_align: 'Alineación del texto', align: 'Alineación', embed: 'Imagen, video o audio adicional', embed_pos: 'Dónde queda (arriba, abajo, izquierda o derecha)', alt: 'Texto alternativo (accesibilidad)', ancheta: 'Filas de la ancheta', ancheta_media: 'Imagen de la ancheta', ancheta_title: 'Título de ancheta',
  animate: 'Animar el número', autoplay: 'Reproducir al abrir', avg: 'Promedio (%)', background: 'Fondo animado', bar_color: 'Color de la barra', bar_pct: 'Porcentaje de la barra',
  bind: 'Tomar de otro bloque', blocks: 'Contenido', bonus: 'Filas de bonificación', bonus_label: 'Rótulo de bonificación', bonus_total: 'Total de bonificación',
  boss: 'Nombre de quien firma', boss_role: 'Cargo de quien firma', budget: 'Presupuesto', button: 'Botón', button_label: 'Texto del botón', caption: 'Pie de foto',
  color: 'Color', columns: 'Columnas', cover: 'Portada', cutoff: 'Fecha de corte', date: 'Fecha', default: 'Tema inicial', default_month: 'Mes inicial', month: 'Mes inicial (ej. 2026-12; vacío = el del primer evento)', vista: 'Qué mostrar',
  disabled: 'Desactivado', efr_measure: 'Medida de ejecución', end: 'Fin (segundos)', evidence: 'Evidencia', footer: 'Pie de página', format: 'Formato', frequency: 'Periodicidad',
  group: 'Grupo', header: 'Encabezado', heading: 'Encabezado', height: 'Alto (px, 0 = automático)', hero_kicker: 'Rótulo superior del inicio', hero_text: 'Texto del inicio',
  hero_title: 'Título del inicio', hidden: 'Ocultar', hours: 'Horas', home: 'Tarjeta en Inicio', icon: 'Ícono', id: 'Identificador interno', intro_word: 'Palabra animada de la portada',
  items: 'Elementos', key: 'Clave de la columna', kind: 'Tipo', label: 'Rótulo', labels: 'Etiquetas del eje', level: 'Nivel', link: 'Enlace', logo_dark: 'Logo (fondo oscuro)',
  logo_light: 'Logo (fondo claro)', logro: 'Logro destacado', long: 'Número largo (letra más pequeña)', loop: 'Repetir', measure: 'Medida', media: 'Imagen / video / audio',
  milestone: 'Hitos', milestone_date: 'Fecha del hito', min_width: 'Ancho mínimo (px)', modal_title: 'Título dentro de la ventana (vacío = el rótulo)', muted: 'Sin sonido', n: 'Número', name: 'Nombre',
  note: 'Nota', org: 'Entidad', other: 'Otros', owner: 'Responsable', palace_url: 'Foto del palacio', image: 'Foto de fondo', pct: '% de cumplimiento', plants: 'Plantas', posesiones: 'Posesiones',
  posesiones_label: 'Rótulo de posesiones', poster: 'Imagen de portada del video', prefix: 'Prefijo', procesos: 'Procesos', procesos_label: 'Rótulo de procesos', progress: 'Avances',
  projection_from: 'Proyección desde el punto', provistos: 'Provistos', ratio: 'Proporción de columnas', rows: 'Filas', series: 'Series', share_url: 'Enlace del QR',
  show: 'Qué mostrar', show_alerts: 'Mostrar Alertas', side_card: 'Tarjeta lateral', slot: 'Nombre del archivo', source: 'Tomar datos de', src: 'Dirección del archivo',
  start: 'Inicio (segundos)', stats: 'Cifras', status: 'Estado', steps: 'Pasos', style: 'Estilo', subtitle: 'Subtítulo', suffix: 'Sufijo', summary: 'Resumen', table: 'Tabla',
  tabs: 'Pestañas internas', tag: 'Etiqueta', tag_tone: 'Color de la etiqueta', tagline: 'Línea bajo el título', teaser: 'Texto de la tarjeta', text: 'Texto', theme: 'Apariencia',
  thresholds: 'Umbrales del semáforo (verde, amarillo, naranja)', times: 'Tiempos', title: 'Título', tone: 'Tono', total: 'Total', total_label: 'Rótulo del total', unit: 'Unidad',
  url: 'Dirección', vacantes: 'Vacantes', vacations: 'Filas de vacaciones', vacations_value: 'Valor de vacaciones', value: 'Valor', values: 'Valores', velitas: 'Filas de velitas',
  velitas_media: 'Imagen de velitas', velitas_note: 'Nota de velitas', velitas_title: 'Título de velitas', watch: 'Aspectos a vigilar', zoom: 'Ampliar al hacer clic',
  forecast: 'Periodos a proyectar (tendencia lineal)', forecast_labels: 'Nombres de los periodos proyectados', events: 'Eventos', target: 'Metas (una por etiqueta)', max: 'Valor máximo de la escala',
  totals: 'Posiciones que son totales (0 = primera)', points: 'Puntos (x, y, tamaño)', ohlc: 'Apertura, máximo, mínimo, cierre', show_legend: 'Mostrar leyenda', show_values: 'Mostrar valores', done: 'Avance (%)',
  lower_is_better: 'Menos es mejor (bajar se ve en verde)', links: 'Flujos (origen → destino)', bins: 'Intervalos (0 = automático)',
  kicker: 'Rótulo sobre el título', accent: 'Parte del título en amarillo', counters: 'Cifras del banner', greca: 'Greca dorada animada', tricolor: 'Barra tricolor al pie',
  identidad: 'Identidad visual',
  luces: 'Luces del semáforo (una por riesgo)', grafico: 'Clase de gráfico (usa los puntos y la unidad)', disposicion: 'Disposición (cómo se reparten las zonas)', zonas: 'Zonas (se llenan en el orden de la disposición)', fondo: 'Fondo de la zona', diseno: 'Diseño libre (15 disposiciones)', mejor_es_menor: 'Bajar la cifra es mejora', etiqueta_antes: 'Rótulo del lado «antes»', etiqueta_despues: 'Rótulo del lado «después»', antes: 'Antes', despues: 'Después', valor_antes: 'Cifra antes', valor_despues: 'Cifra después', grupo: 'Grupo (arma los filtros)', periodos: 'Periodos (columnas del cronograma)', desde: 'Desde (n.º de periodo)', hasta: 'Hasta (n.º de periodo)', hoy: 'Periodo de hoy (0 = sin raya)', valores: 'Valores (fila por fila)', apoyo: 'Apoyo requerido', columnas: 'Columnas', buscar: 'Mostrar buscador', puntos: 'Puntos', hecho: 'Hecha', fecha: 'Fecha', slides: 'Diapositivas', estilo: 'Estilo del tema Tricolor (papel, noche, amarillo, azul, suave, moderno, editorial, afiche)', tema: 'Tema de color de la presentación (oscuro = azul noche · beige = beige y azul claro · tricolor = la landing de Comunicación Interna)', criterios: 'Criterios de la dimensión', relevante: 'Es relevante', objetivo: 'Objetivo', porque: 'Por qué (justificación)', rutas: 'Rutas o políticas asociadas (opcional)', politica: 'Política asociada (opcional)', vacio: 'Texto si no tiene criterios', consideracion: 'Consideración', respuesta: 'Respuesta (SI, NO, SI/NO…)', notas: 'Viñetas extra de la ventana (una por línea)', logo: 'Logo de la esquina (vacío = Presidencia)', nombre: 'Nombre en la barra inferior', meta: 'Línea de autor y fecha', niveles_titulo: 'Título de la escala', niveles_nota: 'Nota de la escala', niveles: 'Niveles de la escala', pilares_titulo: 'Título de los pilares', pilares: 'Pilares', pasos_titulo: 'Título de los pasos', pasos: 'Pasos (al pasar el cursor muestran su texto)', k: 'Letra o ícono', tarjetas_titulo: 'Título de las tarjetas', tarjetas: 'Tarjetas', corto: 'Nombre corto (leyenda)', abre: 'El botón abre', imagen: 'Imagen que abre el botón', nota: 'Supuestos (al hacer clic)', base: 'Valor escenario base', base_label: 'Nombre del escenario base', alto_label: 'Nombre del escenario alto', filas: 'Filas del detalle', total_title: 'Título del total', total_nota: 'Nota del total', detalle: 'Ventana de detalle de la proyección',
  x: 'Valor en x', y: 'Valor en y', r: 'Tamaño',
}

export const BLOCK: Record<string, string> = {
  infografia: 'Infografía ilustrada', lienzo: 'Lienzo libre', mapa_nodos: 'Mapa de nodos interactivo', acordeon: 'Acordeón', group: 'Grupo de casillas', plant_card: 'Tarjeta de planta', callout: 'Recuadro destacado', text: 'Texto', agenda: 'Calendario de agenda', popup: 'Ventana emergente', html: 'HTML a medida', slides: 'Diapositivas (presentación 16:9)', portada: 'Portada', contexto: 'Contexto (texto, escala, pilares, pasos)', cronologia: 'Cronología y tarjetas', recursos: 'Recursos (dona y detalle)', dimensiones: 'Dimensiones (botones con ventana)', factores: 'Factores (botones con ventana)', presupuesto: 'Presupuesto (botones con ventana)', cifras: 'Cifras con barras', canales: 'Mapa de canales (con detalle al tocar)', cambios: 'Cambios o líneas (tarjetas con ícono)', necesidades: 'Lo que se necesita (tarjetas y pendientes)', grafico: 'Gráfico (barras, dona, medidor o línea)', alertas: 'Alertas con filtro y avance', banner: 'Banner de sección (Casa de Nariño)', link: 'Enlace / botón', heading: 'Título de sección',
  stat_grid: 'Cifras destacadas', row_list: 'Lista de acciones con evidencia', note_list: 'Lista de observaciones', card_list: 'Tarjeta con lista', ring_card: 'Anillo de porcentaje',
  status_list: 'Lista de estados', numbered_cards: 'Tarjetas numeradas', step_cards: 'Pasos con fecha', link_cards: 'Tarjetas con enlace', gallery: 'Galería de imágenes', table: 'Tabla',
  plants: 'Planta de personal', workflow: 'Flujo de trabajo', agreement: 'Acuerdo / avance', activities: 'Actividades', budget: 'Presupuesto', calendar: 'Calendario',
  proposals: 'Propuestas', chart: 'Gráfico', media: 'Imagen / video / audio', grid: 'Columnas',
}

export const OPT: Record<string, string> = {
  light: 'Claro', dark: 'Oscuro', foto: 'Con foto', clasica: 'Clásica', alto: 'Alto', medio: 'Medio', bajo: 'Bajo', none: 'Ninguno', people: 'Personas', stock: 'Bolsa (velas)',
  heart: 'Corazón', doc: 'Documento', radio: 'Ondas / radio', shield: 'Escudo', auto: 'Automático', blue: 'Azul', red: 'Rojo', green: 'Verde', orange: 'Naranja', yellow: 'Amarillo',
  purple: 'Morado', navy: 'Azul oscuro', left: 'Izquierda', right: 'Derecha', center: 'Centro', text: 'Texto', money: 'Dinero', pct: 'Porcentaje', pct_bar: 'Porcentaje con barra',
  ancho: 'Ancho completo', lateral: 'Columna fija con tarjeta al lado',
  boton: 'Botón', tarjeta: 'Tarjeta', pequena: 'Pequeña', mediana: 'Mediana', grande: 'Grande', completa: 'Pantalla completa', ambas: 'Mes y lista', mes: 'Solo el mes', lista: 'Solo la lista', pill: 'Etiqueta', number: 'Número', image: 'Imagen', video: 'Video', audio: 'Audio', checks: 'Con vistos', plain: 'Viñetas', warn: 'Advertencia', violet: 'Violeta',
  ejecutado: 'Ejecutado', proceso: 'En proceso', espera: 'En espera', vacations: 'Vacaciones', bonus: 'Bonificación', ancheta: 'Ancheta', velitas: 'Velitas',
  bar: 'Barras', hbar: 'Barras horizontales', hstacked: 'Barras horizontales apiladas', step: 'Escalón', pareto: 'Pareto', histogram: 'Histograma', pyramid: 'Pirámide', rose: 'Rosa polar', waffle: 'Cuadrícula de 100', pictogram: 'Pictograma de personas', slope: 'Pendiente (antes y después)', dumbbell: 'Mancuernas', bump: 'Ranking en el tiempo', hemicycle: 'Hemiciclo', kpi: 'Tarjetas de indicador', calendar: 'Calendario de actividad', sankey: 'Flujos (sankey)', stacked100: 'Barras apiladas al 100 %', stacked_area: 'Áreas apiladas', combo: 'Combinado (barras + línea)', lollipop: 'Paletas',
  radialbar: 'Anillos concéntricos', bullet: 'Avance frente a meta', scatter: 'Dispersión', bubble: 'Burbujas', waterfall: 'Cascada', funnel: 'Embudo', heatmap: 'Mapa de calor',
  treemap: 'Mapa de árbol', timeline: 'Línea de tiempo', gantt: 'Cronograma (Gantt)',
  line: 'Líneas', area: 'Área', pie: 'Torta', donut: 'Dona', radar: 'Radar', gauge: 'Medidor', stacked: 'Barras apiladas', candles: 'Velas (bolsa)',
}

export const LONG = new Set(['text', 'summary', 'teaser', 'note', 'hero_text', 'caption', 'velitas_note', 'logro', 'tagline', 'evidence', 'other', 'times'])
export const label = (k: string) => FIELD[k] || k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())

const CART = ['bar', 'hbar', 'stacked', 'stacked100', 'line', 'area', 'stacked_area', 'combo', 'lollipop']
const COMMON = ['kind', 'title', 'caption', 'unit', 'height', 'show_legend', 'show_values', 'id', 'hidden']
export const CHART_FIELDS: Record<string, string[]> = {
  ...Object.fromEntries(CART.map(k => [k, [...COMMON, 'labels', 'series', ...(['bar', 'line', 'area', 'combo', 'lollipop'].includes(k) ? ['forecast', 'forecast_labels', 'projection_from'] : [])]])),
  pie: [...COMMON, 'labels', 'series'], donut: [...COMMON, 'labels', 'series'], treemap: [...COMMON, 'labels', 'series'], funnel: [...COMMON, 'labels', 'series'],
  radialbar: [...COMMON, 'labels', 'series', 'max'], gauge: [...COMMON, 'series', 'max'], bullet: [...COMMON, 'labels', 'series', 'target', 'max'], radar: [...COMMON, 'labels', 'series', 'max'],
  scatter: [...COMMON, 'series'], bubble: [...COMMON, 'series'], waterfall: [...COMMON, 'labels', 'series', 'totals'], candles: [...COMMON, 'labels', 'series'],
  heatmap: [...COMMON, 'labels', 'series'],
  hstacked: [...COMMON, 'labels', 'series'], step: [...COMMON, 'labels', 'series'], pareto: [...COMMON, 'labels', 'series'], histogram: [...COMMON, 'series', 'bins'], pyramid: [...COMMON, 'labels', 'series'],
  rose: [...COMMON, 'labels', 'series'], waffle: [...COMMON, 'labels', 'series'], pictogram: [...COMMON, 'labels', 'series'], slope: [...COMMON, 'labels', 'series', 'lower_is_better'],
  dumbbell: [...COMMON, 'labels', 'series', 'lower_is_better'], bump: [...COMMON, 'labels', 'series'], hemicycle: [...COMMON, 'labels', 'series'], kpi: [...COMMON, 'labels', 'series', 'lower_is_better'],
  calendar: [...COMMON, 'events'], sankey: [...COMMON, 'links'], timeline: [...COMMON, 'events'], gantt: [...COMMON, 'events'],
}
export const SERIES_FIELDS = (kind: string) => ['name', 'color', ...(kind === 'combo' ? ['kind'] : []), ...(kind === 'scatter' || kind === 'bubble' ? ['points'] : kind === 'candles' ? ['ohlc'] : ['values'])]

export const ICONOS: [string, string, string][] = [
  ['none', '∅', 'Sin ícono'], ['people', '👥', 'Equipo'], ['stock', '📈', 'Bolsa'], ['heart', '❤️', 'Bienestar'], ['doc', '📄', 'Documento'], ['radio', '📡', 'Radio'], ['shield', '🛡️', 'Escudo'],
  ['briefcase', '💼', 'Maletín'], ['calendar', '📅', 'Calendario'], ['chart', '📊', 'Barras'], ['target', '🎯', 'Meta'], ['graduation', '🎓', 'Formación'], ['megaphone', '📣', 'Megáfono'],
  ['gear', '⚙️', 'Engranaje'], ['lock', '🔒', 'Candado'], ['scale', '⚖️', 'Balanza'], ['building', '🏛️', 'Entidad'], ['trophy', '🏆', 'Logro'], ['bell', '🔔', 'Alertas'], ['clock', '🕒', 'Reloj'], ['globe', '🌐', 'Mundo'],
]
