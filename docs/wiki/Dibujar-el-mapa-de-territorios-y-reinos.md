# Dibujar el mapa de territorios y reinos


![Mapa del mundo con dos reinos, amenazas y ejércitos](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/mapa-mundo.webp)

El mapa se dibuja en **pixel art**, al estilo de los Heroes of Might and Magic y Civilization clásicos: cada terreno tiene su textura de bloques, los hexágonos tienen relieve (pared de tierra debajo y agua hundida, con la orilla asomando), y los bosques, montañas, pueblos, torres y castillos son sprites dibujados a mano. Funciona con cualquier terreno, también los que crees tú: la textura sale de su color. Si prefieres el dibujo anterior, en *Configurar* cambia **Estilo del mapa** a *Vectorial clásico*.

**No todos los territorios tienen nombre.** Sólo llevan rótulo en el mapa los que lo tienen: capitales, ciudades, ruinas, parajes con algo dentro o los que tú bautices. Los demás se ven por su terreno y, en listas, avisos y crónicas, se nombran por terreno y coordenadas («Bosque (3, −2)»). Los mundos generados al azar y los hexágonos que pintas a mano nacen sin nombre; escríbelo en el panel del territorio cuando lo necesites.

![Detalle del mapa en pixel art](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/mapa-pixel.webp)

1. Activa **Territorios y reinos** en *Configurar*. Abre el mapa con `Mayús+M`, el botón *Mapa del reino* de los controles o *Panel → Reinos → Abrir mapa*.
2. Si no tienes terrenos, pulsa **Terrenos de ejemplo**: 14 terrenos (llanura, cultivos, bosque, selva, colinas, montaña, tundra, pantano, desierto, volcán, costa, lago, ciudad y ruinas), cada uno con su dibujo, color, coste de marcha, defensa, huecos y modificadores de combate. El campo **Dibujo** de cada terreno elige su decoración (árboles, picos, olas, casas…).
3. **Dibuja** con las herramientas de la barra superior:
   - **Pintar terreno** (pincel): elige un terreno y arrastra sobre las casillas. Las casillas vacías se convierten en territorios nuevos.
   - **Asignar reino** (bandera): elige un reino y arrastra para repartir territorios. Con «Sin reino» los dejas libres.
   - **Borrar** (goma): arrastra sobre los territorios que sobren.
   - **Seleccionar** (flecha): pulsa un territorio para ver y editar sus datos en el panel lateral.
4. **Navega por escalas**, como en un juego 4X:
   - **Mundo:** todo el mapa, con el nombre grande de cada reino.
   - **Reino:** pulsa el nombre de un reino (o doble clic en uno de sus territorios). El mapa lo encuadra, atenúa el resto y el panel muestra su tesoro, producción por periodo, territorios, ejércitos y amenazas.
   - **Ciudad:** doble clic en un territorio o *Ver ciudad* (guía 12).
   - La barra de migas (*Mundo › Reino › Ciudad*) y `Esc` te devuelven arriba.
5. **Capas:** los botones de la derecha muestran u ocultan nombres, dibujos del terreno, **influencia**, **amenazas**, ejércitos, edificios y la rejilla. El **minimapa** de la esquina muestra los reinos y la parte visible; púlsalo para centrar la vista. El botón **Turno (+7 d)** avanza el reloj del mundo un periodo y lo simula todo.
6. **Ajusta cada territorio** en el panel lateral: nombre, terreno, reino, población, estabilidad, desarrollo, fortificación, huecos (si quieres fijarlos a mano), características, notas y si lo ven los jugadores.
7. **Crea los reinos** en *Panel → Reinos → Reinos*: nombre, color, escudo, **facción** (su tesoro son los recursos de esa facción), gobernante y capital.
8. **Define características** en *Panel → Reinos → Características*: rasgos como «Fértil», «Minas de plata» o «Frontera» que suman defensa, huecos, estabilidad, crecimiento, producción o modificadores de combate.

Cada periodo (7 días por defecto, en *Ajustes → Periodo de los territorios*), al **resolver días**:
- Los territorios **producen** para su reino. La producción escala con la estabilidad, de ×0,5 a ×1,5, y las amenazas la reducen.
- La **estabilidad** cambia con las características, los edificios, las amenazas, la ocupación enemiga y la presión cultural, y tiende poco a poco hacia 50. Con 10 o menos, aparece un aviso de **revuelta**.
- La **población** crece con estabilidad alta, con los rasgos y con los edificios de crecimiento.

En el mapa, la estrella marca la capital, la torre indica fortificación, los cuadraditos son edificios, el círculo rojo parpadeante señala un territorio inestable y los círculos con puntos rojos son amenazas (un punto por nivel).


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
