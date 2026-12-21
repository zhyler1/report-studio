"""Plantillas de presentación de diapositivas (16:9): las mismas 7 diapositivas con textos de ejemplo genéricos, en tres temas de color."""
from __future__ import annotations

CAT = "Presentaciones"
E = "Escribe aquí"


def _diapositivas() -> list[dict]:
    return [
        {"type": "portada", "nombre": "Portada", "kicker": "Nombre del área", "title": "Título de la\n*presentación*", "text": "Una frase que diga de qué trata y para qué se presenta",
         "meta": "Equipo responsable · fecha"},
        {"type": "contexto", "nombre": "Contexto", "kicker": "01 · Contexto", "title": "¿Qué es el *modelo*?",
         "text": "Escribe aquí la idea principal en dos o tres frases. Usa **negrilla** para lo importante.\n\nSegundo párrafo: cómo funciona o por qué se aplica.",
         "niveles_titulo": "Escala de madurez", "niveles_nota": "Nivel actual de la entidad",
         "niveles": [{"k": "D", "label": "Inicial"}, {"k": "C", "label": "Comprometido"}, {"k": "B", "label": "Proactivo"}, {"k": "A", "label": "Excelencia"}],
         "pilares_titulo": "Pilares", "pilares": [{"k": "🧭", "label": "Pilar 1"}, {"k": "💼", "label": "Pilar 2"}, {"k": "⏱️", "label": "Pilar 3"}, {"k": "🎓", "label": "Pilar 4"}],
         "pasos_titulo": "Ciclo de mejora",
         "pasos": [{"k": "P", "label": "Planificar", "text": E}, {"k": "H", "label": "Hacer", "text": E}, {"k": "V", "label": "Verificar", "text": E}, {"k": "A", "label": "Actuar", "text": E}],
         "source": "Fuentes: escribe aquí las fuentes."},
        {"type": "cronologia", "nombre": "Cronología", "kicker": "02 · Marco interno", "title": "Normatividad *aplicada*",
         "items": [{"date": "ENE · 2024", "title": "Primer hito", "text": E}, {"date": "JUN · 2024", "title": "Segundo hito", "text": E},
                   {"date": "ENE · 2025", "title": "Tercer hito", "text": E}, {"date": "JUN · 2025", "title": "Cuarto hito", "text": E}],
         "tarjetas_titulo": "Propósitos declarados",
         "tarjetas": [{"n": "01", "title": "Propósito uno", "text": E}, {"n": "02", "title": "Propósito dos", "text": E},
                      {"n": "03", "title": "Propósito tres", "text": E}, {"n": "04", "title": "Propósito cuatro", "text": E}],
         "source": "Fuentes: escribe aquí las fuentes."},
        {"type": "recursos", "nombre": "Recursos", "kicker": "03 · Recursos", "title": "Proyección de recursos · *total*", "total_label": "Total",
         "items": [{"title": "Primer concepto", "text": "Descripción corta", "value": 30000000}, {"title": "Segundo concepto", "text": "Descripción corta", "value": 20000000},
                   {"title": "Tercer concepto", "text": "Descripción corta", "value": 10000000}],
         "source": "Fuentes: escribe aquí las fuentes."},
        {"type": "dimensiones", "nombre": "Dimensiones", "kicker": "Área · Modelo", "title": "El modelo en *6 dimensiones*", "text": "Toca una dimensión para ver sus criterios.",
         "items": [{"n": str(i), "icon": ic, "title": f"Dimensión {i}", "criterios": ([{"title": "Criterio de ejemplo", "relevante": i % 2 == 1,
                    "objetivo": "Qué busca este criterio.", "porque": "Por qué sí o por qué no aplica."}] if i < 6 else [])}
                   for i, ic in enumerate(["👥", "🎯", "✋", "🏛️", "💡", "🔎"], 1)]},
        {"type": "factores", "nombre": "Factores", "title": "FACTORES DECISORIOS", "text": "Toca un factor para ver la consideración y la respuesta.",
         "items": [{"title": f"Factor {i}", "consideracion": "Pregunta o consideración de este factor.", "respuesta": r}
                   for i, r in enumerate(["NO", "NO", "SI", "SI/NO", "NO", "SI"], 1)]},
        {"type": "presupuesto", "nombre": "Presupuesto", "kicker": "Presupuesto", "title": "Inversión *estimada*", "text": "Toca un concepto para ver su valor y su peso dentro del total.",
         "items": [{"title": "Concepto 1", "value": 24000000}, {"title": "Concepto 2", "value": 16000000}, {"title": "Concepto 3", "value": 3500000},
                   {"title": "Concepto 4", "value": 5000000}, {"title": "Concepto 5", "value": 4700000}, {"title": "Concepto 6", "value": 70000000}],
         "total_label": "TOTAL"},
    ]


def _t(i: str, nombre: str, desc: str, tema: str) -> dict:
    return {"id": f"b:sl-{i}", "cat": CAT, "name": nombre, "desc": desc,
            "section": {"label": "Presentación", "title": "Presentación", "subtitle": "", "icon": "none",
                        "blocks": [{"type": "slides", "tema": tema, "slides": _diapositivas()}]}}


SLIDES_TPL: list[dict] = [
    _t("beige", "Presentación 16:9 · beige y azul claro", "7 diapositivas: portada, contexto, cronología, recursos, dimensiones, factores y presupuesto, con ventanas al tocar", "beige"),
    _t("claro", "Presentación 16:9 · blanco y azul hielo", "Las mismas 7 diapositivas en un tema claro y sobrio", "claro"),
    _t("oscuro", "Presentación 16:9 · azul noche", "Las mismas 7 diapositivas en el tema oscuro original", "oscuro"),
]
