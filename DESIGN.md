# Diseño de Adventure Forge

Adventure Forge es una herramienta de trabajo dentro de Foundry VTT: el GM y los jugadores la usan en mitad de una sesión. La interfaz tiene que parecer parte de Foundry y quitarse de en medio. La única pieza con voz propia es el **mapa del reino**.

## Reglas

- **Tipografía:** la de Foundry (Signika) en toda la interfaz. Cinzel sólo para los nombres de reino sobre el mapa vectorial; Pixelify Sans para los rótulos del mapa y la ciudad en pixel art.
- **Mapa en pixel art** (estilo por defecto): sin degradados suaves ni curvas. Bloques con `shape-rendering: crispEdges`, sprites con contorno oscuro, paleta saturada (`rich()`), cielos y suelos por bandas, biseles de luz arriba a la izquierda y sombra abajo a la derecha, y esquinas rectas. Los iconos de edificios siguen siendo vectoriales para que se lean.
- **Color:** el acento bronce (`--af-accent`) marca acciones principales, selección y estados. Los colores de reino, categoría o rareza identifican cosas; no decoran.
- **Bordes:** un borde completo de 1 px, teñido si hace falta. Nada de barras de color en un lateral.
- **Profundidad:** sombras con desplazamiento sólo donde algo flota (fichas del mapa, ciudades). Sin halos ni brillos.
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
