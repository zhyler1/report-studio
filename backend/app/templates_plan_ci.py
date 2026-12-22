"""Plantilla de sección: Plan de Comunicación Interna 2027 contado con infografías y un lienzo (en vez de un documento de tablas)."""
from __future__ import annotations

import math


def _it(label, value=0, **k):
    return {"label": label, "value": value, **k}


def _ig(kind, items, **k):
    return {"type": "infografia", "kind": kind, "items": items, **k}


def _mapa() -> dict:
    """Los 12 canales alrededor de un centro; el color dice si el canal existe, se refuerza o es nuevo."""
    canales = [("Correo", "envelope", "azul"), ("Intranet", "browser", "naranja"), ("Bitácora", "newspaper", "naranja"), ("Boletín digital Entérate", "envelope-open", "azul"), ("Emisora digital", "microphone", "naranja"),
               ("Bot interno", "robot", "naranja"), ("Teams", "video-camera", "azul"), ("Carteleras físicas", "push-pin", "azul"), ("Recorridos", "person-simple-walk", "naranja"),
               ("WhatsApp", "chat-circle-text", "verde"), ("Red social interna", "chats-circle", "verde"), ("Carteleras digitales y pantallas", "monitor-play", "verde")]
    col = {"azul": "blue", "naranja": "orange", "verde": "green"}
    cx, cy, rx, ry = 50, 50, 37, 35
    its = [{"kind": "forma", "shape": "circulo", "x": 41, "y": 36, "w": 18, "h": 28, "text": "**Información institucional**", "color": "purple", "size": 90}]
    flechas = []
    n = len(canales)
    for i, (nom, ico, c) in enumerate(canales):
        a = -math.pi / 2 + 2 * math.pi * i / n
        px, py = cx + rx * math.cos(a), cy + ry * math.sin(a)
        its.append({"kind": "icono", "icon": ico, "x": round(px - 6, 1), "y": round(py - 9, 1), "w": 12, "h": 18, "text": nom, "color": col[c]})
        flechas.append({"kind": "flecha", "x": round(cx + 11 * math.cos(a), 1), "y": round(cy + 15 * math.sin(a), 1), "x2": round(cx + 24 * math.cos(a), 1), "y2": round(cy + 22.5 * math.sin(a), 1),
                        "color": col[c], "dashed": c == "verde", "head": "fin"})
    leyenda = [{"kind": "texto", "x": 1.5, "y": 2, "w": 22, "h": 5, "text": "**Existe**", "color": "blue", "align": "left", "size": 90},
               {"kind": "texto", "x": 1.5, "y": 7, "w": 22, "h": 5, "text": "**Se refuerza o se incorpora**", "color": "orange", "align": "left", "size": 90},
               {"kind": "texto", "x": 1.5, "y": 12, "w": 22, "h": 5, "text": "**Nuevo (requiere OTSI)**", "color": "green", "align": "left", "size": 90}]
    return {"type": "lienzo", "ratio": "16:9", "items": its + flechas + leyenda, "caption": "El correo deja de ser el medio para todo: queda para lo formal y lo que exige trazabilidad."}


def _indicadores() -> dict:
    nombres = [("Contenidos publicados", "newspaper", "blue"), ("Videos y multimedia", "video-camera", "blue"), ("Recursos gestionados", "folders", "blue"),
               ("Reuniones quincenales", "calendar-check", "orange"), ("Dependencias con enlace", "handshake", "orange"), ("Conocen los canales", "eye", "green"),
               ("Uso de canales", "cursor-click", "green"), ("Aportes recibidos", "chat-circle-text", "purple"), ("Uso de la inducción", "student", "purple"), ("Satisfacción", "smiley", "red")]
    its = []
    for i, (t, ic, c) in enumerate(nombres):
        f, k = divmod(i, 5)
        its.append({"kind": "icono", "icon": ic, "x": 3 + k * 19.5, "y": 10 + f * 44, "w": 16, "h": 32, "text": t, "color": c})
    its.append({"kind": "texto", "x": 3, "y": 1, "w": 94, "h": 6, "text": "**10 indicadores · seguimiento trimestral · metas a partir de la línea base 2026**", "color": "navy", "align": "left", "size": 95})
    return {"type": "lienzo", "ratio": "21:9", "items": its}


PLAN_CI = {
    "id": "b:plan-ci-2027", "cat": "Comunicación Interna", "name": "Plan de Comunicación Interna 2027 (infográfico)",
    "desc": "El plan D-TH-17 contado con cifras, un mapa de canales, un recorrido de 8 líneas y las decisiones que necesita",
    "section": {
        "label": "Comunicación Interna", "title": "Plan de Comunicación Interna 2027", "subtitle": "Del correo a un ecosistema de canales · D-TH-17", "icon": "radio",
        "tabs": [
            {"id": "ci-resumen", "label": "Resumen", "blocks": [
            _ig("poster", [_it("Satisfacción 2025", 95.95, suffix=" %", icon="smiley", color="green", text="Medición de los canales de 2025"),
                           _it("Boletines en Intranet", 166, icon="newspaper", color="blue", text="Enero a noviembre de 2026"),
                           _it("Publicaciones en el carrusel", 221, icon="browser", color="orange", text="Intranet"),
                           _it("Videos editados", 152, icon="video-camera", color="purple", text="Y 85 cubrimientos audiovisuales")]),
            {"type": "heading", "title": "Cuatro cambios para 2027", "size": "mediano"},
            _ig("recorrido", [_it("Planear en conjunto", extra="1", icon="calendar-check", color="blue", text="Enlace por dependencia, calendario compartido y consejo de redacción cada 15 días"),
                              _it("Más canales", extra="2", icon="chats-circle", color="orange", text="El correo deja de ser el medio para todo"),
                              _it("Escuchar", extra="3", icon="microphone", color="green", text="Recorridos, testimonios y encuestas breves"),
                              _it("Medir", extra="4", icon="chart-line-up", color="purple", text="10 indicadores con seguimiento trimestral")]),
            {"type": "heading", "title": "Lo que necesita para arrancar", "size": "mediano"},
            _ig("poster", [_it("OTSI", 0, icon="plugs-connected", color="red", extra="Autoriza", text="Habilitar WhatsApp, red social, carteleras digitales y pantallas"),
                           _it("Dependencias", 0, icon="users-three", color="orange", extra="Enlaces", text="Designar un enlace de comunicación en cada área"),
                           _it("Producción", 0, icon="video-camera", color="blue", extra="Apoyo", text="Editorial, gráfica y audiovisual")]),
        ]},
            {"id": "ci-partida", "label": "Punto de partida", "blocks": [
                {"type": "heading", "title": "Buena percepción, mucha producción", "kicker": "Punto de partida", "size": "mediano"},
                _ig("medalla", [_it("Oportunidad", 98, suffix="%", icon="timer", color="green"), _it("Claridad", 97, suffix="%", icon="lightbulb", color="green"),
                                _it("Correo eficiente", 98, suffix="%", icon="envelope", color="blue"), _it("Intranet efectiva", 95, suffix="%", icon="browser", color="blue"),
                                _it("Entérate útil", 95, suffix="%", icon="newspaper", color="orange"), _it("Formato atractivo", 97, suffix="%", icon="sparkle", color="purple")]),
                {"type": "callout", "heading": "Ojo:", "text": "la medición de 2025 solo cubre los canales de ese año. Falta saber qué piensan los funcionarios de **Bitácora, la emisora, el bot y los productos de 2026**."},
                {"type": "heading", "title": "Producción de enero a noviembre de 2026", "size": "mediano"},
                _ig("poster", [_it("Boletines", 166, icon="newspaper", color="blue"), _it("Carrusel Intranet", 221, icon="browser", color="orange"), _it("Contenidos Bitácora", 86, icon="note-pencil", color="green"),
                               _it("Cubrimientos audiovisuales", 85, icon="video-camera", color="purple"), _it("Videos editados", 152, icon="monitor-play", color="red"), _it("Piezas de capacitación", 112, icon="student", color="blue"),
                               _it("Piezas gráficas", 77, icon="pen-nib", color="orange"), _it("Adaptaciones Intranet", 38, icon="desktop", color="green"), _it("Portadas Bitácora", 73, icon="folders", color="purple")]),
                {"type": "callout", "heading": "Lectura:", "text": "el equipo **sí tiene capacidad de producir**. Lo que falta es planear, coordinar y distribuir mejor."}]},
            {"id": "ci-retos", "label": "Retos y líneas", "blocks": [
                {"type": "heading", "title": "Cinco problemas", "kicker": "Retos 2027", "size": "mediano"},
                {"type": "numbered_cards", "min_width": 220, "items": [
                    {"n": "1", "text": "Dependencia del correo. Casi todo se divulga por ahí."}, {"n": "2", "text": "Falta de anticipación. Bienestar y SST piden sobre la marcha."},
                    {"n": "3", "text": "Poca conversación. Pocos espacios para que los servidores opinen."}, {"n": "4", "text": "Formatos por renovar. Faltan canales nuevos e inducción interactiva."},
                    {"n": "5", "text": "Sin indicadores. No hay cómo medir alcance ni utilidad."}]},
                {"type": "heading", "title": "Ocho líneas de acción", "size": "mediano"},
                _ig("recorrido", [_it("Planeación", extra="1", icon="calendar-check", color="blue", text="Menos solicitudes improvisadas"), _it("Apropiación de canales", extra="2", icon="megaphone", color="orange", text="Que se conozcan y se usen"),
                                  _it("Ecosistema digital", extra="3", icon="globe", color="green", text="Más formatos y más formas de acceder"), _it("Cercanía", extra="4", icon="hand-heart", color="purple", text="Voces de quienes trabajan en la Entidad"),
                                  _it("Inducción", extra="5", icon="student", color="blue", text="Video interactivo de consulta permanente"), _it("Gestión del cambio", extra="6", icon="arrows-clockwise", color="orange", text="Que los cambios se entiendan y se usen"),
                                  _it("Campañas y cultura", extra="7", icon="heart", color="red", text="Más participación en los programas"), _it("Seguimiento", extra="8", icon="chart-line-up", color="green", text="Datos para decidir y mejorar")])]},
            {"id": "ci-canales", "label": "Mapa de canales", "blocks": [
                {"type": "heading", "title": "Cada canal tiene su papel", "kicker": "Ecosistema", "size": "mediano"}, _mapa(),
                {"type": "callout", "heading": "Campaña:", "text": "**«Comunicación Interna: el hilo que nos une»** da a conocer los canales: un video general, una pieza por canal, tutoriales, recorridos y una encuesta final de apropiación."}]},
            {"id": "ci-medir", "label": "Cronograma y medición", "blocks": [
                {"type": "heading", "title": "Tres plazos dentro del año", "kicker": "Cronograma 2027", "size": "mediano"},
                _ig("recorrido", [_it("Enlaces activos", extra="1.er trimestre", icon="handshake", color="blue", text="Reactivación y articulación"), _it("Campaña de canales", extra="1.er semestre", icon="megaphone", color="orange", text="Con refuerzos durante el año"),
                                  _it("Video de inducción", extra="1.er semestre", icon="video-camera", color="green", text="Con actualización permanente"), _it("Medición anual", extra="Cierre 2027", icon="chart-line-up", color="purple", text="Encuesta e informe")]),
                {"type": "callout", "heading": "Permanente:", "text": "calendario compartido, consejo de redacción **cada 15 días**, Intranet, Bitácora, emisora y bot."},
                {"type": "heading", "title": "Diez indicadores", "size": "mediano"}, _indicadores()]},
            {"id": "ci-pedir", "label": "Qué falta y qué pido", "blocks": [
                {"type": "heading", "title": "Para cerrar el plan", "kicker": "Decisiones y vacíos", "size": "mediano"},
                {"type": "status_list", "items": [
                    {"value": "OTSI", "text": "Autorizar y habilitar WhatsApp, red social, carteleras digitales y pantallas. **Hoy sin fecha ni responsable.**", "color": "red"},
                    {"value": "Enlaces", "text": "Designar o reactivar un enlace de comunicación en cada dependencia (**primer trimestre**).", "color": "orange"},
                    {"value": "Equipo", "text": "Apoyo profesional editorial, gráfico y audiovisual: **el plan no dimensiona equipo ni presupuesto**.", "color": "orange"},
                    {"value": "Meta", "text": "Ningún indicador mide el objetivo principal: **el volumen de correos masivos**.", "color": "red"},
                    {"value": "Base", "text": "Falta la línea base de **uso** de canales (hoy solo hay producción).", "color": "orange"},
                    {"value": "Nombre", "text": "Si el cambio a Secretaría General se formaliza en 2027, ajustar la denominación y el marco normativo.", "color": "blue"}]}]},
        ],
    },
}
