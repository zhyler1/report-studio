"""20 plantillas de sección «modernas»: estructuras nuevas (cifra gigante, bento, línea de tiempo, antes/después, OKR, cierre…) armadas solo con las casillas que ya existen."""
from __future__ import annotations

E = "Escribe aquí"
CAT = "Modernas 2026"


def _t(i: str, name: str, desc: str, label: str, title: str, sub: str, blocks: list[dict]) -> dict:
    return {"id": f"b:m-{i}", "cat": CAT, "name": name, "desc": desc,
            "section": {"label": label, "title": title, "subtitle": sub, "icon": "none", "blocks": blocks}}


def _cols(*pares: tuple[str, str]) -> list[dict]:
    return [{"key": k, "label": l, "format": "text"} for k, l in pares]


MODERNAS: list[dict] = [
    _t("capitulo", "Portada de capítulo", "Un título grande, una frase y el mensaje de apertura", "Capítulo", "Título del capítulo", "",
       [{"type": "heading", "kicker": "CAPÍTULO 01", "title": "Lo que vamos a contar", "subtitle": "Una línea que dé contexto", "size": "grande", "align": "centro", "line": True},
        {"type": "callout", "heading": "En una frase", "text": "La idea que quieres que se quede en la cabeza de quien lo lea."}]),
    _t("cifra", "Una cifra gigante", "El dato del periodo en grande, con lo que significa", "Dato clave", "El dato del periodo", "Lo que hay que recordar",
       [{"type": "stat_grid", "items": [{"value": 0, "label": "Escribe qué mide esta cifra"}], "min_width": 480},
        {"type": "card_list", "title": "Por qué importa", "style": "plain", "span": "1/2", "items": [E, E]},
        {"type": "card_list", "title": "Qué sigue", "style": "checks", "span": "1/2", "items": [E, E]}]),
    _t("bento", "Bento de indicadores", "Tarjetas de distinto tamaño: cifras, anillo, gráfica y lectura", "Bento", "Panorama del periodo", "Todo en una vista",
       [{"type": "stat_grid", "items": [{"value": 0, "label": "Indicador 1"}, {"value": 0, "label": "Indicador 2"}, {"value": 0, "label": "Indicador 3"}]},
        {"type": "chart", "kind": "bar", "title": "Evolución", "span": "2/3", "labels": ["Mes 1", "Mes 2", "Mes 3", "Mes 4"], "series": [{"name": "Serie", "values": [10, 20, 30, 40]}]},
        {"type": "ring_card", "span": "1/3", "value": 65, "text": "Cumplimiento del periodo"},
        {"type": "callout", "span": "2/3", "heading": "Lectura", "text": "Qué dicen los números en una frase."},
        {"type": "card_list", "span": "1/3", "title": "Alertas", "style": "warn", "items": [E]}]),
    _t("antes", "Antes y después", "Dos columnas para mostrar el cambio y la cifra que lo prueba", "Cambio", "Antes y después", "Qué cambió y cuánto",
       [{"type": "card_list", "title": "Antes", "style": "warn", "span": "1/2", "items": [E, E, E]},
        {"type": "card_list", "title": "Después", "style": "checks", "span": "1/2", "items": [E, E, E]},
        {"type": "stat_grid", "items": [{"value": 0, "suffix": "%", "label": "Mejora lograda"}, {"value": 0, "label": "Tiempo ahorrado"}]}]),
    _t("tiempo", "Línea de tiempo", "Cuatro hitos con fecha, título y descripción", "Línea de tiempo", "Cómo ha avanzado", "Hitos del proceso",
       [{"type": "step_cards", "header": "HITOS", "items": [
           {"n": "01", "tag": "Hito", "date": "dd/mm", "title": "Primer hito", "text": E},
           {"n": "02", "tag": "Hito", "date": "dd/mm", "title": "Segundo hito", "text": E},
           {"n": "03", "tag": "Hito", "date": "dd/mm", "title": "Tercer hito", "text": E},
           {"n": "04", "tag": "Próximo", "date": "dd/mm", "title": "Cuarto hito", "text": E}]}]),
    _t("ruta", "Hoja de ruta por trimestres", "Cuatro bloques numerados para lo que viene", "Hoja de ruta", "Hoja de ruta", "Lo que viene",
       [{"type": "numbered_cards", "min_width": 220, "items": [
           {"n": "T1", "text": "Primer trimestre: " + E, "tone": "none"}, {"n": "T2", "text": "Segundo trimestre: " + E, "tone": "none"},
           {"n": "T3", "text": "Tercer trimestre: " + E, "tone": "none"}, {"n": "T4", "text": "Cuarto trimestre: " + E, "tone": "violet"}]},
        {"type": "callout", "heading": "Para lograrlo necesitamos", "text": "La decisión o el apoyo que destraba la ruta."}]),
    _t("preguntas", "Preguntas frecuentes", "Pregunta a la izquierda, respuesta y dónde verificar a la derecha", "Preguntas", "Preguntas frecuentes", "",
       [{"type": "row_list", "header": "PREGUNTAS", "columns": ["Pregunta", "Respuesta / dónde verificar"], "items": [
           {"n": 1, "title": "Primera pregunta", "text": E, "evidence": ""}, {"n": 2, "title": "Segunda pregunta", "text": E, "evidence": ""},
           {"n": 3, "title": "Tercera pregunta", "text": E, "evidence": ""}]}]),
    _t("opciones", "Comparar opciones", "Tabla de tres opciones y la recomendación", "Opciones", "Comparativo de opciones", "Para decidir",
       [{"type": "table", "title": "Opciones", "columns": _cols(("criterio", "Criterio"), ("a", "Opción A"), ("b", "Opción B"), ("c", "Opción C")),
         "rows": [{"criterio": "Costo", "a": "—", "b": "—", "c": "—"}, {"criterio": "Tiempo", "a": "—", "b": "—", "c": "—"}, {"criterio": "Riesgo", "a": "—", "b": "—", "c": "—"}]},
        {"type": "callout", "heading": "Recomendación", "text": "Qué opción propones y por qué, en dos líneas."}]),
    _t("semaforo", "Semáforo de estado", "Lista de procesos con su estado y el cumplimiento general", "Semáforo", "Estado de los procesos", "",
       [{"type": "status_list", "items": [{"value": "OK", "text": "Proceso uno: " + E, "color": "green"}, {"value": "Atención", "text": "Proceso dos: " + E, "color": "yellow"}, {"value": "Crítico", "text": "Proceso tres: " + E, "color": "red"}]},
        {"type": "ring_card", "value": 70, "text": "Cumplimiento general"}]),
    _t("unapagina", "Resumen de una página", "Cifras, tres columnas de contenido y cierre", "Resumen", "Resumen en una página", "Periodo",
       [{"type": "stat_grid", "items": [{"value": 0, "label": "Indicador 1"}, {"value": 0, "label": "Indicador 2"}, {"value": 0, "suffix": "%", "label": "Avance"}]},
        {"type": "card_list", "title": "Hecho", "style": "checks", "span": "1/3", "items": [E, E]},
        {"type": "card_list", "title": "En curso", "style": "plain", "span": "1/3", "items": [E, E]},
        {"type": "card_list", "title": "Riesgos", "style": "warn", "span": "1/3", "items": [E]},
        {"type": "callout", "heading": "Lo que necesito de ti", "text": "Una decisión o un apoyo concreto."}]),
    _t("cita", "Cita o mensaje destacado", "Una frase importante con su contexto", "Mensaje", "Mensaje del periodo", "",
       [{"type": "callout", "heading": "“La frase que quieres destacar”", "text": "Quién lo dijo y en qué contexto."},
        {"type": "text", "size": "grande", "text": "Desarrolla en un párrafo por qué este mensaje importa para el equipo."}]),
    _t("equipo", "Equipo y roles", "Quién hace qué, con fotos", "Equipo", "Nuestro equipo", "Roles y foco",
       [{"type": "table", "title": "Roles", "columns": _cols(("nombre", "Nombre"), ("rol", "Rol"), ("foco", "En qué se enfoca")),
         "rows": [{"nombre": "Nombre", "rol": "Cargo", "foco": E}, {"nombre": "Nombre", "rol": "Cargo", "foco": E}]},
        {"type": "gallery", "title": "Equipo", "cols": 4, "items": [{"kind": "image", "slot": f"persona-{i}.jpg", "src": "", "alt": f"Persona {i}", "caption": "Nombre", "height": 180} for i in range(1, 5)]}]),
    _t("editorial", "Galería editorial", "Fotos grandes en tres columnas con un texto de apoyo", "Galería", "Imágenes del periodo", "",
       [{"type": "gallery", "cols": 3, "items": [{"kind": "image", "slot": f"foto-{i}.jpg", "src": "", "alt": f"Foto {i}", "caption": "", "height": 260} for i in range(1, 4)]},
        {"type": "text", "text": "Cuenta en un párrafo lo que muestran estas imágenes."}]),
    _t("datolectura", "Gráfica con lectura", "Una gráfica grande y al lado qué significa", "Gráfica", "El dato y su lectura", "",
       [{"type": "chart", "kind": "line", "title": "Tendencia", "span": "2/3", "labels": ["Mes 1", "Mes 2", "Mes 3", "Mes 4", "Mes 5"], "series": [{"name": "Serie", "values": [12, 18, 15, 25, 30]}]},
        {"type": "card_list", "title": "Cómo leerla", "style": "plain", "span": "1/3", "items": [E, E, E]}]),
    _t("okr", "Metas y avance (OKR)", "Cada meta con su avance en barra y su fecha", "Metas", "Metas del periodo", "Avance por objetivo",
       [{"type": "table", "title": "Objetivos", "columns": [{"key": "meta", "label": "Meta", "format": "text"}, {"key": "avance", "label": "Avance", "format": "pct_bar"}, {"key": "cierre", "label": "Fecha", "format": "text"}, {"key": "estado", "label": "Estado", "format": "pill"}],
         "rows": [{"meta": "Meta 1", "avance": 40, "cierre": "dd/mm", "estado": "Medio"}, {"meta": "Meta 2", "avance": 75, "cierre": "dd/mm", "estado": "Bajo"}]}]),
    _t("riesgos", "Matriz de riesgos", "Riesgos con impacto, medida y responsable", "Riesgos", "Riesgos y medidas", "",
       [{"type": "table", "title": "Riesgos", "columns": [{"key": "riesgo", "label": "Riesgo", "format": "text"}, {"key": "impacto", "label": "Impacto", "format": "pill"}, {"key": "medida", "label": "Medida", "format": "text"}, {"key": "resp", "label": "Responsable", "format": "text"}],
         "rows": [{"riesgo": "Riesgo 1", "impacto": "Alto", "medida": E, "resp": "Nombre"}, {"riesgo": "Riesgo 2", "impacto": "Medio", "medida": E, "resp": "Nombre"}]},
        {"type": "card_list", "title": "Alertas nuevas", "style": "warn", "items": [E]}]),
    _t("tres", "Proceso en tres pasos", "Tres tarjetas numeradas y un enlace de apoyo", "Proceso", "Cómo funciona", "En tres pasos",
       [{"type": "numbered_cards", "min_width": 260, "items": [{"n": "1", "text": "Primer paso: " + E, "tone": "none"}, {"n": "2", "text": "Segundo paso: " + E, "tone": "none"}, {"n": "3", "text": "Tercer paso: " + E, "tone": "none"}]},
        {"type": "link", "variant": "boton", "items": [{"label": "Ver la guía completa", "url": "", "text": ""}]}]),
    _t("logros", "Logros del periodo", "Lo logrado, la cifra y una imagen", "Logros", "Logros del periodo", "",
       [{"type": "card_list", "title": "Logros", "style": "checks", "span": "1/2", "items": [E, E, E]},
        {"type": "media", "span": "1/2", "media": {"kind": "image", "slot": "logro.jpg", "src": "", "alt": "Imagen del logro", "caption": "", "height": 240}},
        {"type": "stat_grid", "items": [{"value": 0, "label": "Resultado 1"}, {"value": 0, "label": "Resultado 2"}, {"value": 0, "label": "Resultado 3"}]}]),
    _t("dia", "Agenda de la jornada", "Calendario interactivo con los eventos", "Agenda", "Agenda", "Fechas importantes",
       [{"type": "agenda", "text": "2026-12-07 | Evento uno | Detalle | Categoría\n2026-12-12 | Evento dos | Detalle | Categoría\n2026-12-18 | Evento tres | Detalle | Categoría", "vista": "ambas"}]),
    _t("cierre", "Cierre y próximos pasos", "Mensaje final, compromisos y un botón de acción", "Cierre", "Cierre", "Lo que sigue",
       [{"type": "callout", "heading": "Para cerrar", "text": "La conclusión en una frase."},
        {"type": "table", "title": "Compromisos", "columns": _cols(("actividad", "Actividad"), ("resp", "Responsable"), ("fecha", "Fecha")), "rows": [{"actividad": "Actividad 1", "resp": "Nombre", "fecha": "dd/mm/aaaa"}]},
        {"type": "link", "variant": "boton", "align": "center", "items": [{"label": "Contacto", "url": "", "text": ""}]}]),
]
