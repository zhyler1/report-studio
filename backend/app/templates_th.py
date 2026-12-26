"""Plantilla «Presentación TH»: una sola sección limpia, con diapositivas en el tema Tricolor, para la reunión de seguimiento interno de la Oficina de Talento Humano.

Trae la estructura que se les pidió a los seis grupos de trabajo: estado general, alertas y riesgos, y compromisos con requerimientos. Cada grupo
lleva tres diapositivas con los textos guía de su propia guía (sin cifras inventadas: las cifras quedan en cero para llenarlas). Se cambian los textos con
doble clic y se agregan, mueven o borran diapositivas, de los tipos del Tricolor (cifras, canales, cambios, necesidades) y de los demás."""
from __future__ import annotations

CAT = "Presentación TH"
ESCRIBE = "Escribe aquí"


def _cifra(label, icon, color="blue", sufijo=""):
    return {"valor": 0, "label": label, "icon": icon, "color": color, "sufijo": sufijo}


def _alerta(titulo, nivel="medio", situacion="", acciones="", avance=0, cierre=""):
    return {"titulo": titulo, "nivel": nivel, "situacion": situacion or "Describe la situación actual.", "acciones": acciones or "Describe las acciones ejecutadas.",
            "avance": avance, "cierre": cierre or "Fecha por definir"}


_EJEMPLO = "Datos de ejemplo: cámbialos por los del grupo (clic en la casilla y edita los valores)."


def _grupo(corto: str, nombre: str, cifras: list, grafico: dict, alertas: list, nota_estado: str) -> list[dict]:
    kick = f"Grupo de {nombre}" if not nombre.startswith("Comunicación") else nombre
    return [
        {"type": "cifras", "nombre": f"{corto} · Estado", "kicker": kick, "title": f"{corto}: *estado general*",
         "text": "Actividades del último periodo (15 días mínimo), logros e indicadores más representativos.",
         "items": cifras, "nota": nota_estado},
        dict({"type": "grafico", "nombre": f"{corto} · Indicadores", "kicker": kick, "nota": _EJEMPLO}, **grafico),
        {"type": "alertas", "nombre": f"{corto} · Alertas", "kicker": kick, "title": f"{corto}: *alertas y riesgos*",
         "text": "Filtra por nivel de riesgo y toca una alerta para ver su situación, las acciones y el avance.", "items": alertas},
        {"type": "cronologia", "nombre": f"{corto} · Compromisos", "kicker": kick, "title": f"{corto}: *compromisos y decisiones*",
         "items": [{"date": "DD · MES", "title": "Actividad prioritaria 1", "text": "Responsable · resultado esperado."},
                   {"date": "DD · MES", "title": "Actividad prioritaria 2", "text": "Responsable · resultado esperado."},
                   {"date": "DD · MES", "title": "Actividad prioritaria 3", "text": "Responsable · resultado esperado."},
                   {"date": "DD · MES", "title": "Actividad prioritaria 4", "text": "Responsable · resultado esperado."}],
         "tarjetas_titulo": "Requerimientos y decisiones",
         "tarjetas": [{"n": "01", "title": "Personal", "text": "Necesidades de personal."}, {"n": "02", "title": "Presupuesto", "text": "Requerimientos presupuestales."},
                      {"n": "03", "title": "Normativo", "text": "Ajustes normativos o procedimentales."}, {"n": "04", "title": "Apoyo", "text": "Apoyo de la Jefatura o de otras áreas."}]},
    ]


def _pt(label, valor, color="auto"):
    return {"label": label, "valor": valor, "color": color}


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
    d += _grupo("Personal", "Gestión de Personal", [
        _cifra("Planta permanente actual", "users-three"), _cifra("Vacantes y procesos en trámite", "user-plus", "yellow"),
        _cifra("Posesiones e ingresos desde octubre", "identification-badge"), _cifra("OPS con alerta", "warning", "red")],
        {"title": "Planta: *provistos y vacantes*", "tipo": "barras", "items": [_pt("Provistos", 70), _pt("Vacantes", 20, "yellow"), _pt("En trámite", 10, "red")], "unidad": " %"},
        [_alerta("Plantas temporales o necesidad de personal", "medio"), _alerta("OPS con alerta", "medio"), _alerta("Alertas vencidas en SIGEPRE", "alto")],
        "**Logros del periodo:** escribe aquí los resultados más relevantes.")
    d += _grupo("Nómina", "Nómina", [
        _cifra("Actos de los últimos 15 días", "file-text"), _cifra("Cartera de incapacidades (recobro)", "coins", "yellow"),
        _cifra("Coordinaciones que no cumplen el mínimo", "users", "red"), _cifra("OPS con alerta", "warning", "red")],
        {"title": "Actos: *prestaciones y otros procesos*", "tipo": "dona", "items": [_pt("Prestaciones", 85), _pt("Otros procesos", 15)]},
        [_alerta("Avance de la NCR1318", "medio"), _alerta("Cartera de recobro de incapacidades", "medio"), _alerta("OPS con alerta", "alto")],
        "**Procesos generales:** prestaciones, proyecciones y cierres. Escribe aquí el estado.")
    d += _grupo("Bienestar", "Bienestar y Desarrollo", [
        _cifra("Avance de «Presidencia te escucha»", "heart", "blue", " %"), _cifra("Actividades pendientes de diciembre", "calendar-check", "yellow"),
        _cifra("Actividades ejecutadas del periodo", "list-checks"), _cifra("Ejecución del presupuesto", "coins", "blue", " %")],
        {"title": "Avance por *programa*", "tipo": "medidor", "unidad": " %", "items": [_pt("PIC", 80), _pt("PDB", 55), _pt("Presidencia te escucha", 30)]},
        [_alerta("Socialización con sindicatos del PIC y el PDB", "medio"), _alerta("Cronograma de cierre de diciembre", "alto"), _alerta("Vencimientos o ejecución de actividades programadas", "bajo")],
        "**Logros del periodo:** escribe aquí los resultados más relevantes.")
    d += _grupo("Comunicación Interna", "Comunicación Interna", [
        _cifra("Boletines informativos en Intranet", "newspaper"), _cifra("Boletines digitales Entérate", "envelope-open"),
        _cifra("Ediciones de Bitácora", "newspaper", "yellow"), _cifra("Videos y piezas gráficas", "video-camera", "red")],
        {"title": "Producción *mes a mes*", "tipo": "linea", "items": [_pt("Ago", 12), _pt("Sep", 18), _pt("Oct", 15), _pt("Nov", 24)]},
        [_alerta("Canales nuevos que dependen de OTSI", "alto"), _alerta("Anticipación de las solicitudes de las áreas", "medio"), _alerta("Medición de uso de los canales", "bajo")],
        "**Productos:** Intranet, Bitácora, Entérate, emisora, Ofelio e inducción. Escribe aquí lo más relevante del periodo.")
    d += _grupo("Historias Laborales", "Historias Laborales", [
        _cifra("Historias pendientes", "folders", "yellow"), _cifra("Solicitudes recibidas", "file-text"),
        _cifra("Tiempo medio de respuesta (días)", "calendar-check"), _cifra("Avance de la NCR1312", "clipboard-text", "blue", " %")],
        {"title": "Solicitudes: *tiempo de respuesta*", "tipo": "horizontal", "unidad": " días", "meta": 5, "items": [_pt("Certificaciones", 3), _pt("Copias", 6, "yellow"), _pt("Consultas", 4)]},
        [_alerta("Riesgos documentales y plan de contingencia", "medio"), _alerta("Avance de la NCR1312", "medio"), _alerta("OPS y contratos", "bajo")],
        "**Solicitudes y tiempos de respuesta:** escribe aquí el estado del periodo.")
    d += _grupo("SST", "Seguridad y Salud en el Trabajo", [
        _cifra("Cumplimiento del plan anual de trabajo", "shield-check", "blue", " %"), _cifra("Inspecciones realizadas", "list-checks"),
        _cifra("Acciones correctivas abiertas", "wrench", "yellow"), _cifra("Casos críticos con seguimiento de la ARL", "first-aid-kit", "red")],
        {"title": "Cumplimiento *del SG-SST*", "tipo": "radar", "unidad": " %", "items": [_pt("Plan anual", 80), _pt("Inspecciones", 65), _pt("Acciones correctivas", 50), _pt("Seguimiento ARL", 70), _pt("Contratos", 90)]},
        [_alerta("Estado del SG-SST", "medio"), _alerta("Seguimiento a casos críticos de la ARL", "alto"), _alerta("Estado de contratos", "bajo")],
        "**Resultados de inspecciones y seguimientos:** escribe aquí lo más relevante del periodo.")
    return d


PRESENTACION_TH = {
    "id": "b:presentacion-th", "cat": CAT, "name": "Presentación TH · seguimiento interno de los 6 grupos",
    "desc": "Diapositivas Tricolor, animadas e interactivas, para la reunión de seguimiento: las cuatro preguntas, el mapa de los seis grupos y, por grupo, cifras que cuentan, un gráfico, alertas con filtro y compromisos",
    "section": {
        "label": "Presentación TH", "title": "Presentación TH", "subtitle": "", "icon": "none",
        "blocks": [{"type": "slides", "tema": "tricolor", "pie": "", "slides": diapositivas()}],
    },
}
