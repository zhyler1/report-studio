# Prompt para el otro proyecto

Te adjunto `navidad-presidencia.html`: una página web independiente (un solo archivo, CSS y JS dentro; lo único externo es la fuente Google "Mountains of Christmas"). La sacamos de una herramienta propia (Report Studio) y funciona así:

1. **Intro de Navidad:** pantalla completa con fuegos artificiales, un árbol que se dibuja, guirnalda de luces, nieve y el título que se arma letra por letra. Botón "Saltar". Dura unos 8 segundos y al terminar entra al mapa.
2. **Mapa de la Navidad (pantalla completa):** un valle nevado en 2D (SVG con paralaje: cielo con estrellas, luna, aurora, montañas, cabañas, bosque, lago helado, muñecos de nieve). Una carrilera sinuosa pasa por las **estaciones** (una por actividad, cada una con casita, cartel con su nombre y número). El tren (locomotora con Papá Noel, vagón con renos, duende y regalo) viaja entre estaciones, con humo, y la cámara lo sigue. Cada tanto cruza el cielo una silueta de Papá Noel con trineo y renos.
3. **Interacción:** al llegar a una estación sale una tarjeta tipo papel con el resumen y el botón "Entrar", que abre la actividad en un panel a pantalla completa ("✕ Volver al mapa"). Controles: ◀ ▶ (estación anterior/siguiente), "▶ Recorrido" (modo automático: el tren recorre todas las estaciones y abre cada actividad), + / − (zoom), arrastrar para mirar alrededor, clic en una estación, teclado (← → Esc), botón "🎁 Actividades" (menú que lleva el tren a la actividad elegida), contador "N de M estaciones" con barra y ⭐ en las visitadas, y "✕ Salir de la Navidad" (repite la intro).
4. Respeta `prefers-reduced-motion`, se adapta a celular (táctil) y pausa la animación cuando no se ve.

## Lo que necesito
[DESCRIBE AQUÍ QUÉ QUIERES HACER. Ejemplos: integrarlo como una sección de mi sitio X / convertirlo en un componente React / cambiar las actividades por estas: … / ponerle mi logo y mis colores / hacerlo más liviano para celulares de gama baja.]

## Cómo está construido (para que no lo rompas)
- El archivo trae también el "cascarón" de la herramienta original (barra de pestañas, portada, etc.), que está **oculto por CSS** y se puede borrar. La parte que importa es el CSS y el JS de Navidad (bloque `xmas.css` / `xmas.js`) y el HTML de un contenedor `.sub[data-tren]`.
- **Contrato de datos:** dentro de `.sub[data-tren="1"]` hay un `.snav2` con botones `.sbtn` (cada uno es una estación; su texto es el nombre) y paneles `.sub2` en el mismo orden (el contenido de cada actividad). `.sub` lleva `data-tema="navidad"`, `data-it` (título) y `data-is` (subtítulo). El JS (`world()`) construye el mapa a partir de esos botones y hace clic por código en el botón de la estación activa para mostrar su `.sub2`. Para cambiar actividades basta con cambiar esos botones y paneles.
- El mapa es un `<svg viewBox>` cuyo `viewBox` se actualiza en cada frame (cámara); la carrilera es un `<path>` y el tren se posiciona con `getPointAtLength`. La nieve es un `<canvas>` aparte. El bucle usa `requestAnimationFrame` y se detiene si no está visible.
- Conserva la separación de clases: todo el mundo usa el prefijo `.xw-`; la intro usa `#xmIntro` / `.xi-*`. No mezcles los prefijos.
- Textos oscuros sobre fondos claros y claros sobre oscuros: el tema es nocturno; si agregas contenido, revisa el contraste.

## Reglas
- No cambies el comportamiento de la carrilera/tren ni la cámara sin avisarme; si algo no te cuadra, pregúntame primero.
- Responde en español, directo y sin relleno. Entrégame el archivo completo y funcional (no fragmentos) y dime el comando o los pasos exactos para probarlo.
- Antes de decir que quedó listo, ábrelo en un navegador (escritorio y ancho de celular ~390 px) y revisa que no haya errores en consola.
