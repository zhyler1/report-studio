"""Esquema del informe (versión 1.0).

Un informe es: metadatos + secciones + alertas.
Cada sección es una lista de *bloques* (o pestañas con bloques). Cada bloque tiene un
`type` que dice qué es (cifras, tabla, línea de tiempo, gráfico, audio, video...).
Agregar un tipo nuevo = agregar una clase aquí y una función de dibujo en el renderizador;
el administrador lo ofrece solo a partir del JSON Schema exportado.

Texto enriquecido (`Rich`): texto plano con **negrilla**. Es lo único que se permite, para
que nunca llegue HTML arbitrario al informe.
"""
from __future__ import annotations

from typing import Annotated, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

SCHEMA_VERSION = "1.0"

Rich = str  # texto con **negrilla**
Viz = Literal["ring", "gauge", "radialbar", "donut", "bullet", "bar", "kpi"]   # cómo se dibuja un porcentaje principal
PlantViz = Literal["bars", "donut", "bar", "kpi"]                              # provistos vs vacantes de cada planta
BudgetViz = Literal["donut", "gauge", "radialbar", "bullet", "bar", "kpi"]     # proyección frente al presupuesto
Color = Literal["auto", "blue", "red", "green", "orange", "yellow", "purple", "navy"]
Level = Literal["alto", "medio", "bajo"]
Status = Literal["ejecutado", "proceso", "espera"]
Icon = Literal["none", "people", "stock", "heart", "doc", "radio", "shield",
               "briefcase", "calendar", "chart", "target", "graduation", "megaphone", "gear", "lock", "scale", "building", "trophy", "bell", "clock", "globe"]   # 20 iconos animados de sección


from .looks import LookKey  # noqa: E402


class Base(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ───────────────────────── piezas pequeñas ─────────────────────────
class Stat(Base):
    value: Union[str, int, float]
    label: str
    prefix: str = ""
    suffix: str = ""
    animate: bool = True          # cuenta hacia arriba
    color: Color = "auto"
    long: bool = False            # cifra larga (montos): letra un poco menor
    bind: Optional[str] = None    # dato calculado, p. ej. "plants.total"
    flow_button: str = ""         # texto de un botón que abre la ventana «Flujo de trabajo» (la de la casilla de flujo de trabajo del informe)
    modal: Optional["PopupBlock"] = None   # solo en las cifras de arriba del Inicio: agrega un botón que abre esta ventana (p. ej. una presentación)


class Button(Base):
    label: str
    url: str = ""
    disabled: bool = False        # p. ej. "Piloto con datos ficticios"
    note: str = ""                # aviso si falta el enlace


class Media(Base):
    kind: Literal["image", "video", "audio"] = "image"
    slot: str = ""                # nombre de archivo esperado (marcador punteado)
    src: str = ""
    poster: str = ""
    alt: str = ""
    caption: str = ""
    zoom: bool = True
    height: int = 0               # alto mínimo del marcador mientras no hay archivo
    align: Literal["left", "center", "right"] = "center"   # posición de la imagen en su casilla
    width: int = 0                # ancho máximo en px (0 = automático, hasta el ancho de la casilla)
    size: Literal["auto", "pequena", "grande", "xl", "xxl", "completa"] = "auto"   # tamaño con el que se ve la imagen en la casilla (al hacer clic se abre a tamaño real)
    autoplay: bool = False
    loop: bool = False
    muted: bool = True
    start: Optional[float] = None
    end: Optional[float] = None


class Column(Base):
    key: str
    label: str
    align: Literal["left", "right", "center"] = "left"
    format: Literal["text", "money", "pct", "pct_bar", "pill", "number"] = "text"


# ───────────────────────── bloques ─────────────────────────
Hex = Field("", pattern=r"^(#[0-9a-fA-F]{6})?$")


class Tint(Base):
    """Color de un texto o cifra completa dentro de una casilla (el texto se ubica por su contenido y el orden en que aparece)."""
    t: str
    k: int = 0
    c: str = Hex


class BlockBase(Base):
    id: Optional[str] = None
    title: Optional[str] = None
    hidden: bool = False
    hoja_nueva: Optional[bool] = None   # empieza una hoja nueva en este punto (la sección se divide en hojas que se pasan con las flechas)
    locked: bool = False   # bloqueada: no se mueve, edita ni borra (los líderes no pueden cambiarla)
    span: Literal["full", "1/2", "1/3", "2/3", "1/4", "3/4"] = "full"   # ancho; las casillas consecutivas con ancho parcial quedan lado a lado
    bg: str = Hex          # color de fondo de la casilla (vacío = el del tema)
    fg: str = Hex          # color del texto de la casilla (vacío = el del tema)
    tints: list[Tint] = []  # colores puntuales de textos o cifras de la casilla
    font: Literal["", "public", "sistema", "georgia", "verdana", "trebuchet", "mono"] = ""   # letra de la casilla (vacío = la del informe)
    look: LookKey = ""   # estilo predeterminado (usa los colores de la paleta)
    num_color: str = Hex   # color de las cifras de la casilla (vacío = el del estilo o el del tema)
    escala: int = Field(100, ge=50, le=250)   # tamaño del texto de la casilla, en % (100 = normal)
    text_align: Literal["", "left", "center", "right"] = ""   # alineación del texto (vacío = la de la casilla)
    ancho_px: Optional[int] = Field(None, ge=1, le=2400)       # ancho de la casilla en px (vacío = el que le da el diseño); nunca pasa del ancho disponible
    alto_min: Optional[int] = Field(None, ge=1, le=2000)       # alto mínimo en px (vacío = el del contenido)
    relleno: Optional[int] = Field(None, ge=0, le=120)         # espacio interior en px (vacío = el del diseño)
    radio: Optional[int] = Field(None, ge=0, le=80)            # redondeo de las esquinas en px (vacío = el del diseño)
    borde: Optional[int] = Field(None, ge=1, le=12)            # grosor del borde propio en px (vacío = sin borde propio)
    borde_color: Optional[str] = Field(None, pattern=r"^(#[0-9a-fA-F]{6})?$")   # color del borde (vacío = gris azulado translúcido)
    sombra: Optional[Literal["suave", "media", "fuerte"]] = None   # sombra bajo la casilla
    alinear: Optional[Literal["izquierda", "centro", "derecha"]] = None   # dónde queda la casilla cuando tiene ancho propio
    desp_x: Optional[int] = Field(None, ge=-2000, le=2000)     # desplazamiento libre en px hacia la derecha (negativo = izquierda); no mueve a las demás casillas
    desp_y: Optional[int] = Field(None, ge=-2000, le=2000)     # desplazamiento libre en px hacia abajo (negativo = arriba)
    capa: Optional[int] = Field(None, ge=1, le=50)             # orden de superposición cuando se encima con otra casilla (mayor = por delante)
    pagina: Optional[Literal["izquierda"]] = None   # Super ejecutivo: la casilla va en la página izquierda (la del título) en vez de la derecha
    anim: Optional[Literal["aparecer", "subir", "bajar", "izquierda", "derecha", "zoom", "girar"]] = None   # animación de entrada de la casilla cada vez que se abre su página
    embed: Optional[Media] = None   # imagen, video o audio incrustado en cualquier casilla
    embed_pos: Literal["top", "bottom", "left", "right"] = "bottom"   # dónde queda frente al contenido de la casilla


class StatGrid(BlockBase):
    type: Literal["stat_grid"] = "stat_grid"
    items: list[Stat]
    min_width: int = 220


class RowItem(Base):
    n: Union[int, str]
    title: str
    text: Rich
    evidence: str = ""
    bar_pct: Optional[float] = None
    bar_color: Color = "blue"


class RowList(BlockBase):
    type: Literal["row_list"] = "row_list"
    header: str = "ACCIONES DE GESTIÓN"
    columns: tuple[str, str] = ("Acción / información a reportar", "Evidencia / dónde verificar")
    items: list[RowItem]


class NoteList(BlockBase):
    type: Literal["note_list"] = "note_list"
    header: str = "OBSERVACIONES"
    items: list[Rich]


class CardList(BlockBase):
    type: Literal["card_list"] = "card_list"
    style: Literal["checks", "plain", "warn"] = "plain"
    items: list[Rich]


class RingCard(BlockBase):
    type: Literal["ring_card"] = "ring_card"
    value: float
    text: Rich
    color: Color = "auto"         # auto = semáforo por umbrales
    viz: Viz = "ring"             # anillo (original) u otro gráfico


class StatusItem(Base):
    value: Union[str, int]
    text: Rich
    color: Color = "blue"


class StatusList(BlockBase):
    type: Literal["status_list"] = "status_list"
    items: list[StatusItem]


class NumberedCard(Base):
    n: str = ""
    text: Rich
    tone: Literal["none", "violet"] = "none"


class NumberedCards(BlockBase):
    type: Literal["numbered_cards"] = "numbered_cards"
    items: list[NumberedCard]
    min_width: int = 280


class StepCard(Base):
    n: str
    tag: str
    date: str
    title: str
    text: Rich
    embed: Optional[Media] = None   # imagen, video o audio debajo del texto de este paso


class StepCards(BlockBase):
    type: Literal["step_cards"] = "step_cards"
    header: str = ""
    media: Optional[Media] = None
    items: list[StepCard]


class LinkCard(Base):
    n: str
    title: str
    text: str
    button: Button


class LinkCards(BlockBase):
    type: Literal["link_cards"] = "link_cards"
    items: list[LinkCard]


class Gallery(BlockBase):
    type: Literal["gallery"] = "gallery"
    items: list[Media]
    side_card: Optional["InfoCard"] = None
    layout: Literal["auto", "ancho", "lateral"] = "auto"   # auto: ancho completo si no hay tarjeta lateral · ancho: siempre · lateral: columna fija con tarjeta al lado
    cols: int = Field(0, ge=0, le=6)                       # fotos por fila (0 = según el espacio)


class InfoCard(Base):
    title: str
    items: list[Rich]


class Table(BlockBase):
    type: Literal["table"] = "table"
    columns: list[Column]
    rows: list[dict[str, Union[str, int, float, None]]]


class Plant(Base):
    label: str
    provistos: int
    vacantes: int


class Plants(BlockBase):
    type: Literal["plants"] = "plants"
    plants: list[Plant]
    procesos: int
    procesos_label: str
    posesiones: int
    posesiones_label: str
    logro: Rich
    viz: PlantViz = "bars"        # barra apilada (original) u otro gráfico por planta


class PlantCard(BlockBase):
    """Una sola planta como casilla suelta (sale de «Separar en casillas» del bloque de plantas)."""
    type: Literal["plant_card"] = "plant_card"
    label: str
    provistos: int
    vacantes: int
    viz: PlantViz = "bars"


class Callout(BlockBase):
    """Recuadro destacado (verde), p. ej. «Logro destacado»."""
    type: Literal["callout"] = "callout"
    heading: str = "Logro destacado:"
    text: Rich


class TextBlock(BlockBase):
    """Texto libre: un título opcional y uno o varios párrafos (línea en blanco = párrafo nuevo)."""
    type: Literal["text"] = "text"
    text: Rich = "Escribe aquí tu texto."
    size: Literal["normal", "grande"] = "normal"
    html: str = ""   # texto con formato (negrilla, listas, colores…) escrito en el editor; si viene, manda sobre `text`


class LinkItem(Base):
    label: str = "Abrir enlace"
    url: str = ""                 # https://… , correo (mailto:), teléfono (tel:) o una dirección sin https (se completa sola)
    text: str = ""                # descripción corta debajo (opcional)


class LinkBlock(BlockBase):
    """Enlace o botón con hipervínculo; varios enlaces quedan en fila."""
    type: Literal["link"] = "link"
    items: list[LinkItem] = [LinkItem()]
    variant: Literal["boton", "tarjeta", "texto"] = "boton"
    align: Literal["left", "center", "right"] = "left"


class HtmlBlock(BlockBase):
    """HTML a medida (avanzado): se pega tal cual dentro de la página, sin tocar su contenido. Sirve para piezas hechas aparte,
    como las actividades de la Navidad con su calendario y sus ventanas."""
    type: Literal["html"] = "html"
    html: str = ""


class AgendaBlock(BlockBase):
    """Calendario interactivo hecho solo con texto plano: una línea por evento.
    Formato: fecha | título | detalle | categoría   (detalle y categoría son opcionales).
    La fecha puede ser 2026-12-05, 05/12/2026 o un rango 2026-12-05..2026-12-07 (o 05/12/2026-07/12/2026)."""
    type: Literal["agenda"] = "agenda"
    text: str = "2026-12-07 | Día de las velitas | Encuentro en el patio | Cultura\n2026-12-12 | Novena de aguinaldos | Auditorio, 3:00 p. m. | Bienestar\n2026-12-18..2026-12-19 | Jornada de salud | Primer piso | Salud"
    month: str = ""               # "2026-12"; vacío = el mes del primer evento
    vista: Literal["mes", "lista", "ambas"] = "ambas"


class Heading(BlockBase):
    """Un título suelto, para encabezar un grupo de casillas en cualquier página (usa el campo Título)."""
    type: Literal["heading"] = "heading"
    kicker: Optional[str] = None      # rótulo pequeño sobre el título
    subtitle: Optional[str] = None    # una línea bajo el título
    size: Optional[Literal["grande", "mediano", "pequeno"]] = None
    align: Optional[Literal["izquierda", "centro", "derecha"]] = None
    line: Optional[bool] = None       # línea de acento bajo el título


class WorkflowStep(Base):
    n: int
    title: str
    owner: str = ""
    status: Status
    times: str = ""
    hours: str = ""
    other: str = ""


class Workflow(BlockBase):
    type: Literal["workflow"] = "workflow"
    heading: str
    modal_title: str = ""
    subtitle: str = ""
    teaser: str = ""
    button_label: str = "Ver planta transitoria ↗"
    link: str = ""
    steps: list[WorkflowStep]


class AgreementItem(Base):
    text: Rich


class Agreement(BlockBase):
    type: Literal["agreement"] = "agreement"
    heading: str
    cutoff: str
    avg: float
    color: Color = "auto"
    viz: Viz = "ring"             # anillo (original) u otro gráfico
    summary: Rich
    milestone_date: str
    milestone: list[str]
    progress: list[str]
    watch: list[str]
    table: Optional[Table] = None


class Activity(Base):
    measure: str
    name: str
    frequency: str
    pct: float = Field(ge=0, le=100)
    date: str
    note: str = ""
    value: str = ""               # "$ 151.272.800"


class Activities(BlockBase):
    type: Literal["activities"] = "activities"
    items: list[Activity]
    budget: str = ""              # "$ 844.784.981"
    total: str = ""               # vacío = suma de actividades
    total_label: str = "Proyección PAA"
    efr_measure: str = "EFR"      # medida que se agrupa como "MEDIDAS EFR"; el resto es "ACUERDO SINDICAL"


class Budget(BlockBase):
    type: Literal["budget"] = "budget"
    source: str                   # id de un bloque activities
    viz: BudgetViz = "donut"      # dona (original) u otro gráfico del % frente al presupuesto


class CalendarBlock(BlockBase):
    type: Literal["calendar"] = "calendar"
    source: str                   # id de un bloque activities
    default_month: Optional[str] = None  # "2026-12"


class Proposals(BlockBase):
    """Cotizaciones de Bienestar (vacaciones, bonos, anchetas, velitas)."""
    type: Literal["proposals"] = "proposals"
    show: list[Literal["vacations", "bonus", "ancheta", "velitas"]] = ["ancheta", "velitas"]
    ancheta_title: str = "PROPUESTAS · Anchetas"
    velitas_title: str = "PROPUESTAS · Kit de velitas"
    vacations: list[list[str]] = []
    vacations_value: str = ""
    bonus: list[list[str]] = []
    bonus_label: str = "TOTAL"
    bonus_total: str = ""
    ancheta: list[list[str]] = []
    ancheta_media: Optional[Media] = None
    velitas: list[list[str]] = []
    velitas_media: Optional[Media] = None
    velitas_note: str = ""


ChartKind = Literal[
    "bar", "hbar", "stacked", "stacked100", "line", "area", "stacked_area", "combo", "lollipop",
    "pie", "donut", "radialbar", "gauge", "bullet", "radar", "scatter", "bubble", "waterfall", "funnel",
    "candles", "heatmap", "treemap", "timeline", "gantt",
    "hstacked", "step", "pareto", "histogram", "pyramid", "rose", "waffle", "pictogram", "slope", "dumbbell", "bump",
    "hemicycle", "kpi", "calendar", "sankey"]


class Point(Base):
    x: float
    y: float
    r: float = 0          # tamaño (solo burbujas)
    label: str = ""


class Series(Base):
    name: str
    values: list[float] = []
    color: Color = "auto"
    kind: Optional[Literal["bar", "line"]] = None   # solo en «combinado»
    points: list[Point] = []                         # dispersión y burbujas
    ohlc: list[list[float]] = []                     # velas: [apertura, máximo, mínimo, cierre] por etiqueta


class Event(Base):
    label: str
    start: str                  # AAAA-MM-DD
    end: str = ""               # vacío = hito de un solo día
    text: str = ""
    color: Color = "auto"
    done: Optional[float] = None   # avance 0-100 (cronograma)
    value: Optional[float] = None  # intensidad (calendario de actividad); vacío = 1


class Link(Base):
    source: str
    target: str
    value: float


class Chart(BlockBase):
    """Gráficos de todo tipo, dibujados en SVG dentro del informe."""
    type: Literal["chart"] = "chart"
    kind: ChartKind
    labels: list[str] = []
    series: list[Series] = []
    events: list[Event] = []                 # línea de tiempo, cronograma y calendario
    links: list[Link] = []                   # flujos (sankey)
    bins: int = 0                            # histograma: número de intervalos (0 = automático)
    unit: str = ""
    target: list[float] = []                 # metas (bullet) o meta única
    max: Optional[float] = None              # tope del medidor / anillos
    totals: list[int] = []                   # cascada: índices de etiquetas que son totales
    forecast: int = 0                        # periodos a proyectar con tendencia lineal
    forecast_labels: list[str] = []
    projection_from: Optional[int] = None    # desde este índice los datos son proyección (línea punteada)
    height: int = 320
    show_legend: bool = True
    show_values: bool = True
    lower_is_better: bool = False            # indicadores/pendiente/mancuernas: bajar es bueno (verde)
    caption: str = ""


class MediaBlock(BlockBase):
    """Imagen, video o audio incrustado (el archivo vive en el servidor de media)."""
    type: Literal["media"] = "media"
    media: Media


DISPOSICIONES = Literal["una-columna", "dos-filas", "dos-columnas", "tres-columnas", "cuatro-cuadros", "destacado-izquierda", "destacado-derecha", "barra-lateral", "banda-superior", "banda-inferior",
                        "cabecera-y-tres", "seis-mosaico", "mosaico-asimetrico", "centro-y-lados", "enfoque-y-franja", "esquinas", "escalera"]


FONDOS_MOSAICO = Literal["tarjeta", "plano", "azul", "amarillo", "rojo", "tinta"]


class Grid(BlockBase):
    """Reparte bloques en columnas."""
    type: Literal["grid"] = "grid"
    ratio: list[float] = [1, 1]
    columns: list[list["Block"]]
    disposicion: Optional[DISPOSICIONES] = None   # si se elige una, las columnas pasan a ser las zonas de ese diseño (mosaico Tricolor): cada zona lleva casillas de cualquier tipo
    fondos: Optional[list[FONDOS_MOSAICO]] = None # fondo de cada zona del mosaico, en orden (las que falten quedan en «tarjeta»)
    espacio: Optional[int] = Field(None, ge=0, le=48)  # (14 si no se indica) separación entre zonas, en px

    @model_validator(mode="after")
    def _zonas(self):
        if self.disposicion:   # el mosaico siempre tiene una lista de casillas por cada zona del diseño
            from .slides import DISENOS
            n = DISENOS[self.disposicion][3]
            while len(self.columns) < n:
                self.columns.append([])
        return self


class Group(BlockBase):
    """Agrupa casillas: se puede mover entera o por partes, y se desagrupa cuando se quiera."""
    type: Literal["group"] = "group"
    blocks: list["Block"] = []


class BannerCount(Base):
    value: Union[str, int, float] = 0     # cifra; si es un número cuenta hacia arriba al aparecer
    label: str = ""


class BannerBlock(BlockBase):
    """Banner de sección: foto grande con rótulo, título (con parte resaltada), subtítulo y cifras; greca dorada animada y barra tricolor al pie.
    El título es el campo Título; «accent» es la parte final que sale en amarillo."""
    type: Literal["banner"] = "banner"
    kicker: str = ""                      # rótulo pequeño sobre el título
    accent: str = ""                      # parte del título que sale en amarillo (va después del Título)
    subtitle: str = ""
    image: str = ""                       # foto de fondo; vacío = la foto del palacio del informe (Diseño → foto del palacio)
    counters: list[BannerCount] = []
    greca: bool = True                    # franja de greca dorada animada
    tricolor: bool = True                 # barra amarillo-azul-rojo al pie


class PopupBlock(BlockBase):
    """Ventana emergente: una tarjeta, botón o texto que, al hacer clic, abre un panel flotante con las casillas que pongas adentro."""
    type: Literal["popup"] = "popup"
    label: str = "Ver detalle"            # texto de la tarjeta o del botón
    teaser: str = ""                      # frase corta bajo el rótulo (solo en la tarjeta)
    icon: str = "▤"                       # símbolo o emoji de la tarjeta
    variant: Literal["tarjeta", "boton", "texto"] = "tarjeta"
    size: Literal["pequena", "mediana", "grande", "completa"] = "mediana"
    modal_title: str = ""                 # título dentro de la ventana; vacío = el rótulo
    blocks: list["Block"] = []


# ───────────────────────── diapositivas (presentación 16:9 con la apariencia «Modelo efr») ─────────────────────────
class SlPar(Base):
    k: str = ""         # letra, ícono o rótulo corto
    label: str = ""


class SlPaso(Base):
    k: str = ""         # letra del paso (P, H, V, A…)
    label: str = ""
    text: str = ""      # texto que aparece al pasar el cursor sobre el paso


class SlHito(Base):
    date: str = ""
    title: str = ""
    text: str = ""


class SlTarjeta(Base):
    n: str = ""
    title: str = ""
    text: str = ""


class SlRecurso(Base):
    title: str = ""
    corto: str = ""                  # nombre corto para la leyenda de la dona (vacío = el título)
    text: str = ""
    value: Optional[float] = None    # monto; vacío = el total del escenario alto de la ventana de detalle
    color: str = Hex                 # color de la porción de la dona (vacío = automático)
    abre: Literal["", "detalle", "imagen"] = ""   # botón que abre el detalle de la proyección o una imagen (p. ej. una calculadora)
    boton: str = ""                  # texto del botón
    imagen: str = ""                 # imagen que abre el botón (enlace o archivo)


class SlFila(Base):
    title: str = ""
    nota: str = ""                   # supuestos (se muestran al hacer clic)
    base: float = 0
    alto: float = 0


class SlDetalle(Base):
    kicker: str = ""
    title: str = ""
    base_label: str = "Escenario base"
    alto_label: str = "Escenario alto"
    filas: list[SlFila] = []
    total_title: str = "Total simulado"
    total_nota: str = ""
    source: str = ""


class SlPortada(Base):
    type: Literal["portada"] = "portada"
    kicker: str = ""
    title: str = "Título de la presentación"     # *palabra* = resaltada · línea nueva = salto
    text: str = ""
    meta: str = ""
    image: str = ""
    nombre: str = "Portada"


class SlContexto(Base):
    type: Literal["contexto"] = "contexto"
    kicker: str = ""
    title: str = "Título de la diapositiva"
    text: str = ""                                 # párrafos separados por una línea en blanco; **negrilla**, *resaltado*
    niveles_titulo: str = ""
    niveles_nota: str = ""
    niveles: list[SlPar] = []
    pilares_titulo: str = ""
    pilares: list[SlPar] = []
    pasos_titulo: str = ""
    pasos: list[SlPaso] = []
    source: str = ""
    nombre: str = "Contexto"


class SlCronologia(Base):
    type: Literal["cronologia"] = "cronologia"
    kicker: str = ""
    title: str = "Título de la diapositiva"
    items: list[SlHito] = []
    tarjetas_titulo: str = ""
    tarjetas: list[SlTarjeta] = []
    source: str = ""
    nombre: str = "Cronología"


class SlRecursos(Base):
    type: Literal["recursos"] = "recursos"
    kicker: str = ""
    title: str = "Proyección de recursos"
    items: list[SlRecurso] = []
    total_label: str = "Total"
    detalle: Optional[SlDetalle] = None
    source: str = ""
    nombre: str = "Recursos"



class SlCriterio(Base):
    title: str = ""
    relevante: bool = False
    objetivo: str = ""
    porque: str = ""                 # justificación (por qué es o no relevante)
    rutas: str = ""                  # rutas o políticas del MIPG asociadas (opcional)


class SlDimension(Base):
    n: str = ""                      # número de la dimensión
    icon: str = "📌"
    color: str = Hex                 # color del círculo (vacío = automático)
    title: str = ""
    politica: str = ""               # política asociada (opcional)
    vacio: str = "Ninguno de los criterios analizados corresponde a esta dimensión."
    criterios: list[SlCriterio] = []


class SlDimensiones(Base):
    type: Literal["dimensiones"] = "dimensiones"
    kicker: str = ""
    title: str = "Dimensiones"
    text: str = ""                   # frase bajo el título
    items: list[SlDimension] = []
    nombre: str = "Dimensiones"


class SlFactor(Base):
    title: str = ""
    consideracion: str = ""
    respuesta: str = "NO"            # SI, NO, SI/NO u otro texto corto
    notas: str = ""                  # viñetas extra para la ventana, una por línea (opcional)
    color: str = Hex


class SlFactores(Base):
    type: Literal["factores"] = "factores"
    kicker: str = ""
    title: str = "Factores"
    text: str = ""
    items: list[SlFactor] = []
    nombre: str = "Factores"


class SlRubro(Base):
    title: str = ""
    value: float = 0
    notas: str = ""                  # viñetas extra para la ventana, una por línea (opcional)
    color: str = Hex


class SlPresupuesto(Base):
    type: Literal["presupuesto"] = "presupuesto"
    kicker: str = ""
    title: str = "Presupuesto"
    text: str = ""
    items: list[SlRubro] = []
    total_label: str = "TOTAL"
    nombre: str = "Presupuesto"


# ── diapositivas del tema Tricolor (la apariencia de la landing de Comunicación Interna) ──
class SlCifra(Base):
    valor: float = 0
    sufijo: str = ""                 # « %», «+»…
    label: str = ""
    icon: str = Field("", json_schema_extra={"x-iconos": True})                   # nombre de un ícono del catálogo (vacío = sin ícono)
    color: Literal["blue", "yellow", "red"] = "blue"
    barra: Optional[float] = None    # 0-100; vacío = proporcional a la cifra más alta


class SlBarra(Base):
    label: str = ""
    valor: float = Field(0, ge=0, le=100)   # porcentaje 0-100
    color: Literal["blue", "yellow", "red"] = "blue"


class SlCifras(Base):
    type: Literal["cifras"] = "cifras"
    kicker: str = ""
    title: str = "Cifras clave"
    text: str = ""
    items: list[SlCifra] = []
    # Opcional: una columna de porcentajes con barra a la izquierda (cifras a la derecha). Vacía = solo cifras.
    izq_titulo: str = ""
    izq_texto: str = ""
    porcentajes: list[SlBarra] = []
    der_titulo: str = ""
    der_texto: str = ""
    nota: str = ""                   # recuadro con borde amarillo al pie
    source: str = ""
    nombre: str = "Cifras"


class SlCanal(Base):
    nombre: str = ""
    icon: str = Field("star", json_schema_extra={"x-iconos": True})
    color: Literal["blue", "yellow", "red"] = "blue"
    etiqueta: str = ""               # vacío = «Existe», «Se refuerza» o «Nuevo» según el color
    texto: str = ""
    color_propio: str = Hex           # un color a tu gusto (#RRGGBB) para este nodo y su línea; vacío = el de «color»
    linea: Literal["auto", "solida", "punteada", "trazos", "ninguna"] = "auto"   # cómo se ve la línea hacia el centro (auto = punteada solo en los rojos)
    grosor: Literal["fina", "media", "gruesa"] = "media"                          # grosor de la línea


class SlCanales(Base):
    type: Literal["canales"] = "canales"
    kicker: str = ""
    title: str = "Cada canal tiene su papel"
    text: str = ""
    centro: str = "Información institucional"
    items: list[SlCanal] = []
    leyenda_azul: str = "Existe"
    leyenda_amarillo: str = "Se refuerza o se incorpora"
    leyenda_rojo: str = "Nuevo"
    source: str = ""
    nombre: str = "Canales"


class SlCambio(Base):
    n: str = ""
    icon: str = Field("star", json_schema_extra={"x-iconos": True})
    title: str = ""
    text: str = ""
    resultado: str = ""              # «Resultado esperado»: se muestra aparte, en pequeño
    color: Literal["blue", "yellow", "red"] = "blue"


class SlCambios(Base):
    type: Literal["cambios"] = "cambios"
    kicker: str = ""
    title: str = "Cuatro cambios"
    text: str = ""
    items: list[SlCambio] = []
    resultado_label: str = "Resultado esperado"
    source: str = ""
    nombre: str = "Cambios"


class SlNecesidad(Base):
    icon: str = Field("star", json_schema_extra={"x-iconos": True})
    etiqueta: str = ""               # quién o qué (OTSI, Dependencias…)
    title: str = ""
    text: str = ""
    color: Literal["blue", "yellow", "red"] = "blue"


class SlPendiente(Base):
    title: str = ""
    text: str = ""


class SlNecesidades(Base):
    type: Literal["necesidades"] = "necesidades"
    kicker: str = ""
    title: str = "Lo que el plan necesita"
    text: str = ""
    items: list[SlNecesidad] = []
    pendientes_titulo: str = ""
    pendientes: list[SlPendiente] = []
    source: str = ""
    nombre: str = "Necesidades"


# ── diapositivas dinámicas: gráficos y alertas con filtro ──
class SlPunto(Base):
    label: str = ""
    valor: float = 0
    color: Literal["auto", "blue", "yellow", "red"] = "auto"
    meta: Optional[float] = None     # solo en «bullet»: la meta de esa fila


class SlGrafico(Base):
    type: Literal["grafico"] = "grafico"
    kicker: str = ""
    title: str = "Gráfico"
    text: str = ""
    tipo: Literal["barras", "dona", "medidor", "linea", "horizontal", "apilada", "embudo", "waffle", "radar", "cascada", "bullet"] = "barras"   # barras · dona (reparto) · medidor (porcentajes) · línea (evolución) · horizontal (ranking, con meta) · apilada (una barra repartida) · embudo (pasos que se reducen) · waffle (100 cuadros) · radar (3 a 8 ejes, valores sobre «maximo») · cascada (suben y bajan; el último rótulo se calcula como «Total») · bullet (cada fila con su «meta»)
    items: list[SlPunto] = []
    unidad: str = ""                 # « %», « días»… se escribe después de cada valor
    maximo: float = 100              # medidor: valor que llena el arco
    meta: Optional[float] = None     # barras y línea: raya de meta
    meta_label: str = "Meta"
    nota: str = ""
    source: str = ""
    nombre: str = "Gráfico"


class SlAlerta(Base):
    titulo: str = ""
    nivel: Literal["alto", "medio", "bajo"] = "medio"
    situacion: str = ""
    acciones: str = ""
    avance: float = 0                # 0 a 100
    cierre: str = ""                 # fecha proyectada de cierre
    responsable: str = ""


class SlAlertas(Base):
    type: Literal["alertas"] = "alertas"
    kicker: str = ""
    title: str = "Alertas y riesgos"
    text: str = ""
    items: list[SlAlerta] = []
    source: str = ""
    nombre: str = "Alertas"


class SlTabla(Base):
    """Tabla con orden (clic en el encabezado) y buscador. Cada fila es una lista de textos, uno por columna; los niveles «Alto», «Medio» y «Bajo» salen como etiqueta de color."""
    type: Literal["tabla"] = "tabla"
    kicker: str = ""
    title: str = "Tabla"
    text: str = ""
    columnas: list[str] = []
    filas: list[list[str]] = []
    buscar: bool = True
    nota: str = ""
    source: str = ""
    nombre: str = "Tabla"


class SlTarjeta(Base):
    titulo: str = ""
    texto: str = ""
    responsable: str = ""
    fecha: str = ""


class SlColumna(Base):
    titulo: str = "Por hacer"
    color: Literal["blue", "yellow", "red", "auto"] = "auto"
    tarjetas: list[SlTarjeta] = []


class SlTablero(Base):
    """Tablero de actividades por estado: cada tarjeta se pasa a la columna siguiente con su botón (en la presentación; no se guarda)."""
    type: Literal["tablero"] = "tablero"
    kicker: str = ""
    title: str = "Tablero de actividades"
    text: str = ""
    columnas: list[SlColumna] = []
    source: str = ""
    nombre: str = "Tablero"


class SlPestana(Base):
    titulo: str = ""
    icon: str = Field("star", json_schema_extra={"x-iconos": True})
    texto: str = ""
    puntos: list[str] = []


class SlPestanas(Base):
    """Pestañas verticales con ícono: al tocar una se cambia el detalle de la derecha."""
    type: Literal["pestanas"] = "pestanas"
    kicker: str = ""
    title: str = "Pestañas"
    text: str = ""
    items: list[SlPestana] = []
    source: str = ""
    nombre: str = "Pestañas"


class SlCheck(Base):
    texto: str = ""
    hecho: bool = False
    responsable: str = ""


class SlChecklist(Base):
    """Lista de verificación: cada casilla se marca con un toque y el avance se recalcula en vivo."""
    type: Literal["checklist"] = "checklist"
    kicker: str = ""
    title: str = "Lista de verificación"
    text: str = ""
    items: list[SlCheck] = []
    source: str = ""
    nombre: str = "Lista"


class SlTarea(Base):
    label: str = ""
    desde: int = 1                   # número del periodo donde empieza (1 = el primero)
    hasta: int = 1                   # número del periodo donde termina (incluido)
    avance: float = 0                # 0 a 100
    responsable: str = ""
    color: Literal["auto", "blue", "yellow", "red"] = "auto"


class SlGantt(Base):
    """Cronograma: periodos en columnas (meses, semanas…) y una barra por actividad con su avance."""
    type: Literal["gantt"] = "gantt"
    kicker: str = ""
    title: str = "Cronograma"
    text: str = ""
    periodos: list[str] = []
    items: list[SlTarea] = []
    hoy: int = 0                     # número del periodo donde va la raya de «hoy» (0 = sin raya)
    nota: str = ""
    source: str = ""
    nombre: str = "Cronograma"


class SlCalor(Base):
    """Mapa de calor: una fila por grupo o tema, una columna por mes o nivel; más oscuro = más alto."""
    type: Literal["calor"] = "calor"
    kicker: str = ""
    title: str = "Mapa de calor"
    text: str = ""
    filas: list[str] = []
    columnas: list[str] = []
    valores: list[list[float]] = []   # valores[fila][columna]
    unidad: str = ""
    nota: str = ""
    source: str = ""
    nombre: str = "Mapa de calor"


class SlSemaforo(Base):
    titulo: str = ""
    nivel: Literal["alto", "medio", "bajo"] = "medio"   # alto = rojo · medio = amarillo · bajo = verde
    situacion: str = ""
    apoyo: str = ""


class SlSemaforos(Base):
    """Semáforo de riesgos por grupo: al tocar una tarjeta cambia de luz y los contadores se recalculan (solo mientras se presenta)."""
    type: Literal["semaforo"] = "semaforo"
    kicker: str = ""
    title: str = "Semáforo de riesgos"
    text: str = ""
    items: list[SlSemaforo] = []
    source: str = ""
    nombre: str = "Semáforo"


class SlComp(Base):
    titulo: str = ""
    antes: str = ""
    despues: str = ""
    valor_antes: Optional[float] = None    # opcional: una cifra para cada lado; sale con la diferencia
    valor_despues: Optional[float] = None
    unidad: str = ""


class SlAntesDespues(Base):
    """Antes y después: una fila por tema, con texto y cifra opcional de cada lado; el selector muestra Antes, Después o los dos."""
    type: Literal["antesdespues"] = "antesdespues"
    kicker: str = ""
    title: str = "Antes y después"
    text: str = ""
    etiqueta_antes: str = "Antes"
    etiqueta_despues: str = "Después"
    items: list[SlComp] = []
    mejor_es_menor: bool = False     # si es cierto, bajar la cifra se pinta como mejora (días de respuesta, pendientes…)
    source: str = ""
    nombre: str = "Antes y después"


class SlHito(Base):
    fecha: str = ""
    titulo: str = ""
    texto: str = ""
    grupo: str = ""                  # con él se arman los filtros; vacío = sin grupo
    color: Literal["auto", "blue", "yellow", "red"] = "auto"


class SlHitos(Base):
    """Línea de tiempo con filtro por grupo: los botones salen de los grupos que escribas en los hitos."""
    type: Literal["hitos"] = "hitos"
    kicker: str = ""
    title: str = "Línea de tiempo"
    text: str = ""
    items: list[SlHito] = []
    source: str = ""
    nombre: str = "Hitos"




class SlZona(Base):
    """Un bloque de contenido dentro de un diseño. «tipo» decide qué muestra; «fondo», cómo se pinta."""
    tipo: Literal["texto", "cifra", "lista", "tarjeta", "cita", "imagen", "video", "barras", "pasos", "grafico", "semaforo", "bloque"] = "texto"
    fondo: Literal["tarjeta", "plano", "azul", "amarillo", "rojo", "tinta"] = "tarjeta"
    titulo: str = ""
    texto: str = ""
    valor: float = 0                 # cifra
    sufijo: str = ""                 # cifra: « %», « días»…
    icon: str = Field("star", json_schema_extra={"x-iconos": True})               # tarjeta
    items: list[str] = []            # lista y pasos
    puntos: list[SlPunto] = []       # barras
    grafico: Literal["barras", "horizontal", "apilada", "dona", "waffle", "embudo", "linea", "cascada", "radar", "bullet", "medidor"] = "dona"   # grafico: clase de gráfico (usa «puntos» y «unidad»)
    luces: list[SlSemaforo] = []     # semaforo: una tarjeta por riesgo (la luz cambia al tocarla)
    unidad: str = ""                 # barras y gráfico
    imagen: str = ""                 # imagen: enlace o «@palacio:clave»
    video: str = ""                  # video: enlace de YouTube o Vimeo, o archivo .mp4/.webm
    bloque: dict = {}                # bloque: cualquier pieza del informe (podio, gráfico, infografía, cifras…) dibujada dentro de la zona
    boton: str = ""                  # texto de un botón en la zona que abre una ventana (modal); vacío = sin botón
    ventana_titulo: str = ""         # título de esa ventana
    ventana: str = ""                # contenido de la ventana: cada línea una fila y las columnas separadas con « | » (la primera línea es el encabezado); sin « | » se muestra como texto
    tam: int = Field(100, ge=50, le=300)   # tamaño del texto de esta zona, en % (100 = normal)
    extras: list["SlZona"] = []       # más cosas apiladas en la MISMA zona, debajo de la principal: cada una con su tipo, su texto y su color de fondo


class SlDiseno(Base):
    """Diapositiva de diseño libre: eliges una de 17 disposiciones (dos columnas, mosaico, barra lateral…) y llenas sus zonas, en orden, con textos, cifras, listas, tarjetas, citas, imágenes, barras o pasos."""
    type: Literal["diseno"] = "diseno"
    kicker: str = ""
    title: str = ""
    text: str = ""
    disposicion: DISPOSICIONES = "dos-columnas"
    zonas: list[SlZona] = []
    source: str = ""
    nombre: str = "Diseño"


Slide = Annotated[Union[SlPortada, SlContexto, SlCronologia, SlRecursos, SlDimensiones, SlFactores, SlPresupuesto, SlCifras, SlCanales, SlCambios, SlNecesidades, SlGrafico, SlAlertas, SlTabla, SlTablero, SlPestanas, SlChecklist, SlGantt, SlCalor, SlSemaforos, SlAntesDespues, SlHitos, SlDiseno], Field(discriminator="type")]


class InfoItem(Base):
    label: str = ""
    value: float = 0                 # cifra principal (porcentaje, conteo o cantidad, según el tipo)
    total: float = 0                 # tope (0 = el propio del tipo: 100 en porcentajes) o, en pictogramas, cuánto vale cada ícono
    text: Rich = ""
    icon: str = Field("", json_schema_extra={"x-iconos": True})   # nombre de la librería de íconos (ver /api/iconos); vacío = el predeterminado del tipo
    color: Color = "blue"
    extra: str = ""                  # cinta, fecha, nombre o dato corto según el tipo
    prefix: str = ""
    suffix: str = ""


InfoKind = Literal["poster", "medalla", "personas", "cien", "pictograma", "recorrido", "escalera", "embudo", "versus", "termometro", "vaso", "velocimetro", "podio"]


class Infografia(BlockBase):
    """Piezas visuales y lúdicas para cifras: tarjetas tipo póster, personas y proporciones, recorridos y comparativos."""
    type: Literal["infografia"] = "infografia"
    kind: InfoKind = "poster"
    items: list[InfoItem] = []
    icon: str = Field("", json_schema_extra={"x-iconos": True})   # ícono por defecto de todos los elementos
    unit: str = ""
    caption: str = ""
    lower_is_better: bool = False    # «versus»: que baje es bueno (verde)


LienzoTipo = Literal["forma", "flecha", "icono", "texto", "imagen", "web"]
LienzoForma = Literal["rect", "redondeado", "circulo", "rombo", "hexagono", "triangulo", "estrella", "cilindro", "documento", "nube", "pastilla", "chevron"]


class LienzoItem(BaseModel):
    """Un elemento del lienzo libre. Posición y tamaño en % del lienzo (x, w sobre el ancho; y, h sobre el alto). En las flechas (x, y) es el inicio y (x2, y2) el final."""
    id: str = ""
    kind: LienzoTipo = "forma"
    x: float = 10
    y: float = 10
    w: float = 20
    h: float = 14
    rot: float = 0
    shape: LienzoForma = "redondeado"
    text: Rich = ""
    icon: str = Field("", json_schema_extra={"x-iconos": True})
    color: Color = "blue"
    solid: bool = True               # forma: rellena (true) o solo contorno
    size: float = 100                # texto: tamaño relativo (%)
    align: Literal["left", "center", "right"] = "center"
    src: str = ""                    # imagen: ruta · web: dirección
    embed: bool = False              # web: incrustar la página en vez de mostrar una tarjeta con enlace
    x2: float = 40
    y2: float = 30
    curve: Literal["recta", "curva", "codo"] = "recta"
    head: Literal["fin", "ninguna", "ambos"] = "fin"
    dashed: bool = False
    link: str = ""


class Lienzo(BlockBase):
    """Lienzo libre tipo diagrama (como Visio): formas, flechas, íconos, textos, imágenes y elementos web ubicados donde se quiera."""
    type: Literal["lienzo"] = "lienzo"
    ratio: Literal["16:9", "4:3", "1:1", "21:9", "3:4"] = "16:9"
    items: list[LienzoItem] = []
    grid: bool = False
    panel: bool = True               # fondo de tarjeta
    caption: str = ""


class NodoItem(BaseModel):
    """Un nodo del mapa: un canal, un frente, una coordinación… que se conecta con el centro."""
    nombre: str
    icono: str = Field("", json_schema_extra={"x-iconos": True})
    color: Literal["blue", "yellow", "red"] = "blue"   # azul, amarillo o rojo (la leyenda dice qué significa cada uno)
    etiqueta: str = ""                  # chip del detalle (por ejemplo «Existe», «Nuevo»)
    texto: Rich = ""                    # detalle que se ve al tocar el nodo
    punteada: bool = False              # línea punteada hacia el centro (algo nuevo o pendiente)
    color_propio: str = Hex           # un color a tu gusto (#RRGGBB) para este nodo y su línea; vacío = el de «color»
    linea: Literal["auto", "solida", "punteada", "trazos", "ninguna"] = "auto"   # cómo se ve la línea hacia el centro (auto = según «punteada»)
    grosor: Literal["fina", "media", "gruesa"] = "media"                          # grosor de la línea


class MapaNodos(BlockBase):
    """Mapa interactivo: un centro y nodos alrededor; al tocar un nodo se ve su detalle."""
    type: Literal["mapa_nodos"] = "mapa_nodos"
    centro: str = "Centro"
    items: list[NodoItem] = []
    leyenda_azul: str = ""
    leyenda_amarillo: str = ""
    leyenda_rojo: str = ""


class AcordeonItem(BaseModel):
    titulo: str
    texto: Rich = ""


class Acordeon(BlockBase):
    """Lista de títulos que se abren para mostrar su detalle (por ejemplo líneas de acción con su resultado esperado)."""
    type: Literal["acordeon"] = "acordeon"
    items: list[AcordeonItem] = []
    numerar: bool = True
    abierto: int = Field(0, ge=-1)      # cuál viene abierto (0 = el primero, -1 = ninguno)
    unico: bool = True                  # al abrir uno se cierra el anterior


class Icono(BlockBase):
    """Un ícono suelto para arrastrar donde se quiera: solo, con un rótulo o dentro de una forma de color."""
    type: Literal["icono"] = "icono"
    icono: str = Field("star", json_schema_extra={"x-iconos": True})
    color: Literal["blue", "yellow", "red", "navy", "green"] = "blue"
    color_propio: str = Hex           # un color a tu gusto (#RRGGBB); vacío = el de «color»
    forma: Literal["ninguna", "circulo", "cuadrado", "anillo"] = "circulo"   # lo que va detrás del ícono
    tamano: Literal["pequeno", "mediano", "grande", "enorme"] = "mediano"
    texto: str = ""                    # rótulo debajo o al lado (opcional)
    posicion_texto: Literal["abajo", "derecha"] = "abajo"
    alinear: Literal["izquierda", "centro", "derecha"] = "centro"


class SlidesBlock(BlockBase):
    """Presentación de diapositivas 16:9 con flechas, puntos y animaciones (la apariencia del «Modelo efr»). Cada diapositiva es de un tipo
    (portada, contexto, cronología, recursos, dimensiones, factores o presupuesto) y se edita por campos; se abre dentro de la página y también al imprimir/exportar."""
    type: Literal["slides"] = "slides"
    slides: list[Slide] = []
    logo: str = ""                       # logo de la esquina (vacío = el de Presidencia)
    pie: str = "www.presidencia.gov.co"  # franja amarilla al pie
    estilo: Literal["papel", "noche", "amarillo", "azul", "suave", "moderno", "editorial", "afiche"] = "papel"  # solo con tema «tricolor»: papel (claro, letra ancha) · noche (tinta) · amarillo · azul (bandera) · suave (celeste, esquinas redondas) · moderno (blanco, fino) · editorial (serif) · afiche (bordes gruesos, sombra dura)
    alto: Optional[int] = Field(None, ge=150, le=1600)          # pieza suelta: alto fijo del marco en px, en lugar de la proporción 16:9 (si el contenido no cabe, el marco crece solo hasta que quepa)
    ajustar: bool = False                # pieza suelta: el alto se ajusta al contenido (las filas no se estiran para llenar un 16:9), para que las casillas con poca información no queden enormes
    solo: bool = False                   # una pieza suelta dentro de una página normal: sin flechas ni puntos, ocupa el ancho de su columna en proporción 16:9 (se usa con una sola diapositiva)
    tema: Literal["oscuro", "beige", "claro", "tricolor"] = "oscuro"  # tricolor = la landing de Comunicación Interna (papel claro, tinta, franja de la bandera, letra Anybody) · oscuro = azul noche (original) · beige = beige y azul claro · claro = blanco y azul hielo; ambos claros con texto azul marino


Block = Annotated[
    Union[
        StatGrid, RowList, NoteList, CardList, RingCard, StatusList, NumberedCards, StepCards,
        LinkCards, Gallery, Table, Plants, Workflow, Agreement, Activities, Budget,
        CalendarBlock, Proposals, Chart, MediaBlock, Grid, Group, PlantCard, Callout, Heading, TextBlock, LinkBlock, AgendaBlock, PopupBlock, HtmlBlock, BannerBlock, SlidesBlock, Infografia, Lienzo, MapaNodos, Acordeon, Icono,
    ],
    Field(discriminator="type"),
]


# ───────────────────────── secciones e informe ─────────────────────────
class HomeCard(Base):
    title: str = ""
    columns: int = 0              # 0 = automático
    stats: list[Stat] = []
    text: str = ""
    tag: str = ""
    tag_tone: Literal["red", "green"] = "red"
    hidden: bool = False          # no se muestra en Inicio (el botón de la sección sigue)
    image: str = ""               # foto de fondo del panel (estilo de Inicio «galería»): URL o imagen incrustada
    cols_ancho: Optional[int] = Field(None, ge=2, le=3)         # cuántas columnas ocupa la tarjeta en la cuadrícula de Inicio (vacío = una)
    alto_min: Optional[int] = Field(None, ge=1, le=1200)        # alto mínimo en px (vacío = el automático; las demás tarjetas de su fila se estiran igual)
    bg: Optional[str] = Field(None, pattern=r"^(#[0-9a-fA-F]{6})?$")   # color de fondo de la tarjeta (vacío = el del tema)
    fg: Optional[str] = Field(None, pattern=r"^(#[0-9a-fA-F]{6})?$")   # color del texto de la tarjeta (vacío = el del tema)
    radio: Optional[int] = Field(None, ge=0, le=80)             # redondeo de las esquinas en px
    relleno: Optional[int] = Field(None, ge=0, le=80)           # espacio interior en px
    sombra: Optional[Literal["suave", "media", "fuerte"]] = None


class ExtraHomeCard(HomeCard):
    """Tarjeta libre de Inicio, sin sección propia: puede llevar a una sección o ser solo informativa."""
    id: str = ""                  # identificador propio (para ordenar las tarjetas de Inicio)
    go: str = ""                  # id de la sección a la que lleva al hacer clic ('' = no lleva a ningún lado)
    modal: Optional["PopupBlock"] = None   # agrega un botón que abre esta ventana (p. ej. una presentación)


class SubTab(Base):
    id: str
    label: str
    blocks: list[Block] = []


class Tab(Base):
    id: str
    label: str
    blocks: list[Block] = []
    tabs: list[SubTab] = []       # sub-botones dentro de este botón (un nivel más)
    tema: Optional[Literal["navidad"]] = None   # tema visual solo para este botón
    intro: bool = True            # con tema: animación de entrada al abrir el botón
    intro_titulo: str = ""        # título de la intro (por defecto «Navidad en Presidencia»)
    intro_sub: str = ""           # subtítulo de la intro (por defecto, el nombre del botón)
    tren: bool = True             # con tema y sub-botones: los sub-botones son vagones de un tren con Santa, renos y duendes


class Fondo(Base):
    """Fondo de una página: foto con opacidad y un degradado encima."""
    src: str = ""                  # foto: enlace, archivo subido o «@palacio:clave»
    opacidad: int = Field(40, ge=0, le=100)      # opacidad de la foto, en %
    desenfoque: int = Field(0, ge=0, le=30)      # desenfoque de la foto, en px
    posicion: Literal["center", "top", "bottom", "left", "right"] = "center"
    ajuste: Literal["cover", "contain"] = "cover"
    color1: str = Hex              # degradado: color de inicio (vacío = sin degradado)
    color2: str = Hex              # degradado: color final (vacío = el de inicio, transparente)
    angulo: int = Field(180, ge=0, le=360)       # dirección del degradado, en grados
    opacidad_degradado: int = Field(70, ge=0, le=100)   # opacidad del degradado, en %


class Section(Base):
    id: str
    label: str                    # texto de la pestaña
    title: str
    subtitle: str = ""
    icon: Icon = "none"
    background: Optional[str] = None   # animación de fondo; None = la del icono
    hidden: bool = False
    fondo: Optional[Fondo] = None   # foto y degradado de fondo de esta página
    intro_corta: Optional[bool] = None   # vacío = sí; animación corta de esta sección antes de mostrar la información
    fondo_anim: Optional[Literal["red", "neuronal", "malla", "ondas", "pulsos", "lineas", "hexagonos", "ninguna"]] = None   # animación de fondo de esta sección (vacío = la propia de la sección)
    intro_estilo: Optional[Literal["foto", "puntos"]] = None   # estilo de la intro corta: «foto» (la de siempre) o «puntos» (red de puntos tricolor que arma una figura); vacío = «puntos» con la identidad Tricolor y «foto» en las demás
    intro_figura: Optional[str] = None   # figura que arman los puntos: nombre de un ícono de la biblioteca (por ejemplo «heart», «coins», «shield-check»); vacío = la propia del grupo
    intro_foto: Optional[str] = None   # foto de la intro: enlace, archivo o «@palacio:clave»; «ninguna» = sin foto; vacío = la foto automática de la sección
    cifras_titulo: Optional[bool] = None   # true = repetir bajo el título de la sección las cifras de su tarjeta de Inicio; vacío o false = no repetirlas (solo se ven en Inicio)
    home: Optional[HomeCard] = None
    blocks: list[Block] = []
    tabs: list[Tab] = []


class Alert(Base):
    group: str
    level: Level
    text: str


class Theme(Base):
    default: Literal["light", "dark"] = "light"
    layout: Literal["clasico", "lateral", "editorial", "tablero", "continuo", "ejecutivo", "libro", "cartilla", "resumen", "trend", "superejecutivo", "superejecutivo2", "superejecutivo3", "superejecutivo4"] = "clasico"   # diseño completo: menú, disposición y densidad
    look: Literal["institucional", "aire", "vidrio", "audaz", "suave", "revista"] = "institucional"   # estilo de las casillas, títulos y fondo
    cover: Literal["foto", "clasica", "aurora", "ondas", "malla", "palacio", "pixeles"] = "foto"   # animación de portada; "foto" = la original
    identidad: Literal["", "piedra", "moderno", "arena", "monocromo", "trio", "turquesa", "violeta", "lila", "petroleo", "corporativo", "cian", "celeste", "tricolor"] = ""   # identidad visual: forma, tipografía y adornos propios; vacío = la de siempre
    palace_url: str = ""
    ancho: Literal["estandar", "amplio", "extra", "completo"] = "estandar"   # ancho del contenedor de la página
    intros_seccion: bool = True   # intros cortas (≈2 s) al abrir cada sección
    red_fondo: bool = True   # red de puntos que se enlazan, muy sutil, detrás del contenedor de cada sección
    variante: Literal["estandar","v2","v3","v4","v5"] = "estandar"   # variación de densidad/disposición para los diseños que no son Super ejecutivo
    se_disposicion: Literal["pliego","equilibrado","estrecho","banda","invertido"] = "pliego"   # Super ejecutivo: cómo se reparten título y contenido
    titulo_foto: str = ""   # Super ejecutivo: foto de las páginas de título (enlace, archivo o «@palacio:clave»); vacío = la fachada de la Casa de Nariño; «ninguna» = sin foto
    flipbook: bool = False   # funcionamiento de flipbook en cualquier diseño: hoja que se voltea, flechas laterales y barra de páginas
    home: Literal["clasico", "galeria"] = "clasico"   # estilo de Inicio: tarjetas clásicas o panorama de paneles con foto
    logo_dark: str = ""
    logo_light: str = ""
    intro_word: str = "Presentación"
    portada_velo: int = 75   # portada: cuánto se oscurece la foto (0–100 %; 75 = el velo de siempre)
    portada_tam: int = 100   # portada: tamaño de la palabra del título (20–150 %)
    portada_puntos: bool = True   # portada: red de puntos animada encima de la foto
    portada_entrada: bool = True  # False = el informe abre directo, sin la portada animada ni su botón «Portada»

    @field_validator("portada_velo", "portada_tam", mode="before")
    @classmethod
    def _portada_rango(cls, v, info):
        """Si el valor viene vacío, raro o fuera de rango, se acomoda en vez de rechazar el informe."""
        lo, hi, por_defecto = (0, 100, 75) if info.field_name == "portada_velo" else (20, 150, 100)
        try:
            v = int(float(v))
        except (TypeError, ValueError):
            return por_defecto
        return por_defecto if v == 0 and info.field_name == "portada_tam" else max(lo, min(hi, v))
    palette: Literal["presidencia", "oceano", "bosque", "vino", "grafito", "atardecer"] = "presidencia"
    primary: str = Hex     # color principal propio (reemplaza al de la paleta)
    accent: str = Hex      # color de acento propio
    font: Literal["public", "sistema", "georgia", "verdana", "trebuchet", "mono"] = "public"


class Meta(Base):
    title: str
    subtitle: str
    org: str
    boss_role: str = "Jefe de Oficina"
    boss: str = ""
    tagline: str = ""
    hero_kicker: str = ""
    hero_title: str = ""
    hero_text: str = ""
    footer: str = ""
    share_url: str = ""
    theme: Theme = Theme()
    name: Optional[str] = None    # nombre en la lista de la barra lateral (si no, «título · subtítulo»); no cambia la portada
    show_alerts: bool = False
    show_home: bool = True        # False = se quita el botón Inicio y el informe abre en la primera sección
    alertas_bajo_titulo: bool = False   # las alertas salen como franja bajo el título de Inicio (conteo alto/medio/bajo) en vez de tarjeta en la cuadrícula
    thresholds: tuple[int, int, int] = (90, 80, 50)   # verde, amarillo, naranja; menos = rojo
    home_extra: list[ExtraHomeCard] = []   # tarjetas libres de Inicio agregadas a mano
    home_order: list[str] = []   # orden de las tarjetas de Inicio: id de sección, id de tarjeta libre, o «pt», «pres», «alertas»; las que no estén van al final en su orden normal
    home_hide: list[Literal["pt", "pres"]] = []   # tarjetas fijas de Inicio que se ocultan: planta transitoria, presupuesto
    hero_mode: Optional[Literal["grupos"]] = None   # None = planta y presupuesto; «grupos» = la cifra principal de cada grupo, tomada sola de su tarjeta de Inicio
    hero_stats: Optional[list[Stat]] = None   # cifras de arriba del Inicio escritas a mano; None = se calculan solas de las casillas
    texts: dict[str, str] = {}      # rótulos fijos de las casillas especiales que la persona cambió (clave → texto)


class Report(Base):
    schema_version: Literal["1.0"] = SCHEMA_VERSION
    meta: Meta
    sections: list[Section]
    alerts: list[Alert] = []


for _m in (Stat, ExtraHomeCard, Gallery, Grid, Group, PopupBlock, Section, Tab, Report):
    _m.model_rebuild()


def json_schema() -> dict:
    return Report.model_json_schema()
