from app import skills


def test_siempre_activa_anti_ia():
    nombres = [s["nombre"] for s in skills.elegir("cambia el título de la sección")]
    assert "Redacción anti-IA" in nombres
    assert "Receta de inducción por grupos" not in nombres


def test_induccion_se_activa_con_pedido_tipo_landing():
    nombres = [s["nombre"] for s in skills.elegir("Hazme una presentación como la de comunicación interna con estos PDF de inducción")]
    assert "Receta de inducción por grupos" in nombres
    assert "Presentaciones interactivas" in nombres


def test_prompt_vacio_sin_skills_y_con_ellas():
    txt, usadas = skills.prompt("boletín Entérate de diciembre")
    assert "Boletín Entérate" in usadas[-1] or any("Entérate" in u for u in usadas)
    assert "SKILLS ACTIVAS" in txt


def test_componer_devuelve_skills(monkeypatch):
    from app import ai_compose, llm
    monkeypatch.setattr(llm, "engine", lambda: "x")
    visto = {}
    def falso(sistema, user, max_tokens=0, images=None):
        visto["s"] = sistema
        return '{"resumen":"ok","acciones":[],"dudas":["falta"]}'
    monkeypatch.setattr(llm, "complete", falso)
    r = ai_compose.componer("haz una landing de inducción", {"schema_version": 1, "meta": {}, "sections": []})
    assert "Receta de inducción por grupos" in r["skills"]
    assert "Receta probada" in visto["s"]


def test_imagen_de_referencia_llega_al_motor(monkeypatch):
    from app import ai_compose, llm
    monkeypatch.setattr(llm, "engine", lambda: "x")
    visto = {}
    def falso(sistema, user, max_tokens=0, images=None):
        visto["s"], visto["i"] = sistema, images
        return '{"resumen":"ok","acciones":[],"dudas":["x"]}'
    monkeypatch.setattr(llm, "complete", falso)
    img = [{"media_type": "image/jpeg", "data": "AAAA"}]
    ai_compose.componer("haz esto", {"schema_version": 1, "meta": {}, "sections": []}, imagenes=img)
    assert visto["i"] == img and "IMAGEN DE REFERENCIA" in visto["s"]
    ai_compose.componer("haz esto", {"schema_version": 1, "meta": {}, "sections": []})
    assert not visto["i"] and "IMAGEN DE REFERENCIA" not in visto["s"]


