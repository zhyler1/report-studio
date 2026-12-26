"""Plantilla «Presentación TH»: una sola sección limpia, con diapositivas en el tema Tricolor, para la reunión de seguimiento interno de la Oficina de Talento Humano.

Trae la estructura que se les pidió a los seis grupos de trabajo: estado general, alertas y riesgos, y compromisos con requerimientos. Cada grupo
lleva tres diapositivas con los textos guía de su propia guía (sin cifras inventadas: las cifras quedan en cero para llenarlas). Se cambian los textos con
doble clic y se agregan, mueven o borran diapositivas, de los tipos del Tricolor (cifras, canales, cambios, necesidades) y de los demás."""
from __future__ import annotations

CAT = "Presentación TH"
ESCRIBE = "Escribe aquí"


def _cifra(label, icon, color="blue", sufijo=""):
    return {"valor": 0, "label": label, "icon": icon, "color": color, "sufijo": sufijo}


def _alerta(nivel, color, titulo, icon="warning"):
    return {"icon": icon, "color": color, "etiqueta": nivel, "title": titulo,
            "text": "Situación actual · acciones ejecutadas · avance estimado (___ %) · fecha proyectada de cierre."}


def _grupo(corto: str, nombre: str, icon: str, enfasis: str, cifras: list, alertas: list, nota_estado: str) -> list[dict]:
    kick = f"Grupo de {nombre}" if not nombre.startswith("Comunicación") else nombre
    return [
        {"type": "cifras", "nombre": f"{corto} · Estado", "kicker": kick, "title": f"{corto}: *estado general*",
         "text": "Actividades del último periodo (15 días mínimo), logros e indicadores más representativos.",
         "items": cifras, "nota": nota_estado},
        {"type": "necesidades", "nombre": f"{corto} · Alertas", "kicker": kick, "title": f"{corto}: *alertas y riesgos*",
         "items": alertas, "pendientes_titulo": "Alertas nuevas o emergentes",
         "pendientes": [{"title": "Riesgo identificado en el periodo", "text": "Impacto potencial sobre el servicio y medida preventiva adoptada."},
                        {"title": "Otro riesgo, si lo hay", "text": "Impacto potencial y medida preventiva."}]},
        {"type": "cronologia", "nombre": f"{corto} · Compromisos", "kicker": kick, "title": f"{corto}: *compromisos y decisiones*",
         "items": [{"date": "DD · MES", "title": "Actividad prioritaria 1", "text": "Responsable · resultado esperado."},
                   {"date": "DD · MES", "title": "Actividad prioritaria 2", "text": "Responsable · resultado esperado."},
                   {"date": "DD · MES", "title": "Actividad prioritaria 3", "text": "Responsable · resultado esperado."},
                   {"date": "DD · MES", "title": "Actividad prioritaria 4", "text": "Responsable · resultado esperado."}],
         "tarjetas_titulo": "Requerimientos y decisiones",
         "tarjetas": [{"n": "01", "title": "Personal", "text": "Necesidades de personal."}, {"n": "02", "title": "Presupuesto", "text": "Requerimientos presupuestales."},
                      {"n": "03", "title": "Normativo", "text": "Ajustes normativos o procedimentales."}, {"n": "04", "title": "Apoyo", "text": "Apoyo de la Jefatura o de otras áreas."}]},
    ]


def diapositivas() -> list[dict]:
    d = [
        {"type": "portada", "nombre": "Portada", "kicker": "Reunión de seguimiento interno", "title": "Seguimiento\n*interno* TH",
         "text": "Estado, alertas, decisiones y compromisos de los seis grupos de trabajo", "meta": "Oficina de Talento Humano · Presidencia de la República"},
        {"type": "cambios", "nombre": "Qué responde cada grupo", "kicker": "Cómo se lee", "title": "Cada grupo responde *cuatro preguntas*",
         "items": [{"n": "1", "icon": "warning", "color": "red", "title": "¿Qué alertas tenía el área?", "text": "Los riesgos abiertos, con su nivel: alto, medio o bajo."},
                   {"n": "2", "icon": "wrench", "color": "yellow", "title": "¿Qué se ha hecho para gestionarlas?", "text": "Las acciones ejecutadas y el avance estimado en porcentaje."},
                   {"n": "3", "icon": "chart-line-up", "color": "blue", "title": "¿Qué resultados concretos se han obtenido?", "text": "Logros, cifras e indicadores de gestión más representativos."},
                   {"n": "4", "icon": "handshake", "color": "blue", "title": "¿Qué apoyo o decisión se necesita?", "text": "Lo que requiere la dependencia para cerrar los riesgos que siguen abiertos."}]},
        {"type": "canales", "nombre": "Los seis grupos", "kicker": "Oficina de Talento Humano", "title": "Seis grupos, *una oficina*",
         "text": "Toca un grupo para ver qué presenta.", "centro": "Oficina de Talento Humano",
         "items": [
             {"nombre": "Gestión de Personal", "icon": "users-three", "color": "blue", "etiqueta": "Riesgo por definir", "texto": "Planta actual (vacantes y procesos en trámite), posesiones e ingresos, riesgos de plantas temporales, alertas de OPS y las dos alertas vencidas en SIGEPRE."},
             {"nombre": "Nómina", "icon": "coins", "color": "blue", "etiqueta": "Riesgo por definir", "texto": "Procesos generales (prestaciones, proyecciones, cierres), radiografía de las coordinaciones, avance de la NCR1318, cartera de recobro de incapacidades y OPS con alerta."},
             {"nombre": "Bienestar y Desarrollo", "icon": "heart", "color": "blue", "etiqueta": "Riesgo por definir", "texto": "Avance de «Presidencia te escucha» (socialización con sindicatos del PIC y el PDB), actividades pendientes, cronograma de cierre de diciembre y riesgos de vencimientos."},
             {"nombre": "Comunicación Interna", "icon": "megaphone", "color": "blue", "etiqueta": "Riesgo por definir", "texto": "Canales y productos: Intranet, Bitácora, Entérate, emisora, Ofelio e inducción; producción del periodo y lo que depende de otras áreas."},
             {"nombre": "Historias Laborales", "icon": "folders", "color": "blue", "etiqueta": "Riesgo por definir", "texto": "Avance de la NCR1312, volumen de historias pendientes, solicitudes y tiempos de respuesta, riesgos documentales con su plan de contingencia y estado de OPS y contratos."},
             {"nombre": "Seguridad y Salud en el Trabajo", "icon": "shield-check", "color": "blue", "etiqueta": "Riesgo por definir", "texto": "Estado del SG-SST, cumplimiento del plan anual, inspecciones y acciones correctivas, seguimiento a casos críticos de la ARL y estado de contratos."}],
         "leyenda_azul": "Riesgo bajo o por definir", "leyenda_amarillo": "Riesgo medio", "leyenda_rojo": "Riesgo alto"},
    ]
    d += _grupo("Personal", "Gestión de Personal", "users-three", "", [
        _cifra("Planta permanente actual", "users-three"), _cifra("Vacantes y procesos en trámite", "user-plus", "yellow"),
        _cifra("Posesiones e ingresos desde octubre", "identification-badge"), _cifra("OPS con alerta", "warning", "red")],
        [_alerta("Riesgo medio", "yellow", "Plantas temporales o necesidad de personal"), _alerta("Riesgo por definir", "blue", "OPS con alerta", "file-text"),
         _alerta("Riesgo alto", "red", "Alertas vencidas en SIGEPRE")],
        "**Logros del periodo:** escribe aquí los resultados más relevantes.")
    d += _grupo("Nómina", "Nómina", "coins", "", [
        _cifra("Actos de los últimos 15 días", "file-text"), _cifra("Cartera de incapacidades (recobro)", "coins", "yellow"),
        _cifra("Coordinaciones que no cumplen el mínimo", "users", "red"), _cifra("OPS con alerta", "warning", "red")],
        [_alerta("Riesgo por definir", "blue", "Avance de la NCR1318", "clipboard-text"), _alerta("Riesgo medio", "yellow", "Cartera de recobro de incapacidades", "coins"),
         _alerta("Riesgo por definir", "blue", "OPS con alerta", "file-text")],
        "**Procesos generales:** prestaciones, proyecciones y cierres. Escribe aquí el estado.")
    d += _grupo("Bienestar", "Bienestar y Desarrollo", "heart", "", [
        _cifra("Avance de «Presidencia te escucha»", "heart", "blue", " %"), _cifra("Actividades pendientes de diciembre", "calendar-check", "yellow"),
        _cifra("Actividades ejecutadas del periodo", "list-checks"), _cifra("Ejecución del presupuesto", "coins", "blue", " %")],
        [_alerta("Riesgo por definir", "blue", "Socialización con sindicatos del PIC y el PDB", "users-three"), _alerta("Riesgo medio", "yellow", "Cronograma de cierre de diciembre", "calendar-check"),
         _alerta("Riesgo por definir", "blue", "Vencimientos o ejecución de actividades programadas")],
        "**Logros del periodo:** escribe aquí los resultados más relevantes.")
    d += _grupo("Comunicación Interna", "Comunicación Interna", "megaphone", "", [
        _cifra("Boletines informativos en Intranet", "newspaper"), _cifra("Boletines digitales Entérate", "envelope-open"),
        _cifra("Ediciones de Bitácora", "newspaper", "yellow"), _cifra("Videos y piezas gráficas", "video-camera", "red")],
        [_alerta("Riesgo por definir", "blue", "Canales nuevos que dependen de OTSI", "chats-circle"), _alerta("Riesgo por definir", "blue", "Anticipación de las solicitudes de las áreas", "calendar-check"),
         _alerta("Riesgo por definir", "blue", "Medición de uso de los canales", "chart-line-up")],
        "**Productos:** Intranet, Bitácora, Entérate, emisora, Ofelio e inducción. Escribe aquí lo más relevante del periodo.")
    d += _grupo("Historias Laborales", "Historias Laborales", "folders", "", [
        _cifra("Historias pendientes", "folders", "yellow"), _cifra("Solicitudes recibidas", "file-text"),
        _cifra("Tiempo medio de respuesta (días)", "calendar-check"), _cifra("Avance de la NCR1312", "clipboard-text", "blue", " %")],
        [_alerta("Riesgo por definir", "blue", "Riesgos documentales y plan de contingencia", "folders"), _alerta("Riesgo por definir", "blue", "Avance de la NCR1312", "clipboard-text"),
         _alerta("Riesgo por definir", "blue", "OPS y contratos", "file-text")],
        "**Solicitudes y tiempos de respuesta:** escribe aquí el estado del periodo.")
    d += _grupo("SST", "Seguridad y Salud en el Trabajo", "shield-check", "", [
        _cifra("Cumplimiento del plan anual de trabajo", "shield-check", "blue", " %"), _cifra("Inspecciones realizadas", "list-checks"),
        _cifra("Acciones correctivas abiertas", "wrench", "yellow"), _cifra("Casos críticos con seguimiento de la ARL", "first-aid-kit", "red")],
        [_alerta("Riesgo por definir", "blue", "Estado del SG-SST", "shield-check"), _alerta("Riesgo por definir", "blue", "Seguimiento a casos críticos de la ARL", "first-aid-kit"),
         _alerta("Riesgo por definir", "blue", "Estado de contratos", "file-text")],
        "**Resultados de inspecciones y seguimientos:** escribe aquí lo más relevante del periodo.")
    return d


PRESENTACION_TH = {
    "id": "b:presentacion-th", "cat": CAT, "name": "Presentación TH · seguimiento interno de los 6 grupos",
    "desc": "Diapositivas Tricolor para la reunión de seguimiento: las cuatro preguntas, el mapa de los seis grupos y, por grupo, estado general, alertas y riesgos, compromisos y decisiones",
    "section": {
        "label": "Presentación TH", "title": "Presentación TH", "subtitle": "", "icon": "none",
        "blocks": [{"type": "slides", "tema": "tricolor", "pie": "", "slides": diapositivas()}],
    },
}
