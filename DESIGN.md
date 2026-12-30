# Diseño de Adventure Forge

Adventure Forge se usa en mitad de la sesión, así que lo primero es que se lea rápido. Desde la 2.36 tiene voz propia: el tema **Heroes**, el que viene por defecto, hace que cada ventana parezca la mesa de mando de un señor en un 4X clásico (Heroes of Might and Magic III, Civilization II y III). El tema **Foundry** sigue disponible en *Ajustes del módulo → Tema visual* para quien prefiera el aspecto del programa; con él valen las reglas de siempre (fuente Signika, acento bronce, borde de 1 px).

## Tema Heroes
- **Objeto y frase guía:** el despacho de un señor de la guerra: marco de madera tallada con biseles y tachones dorados, tapete de cuero granate y placas de oro. «Que parezca un cuadro de diálogo de Heroes III con los datos de tu partida».
- **Receta y lo que se toma prestado:** de Heroes III, el marco de madera con filete de oro, el fondo granate y las tablillas de botón biseladas; de Civilization II y III, los cuadros hundidos con cabecera para cada bloque de información. Se toma la estructura, no el arte ni las marcas.
- **Paleta:**
  - fondo: cuero granate (`leather.webp`, de #3a0e0a a #762618) con viñeta oscura;
  - superficie: cuadro hundido rgba(16, 6, 2, 0.42), cabeceras y menú de madera (`wood.webp`, `wood-dark.webp`);
  - texto: crema #f1e3bd; texto tenue: #d8c595;
  - acento y títulos: oro #f0c860, con filetes #c99a3f y sombras #6e4a14;
  - elegido o principal: granate vivo #8e1f14 → #5a120b con letra #ffe9a8;
  - peligro: #ffab7a (se lee sobre el granate), éxito #7dc36b.
- **Fuentes** (incluidas, OFL): Cinzel 700 en títulos de ventana, cabeceras de bloque y nombres de grupo del menú; EB Garamond 400/600 (y cursiva) en el resto, a 15 px en ventanas y 14 px en botones, campos y chat. Pixelify Sans sólo en el mapa y la ciudad en pixel art.
- **Borde:** sin radios. Ventana con marco 9-slice de 18 px (`frame.webp`, corte 36 a 2x); chat y rastreador con `frame-sm.webp` de 9 px (corte 18). Botones y pestañas con bisel de 2 px más filo negro de 1 px; campos con bisel hundido.
- **Luz:** siempre desde arriba a la izquierda. En relieve: claro arriba-izquierda. Hundido (elegido, pulsado, campos): al revés. Así el estado no depende sólo del color.
- **Forma de cada dato:**
  - acciones: tablillas doradas; la principal y la elegida, en granate;
  - bloques del panel: cuadro hundido con filete dorado y cabecera de madera;
  - progreso: canal negro con borde dorado y relleno con brillo arriba; el color del relleno sigue diciendo de qué es;
  - cifras: numerales tabulares; las grandes, en oro;
  - tarjetas de chat: cuadro de mensaje enmarcado, título centrado en Cinzel y metadatos en cursiva.
- **Piezas de arte** (`assets/ui/heroes`, 11 KB en total, WebP): `frame.webp` 184×184, `frame-sm.webp` 96×96, y texturas sin costura de 256×256: `wood`, `wood-dark`, `leather` y `parchment`. Están hechas en código, con ruido periódico por FFT y biseles dibujados, en `tools/theme-art.py`; no hay imágenes generadas por IA ni de terceros. Para cambiarlas se edita ese script y se vuelve a ejecutar.
- **Iconos:** Font Awesome en oro o crema; los de `assets/icons` (game-icons.net) conservan su color de ficha.
- **Prohibido:** esquinas redondeadas; brillos o halos (el brillo sólo marca lo activo); degradados que imiten madera, porque para eso están las texturas; texto sobre textura sin contraste suficiente; reglas CSS fuera de `.af-theme-heroes` / `body.af-ui-heroes`.
- **Descartado:**
  - Consejo VGA (Civ I): gris con biseles y fuente pixelada; se leía bien, pero frío y demasiado plano;
  - Civilopedia (Civ II): mármol y pergamino, luminoso y muy de enciclopedia;
  - Libro colonial (Colonization): cuero y papel pautado; elegante, pero lejos de los 4X que se buscaban.
  - El usuario pidió algo más cercano a Heroes III y a los Civilization de esa época.

## Reglas comunes a los dos temas
- **Mapa pintado** (estilo por defecto): losetas de `assets/tiles` hechas con arte de The Battle for Wesnoth y Unknown Horizons (`tools/tiles-wesnoth.py` y `tools/tiles-city.py`). Tres variantes por terreno, bordes fundidos, sombra corta hacia abajo a la derecha. Lo alto asoma sobre la fila de arriba, así que el mapa se dibuja de arriba abajo. Encima sólo van datos: fronteras, rótulos en Cinzel con borde oscuro, fichas y avisos. Nada de arte nuevo de otro estilo mezclado con éste: un edificio sin imagen pintada usa su ficha de color. La vista de ciudad es isométrica 2:1, porque es el ángulo de los edificios: nunca horizonte ni perspectiva cónica con ellos.
- **Mapa en pixel art** (opcional): sin degradados suaves ni curvas. Bloques con `shape-rendering: crispEdges`, sprites con contorno oscuro, paleta saturada (`rich()`), cielos y suelos por bandas, biseles con luz arriba a la izquierda y esquinas rectas.
- **Color:** los colores de reino, categoría o rareza identifican cosas; no decoran.
- **Profundidad:** sombras con desplazamiento sólo donde algo flota (fichas del mapa, ciudades, ventanas).
- **Movimiento:** sólo para mostrar un cambio que ha provocado la persona. El único aviso animado es el de revuelta; con «reducir movimiento» se detiene.
- **Rótulos:** en minúsculas con mayúscula inicial. Sin mayúsculas espaciadas ni etiquetas encima de los títulos.
- **Iconos:** Font Awesome en la interfaz; la biblioteca de `assets/icons` para retratos de unidades, edificios, amenazas, recursos y estandartes. Sin emojis.
- **Movimiento:** sólo para mostrar un cambio que ha provocado la persona. El único aviso animado es el de revuelta; con «reducir movimiento» se detiene.
- **Cifras:** numerales tabulares donde un número cambia.
- **Textos:** el botón dice lo que hace («Pagar», «Aplicar resultado»). Los errores dicen qué ha pasado y cómo arreglarlo. Sin exclamaciones ni preguntas retóricas en la interfaz (sí en las tarjetas de chat de sucesos del juego).
- **Un solo botón principal** por bloque de trabajo; las acciones repetidas por fila son secundarias.
- **Cápsulas sólo para estados** (abierta, cerrado con llave, en curso, vence en…). Los metadatos (categoría, nivel, horario, recompensas) van como texto con icono.
- **Precios y dinero en el color del texto**, en negrita y con numerales tabulares; el acento no se usa para cifras.
- **Estados vacíos que invitan a actuar:** dicen qué falta y ofrecen el botón para crearlo. Cuando ya hay elementos, «Añadir» es secundario.
- **Plurales sin «(s)»:** se reescribe la frase («Objetos añadidos: 3»).
- **Sin sintaxis interna a la vista:** fórmulas como `culture:+10` se muestran traducidas («Cultura +10 %»).
- **Cifras grandes con separador de miles** según el idioma, alineadas a la derecha en las tablas.
- **Cabeceras de solo icono** con aviso y etiqueta accesible.
- **Acciones en curso:** el botón se desactiva mientras trabaja (sin moverse ni cambiar de texto) y vuelve si algo falla; nada se ejecuta dos veces por un doble clic.
- **El foco no se pierde:** al redibujar una ventana, el control que tenía el foco lo recupera con el cursor en su sitio.
- **Controles nativos con el acento:** casillas, deslizadores y botones de opción usan `accent-color`.
- **Una sola forma de introducir un dato:** nada de un desplegable y un campo de texto para el mismo valor; si hace falta sugerir, un campo con lista de sugerencias.
