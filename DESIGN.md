# Diseño de Adventure Forge

Adventure Forge es una herramienta de trabajo dentro de Foundry VTT: el GM y los jugadores la usan en mitad de una sesión. La interfaz tiene que parecer parte de Foundry y quitarse de en medio. La única pieza con voz propia es el **mapa del reino**.

## Reglas

- **Tipografía:** la de Foundry (Signika) en toda la interfaz. Cinzel sólo para los nombres de reino sobre el mapa, como rotulación cartográfica.
- **Color:** el acento bronce (`--af-accent`) marca acciones principales, selección y estados. Los colores de reino, categoría o rareza identifican cosas; no decoran.
- **Bordes:** un borde completo de 1 px, teñido si hace falta. Nada de barras de color en un lateral.
- **Profundidad:** sombras con desplazamiento sólo donde algo flota (fichas del mapa, ciudades). Sin halos ni brillos.
- **Rótulos:** en minúsculas con mayúscula inicial. Sin mayúsculas espaciadas ni etiquetas encima de los títulos.
- **Iconos:** Font Awesome en la interfaz; la biblioteca de `assets/icons` para retratos de unidades, edificios, amenazas, recursos y estandartes. Sin emojis.
- **Movimiento:** sólo para mostrar un cambio que ha provocado la persona. El único aviso animado es el de revuelta; con «reducir movimiento» se detiene.
- **Cifras:** numerales tabulares donde un número cambia.
- **Textos:** el botón dice lo que hace («Pagar», «Aplicar resultado»). Los errores dicen qué ha pasado y cómo arreglarlo. Sin exclamaciones ni preguntas retóricas en la interfaz (sí en las tarjetas de chat de sucesos del juego).
- **Un solo botón principal** por bloque de trabajo; las acciones repetidas por fila son secundarias.
