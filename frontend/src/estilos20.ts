import type { Json } from './api'

/** 20 estilos listos: cada uno es una combinación completa (estilo de casillas, paleta, letra, portada, modo y diseño). */
export const ESTILOS20: { n: string; d: string; th: Json }[] = [
  { n: 'Bento claro', d: 'Tarjetas modulares · azul · tablero', th: { look: 'suave', palette: 'grafito', primary: '#2F6FED', accent: '#7AA7FF', font: 'sistema', cover: 'clasica', default: 'light', layout: 'tablero' } },
  { n: 'Bento neón', d: 'Oscuro · acento lima · tablero', th: { look: 'vidrio', palette: 'grafito', primary: '#B6F23C', accent: '#38E8C6', font: 'sistema', cover: 'malla', default: 'dark', layout: 'tablero' } },
  { n: 'Blanco mínimo', d: 'Aire · líneas finas', th: { look: 'aire', palette: 'grafito', primary: '', accent: '', font: 'sistema', cover: 'clasica', default: 'light', layout: 'clasico' } },
  { n: 'Editorial serif', d: 'Papel y serifa · granate', th: { look: 'revista', palette: 'vino', primary: '', accent: '', font: 'georgia', cover: 'clasica', default: 'light', layout: 'editorial' } },
  { n: 'Revista de noche', d: 'Serifa sobre grafito oscuro', th: { look: 'revista', palette: 'grafito', primary: '#E7C873', accent: '#E7C873', font: 'georgia', cover: 'aurora', default: 'dark', layout: 'editorial' } },
  { n: 'Aurora violeta', d: 'Cristal · violeta · menú lateral', th: { look: 'vidrio', palette: 'atardecer', primary: '#8B5CF6', accent: '#F472B6', font: 'sistema', cover: 'aurora', default: 'dark', layout: 'lateral' } },
  { n: 'Menta suave', d: 'Pastel redondeado · verde', th: { look: 'suave', palette: 'bosque', primary: '', accent: '', font: 'public', cover: 'ondas', default: 'light', layout: 'clasico' } },
  { n: 'Durazno', d: 'Pastel cálido · naranja suave', th: { look: 'suave', palette: 'atardecer', primary: '#F2784B', accent: '#FFB88C', font: 'public', cover: 'ondas', default: 'light', layout: 'clasico' } },
  { n: 'Audaz amarillo', d: 'Bordes gruesos · amarillo y negro', th: { look: 'audaz', palette: 'grafito', primary: '#FFD400', accent: '#111827', font: 'trebuchet', cover: 'malla', default: 'light', layout: 'clasico' } },
  { n: 'Audaz magenta', d: 'Bordes gruesos · magenta y violeta', th: { look: 'audaz', palette: 'atardecer', primary: '#E11D74', accent: '#6D28D9', font: 'trebuchet', cover: 'aurora', default: 'light', layout: 'clasico' } },
  { n: 'Ejecutivo oscuro', d: 'Escenario oscuro · para proyectar', th: { look: 'institucional', palette: 'oceano', primary: '', accent: '', font: 'public', cover: 'palacio', default: 'dark', layout: 'ejecutivo' } },
  { n: 'Corporativo azul', d: 'Institucional claro · azul', th: { look: 'institucional', palette: 'oceano', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'clasico' } },
  { n: 'Tablero de datos', d: 'Denso y sobrio · gris', th: { look: 'institucional', palette: 'grafito', primary: '', accent: '', font: 'verdana', cover: 'clasica', default: 'light', layout: 'tablero' } },
  { n: 'Verde fintech', d: 'Limpio · verde esmeralda · resumen', th: { look: 'aire', palette: 'bosque', primary: '#0F9D6B', accent: '#34D399', font: 'sistema', cover: 'ondas', default: 'light', layout: 'resumen' } },
  { n: 'Terracota cálido', d: 'Tierra · página continua', th: { look: 'suave', palette: 'vino', primary: '#C2410C', accent: '#F59E0B', font: 'georgia', cover: 'ondas', default: 'light', layout: 'continuo' } },
  { n: 'Código', d: 'Monoespaciada · oscuro · cian', th: { look: 'aire', palette: 'grafito', primary: '#22D3EE', accent: '#A78BFA', font: 'mono', cover: 'malla', default: 'dark', layout: 'tablero' } },
  { n: 'Cartilla', d: 'Fichas claras · verde', th: { look: 'institucional', palette: 'bosque', primary: '', accent: '', font: 'public', cover: 'clasica', default: 'light', layout: 'cartilla' } },
  { n: 'Libro', d: 'Páginas de libro · serifa', th: { look: 'revista', palette: 'vino', primary: '', accent: '', font: 'georgia', cover: 'clasica', default: 'light', layout: 'libro' } },
  { n: 'Tendencia', d: 'Cristal oscuro · azul petróleo', th: { look: 'vidrio', palette: 'oceano', primary: '', accent: '', font: 'sistema', cover: 'aurora', default: 'dark', layout: 'trend' } },
  { n: 'Resumen ejecutivo', d: 'Aire · azul intenso · una página', th: { look: 'aire', palette: 'oceano', primary: '#1D4ED8', accent: '#60A5FA', font: 'sistema', cover: 'clasica', default: 'light', layout: 'resumen' } },
]
