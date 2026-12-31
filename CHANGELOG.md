# Changelog

## 2.49.0
### Salas despejadas, puertas comprobadas, diario enlazado y rehacer una parte

- **Las salas ya no llevan muebles ni objetos.** Sólo quedan las escaleras y, en el plano del director, el símbolo de cada trampa. Las antorchas siguen dando luz en la escena sin dibujarse.
- **Cada puerta tiene muro a los dos lados:**
  - antes de colocarla se comprueba que sus dos extremos toquen un muro y que haya paso a ambos lados;
  - si no cabe, se prueba en mitad del pasillo y, si tampoco, queda como vano abierto;
  - un vano mal colocado ya no puede volverse puerta secreta.
- **Puertas en Foundry según lo que son:** cerradas, abiertas (una de cada cuatro empieza abierta, también dibujada así), con llave, secretas (se ven como muro en el fondo de la escena), rejas que dejan ver, vanos sin muro y ventanas que dejan pasar la vista y la luz.
- **Diario enlazado:**
  - cada sala dice a qué salas da y por qué puerta, con enlaces a sus páginas;
  - el resumen trae un índice enlazado de todas las salas;
  - la escena queda asociada al diario, y la nota de cada número lleva el nombre de la sala y abre su página.
- **Rehacer una parte de la mazmorra** desde el generador: una sala de la lista o una zona marcada arrastrando sobre el plano. Lo demás conserva su número y su contenido.
- Las salas de cueva que se salían de su rectángulo encuentran ya todas sus salidas.

## 2.48.0
### Mobiliario a tinta en las mazmorras

- **37 piezas dibujadas a mano** sustituyen a los símbolos geométricos del plano: sarcófagos, ataúdes, altares, estatuas, toneles, cajas, sacos, camas, mesas, estanterías, cofres, armarios, fuentes, chimeneas, alfombras, pozos, escaleras (de piedra, naturales o de caracol), estalagmitas, telarañas, jaulas y fosos.
  - El mobiliario es de Thomas Seliger (GAL 1.0, con atribución) y los símbolos, de Mark Gosbell (CC0).
  - Se incrustan en el SVG de cada plano, sólo las que usa, para que la escena de Foundry las muestre.
  - Si no se pueden cargar, el plano usa los símbolos vectoriales de antes.
- **Más mobiliario en las salas grandes:** una pieza por cada catorce casillas, hasta cinco. Las cuevas tienen estalagmitas y telarañas, y las criptas, ataúdes.
- **Trampas marcadas** con el símbolo clásico en su casilla, sólo en el plano del director. La escena de los jugadores no las muestra.
- Las estalagmitas tapan la vista en la escena, como las estatuas y las columnas.

## 2.47.1
### Textos pequeños

- Ningún texto de las ventanas baja ya de 11 px: tablas de encuentros, casillas de filtro, matriz de fases, ajustes de los relojes y rondas de batalla. Los rótulos de los mapas no cambian: crecen con el zoom.

## 2.47.0
### Libro del grupo, cargos de expedición y estaciones

- **Libro del grupo** (función nueva, activa por defecto), con tres pestañas:
  - **Contratados:** sueldo diario, lealtad y estado. Cobran en cada viaje, y si el viaje se detiene tiran 2d6 contra su lealtad: quien saca más se planta.
  - **Rencillas:** quién, qué pasó y en qué quedó.
  - **Caídos:** los muertos en una expedición de West Marches entran solos.
- **Cargos de viaje nuevos:**
  - *cartógrafo:* encuentra más lugares;
  - *intendente:* comida restante, días hasta la base y aviso del punto de no retorno;
  - *cronista:* informe de expedición automático en un diario.
- **Terreno según la estación:** cada terreno tiene su mala época y el diario lo avisa. Se puede apagar en *Funciones*.
- **Generadores nuevos:** *Contratado* (se añade a la lista) y *Rastros de una facción* (rastro, contacto y reclamación).

## 2.46.0
### Encuentros de viaje, gente corriente y regiones

- **Encuentros con la regla 60/40,** en el generador y en los viajes del mapa:
  - criaturas en cuatro de cada diez, con su forma de evitarlas y lo que cuesta;
  - rastros que llevan a algo, a veces a un lugar ya conocido cerca;
  - gente con un gancho (lo que sabe, quiere o lleva);
  - peligros del entorno con dos salidas de distinto coste;
  - hallazgos concretos.
- Tirada de reacción de 2d6 para criaturas y gente. De noche, sólo lo que tiene sentido a oscuras.
- **Generadores nuevos:**
  - *Amenaza que se acerca:* señal, presión y crisis, con la regla de 2d6 por guardia.
  - *Gente corriente:* estrato, oficio y destreza, aspecto, carácter y familia.
  - *Región en una tarde:* tres hechos, un giro, barreras y tres edades con sus vestigios.
- **Asentamientos:** papel que tiene el lugar en esta sesión, con cómo llevarlo, qué preparar, cómo se complica y un gancho, y una primera impresión lista para leer.
- Nuevas tablas en español e inglés para todo lo anterior.

## 2.45.0
### Interiores, pisos que encajan y escenas con niveles

- **Tres temas nuevos de interior: posada, mansión y prisión.**
  - Las estancias se tocan con muros finos, sin roca entre ellas, y las mansiones y prisiones tienen un pasillo central.
  - Cada estancia tiene una función según el piso: sala común, cocina junto al salón o el comedor, reservado, despensa, letrina, habitaciones, cuarto del posadero, baño, desván, recibidor, biblioteca, capilla, cuarto del servicio, dormitorios, despacho, galería, cuarto de los niños, sala de guardia, armería, celdas, sala de interrogatorios y pozo del olvido.
  - Muebles nuevos: barra, chimenea, fogón, estantería, armario, escritorio, bañera, banco, alfombra y grilletes. Van contra la pared o en medio según lo que son, nunca delante de una puerta.
  - Ventanas en las fachadas, puerta a la calle y rejas en las celdas, que en la escena dejan ver pero no pasar.
  - Tablas propias de ocupantes, jefes y detalles en español e inglés.
- **Pisos y niveles alineados:** la escalera de llegada de cada nivel cae sobre la de bajada del anterior, también en las mazmorras, donde se llega a la sala más cercana a esa escalera. Todos los niveles tienen el mismo tamaño.
- **Foundry 14: una escena con un nivel por piso,** con muros, notas y luces en su nivel y una región de escalera que cambia de nivel. La posada y la mansión suben; las mazmorras y la prisión bajan. En Foundry 13, una escena por piso, como antes.
- **Llaves:** cada puerta cerrada con llave tiene su llave en una sala a la que se llega antes.
- Escaleras colocadas contra una pared y lejos de las puertas, y las charcas ya no las tapan.

## 2.44.0
### Muros, puertas, agua y luces en las mazmorras

- **Estilos de muro a tinta:**
  - piedra labrada, con sillares por fuera del muro y dovelas en las salas redondas;
  - roca natural, con haces de trazos y piedras sueltas;
  - tierra, punteada;
  - hielo, con grietas rectas que se ramifican.
- El estilo sale del tema y del terreno (tundra: hielo; pantano, bosque y llanura: tierra), o se elige en el generador con el nuevo selector «Muros».
- **Puertas en el hueco del muro de la sala,** con jambas, también en la escena de Foundry. Las secretas se ven como muro en el fondo de la escena.
- **Mobiliario según el papel de la sala:** cofre, trono o nido, pedestal y antorchas, más fuentes, bancos, armeros y hongos.
- **Agua, lava y hielo con orilla blanda,** que crecen por la sala sin tapar mobiliario ni pasillos; dibujo de lava con burbujas y de hielo con grietas.
- **Escena de Foundry:** columnas, estatuas, rocas y fuentes tapan la vista, y hay luces en antorchas, braseros, círculos mágicos, hongos y lava.
- **Mapa del mundo:** ríos y caminos en curvas que serpentean, en el mapa del reino y en la vista previa del asistente.
- **Corregido:**
  - unas cloacas podían quedar partidas en dos islas sin camino entre ellas;
  - varios planos en la misma página (niveles, historial) podían mezclar sus máscaras de dibujo.

## 2.43.0
### Mazmorras a tinta

- **Nuevo dibujo en blanco y negro:**
  - roca rayada a haces de trazos junto a muros y pasillos, con un halo gris de sombra;
  - muros negros gruesos que siguen el contorno real de cada sala;
  - cuadrícula sólo en el suelo;
  - agua con ondas, columnas, escombros y escaleras con peldaños.
- **Mobiliario según el tema:** sarcófagos, estatuas, altares, braseros, mesas, camas, cajas, toneles, carretillas, rejillas, estanterías, círculos de invocación, huesos, rocas y nidos.
- **Formas de sala:** redondas, en cruz y en L además de rectangulares. Hay columnatas en las salas grandes, el patio de armas y la nave del templo, y nichos funerarios en las criptas. Las salas centrales de la torre y el santuario del templo son redondos.
- **Pasillos de dos casillas** en cripta, templo, fortaleza y torre, con puertas dobles (también en la escena de Foundry). Los pasillos de las cuevas se ensanchan de forma irregular.
- **Cuevas con contorno quebrado,** y los muros de su escena siguen ese mismo contorno, de modo que la visión coincide con el dibujo.
- Si el terreno pide agua y ninguna sala la recibe por azar, se encharca la más grande.

## 2.42.0
### Mazmorras con arquitectura y mundos con ríos, caminos y pueblos

**Mazmorras**
- **Cada tema tiene su planta:**
  - cripta y templo, planta de iglesia (vestíbulo, nave, capillas simétricas, crucero en el templo, santuario y cripta debajo);
  - fortaleza, puerta fortificada, patio de armas, torreones, alas unidas por el adarve y torre del homenaje;
  - mina, galería principal con ramales;
  - cloacas, retícula de cámaras unidas por canales de agua con andén;
  - torre de mago, varias plantas unidas por escaleras;
  - guarida, con una gran caverna para el jefe.
- **Terreno:** nueva opción en el generador. Si no se elige tema, el terreno lo decide. Además pone agua, lava o hielo en algunas salas y añade detalles propios: 14 tablas nuevas.
- **Dos facciones** se reparten las salas desde dos bases alejadas, con una relación entre ellas (tabla nueva). En el plano se distinguen por el color del aro del número.
- **Hasta tres niveles,** cada uno con su plano y su escena, con bajada y llegada entre ellos. Los niveles hondos de criptas, templos y fortalezas pueden acabar en cuevas.
- El plano se recorta a lo que se usa: escenas más pequeñas y sin roca sobrante.

**Mundos**
- **Formas nuevas:** archipiélago y tierras altas.
- **Clima:** templado, frío, cálido, árido o húmedo.
- **Ríos** que nacen en las montañas y bajan al mar, con lagos donde se atascan y orillas de cultivo.
- **Capitales junto al agua y pueblos** en cada reino (opción nueva).
- **Caminos** entre capitales y pueblos, por la ruta más fácil, que se juntan en una red.
- **Montañas en cordilleras.**
- **Amenazas según el terreno.**
- **Carácter de cada reino:** su descripción sale del terreno dominante; 13 tablas nuevas.
- El mapa del reino y la vista previa del asistente dibujan ríos, caminos y pueblos.

**Corregido:** el relieve de los mundos salía en franjas verticales, porque el ruido apenas cambiaba de una fila a otra. Por eso, una semilla de mundo guardada antes de esta versión da ahora un mapa distinto.

## 2.41.0
### Un mundo más variado: 1.592 entradas nuevas por idioma

Las 265 tablas más cortas o más usadas crecen; ahora hay 5.630 entradas por idioma en 367 tablas (eran 4.038). Se repiten mucho menos las mismas frases:

- **Personas:** deseos, secretos, aspecto, manías y rango de los PNJ; quién encarga los trabajos, qué hay que hacer, dónde, con qué giro y qué recompensa; tramas, facciones (nombres, objetivos y métodos), compañeros, mercaderes, secretos de familia, dones de hadas y encargos de caza.
- **Lugares:** problemas, fama, mercancías, instituciones, leyes, enseñanza y tráfico de los asentamientos; nombres y detalles de los lugares de interés; ruinas, castillos (tipo, defensas, señores, estado y secretos), barrios, posadas, aldeas y fiestas.
- **Viaje:** encuentros y escenas de los catorce terrenos, penalidades del camino en bosque, selva, montaña, pantano, desierto y tundra, escenas urbanas y de camino, y obstáculos de persecución.
- **Mazmorras:** salas, rasgos, ocupantes y jefes de los ocho tipos de mazmorra; acertijos, secretos, trampas, luz, sonidos y olores; monstruos (rasgos, habilidades, ataques, debilidades y motivos), maldiciones, artefactos, armas con historia y tesoros.
- **Lo nuevo de la 2.39 y la 2.40:** encuentros en la ciudad, religiones, presagios, planos, compañías de armas, jerga, barcos piratas, escuelas marciales, golpes, preparación de la sesión, complicaciones, juergas, libros, magia desbocada, críticos, lugares encantados y cultos.

Todas las entradas están en los dos idiomas, concuerdan con las plantillas que las usan (género, artículo, frase) y se han tirado sesenta veces por generador sin dejar huecos ni marcas sin resolver.

## 2.40.0
### Preparar la sesión, quince generadores y fallos encontrados en un mundo real

Probado en un Foundry 14 (build 371) con La Marca del Este y un mundo con dos reinos, 81 territorios y 17 edificios.

**Corregido**
- Con el tema Heroes, los botones de icono (menú y cerrar de cada ventana, y los que sólo llevan icono) salían vacíos: el tema les ponía su tipografía y tapaba la de los iconos. Ahora conservan Font Awesome 7 (Foundry 14) o 6 (Foundry 13).
- La fecha del calendario del núcleo se mostraba como «0000-01-02 00:00:00» y se partía en dos líneas. Ahora se lee «2 de Enero del año 0, 00:00».
- «Recursos bajo mínimos» avisaba de «Disturbios 0», que es justo lo deseable. Los recursos que empiezan en su mínimo ya no se avisan ahí.
- En Materiales y en los lugares de recolección aparecía una casilla «AF.Realm.TerrainName.none» sin traducir.
- Los PNJ creados desde un generador guardaban la descripción sólo en un diario aparte. Ahora también va a la ficha, en el campo de biografía o de notas del sistema (dnd5e, pf2e, La Marca del Este y los que tengan un campo parecido).
- «Mi aventura» sin personaje asignado era una ventana grande con una sola frase. Ahora se ajusta al contenido y ofrece abrir el diario de misiones, el calendario y el mapa.

**Nuevo**
- **Preparar la sesión**, con los ocho pasos de *Return of the Lazy Dungeon Master*. Los diez secretos y pistas salen primero de la partida (misiones, amenazas, facciones y rumores) y el diario que crea los deja en una lista para tacharlos.
- **Catorce generadores más:** complicación, noche de juerga, por qué falta un personaje, golpe, barrio, aldea, ambiente de mazmorra, lugar encantado, culto secreto, crítico y pifia, magia desbocada, libro o tomo, barco pirata y escuela marcial.
- **Posadas** con diez campos nuevos: clase de sitio, dónde está, quién atiende, bebida, clientela, esta noche, bronca, juegos, norma de la casa y secreto.
- 561 entradas nuevas por idioma en 59 tablas.

## 2.39.0
### Lo que faltaba de los libros y una wiki que se escribe sola

- **Siete generadores nuevos:** encuentro en la ciudad (doce tipos de personaje, con seis o siete situaciones cada uno), nombres por pueblo (siete pueblos, con sílabas propias), compañía de armas, jerga del hampa (germanía y *cant* históricos), religión, presagio celeste y plano o semiplano.
- **PNJ:** motivación, objetivo inmediato y clase social.
- **Asentamientos:** situación, tejados y muros, lugares singulares según el tamaño, y oficios contados según la población (52 oficios, del zapatero al librero).
- **Catástrofes mitigadas:** un granero, un hospital, una fuente o unas murallas terminadas reducen a la mitad el daño de la catástrofe que les toca y evitan la amenaza. El informe del turno dice qué edificio la mitigó.
- **Wiki:** tres páginas de referencia nuevas que se generan a partir del código cada vez que se reconstruye: todos los ajustes con su explicación, tipo y valor por defecto; las 44 funciones activables con sus dependencias; y los generadores con las tablas que usa cada uno y cuántas entradas tienen (308 tablas, unas 3.500 entradas por idioma).
- 632 entradas nuevas por idioma en 52 tablas.

## 2.38.4
### Murallas, torres y escalas de la vista de ciudad

- **Muralla de piedra de verdad:** se monta casilla a casilla con las piezas de muralla almenada de Unknown Horizons, el mismo juego y la misma escala que los edificios. Sustituye a la franja dibujada a mano.
- **Torres:** cuadradas, de piedra, con almenas, hechas apilando bloques de la misma muralla. Hay una en cada esquina y otra a mitad de cada lienzo. Antes eran rectángulos con un tejado triangular.
- **Fortaleza, puerta y murallas** (los planos de ese tipo): ahora son un fortín de piedra con cuatro torres y torre del homenaje, montado con esas mismas piezas. Antes usaban el castillo de Wesnoth, borroso y de otro estilo.
- **Escalas coherentes:**
  - los edificios de Wesnoth (pozo, templo, mina, tienda, obelisco, faro, portal, puesto, ruinas, mausoleo) tienen ahora un tamaño fijo según lo que representan, medido con las casas de Unknown Horizons. El pozo y el obelisco ocupan una casilla; el templo, dos. Antes el pozo era tan ancho como una casa;
  - la huella de los de Unknown Horizons se calcula redondeando bien, así que la atalaya de madera y el molino ya no se apoyan como si ocuparan una sola casilla.

## 2.38.3
### Vista de ciudad isométrica

- **Con el mapa pintado, la vista de ciudad pasa a ser isométrica**, sin horizonte. Los edificios están dibujados desde ese ángulo, así que ahora todo encaja: suelo, calles, edificios, árboles y muralla se ven igual. La perspectiva con horizonte de las versiones 2.38.1 y 2.38.2 no casaba con ellos y se ha quitado.
- **Edificios a su tamaño real:** una plaza mayor ocupa seis casillas, una casa dos y un molino una, como en el juego original del que vienen.
- **Trazado:** 32 manzanas en una cuadrícula con calles empedradas y el ayuntamiento en la plaza central. El ayuntamiento crece con el desarrollo, de campamento a plaza de piedra. Las manzanas se ocupan de dentro afuera.
- **Alrededor:** campos de cultivo y bosque. Si la ciudad está fortificada, una muralla con torres por la calle de ronda; el lienzo de delante tapa lo que tiene detrás.
- **Parcelas:** las construidas llevan un solar del color de su categoría y una placa con el nombre y el nivel. Las libres son un solar de tierra con borde discontinuo y las bloqueadas, una sombra con candado.
- La rueda acerca y aleja y se puede arrastrar para moverse, como en las otras vistas.
- Generada con `tools/tiles-iso.py`, que escribe también las posiciones de las manzanas (`scripts/apps/iso-layout.js`).

## 2.38.2
### Vista panorámica con perspectiva real

- **Una sola cámara para toda la escena.** El suelo, el camino, la plaza y las calles se dibujan sobre el plano del mundo y se proyectan desde un punto de vista elevado. Las parcelas y el ayuntamiento salen de esa misma proyección. Antes el suelo era una textura plana con un horizonte bajo y los edificios, vistos desde arriba, no casaban con él.
- **Lo lejano se ve como tal:** más pequeño, más alto en pantalla, más junto y más azulado por la bruma. El camino y las calles convergen hacia el fondo, y las sombras y los solares se aplastan según la distancia.
- **Fondo:** una cordillera continua en dos planos con nieve en las cumbres y arboledas que se pierden en la bruma. La muralla, si la hay, está en su sitio, detrás del ayuntamiento.
- **Reparto:** las primeras parcelas que se ocupan son las del centro, junto al camino, para que una ciudad pequeña no deje vacío el primer plano.
- La escena se genera con `tools/tiles-pano.py`, que también escribe la posición de cada parcela (`scripts/apps/pano-layout.js`).

## 2.38.1
### Vista panorámica de ciudad rehecha

- **Composición de pantalla de ciudad:** el ayuntamiento al fondo sobre una plaza empedrada, con un camino que llega hasta el espectador. Los edificios se reparten alrededor en profundidad: los de delante son mayores y tapan a los de detrás. Antes iban en tres filas rectas sobre un prado.
- **Paisaje:** cielo con nubes según la hora, cordillera, un bosque en el horizonte, hierba con manchas de hierba seca y tierra, y árboles que enmarcan las esquinas. Si la ciudad está fortificada, una muralla de piedra con dos torres cierra el fondo; antes era una franja gris delante.
- **Parcelas:** las libres se ven como solares de tierra con estacas, y el «+» sale al pasar el ratón. Las bloqueadas son una sombra con candado.
- **Nombres:** cada edificio lleva una placa con el filete del color de su categoría y el nivel en números romanos. Las placas van siempre por encima, así no las tapa otro edificio.
- **Ventana:** la escena llena toda la ventana, sin franjas vacías arriba ni abajo.

## 2.38.0
### Mapa y ciudades pintados

- **Nuevo estilo de mapa por defecto, «Pintado»:** losetas de terreno pintadas en lugar de texturas de bloques.
  - 18 juegos de terreno con tres variantes cada uno: llanura, estepa, cultivos, bosque, taiga, selva, colinas, tierras baldías, montañas, tundra, glaciar, pantano, desierto, volcán, costa, mar, ciudad y ruinas.
  - Los bordes entre terrenos se funden, y árboles, cumbres y tejados asoman sobre la casilla de arriba.
  - Las capitales llevan un castillo.
- **Ciudades:** unos 60 edificios pintados (molino, herrería, taberna, iglesia, cuartel, astillero, mina…) sustituyen a las fichas con icono en las vistas de cuadrícula, distritos y panorámica. Los suelos son empedrado, hierba, agua y roca pintados.
- **Vista panorámica:** paisaje con montañas y arboledas, cielo según la hora y una casa consistorial que pasa de campamento a plaza de piedra según el desarrollo.
- **Los estilos anteriores siguen ahí:** *Configurar → Estilo del mapa* permite elegir «Pixel art» o «Vectorial clásico».
- **Licencias:** el arte es de The Battle for Wesnoth (GPL-2.0-or-later) y Unknown Horizons (CC BY-SA 3.0). Va en `assets/tiles` con su atribución y los guiones que lo componen.
- **Generadores**, con ideas de los libros añadidos en esta tanda:
  - *Asentamiento:* por qué existe (mercado, puerto, plaza fuerte, villa de estudio…), su trazado, y cuánta gente vive de oficios y cuántos maestros hay (Engineering Towns).
  - *Reino:* forma de gobierno entre 15 (Nation Builder) y conflicto interno (Insidiae).
  - *Gancho de aventura:* reparto con quien puede ayudar, quien compite, quien estorba y quien es imprevisible (Insidiae).

## 2.37.0
### Revisión, tablas más ricas y wiki

- **Wiki:** toda la documentación está ahora también en páginas separadas en `docs/wiki` (instalación, inicio rápido, una página por guía, funcionalidades, referencia y preguntas frecuentes). Se genera a partir del README con `tools/build-wiki.py` y un flujo de GitHub la copia a la pestaña Wiki del repositorio.
- **Tablas de exploración:** 129 entradas nuevas en español y en inglés. Cada tipo de lugar de interés (ruinas, cuevas, torres, santuarios, minas, puentes…) pasa de 3 o 4 nombres a 7 u 8, y cada terreno gana 4 o 5 encuentros propios.
- **Corregido (West Marches):** al traer una misión de otro mundo se perdía quien la encargaba. Ahora se enlaza con el personaje del mismo nombre y, si no existe, se conserva el nombre.
- **Corregido (Previsión):** un suceso que creaba una misión daba un error en la consola durante la previsión y no aparecía en el resumen. La previsión tampoco intenta ya escribir la crónica.
- **Diario de misiones:**
  - el disparador de cada objetivo se lee con su nombre («Conseguir objeto: piel») en vez de con su clave interna, y sólo se muestra si tiene valor;
  - «Encargada por» ya no aparece vacío;
  - con el tema Heroes, el título de la misión no se parte en tres líneas.
- **Plazos vencidos:** se leen «hace 1 d» en vez de «−1 d» (panel de inicio, calendario y reposición de tiendas).
- **Taller:** la insignia de nivel de cada oficio dice «Nv. 1» en vez de un número suelto.
- **Simulador de batallas:** el rótulo del resultado usa la tipografía del tema Heroes.

## 2.36.1
### Revisión: seguridad e interfaz

- **Seguridad (Foundry v14):** las peticiones de los jugadores al GM van ahora por las consultas de Foundry, que dicen quién las envía. Antes viajaban por el socket con un identificador escrito por el propio cliente: un jugador con conocimientos podía hacerse pasar por el GM y saltarse las comprobaciones de permisos. En v14 esa vía queda cerrada. En v13 Foundry no ofrece una forma de saber quién envía un mensaje, así que se mantiene la de antes.
- **Seguridad:** los colores de terrenos, reinos y edificios que acaban dentro del mapa SVG se filtran. Un paquete compartido o un fichero de West Marches con un color manipulado ya no puede meter código en el mapa.
- **Tema Heroes:**
  - los diálogos de confirmación y de formulario que abre el módulo llevan su tema;
  - las casillas y los botones de opción tienen el aspecto del tema: hundidos, con la marca en oro;
  - las pastillas y las fichas también van a escuadra, sin esquinas redondeadas.

## 2.36.0
### Tema Heroes: ventanas y mensajes de 4X clásico

- **Nuevo tema visual por defecto, Heroes**, inspirado en Heroes of Might and Magic III y en los Civilization II y III:
  - marco de madera tallada con biseles y tachones dorados;
  - fondo de cuero granate y cabeceras de madera;
  - títulos en Cinzel y texto en EB Garamond.
- **Botones y menú lateral:** tablillas biseladas con la luz arriba a la izquierda. La pestaña activa, la opción elegida y el botón principal se ven hundidos y en granate, así el estado no depende sólo del color.
- **Paneles:** cuadros hundidos con filete dorado y cabecera de madera. Las barras de progreso van en un canal negro con borde dorado. Los campos van hundidos, y los grupos de opciones llevan una placa con el título.
- **Tarjetas de chat y rastreador de misiones** enmarcados como cuadros de mensaje, con el título centrado.
- **El aspecto de Foundry sigue disponible:** *Ajustes del módulo → Tema visual → Foundry*. Es un ajuste de cada navegador.
- El arte del tema (marcos 9-slice y texturas sin costura, 11 KB en WebP) se genera con `tools/theme-art.py`.
- `DESIGN.md` está reescrito con la nueva dirección.

## 2.35.0
### Territorios sin nombre

- **No todos los territorios tienen nombre:** los hexágonos pintados a mano, los de un mapa importado y la mayoría de los de un mundo al azar nacen sin nombre y sin rótulo. En los mundos al azar sólo se nombran las capitales, las ciudades, las ruinas, los volcanes, los parajes con lugar de interés y algún lago o paraje suelto.
- Donde hace falta nombrarlos (panel, listas, avisos, crónica, mundo vivo, sucesos, ejércitos, asedios, exploración, correo, West Marches…) se muestran por terreno y coordenadas, «Bosque (3, −2)», sin guardar ese texto como nombre.
- El panel del territorio muestra ese texto como sugerencia en el campo del nombre; basta escribir uno para que aparezca en el mapa.
- La base de West Marches se puede elegir entre todos los territorios, no sólo los que tienen nombre.

## 2.34.0
### Mapa y ciudades en pixel art

- **Mapa hexagonal en pixel art** al estilo de los Heroes of Might and Magic y Civilization clásicos:
  - una textura de bloques para cada terreno, sin costuras y sacada de su color, así que también vale para terrenos propios;
  - paleta saturada;
  - relieve 2,5D, con una pared de estratos bajo cada hexágono y el agua hundida, con paredes de agua profunda y la orilla asomando;
  - juntas oscuras entre casillas.
- **Sprites dibujados a mano** con contorno: árboles, pinos, pinos nevados, palmeras, picos nevados, colinas, campos, cañas, dunas, olas, casas de entramado con tejado rojo, torre con tejado azul, castillo, volcán, ruinas, rocas y barcas. Los bosques y montañas llenan el hexágono.
- **Niebla de guerra de bloques**, rótulos con fuente pixelada (Pixelify Sans) y una leyenda de terrenos con los mismos colores que el mapa.
- **Ciudades:**
  - En cuadrícula y en distritos: casillas con textura (adoquines, losas, agua, muro, jardín), edificios con bisel y esquinas rectas.
  - En panorámica (estilo Heroes): cielo por bandas, montañas escalonadas con nieve, sol o luna de bloques, castillo en pixel art que crece con el desarrollo, y peanas y baldosas con bisel.
- Nuevo ajuste **Estilo del mapa**, con pixel art por defecto o el vectorial clásico.

## 2.33.0
### West Marches con todas las funciones, y más contenido

- **Personajes de los jugadores en el mundo compartido:** ficha, objetos, efectos y todo lo que el módulo guarda en el personaje (heridas, borracheras, oficios, desgaste, maldiciones, comidas). Se reconocen por nombre la primera vez y luego por un identificador común; los permisos de cada mundo se respetan.
- **Tiendas, cofres y tablones compartidos** con su inventario.
- Cualquier cambio en una ficha, un objeto o un efecto de esos actores activa el guardado automático.
- **Doce acontecimientos nuevos** (108 en total): marcas de otro grupo, un mensaje en un mojón, una expedición que no vuelve, guías y vendedores de mapas, un grupo rival que presume, un fortín en la frontera, aludes, fango traicionero, restos de un naufragio, buena caza y refugio en la tormenta.
- **Registrar un lugar:** tres lugares más (oficina del capitán de puerto, trasgo muerto y escritorio, de *The Book of Random Tables*) y una lista de títulos de libros que aparece en estudios, oficinas y alcobas.
- Revisión de todos los textos (listas, acontecimientos, rumores e interfaz) en busca de espacios dobles, signos mal puestos y llaves sin cerrar.

## 2.32.0
### West Marches: todo el mundo sincronizado

- **Se comparte todo por defecto:** facciones, relaciones, relojes, rumores, misiones, influencia, economía, fecha y tiempo atmosférico, ejércitos y asedios, edificios, informes de turno, y el mundo vivo en marcha (guerras, batallas, sucesos con sus esperas y la crónica). Las campañas ya configuradas con la selección anterior pasan a compartirlo todo.
- **Guardado automático:** cualquier cambio del mundo se sube solo a los pocos segundos. No genera revisiones vacías, no se dispara con lo que se trae de otro mundo ni con lo propio de cada uno (posición del grupo, reloj de exploración), y si otro mundo guardó antes avisa una vez y lo deja pendiente.
- Al abrir un mundo, las campañas nuevas traen los cambios sin preguntar. Traer con cambios sin guardar pide confirmación.

## 2.31.0
### West Marches: jugadores y misiones

- **Propuestas de los jugadores** en *Mi aventura*: proponer una salida con objetivo y hora, apuntarse y borrarse. Pasan por el director (sólo con personajes propios; los muertos no se apuntan) y viajan a los demás mundos de la campaña. Desde el panel, **Salir con este plan** abre la expedición con quienes se apuntaron.
- **Misiones compartidas entre mundos:** identificador común para no duplicarlas, encargados reconocidos por nombre y las misiones propias de cada mundo intactas.
- La ventana del jugador muestra su estado (en la base, de expedición en otro mundo…) y los últimos informes.
- Guardar no se bloquea por una revisión más nueva hecha desde este mismo mundo.

## 2.30.0
### West Marches

- **Mundo compartido entre mundos de Foundry** del mismo servidor o de la misma cuenta de The Forge: un fichero en `Data/adventure-forge-shared/` con las partes que elijas (mapa, historia, economía, calendario…). Revisiones para no pisar cambios de otro mundo, aviso o descarga automática al abrir, y fecha compartida sin repetir la simulación.
- **Expediciones:** se abren con objetivo y personajes desde la base y se cierran con el informe y el destino de cada uno (en la base, fuera o muerto). Tarjeta en el chat, registro de expediciones y ruta recorrida.
- **Registro de personajes** común: nadie sale de expedición en dos mundos a la vez.
- **Peligro por distancia a la base:** franjas de hexágonos que suben la probabilidad de encuentro, con aviso en el diario de viaje.
- Nueva pestaña *West Marches* en el panel, función activable y tutorial. El asistente de configuración la deja activa en los estilos de mundo abierto y dominios, y la apaga en el de partidas sueltas.

## 2.29.0
### Textos generados más naturales y variados

- **Concordancia en español:** el oficio, el carácter, el arquetipo y el rango salen en el género del personaje («Joranea, monja errante (curiosa)»), también en posaderos, personajes notables, el asistente de PNJ y los parientes. Las listas admiten `{o|a}` para escribir tus propias entradas así.
- **Sin repeticiones dentro de un resultado:** una mazmorra ya no pone «sarcófagos abiertos» en cuatro salas; cada lista agota sus entradas antes de repetir. La misma semilla sigue dando el mismo resultado.
- **Encargos con sentido:** el verbo y el objeto van juntos («quemar un nido de arañas», no «escoltar un nido de arañas»), con tres formas de contarlo y veinte encargos.
- **Lugares de aventura y mazmorras:** frases que concuerdan con cualquier tipo de lugar («Una mina de hace un siglo, en ruinas a medias»), más lugares, estados, ocupantes y secretos. La historia de la mazmorra ya no dice «la construyó enanos».
- **Listas más largas:** seis detalles y dos jefes más por tema de mazmorra; cuatro a seis escenas más por terreno (de los documentos de encuentros en bosques, costas y caminos); más peligros, botín, manías y rasgos de asentamiento.
- **Generador de fiestas** (*47 Holidays, Festivals and Special Events*): nombre, qué se celebra, la costumbre, la comida, qué puede salir mal y cuándo. Se puede guardar como diario.
- **Listas rotas:** una lista vacía o que se cita a sí misma ya no deja llaves en el texto ni bloquea el generador.

## 2.28.0
### Integración con los sistemas

- **Pathfinder 1e:** adaptador nativo y compendios de objetos y tiendas (ES/EN). Monedas de la hoja con cambio, precio en oro, cantidad, peso, vida, experiencia, nivel y pruebas de habilidad, característica y salvación sin diálogo (Diplomacia, Inutilizar mecanismo, Percepción, Reflejos por defecto).
- **Cualquier sistema:** el adaptador genérico encuentra solo la vida, la experiencia y el nivel en las rutas habituales si no las has escrito. Los ajustes siguen mandando.
- **Comprobar la integración:** *Panel → Datos* enseña qué ha detectado el adaptador con un personaje real (dinero en la hoja o en el monedero, vida, experiencia, nivel y pruebas), marca lo que falta y lleva a los ajustes.
- **La Marca del Este:** las pruebas ya devuelven éxito o fallo (antes siempre daban fallo porque el sistema guarda el resultado de otra forma) y el crítico cuenta como éxito. Las habilidades sólo aparecen en Estelar, la única variante que las tiene. Los PNJ no reciben experiencia.

## 2.27.0
### Trampas, tramas y terreno (de los documentos compartidos)

- **Trampas de mazmorra con nivel:** cada trampa dice si es leve, peligrosa o mortal; las mortales sólo aparecen en las salas más hondas. La mitad se componen al vuelo («si alguien pisa una losa suelta, se abre el suelo bajo sus pies»), al estilo de *Instant Traps*. El diario trae una guía de los tres niveles para ajustarla a cualquier sistema.
- **Restos por el suelo:** objetos corrientes en un tercio de las salas (*200 Mundane Items*).
- **Monstruos errantes con regla:** el resumen explica cuándo tirar (1d6 cada dos turnos de exploración).
- **Situación dramática:** el generador de tramas añade una de las 36 situaciones de Polti (*36 Dramatic Situations*) y la guarda en las notas del GM de la misión creada.
- **Dificultad del terreno:** la escena sin combate añade un obstáculo propio de bosque, selva, montaña, pantano, desierto o tundra (*Forests*, *Mountains*).
- Corregido: la historia de la mazmorra podía decir «La construyó nadie: es una cueva natural por fe». En la lista de cada sala, lo que sigue a los dos puntos va en minúscula.

## 2.26.0
### Generador de mazmorras rehecho

- **Plano de casillas** con salas de tamaños distintos, pasillos, bucles y puertas de cinco tipos (normal, cerrada con llave, con trampa, secreta y arco). Cuevas y guaridas con paredes irregulares. Nunca dos puertas seguidas; todo el suelo queda conectado.
- **Papeles por profundidad:** entrada, guardia, prueba, sala secreta, tesoro y jefe con escaleras.
- **8 temas** (cripta, cuevas, mina, templo, fortaleza, guarida, cloacas, torre de mago) con sus salas, ocupantes, jefes y detalles; trampas, pruebas, secretos, tesoros, luz, sonidos, olores y monstruos errantes. Todo en listas editables.
- **Plano con aspecto de mapa clásico** (papel, retícula azul, roca rayada) y leyenda.
- **Crear escena y diario:** escena con el plano de fondo, muros, puertas (cerradas con llave y secretas incluidas) y una nota por sala enlazada a su página del diario.
- Opciones de tamaño y tema en el panel; el papel de cada sala aparece junto a su nombre.

## 2.25.0
### Configurador guiado y generadores más cómodos

- **Configurador guiado:** tres pasos (tipo de campaña, mundo y contenido) que activan sólo las funciones que necesitas, eligen calendario, mapa del mundo y ritmo del mundo vivo, y cargan el contenido de ejemplo. El resumen dice qué se activa y qué se desactiva antes de aplicar. Se ofrece en los mundos nuevos y está siempre en *Panel → Crear*.
- **Generadores:** los 37 generadores van agrupados (personas, lugares, aventura, peligros, tesoros, mundo), con un filtro que no pierde el foco, y el resultado acompaña al desplazarse por la lista.
- El botón final de cada asistente puede decir lo que hace («Aplicar» en el configurador).

## 2.24.0
### Pulido de interfaz y código

- **El foco ya no se pierde al editar:** al guardar un campo, la ventana se redibuja y el foco volvía al principio. Ahora vuelve al mismo control con el cursor en su sitio (en todas las ventanas del módulo).
- **Sin dobles clics que dupliquen:** *Convertir en territorios*, *Avanzar un periodo* y *Probar* se desactivan mientras trabajan y vuelven si algo falla.
- **Opciones de acontecimiento en el chat:** si la resolución falla, los botones vuelven a estar disponibles. El resultado muestra un icono de éxito, de fallo o de elección, y la cabecera dice el lugar o el reino en vez de repetir «el grupo».
- **Editor de acontecimientos:** la prueba de cada opción es un solo campo con sugerencias del sistema (antes, un desplegable y un campo para lo mismo). Los efectos ya no van en cajas dentro de cajas. La casilla «Sólo dentro de un reino» y la frecuencia quedan alineadas.
- **Mundo vivo:** cada parte se activa pulsando toda su tarjeta, que se tiñe cuando está activa. Los recuentos de acontecimientos son texto, no cápsulas. Desaparece el «intento(s)».
- Casillas y deslizadores con el color de acento; el botón principal responde a la pulsación (sin movimiento si se pide reducirlo); títulos equilibrados.
- DESIGN.md recoge las reglas nuevas.

## 2.23.0
### Correcciones y más catálogo

**Correcciones**
- Las condiciones de terreno de los acontecimientos sólo reconocían los estilos básicos: los que pedían estepa, taiga, sabana, playa, tierras baldías o mar no salían nunca. Ahora valen el estilo, la clave del catálogo y el nombre del terreno.
- Dos barcos nuevos de la versión anterior sustituían sin querer a la carabela y al galeón de siempre; ahora son jabeque y urca.
- La búsqueda rápida no falla si la API del módulo aún no está lista.

**Catálogo**
- 6 transportes: poni, carro de bueyes, grifo, águila gigante, esquís y caravana mercante.
- 7 barcos: barca de pesca, gabarra, jabeque, urca, trirreme, balandra pirata y velero de hielo.
- 8 asentamientos: caserío, castillo, academia, villa de mercado, campamento, santuario, puesto fronterizo y faro.
- 9 recursos con iconos: madera noble, aceite, cerveza, ámbar, porcelana, salitre, caballos de guerra, gloria y secretos.
- 24 acontecimientos nuevos (96 en total): meteoritos, incendios forestales, ferias, muertos que se levantan, coronaciones, escaramuzas, cuarentenas, edades doradas, posadas encantadas, el trol del puente, desertores, contrabandistas, estampidas, torneos, aprendices, viejos amores, duelos de honor, mapas escondidos, profecías, mecenas…

## 2.22.0
### Correcciones y catálogo ampliado

**Correcciones**
- Los acontecimientos que quitan dinero ya no fallan si el personaje no tiene bastante: paga lo que tiene y se anota lo que falta. Antes el efecto se perdía y los demás personajes no pagaban.
- El daño de un acontecimiento sólo se anuncia si de verdad se ha aplicado.
- La IA de los reinos calculaba el poder de cada vecino releyendo todos los territorios y ejércitos una y otra vez; ahora lo calcula una vez por periodo. En mundos grandes, el paso del tiempo es bastante más rápido.
- El buscador del editor de acontecimientos ya no pierde el foco mientras escribes.

**Catálogo**
- 20 unidades nuevas (hoplitas, legionarios, vikingos, asesinos, batidores, mosqueteros, cañones, jinetes de oso y de mamut, hombres lagarto, gnolls, arañas gigantes, nigromantes, vampiros, elementales de fuego, ángeles, demonios, kraken, serpiente marina y druidas), con iconos.
- 18 edificios nuevos (almacén, panadería, carnicería, invernadero, huerto de hierbas, pozo, casa solariega, escuela, ceca, mausoleo, gremio de ladrones, gremio de mercenarios, perreras, halconera, torre del reloj, fundición, salón del trono y almenara), con iconos.
- 8 tiendas nuevas: médico, contrabandistas, tienda del templo, barbero cirujano, garito de juego, casa de fieras, taller de asedio y casa de gremios.
- 16 rumores más por idioma.
- 26 acontecimientos nuevos (6 del mundo, 4 de los reinos, 8 del grupo y 8 personales): 72 en total. Se añaden solos a los mundos que ya tenían los anteriores, sin recuperar los que hayas borrado.

## 2.21.0
### Acontecimientos del mundo, del grupo y de cada personaje

- **46 acontecimientos de ejemplo** en cuatro ámbitos: 16 del mundo, 6 de los reinos, 12 del grupo y 12 personales. Se cargan solos la primera vez.
- **Opciones en el chat**: el jugador implicado elige; las pruebas se tiran en su cliente y se aplican los efectos de éxito o de fallo. Cada tarjeta se resuelve una sola vez.
- **Editor de acontecimientos**: ámbito, peso, probabilidad, espera, máximo de veces, condiciones (lugar, terrenos, tiempo, estaciones, estabilidad, nivel, reino), texto con marcadores, visibilidad, efectos inmediatos y opciones con prueba y efectos de éxito y fallo. Permite probar, duplicar, importar, exportar y reponer ejemplos.
- **18 tipos de efecto** con fórmulas de dados: dinero, experiencia, daño, lesión, objeto, reputación, recurso, carta, rumor, misión, estabilidad, malestar, población, amenaza, reloj, mercado, tiempo y texto.
- **Frecuencia por ámbito**, multiplicada por el ritmo del mundo, y opciones para apagar cada ámbito.
- Los acontecimientos entran en el informe del turno, la previsión, la exportación y la configuración compartida.
- El mundo vivo es más robusto: si una de sus partes falla, las demás siguen.
- API: `events`.

## 2.20.0
### Mundo vivo: el mundo se mueve solo

- **Nueva función *Mundo vivo*** con su pestaña en el panel: ritmo (tranquilo, normal, animado, caótico), ajuste fino, partes activables y registro de lo ocurrido.
- **Reinos con IA** según su carácter (equilibrado, constructor, expansionista, belicoso, defensivo, mercantil): guarniciones, levas, respuesta a amenazas, obras, desarrollo, expansión, ataques a vecinos más débiles, edictos según el malestar y vasallaje.
- **Control por reino:** IA, director o jugador; los reinos con gobernante de un jugador son suyos por defecto.
- **Batallas automáticas** entre reinos de la IA y contra amenazas, con conquista y resultado en el chat.
- **Sucesos del mundo:** revueltas, avistamientos de monstruos y bandidos, caravanas y migraciones, con un máximo de amenazas.
- **Mercado que reacciona** a guerras, plagas y caravanas.
- **Recompensas automáticas** por amenazas grandes, que se cierran solas si otro se encarga.
- **Rumores del turno**, **Crónica del mundo** en un diario y **tiempo diario** automático.
- Todo aparece en el informe del turno y en la previsión, sin aplicarse hasta que pasa el tiempo.
- API: `living`. Tutorial nuevo.

## 2.19.0
### Convertir mapas propios, persecución y viento en el mar

- **Convertir un mapa:** sube una imagen (desde tu equipo, arrastrándola o desde el servidor), di si es un mundo, una región, un reino o el plano de una ciudad, revisa qué terreno corresponde a cada color y conviértela en territorios con reinos automáticos y escala de viaje. Vista previa en vivo, recorte de bordes, agua sólo en la costa o en todo el mar, y reconversión sin duplicar.
- **Planos de ciudad:** *Distribución → Importar plano* convierte la imagen en calles, plazas, agua, murallas, jardines y casillas edificables. Las ciudades admiten ahora hasta 24 × 24 casillas.
- **Persecución:** calculadora con la tabla de huida de La Marca del Este (tamaño del grupo, cuánto os superan en número y terreno) en *Exploración*, con tirada al chat. Cada terreno tiene su modificador de huida editable.
- **Viento en el mar** (opción *Barcos → Viento*): 2d6 al día cambia la velocidad a vela; los remos no dependen del viento. A vela se puede perder el rumbo y, con temporal, inundarse y perder casco.
- La vista panorámica de ciudad sigue siendo dibujo vectorial puro, sin imágenes de fondo.
- API: `mapImport`, `chase`, `wind`.

## 2.18.0
### Previsión del director, avisos temáticos, vistas de ciudad y rendimiento

- **Previsión:** simulación en seco de los próximos días, más una agenda de plazos, cartas, fiestas y temporizadores. Con el azar fijado, resolver esos días da exactamente lo previsto; *Otro destino* cambia el azar.
- **Avisos temáticos en pantalla** para batallas, reinos, obras, misiones, fiestas, familia, correo, logros, catástrofes y fin de turno. Se pueden configurar: público, duración, cantidad, sonido y tipos.
- **Vistas de ciudad configurables:** cuadrícula, distritos hexagonales (adyacencia de 6 vecinos), ranuras de edificios con niveles y vista panorámica.
- **Rendimiento:**
  - el mapa se guarda en caché, así que seleccionar o volver de una ciudad no lo redibuja;
  - nivel de detalle según el zoom y dibujo aligerado al arrastrar;
  - el minimapa se dibuja agrupado por color;
  - la simulación de mundos grandes es unas diez veces más rápida (lecturas memorizadas e influencia por cercanía).
- **Parámetros nuevos:** multiplicadores de obras, producción, población, amenazas y perderse; detalle del mapa; rótulos de región; mar costero; días de previsión; azar fijado; y avisos.
- **Biblioteca:** 134 objetos por sistema, 13 tiendas, 9 cofres, 10 misiones, 12 tablas y 16 macros. Compendios regenerados.
- API: `forecast`, `banner`.

## 2.17.0
### Mapas del mundo, viajes con transporte y catálogo muy ampliado

**Mapas del mundo** (*Panel → Reinos*)
- **La Marca del Este** (≈1.600 casillas, 17 reinos) y **Costa de la Espada** (≈1.300 casillas, 15 reinos), con terreno, mar costero, lagos, reinos con estandarte, capital y facción, lugares con nombre y etiquetas de regiones y mares. La escala del viaje se ajusta sola.
- Generados con `tools/build-maps.py`, que lee la imagen de un mapa en una rejilla hexagonal. Las imágenes no se incluyen.
- Cargar un mapa sustituye el anterior y los ejemplos, y conserva tus territorios. Con mapas grandes, la tabla de territorios muestra sólo los lugares con nombre.

**Viajes** (ideas de las tablas de movimiento de La Marca del Este)
- Transporte del grupo con velocidad por terreno: a pie, monturas, camello, elefante, carros, diligencia, trineo y palanquín.
- Perderse según el terreno y el clima, con desvío y medio día perdido; el guía lo reduce.
- Barcos de remo y vela de la Marca (balsa, drakkar, galeras…) y más (coca, carraca, dromón, junco): 24 en total.
- Calendario de La Marca del Este.
- Ajuste *Kilómetros por hexágono*.

**Catálogo**
- 62 unidades, 67 planos de edificio, 24 terrenos, 41 recursos en 7 paquetes, 27 plantillas de tienda, 14 tipos de asentamiento y 40 rumores nuevos.
- 126 iconos nuevos de game-icons.net (CC BY 3.0).

Dos características nuevas apagables: *Perderse en el viaje* y *Transportes*. Un tutorial nuevo y API (`worldMaps`, `packs`, `transports`).

## 2.16.1
### Correcciones tras probar en un Foundry 14 real con La Marca del Este

- El constructor de tablas no abría en Foundry 14 (usaba una propiedad que la v14 reserva).
- Las flechas de las secciones plegables salían como cuadrados: Foundry 14 trae Font Awesome 7.
- Los objetos de la biblioteca y los compendios para La Marca del Este llevan ahora descripción, daño, si es a distancia o arrojadiza, bono a la CA con su hueco (cuerpo o escudo) y fórmula de curación en las pociones.
- En la ficha de tienda del GM, el desplegable de rareza ya no tapa la columna de encargo.
- Los títulos de las tarjetas usan la tipografía del módulo en lugar de la de Foundry.
- Informe del turno: el historial va numerado («Turno 2 · 7 d») con la fecha en la ayuda emergente.
- El GM puede usar el Taller aunque no haya personajes de jugador: elige cualquier actor.
- Un jugador que pide el panel del GM recibe «Mi aventura»; el informe del turno y la biblioteca son solo del GM.
- Tiendas y cofres avisan al jugador que no tiene personaje en lugar de mostrar un desplegable vacío.
- Buscador rápido: Biblioteca de la Forja e Informe del turno para el GM.

## 2.16.0
### Correcciones, menús laterales, biblioteca y compendios, alquimia por esencias, señoríos, informe del turno y consejeros

**Correcciones**
- El módulo no arrancaba: faltaba importar una función en `main.js` («promptResolve is not defined» en `init`). Eso rompía también el buscador rápido y el calendario flotante, que ahora además se protegen por si la API no está.
- Correo, Taller y Semillas usaban la acción `tab`, que Foundry reserva para sus pestañas («You must pass both the tab and tab group identifier»). Ahora usan su propia acción.
- El menú lateral del panel volvía arriba al pulsar una opción: ahora conserva su posición, deja visible la opción activa y el contenido empieza arriba al cambiar de pestaña.
- La configuración de la Forja no se podía desplazar en vertical. Las ventanas del módulo se desplazan siempre que su contenido no quepa.
- Revisión automática de identificadores sin definir en todo el código.

**Menús laterales.** Diario, Taller, Correo, Taberna, Semillas y compartir, Informe del turno, editor de misiones y fichas de tienda y cofre usan un menú vertical a la izquierda; en ventanas estrechas se queda en iconos.

**Biblioteca y compendios**
- *Biblioteca de la Forja*: importa objetos con los datos del sistema del mundo (perfiles para D&D 5e, Pathfinder 2e, La Marca del Este, Vieja Escuela e Hitos, y uno genérico), tiendas, cofres, misiones, tablas, macros y los paquetes de datos de todas las funciones; opcionalmente los copia a un compendio del mundo.
- 26 compendios en el módulo, en español e inglés: objetos y tiendas por sistema (solo visibles en su sistema) y, para cualquier sistema, guía con un capítulo por tutorial, misiones de ejemplo, tablas y macros. Se generan con `tools/build-packs.mjs`.

**De la revisión de documentos** (ideas de mecánica, textos propios; detalle en `docs/REFERENCES.md`)
- **Alquimia por esencias:** seis esencias, 21 parejas con efecto, pociones y bombas, hasta seis ingredientes; esencias en hierbas, materiales, despiece y objetos del sistema por nombre.
- **Fincas** con cultivos y ganado y cosecha anual según estabilidad y amenazas; **minas** que se prospectan y se agotan; **precio del terreno** al construir; **influencia local** con favores.
- **Desgaste al reparar** y más arquetipos de PNJ.

**Inspirado en juegos de estrategia:** *Informe del turno* por categorías con historial y botones de siguiente día y semana, y *Consejeros* que señalan lo urgente con enlace a la pestaña donde se resuelve.

Seis características nuevas (60 en total), todas apagables. Tres tutoriales nuevos y API (`library`, `turnReport`, `advisors`).

## 2.15.0
### Familia, correo, el paso del tiempo, semillas de mundo, compartir, «Mi aventura» por momentos y arrastrar y soltar
Revisión de dieciséis documentos nuevos, incluidas las 52 páginas escaneadas de unas aventuras de feria (vistas como imagen), y de los anteriores. Solo se toman ideas de mecánica; textos y tablas son originales. Detalle en `docs/REFERENCES.md`.

- **Familia:** parientes generados con semilla o a mano, con parentesco, edad, estado, oficio, lugar, actitud, notas y secreto. Envejecen, viven sucesos (bodas, nacimientos, enfermedades, mudanzas, problemas, muertes) y escriben cartas. Árbol en una red familiar. Los personajes también cumplen años.
- **Correo:** cartas entre personajes, a la familia, a PNJ y al GM, que firma como quien quiera. Cinco mensajeros; días, coste y riesgo según el camino del mapa y sus amenazas. Paquetes con objetos (arrastrando) y dinero.
- **El tiempo pasa:** perecederos que se estropean y se pueden salar o secar, rumores que envejecen, embriaguez por fases en la taberna que se pasa con las horas, y edades. Se entrega el correo y se tiran los sucesos con el reloj del mundo.
- **Semillas de mundo:** códigos `AF-…` (o una frase) que generan siempre el mismo mapa, reinos, amenazas, lugares, rumores, facciones y tiendas, con letra de control.
- **Compartir:** paquetes con las categorías elegidas (ajustes, mundo, economía, tiendas y cofres con objetos, oficios, historia, misiones, edificios, guerra, calendario, generadores y cualquier otra lista); importación con vista previa, fusión por id o reemplazo.
- **Mi aventura:** ventana de cada jugador con estado del día, avisos y baldosas. **Momentos de la partida** (libre, exploración, viaje, ciudad, entre aventuras, combate, descanso) que abren o cierran paneles; tabla editable en la configuración y candados al vuelo.
- **Arrastrar y soltar:** en el Taller (aprender, comer, conservar, desguazar, mejorar), en las cartas, en *Mi aventura* y en el panel del GM para crear recetas, fuentes y materiales a partir de objetos del sistema.
- **Generadores nuevos:** bolsillos por clase social y registrar un lugar (crean un cofre), se oye en la taberna y aviso del tablón (crean un rumor), trabajo menor (crea una misión) y complicaciones de persecución. PNJ con arquetipo y rango; asentamientos con centro, ley, saber y poder local. Paquete de 12 hierbas medicinales.
- Tres funciones nuevas (familias, correo y momentos) y nueve características (54 en total), todo apagable. 12 iconos nuevos, cuatro tutoriales y API (`families`, `mail`, `seeds`, `share`, `phases`, `time`, `herbs`).

## 2.14.0
### Herrería y cocina, esquemas, lugar de trabajo, estancias, barcos y generadores nuevos
Revisión a fondo de los documentos adjuntos, incluidas las páginas escaneadas (manuales de artesanos y de artesanía por unidades, guías de despiece y tasación, materiales por terreno, profesiones de personaje, forrajeo por bioma, fortalezas, navegación ampliada, encuentros de selva y costa y guía de director de un juego de supervivencia). Solo se toman ideas de mecánica; textos y tablas son originales. Referencias en `docs/REFERENCES.md`.

- **Nueve características nuevas** (45 en total) y la función **Barcos**, todo apagable por separado.
- **Categorías de material:** ingredientes `@metal`, `@madera`… que aceptan cualquier objeto de la categoría; lo recolectado, despiezado y fabricado lleva la suya.
- **Herrería y cocina:** paquete de 14 recetas enlazadas a las fuentes de recolección; **comidas** con efecto hasta el día siguiente.
- **Esquemas:** recetas que se aprenden leyendo un objeto; botón para crear los esquemas como botín.
- **Lugar de trabajo:** intemperie, campamento, taller o taller de maestro cambian la dificultad de fabricar.
- **Sobreexplotación** de territorios y **materiales especiales por terreno** como hallazgo raro.
- **Estancias** en los edificios (15 de ejemplo) con puntos, coste, días, ingresos, personal y ventajas conectadas con el Taller, los viajes, las lesiones, los ejércitos, la taberna y los barcos.
- **Barcos:** siete tipos, casco con umbral, tripulación con sueldo y moral, ocho mejoras, reparación en muelles y velocidad en los hexágonos de agua.
- **Desgaste por clima** al viajar por selva, pantano o costa.
- **Generadores nuevos:** encargo de caza (crea una misión que avanza sola al recibir la pieza), castillo, monstruo y artefacto; los asentamientos añaden fama e institución.
- 8 iconos nuevos, tres tutoriales, API (`ships`, `rooms`, `meals`, `schematics`, `workplace`, `depletion`) y pestaña *Barcos* en el panel.

## 2.13.0
### Modularidad, vasallos, veteranos, fiestas, reloj de exploración, taberna y maldiciones
Segunda pasada por los documentos anteriores (capítulos de guerra, lesiones, duelos, sucesos de combate, fortalezas, influencia y propiedades) y veinte documentos nuevos (combate de masas, señoríos y títulos, fortalezas y mercaderes, fiestas, catástrofes, juegos de taberna, supervivencia, oficios, medición del tiempo, tesoros, maldiciones, ciudades, encuentros de camino y de ciudad, situaciones dramáticas). Todo reescrito desde cero para cualquier sistema.

- **Características por función:** 36 interruptores en la configuración, debajo de cada función, para apagar partes concretas sin recargar (estratagemas, sucesos de batalla, experiencia, héroes, lesiones, corte, malestar, edictos, sucesos, catástrofes, vasallaje, reloj, escenas, usos por día, herramientas, hallazgos raros, clima, tasación, descomposición, veneno, calidad, materiales, contratiempos, fiestas, personal, interponerse, coste de adiestrar, juegos, botín maldito…). Asedios, taberna y maldiciones son funciones nuevas que se desactivan por separado.
- **Vasallaje y títulos:** señor y tributo por reino, transferencia automática de producción, sin ciclos; títulos según territorios con umbrales configurables.
- **Experiencia de las tropas** (siete rangos), **héroes al mando** (mando por nivel y riesgo de lesión al perder), **sucesos de batalla** por ronda y **lesiones** que se curan con los días.
- **Fiestas** en el calendario con efectos en precios (suceso de mercado temporal), estabilidad, malestar y rumores; paquete de doce fiestas. **Catástrofes** con efectos y amenazas.
- **Reloj de exploración:** seis tramos del día, turnos configurables, acciones, temporizadores y comprobaciones de encuentro; escenas de ciudad y de camino en los viajes; el clima y el forrajeador cambian la dificultad de recolectar.
- **Taberna:** Huesos, Tres coronas, Pulso, Concurso de bebida, Faroles y Actuar, con apuesta máxima y tiradas configurables; botón en las tiendas que son tabernas.
- **Maldiciones de objetos** ocultas, reveladas o quitadas por el GM, y botín mágico maldito con probabilidad configurable.
- **Personal de los edificios:** trabajadores necesarios por nivel y sueldos; producción proporcional.
- **Generadores nuevos:** catástrofe, lesión, maldición, situación dramática (crea misión), mercader (crea tienda) y tesoro por rango (crea cofre); asentamientos con industria y ambiente.
- 10 iconos nuevos, cuatro tutoriales, comandos del buscador, API (`tavern`, `curses`, `injuries`, `festivals`, `clock`, `kingdom.setLiege`) y hooks (`festival`, `injury`, `tavern`).

## 2.12.0
### Guerra, compañeros animales, mejoras de equipo y alquimia
Ideas sacadas de manuales de guerra, de compañeros animales, de mejora de equipo, de venenos y pociones, de despiece por criatura, de construcción de ciudades y de dominios, y de listas de trampas, historias de armas, mercado negro y escenas de miedo. Están reescritas desde cero para cualquier sistema; los textos y tablas son originales.

- **Estratagemas** en el simulador de batallas: catorce, con efectos sobre ataque, resistencia, moral, primera ronda, categorías de unidad y umbral de huida; requisitos (atacante, defensor, caballería, tropas a distancia) y estratagemas que anulan a otras. El resultado indica cuál funcionó.
- **Asedios** (*Panel → Asedios*): murallas y puerta según material y fortificación, con umbral de daño; ariete, balista, mangonel, trebuchet, cañón, torre y zapadores; tácticas de bombardeo, hambre (desgaste y rendición), subterfugio (abrir la puerta) y zapa (derrumbe). Avanzan con la simulación por días; el asalto abre el simulador con la fortificación restante y marca la plaza como tomada si ganan los sitiadores.
- **Edictos del reino:** impuestos, fiestas y levas, con efectos en producción, estabilidad, defensa, crecimiento y malestar.
- **Compañeros animales:** catorce especies; órdenes (una activa), dones por nivel, vínculo, interponerse para proteger al dueño, curar, y adiestramiento con tirada, días y coste configurables. Pestaña nueva en el Taller y en el panel.
- **Mejoras de equipo:** catálogo editable de dieciséis mejoras físicas, elementales y de utilidad con rango máximo; coste base que se dobla con cada rango; «+N» en el nombre y lista de mejoras en la descripción.
- **Alquimia:** catorce recetas de pociones y venenos (contacto, ingerido, inhalado, herida) enlazadas al oficio y a las fuentes de recolección.
- **Despiece:** doce tablas de criaturas concretas, componentes con uso (trofeo, práctico, arcano) y glándulas de veneno con exposición al fallar por 5 o más.
- **Generadores nuevos:** trampa (disparador, efecto, gravedad, CD de detectar y desactivar, pista y forma de evitarla), historia de un arma, mercado negro, escena inquietante y compañero animal (se convierte en compañero con un clic).
- 24 iconos nuevos de game-icons.net (especies, asedio, mejoras, veneno y generadores), tres tutoriales nuevos, comandos en el buscador rápido, API (`sieges`, `companions`, `upgrades`, `kingdom.setEdict`, `professions.loadAlchemy`) y hooks (`companionTrained`, `itemUpgraded`).

## 2.11.0
### Oficios, despiece, proyectos de artesanía, gremios y desgaste
Mecánicas inspiradas en manuales de artesanía, recolección y despiece, profesiones, gremios, materiales y durabilidad de varios sistemas (D&D 5e, *Forbidden Lands*, *Dao*), reescritas desde cero para cualquier sistema. Los textos y tablas son originales.

- **Taller:** ventana para los jugadores con cuatro pestañas (Oficios, Proyectos, Despiece y Equipo). Se abre desde los controles de escena, el diario, el buscador rápido o `af.workshop.open()`.
- **Oficios:** trece oficios (forrajeo, caza, pesca, minería, tala, alquimia, cocina, herrería, peletería, carpintería, joyería, sastrería y encantamiento) con niveles por XP y título, usos por día de juego, herramientas que bajan la CD y una tirada configurable en cada uno. Tabla de niveles del grupo en el panel.
- **Recolección por terreno:** 31 fuentes repartidas por los terrenos del mapa, con CD, cantidad, nivel mínimo, valor, hallazgo raro y recursos. Una unidad más por cada 5 de margen.
- **Despiece:** tablas para 14 tipos de criatura con componentes acumulativos por CD; tasación, forma de la muerte (limpia −5, violenta +5), descomposición de partes blandas, valor según el nivel y tiempo según el tamaño. La hora de la muerte se apunta sola al derrotar a la criatura.
- **Proyectos de artesanía:** recetas en modo proyecto con progreso, contratiempos, inspiraciones, trabajo en equipo y desguace a mitad de ingredientes.
- **Materiales y calidad:** 18 materiales especiales con efectos para armas y armaduras; cinco calidades (tosco a legendario) que cambian precio y durabilidad.
- **Desguace** de objetos fabricados (devuelven la mitad de los ingredientes) y del resto (restos por un cuarto del precio).
- **Gremios:** nivel, capacidad, miembros personajes o PNJ, tablón de encargos de cinco dificultades que se resuelven con los días, hallazgos de una tabla aleatoria o en recursos, y salarios por periodo.
- **Desgaste del equipo:** durabilidad por calidad, magia y material; grados dañado, muy dañado y destrozado; reparación por porcentaje del precio.
- **Generadores nuevos:** mazmorra con plano dibujado (4 a 24 salas), escena sin combate por terreno, don oscuro con su precio y suceso en la fortaleza. Las escenas sin combate también salen en los viajes.
- **Ajustes para otros sistemas:** escala y ajuste de CD, ruta del tipo de criatura, tipos de objeto con desgaste, durabilidad base y coste de reparación.
- 34 iconos nuevos de game-icons.net, cuatro tutoriales nuevos en el grupo *Oficios*, comandos en el buscador rápido, API (`workshop`, `professions`, `harvest`, `projects`, `guilds`, `durability`) y hooks (`gather`, `harvest`, `projectStart`, `projectWork`, `projectDone`, `professionLevel`, `guildMission`).
- Las tiradas de los adaptadores devuelven también el resultado natural del dado (`natural`).

## 2.10.0
### Exploración, generadores y asistentes
Ideas tomadas de *Forbidden Lands*, *Mutant: Year Zero*, *Hexplora*, *Kingmaker*, *Strongholds & Followers* y los hexcrawls clásicos, adaptadas a un módulo que sirve para cualquier sistema.

- **Pestaña Crear** en el panel, con seis asistentes y doce generadores.
- **Asistentes paso a paso** con un dado por campo, *Tirar todo* y vista previa en vivo: *Nuevo mundo* (mapa procedural con semilla, forma, agua, montañas, bosques, ruinas, reinos, amenazas, lugares de interés y niebla), *Nuevo reino* (estandarte, color, capital, territorios reclamados y corte), *Nuevo asentamiento* (tamaño, gobierno, rasgo, problema, posada y edificios iniciales ya construidos), *Nuevo PNJ*, *Nueva misión* y *Nueva tienda*.
- **Generadores:** PNJ, asentamiento, gancho de aventura, lugar de aventura, lugar de interés, encuentro por terreno, rumor, facción, posada, nombre de reino, clima por estación y suceso de reino. Resultados con semilla, historial, envío al chat y conversión en actor, diario, misión, rumor o facción.
- **Listas editables:** cualquier lista se puede sustituir desde el panel, con pesos (`3|texto`), plantillas anidadas (`{place}`), dados (`{d:2d6}`) y efectos para los sucesos.
- **Niebla de guerra:** territorios sin explorar, avistados o explorados; los jugadores ven niebla y terreno sin detalles; herramienta *Niebla* para pintar el estado. Los mapas anteriores no cambian.
- **Viajes del grupo:** ficha del grupo en el mapa que se arrastra para viajar, con ruta y días previstos. Cada hexágono cuesta días según terreno, clima y ritmo; se explora, puede traer encuentros y descubrimientos y se detiene en el primer encuentro. Diario de viaje en el chat, rastro en el mapa, avance del reloj y raciones opcionales.
- **Cargos de viaje:** guía, vigía, forrajeador, cazador y explorador.
- **Clima diario** por estación, con efecto en la marcha y en los encuentros; selector y tirada en el panel.
- **Lugares de interés** en cada territorio (15 tipos) con detalle, peligro y botín; visibles en el mapa y ocultables a los jugadores.
- **Corte del reino:** nueve cargos con efectos sobre estabilidad, defensa, producción, influencia, crecimiento y amenazas; malestar con revueltas; sucesos por turno con registro; pilares de economía, lealtad, defensa y cultura en el panel del reino.
- **45 iconos nuevos** de game-icons.net: lugares de interés, clima, cargos y generadores.
- Tres tutoriales nuevos (*Asistentes y generadores*, *Exploración y viajes*, *Corte, malestar y sucesos*), comandos en el buscador rápido y API (`generators`, `wizards`, `exploration`, `kingdom`) con el hook `adventure-forge.partyTravel`.
- Los nombres largos de territorio se estrechan para no salirse del hexágono.

## 2.9.1
### Revisión de diseño (segunda pasada)
Se aplican los mismos criterios al resto de ventanas: diario, editor de misiones, tiendas, panel, recursos, mercados, ejércitos, reinos, calendario, simulador y ciudad.

- **Cápsulas sólo para estados:** en el diario, las tiendas y los ejércitos, los metadatos (categoría, nivel, lugar, horario, recompensas, tropas) pasan a texto con icono; las cápsulas quedan para estados como *Abierta*, *En curso* o un plazo que vence.
- **Precios y monedero en el color del texto:** el acento queda para acciones y selección.
- **Colecciones:** cuando están vacías muestran una invitación con el botón para crear el primer elemento; cuando ya tienen elementos, *Añadir* es un botón secundario. *Resolver días* en Mercados deja de ser botón principal.
- **Textos más cortos:** se recortan las explicaciones de Recursos, Reinos, Ejércitos, Calendarios, Redes y Mercados. Se eliminan los plurales con «(s)» y el resumen de misiones del panel se lee como frase («4 en curso, 3 disponibles»).
- **Sin cursivas decorativas** en descripciones de relojes, rumores, notas y estados vacíos.
- **Corrección:** el campo de dinero de las recompensas mostraba «Dinero ()» cuando el sistema no define moneda; lo mismo en banco, viajes y comercio.
- **Diario:** la fecha y el comercio quedan como iconos (con aviso) cuando la ventana es estrecha, en vez de desbordar la barra de pestañas.
- **Ciudad:** la adyacencia de los planos se muestra traducida («Cultura +10 %, Plaza +10 %») en lugar de la fórmula interna.
- **Reinos:** cifras de población con separador de miles, columnas numéricas alineadas a la derecha y cabeceras de icono con aviso.
- **Editor de misiones:** las recompensas de recursos se alinean en columnas.
- Selector de rareza sin recortar en la tienda del GM y nombre de bando más compacto en el simulador.

## 2.9.0
### Revisión de diseño
Revisión completa con los criterios de las skills de diseño *impeccable*, *taste-skill*, *make-interfaces-feel-better* y *ponytail*: el módulo es una herramienta dentro de Foundry y ahora se comporta como tal. Las reglas quedan en `DESIGN.md`.

- **Fuera los adornos sin información:** barras de color en un lateral de tarjetas, filas y paneles (sustituidas por bordes completos teñidos o por un aro de color en el icono de rareza); halos y brillos; textura de pergamino y relieve en todas las tarjetas; filetes dorados; botones con degradado y brillo; viñeteado del mapa; animación continua de las rutas de marcha.
- **Tipografía:** la interfaz vuelve a las fuentes de Foundry. Cinzel queda sólo para los nombres de reino del mapa; se retira EB Garamond y la cursiva «narrativa».
- **Rótulos en minúsculas con mayúscula inicial:** grupos del panel, tutoriales, días de la semana y etiquetas pequeñas ya no van en mayúsculas espaciadas.
- **Un solo botón principal:** en las tiendas, la compra rápida de cada fila pasa a botón secundario y el acento queda para *Pagar*. Selección activa coherente en el panel y en los tutoriales.
- **Sin emojis como iconos:** los tutoriales usan iconos reales de Font Awesome y el README nombra los botones por su texto.
- **Detalles de uso:** foco visible en todos los botones, zonas de pulsación de al menos 28 px en los iconos de cabecera, numerales tabulares en cifras que cambian, títulos equilibrados, nombres largos que no rompen las listas, cursor de «no disponible» y respeto a *reducir movimiento*.
- **Textos más directos:** el aviso de bienvenida y los tutoriales dicen lo que hacen («Abrir tutoriales», «Abrir», «Crea datos de muestra…»).
- Simulador de batallas: etiquetas del campo sin iconos redundantes y «VS» discreto.
- Limpieza de código sin uso.

## 2.8.0
### Identidad visual
- **Biblioteca de 140 iconos** con aspecto de ficha de juego (`assets/icons`), hechos a partir de game-icons.net (CC BY 3.0): 20 unidades, 40 edificios, 13 amenazas, 20 recursos, 20 estandartes heráldicos y 27 iconos para misiones, facciones, logros, tiendas, cofres, relojes, mapas y más. El script `tools/build-icons.mjs` los regenera.
- Son los nuevos **iconos por defecto**: unidades de ejemplo, tipos de amenaza, paquetes de recursos, planos, reinos (cada reino nuevo recibe un estandarte y un color distintos), facciones, logros, recetas, actividades, misiones, tiendas, cofres y tablones, además de todos los ejemplos.
- El selector de imagen se abre directamente en la biblioteca de iconos. *Panel → Datos → Modernizar iconos* (y la migración automática) cambia los iconos genéricos de versiones anteriores que coinciden con los antiguos valores por defecto.
- **Tipografías libres** (SIL OFL): Cinzel para títulos de ventana, cabeceras y nombres de reino, y EB Garamond para los textos narrativos.
- Acabados: tarjetas con textura de pergamino generada y relieve sutil, botones principales dorados, cabeceras con filete dorado, marco coherente para los iconos, viñeteado en el mapa y barras de desplazamiento a juego.

### Mapa del reino
- **Minimapa** con los colores de cada reino y el recuadro de la vista; se pulsa para centrar.
- Fecha del mundo en la barra y botón **Turno (+N d)** que avanza el reloj un periodo de los territorios, como en un juego 4X.

### Correcciones
- Al terminar una mejora que transforma un edificio, el resto de su producción del mismo periodo ya usa el plano nuevo.
- Un edificio construido sin casilla queda fijado en la primera libre de la ciudad y no cambia de sitio al construir otros.
- Los nombres largos de ejército ya no se cortan tanto en las tarjetas.
- El paquete de la release incluye ahora la carpeta `assets`.

## 2.7.0
### Mapa del reino al estilo 4X
- **Terrenos dibujados:** cada hexágono lleva relieve y decoración vectorial según su estilo (árboles, pinos, palmeras, picos nevados, colinas, dunas, juncos, olas, barcas, casas, torres, volcanes, ruinas…). Hay 14 terrenos de ejemplo (nuevos: cultivos, selva, tundra, volcán, lago y ruinas) y un campo **Dibujo** para elegir el estilo de cada terreno.
- **Tres escalas con navegación:** *Mundo → Reino → Ciudad*, con barra de migas, `Esc` para subir y nombres grandes de reino que se pulsan para entrar. La escala de reino encuadra el reino, atenúa el resto y muestra su tesoro, producción por periodo, territorios, ejércitos y amenazas.
- **Ciudades:** cuadrícula por territorio con casillas que se desbloquean con los huecos; construcción **arrastrando planos** desde la paleta con pago del tesoro del reino; niveles y **cadenas de mejoras** (*Mejorar a*); requisitos de terreno, desarrollo y edificio previo; bonificaciones de **adyacencia** dibujadas sobre la ciudad; casillas especiales pintables (calle, plaza, agua, muralla, jardín, bloqueada); mover, intercambiar y derribar edificios; tamaño configurable y muralla según la fortificación.
- **Planos ampliados:** categoría, efectos en el territorio (defensa, estabilidad, crecimiento, influencia, huecos), requisitos, mejora a otro plano, adyacencia, terrenos permitidos, unidades que desbloquea y **beneficio para el grupo**. Los edificios sin dueño trabajan para el reino.
- **Influencia:** capa en el mapa con el reino dominante y su fuerza, zonas disputadas, **expansión cultural** de territorios libres y presión sobre la estabilidad de territorios ajenos (ajuste *Anexión por influencia*).
- **Movimiento de tropas:** alcance semanal con días de marcha al seleccionar un ejército, ruta y días previstos al arrastrarlo, días restantes en las marchas y **zona de control** (enemigos y amenazas detienen la marcha).
- **Amenazas:** 8 tipos con nivel, progreso, crecimiento, propagación a territorios vecinos, efectos sobre estabilidad y producción, tropas que crecen con el nivel y recompensa al derrotarlas. Se crean desde el mapa o el panel y se combaten en el simulador.
- **Unidades de élite:** un plano puede desbloquear unidades que sólo se reclutan en territorios con ese edificio.

### Tutoriales y ejemplos
- **Tutoriales integrados** (botón *Tutoriales*, *Panel → Inicio*, mapa o buscador rápido): 25 temas en español e inglés, con pasos, botones *Muéstramelo*, consejos y seguimiento del progreso. Aviso de bienvenida para el GM.
- **Ejemplos con un clic:** reinos 4X completos (77 territorios, dos reinos, capitales con edificios, cadenas de mejoras, ejércitos y amenazas), misiones, tiendas y cofres, facciones y rumores, mercados, relojes enlazados, red de la corte, calendario y recursos. **Quitar ejemplos** los borra.

### Interfaz y otras mejoras
- *Inicio* muestra las amenazas peligrosas; el diario de los jugadores muestra beneficios para el grupo y amenazas; el buscador rápido encuentra reinos, amenazas y tutoriales.
- El simulador de batallas acepta amenazas como bando.
- Editor de colecciones con dos tipos de campo nuevos: casillas múltiples y lista de tropas.
- API: `realms.influence`, `armies.reachable`, `threats`, `cities`, `tutorials` y `examples`; hook `adventure-forge.threatsTick`.

## 2.6.0
### Territorios, reinos y ejércitos (nuevo)
- **Mapa del reino** hexagonal e interactivo (`Mayús+M`, botón *Mapa del reino* en los controles o *Panel → Reinos*):
  - Herramientas para pintar terreno, asignar reinos y borrar arrastrando; zoom con la rueda y desplazamiento con el ratón.
  - Fronteras de reino, capitales, fortificaciones, edificios, revueltas, rutas de marcha y batallas pendientes, con capas que se pueden ocultar.
  - Panel lateral para ver y editar cada territorio o ejército, y leyenda de reinos y terrenos.
- **Terrenos** ampliados (compartidos con los viajes): color, icono, coste de marcha, defensa, huecos para construir, producción y modificadores de combate. Incluye un paquete de 8 terrenos de ejemplo.
- **Territorios** con población, estabilidad, desarrollo, fortificación, huecos, características, notas y visibilidad.
- **Características** de territorio que modifican defensa, huecos, estabilidad, crecimiento, producción y combate.
- **Reinos** con color, escudo, facción como tesoro, gobernante y capital.
- **Simulación por periodos** al resolver días: producción según la estabilidad, deriva de estabilidad, ocupación enemiga, crecimiento de población y avisos de revuelta. El chat recibe una sola línea por reino.
- **Edificios en territorios:** cada obra ocupa un hueco y no se puede construir si no quedan.
- **Tipos de unidad** editables (tipo, ataque, defensa, salud, velocidad, ventajas contra otros tipos, coste y mantenimiento en recursos), con un paquete de 9 unidades de ejemplo.
- **Ejércitos:** reclutamiento pagado por el reino, marcha por la ruta más barata (también arrastrando en el mapa), mantenimiento con pérdida de moral y deserciones si no se paga, y detección de batallas pendientes.
- **Simulador de batallas:** combate por rondas con terreno, fortificación, defensor, ventajas, moral, mando y fortuna. Muestra resultado, gráfica y registro de rondas; calcula probabilidades con 400 simulaciones; aplica bajas, retirada y conquista; publica el parte en el chat.
- Pestañas **Reinos** y **Ejércitos** en el panel (grupo *Dominios*), avisos de batallas pendientes, ejércitos en marcha y territorios inestables en *Inicio*, y pestaña **Reinos** de solo lectura en el diario de los jugadores.
- Buscador rápido con territorios, ejércitos y las órdenes *Abrir el mapa del reino* y *Simulador de batallas*.
- API `realms`, `armies` y `battles`, y hooks `adventure-forge.battle` y `adventure-forge.realmsTick`.
- Exportar e importar incluye reinos, territorios, características, unidades y ejércitos.

### Interfaz
- Los deslizadores de todas las ventanas muestran su valor mientras se arrastran.
- Los desplegables con título (`Territorios`, `Tipos de unidad`, colecciones…) muestran el triángulo y el título en la misma línea.
- El mantenimiento de un ejército se suma por recurso («56 Oro» en vez de «30 Oro, 20 Oro, 6 Oro»).

## 2.5.0
### Interfaz
- **Tiendas:**
  - En ventanas anchas el carrito pasa a una columna lateral y se ven muchos más artículos.
  - El stock se muestra como una píldora con icono, y las columnas de stock y precio están alineadas.
  - En listas estrechas los botones de cada fila quedan solo con icono.
- **Vista del GM:** las etiquetas de columna (precio, existencias, rareza, encargo) aparecen solo en la primera fila, y ya no se muestra la barra de comprador vacía.
- **Rareza:** paleta más sobria y legible en tema claro y oscuro.
- **Contenedores:** botones de acción a lo ancho y aviso de «cerrado» más compacto.
- **Diario:** fecha en una sola línea; las pestañas pasan a solo icono únicamente en ventanas estrechas.
- **Panel del GM:**
  - Menú lateral más compacto.
  - Los relojes muestran un resumen (facción, ritmo, enlaces) y guardan sus ajustes en un desplegable «Configurar».
  - Las barras de progreso de las obras vuelven a verse.
  - Las barras de recursos usan el color de cada recurso.
- **Buscador rápido:** resalta la parte que coincide con lo escrito.
- **Gestor de calendarios:** etiquetas de formato en fichas y columna «Días» con su nombre.
- **Red de personajes:** los lazos se leen mejor en el panel lateral.
- **Barra flotante:** siempre en una sola línea y con lunas más visibles.
- **General:** los desplegables recuerdan si estaban abiertos entre refrescos, y las casillas dentro de filas de formulario ya no se apilan sobre su texto.

### Documentación
- README reescrito con inicio rápido, 10 guías paso a paso, funcionalidades en detalle, referencia, preguntas frecuentes y 18 capturas.
- Capturas en la ficha del paquete de Foundry (`media` en `module.json`).

## 2.4.0
### Correcciones
- **Comercio entre jugadores**:
  - El GM ya no ejecuta un intercambio con datos enviados por un solo jugador. Ahora los dos tienen que aceptar exactamente la misma oferta; antes, una sesión manipulada podía llevarse objetos del otro personaje.
  - El intercambio no se ejecutaba si el invitado era el último en confirmar.
  - Cada jugador sincroniza solo su lado, así que dos cambios simultáneos ya no se pisan.
- **Tiendas**:
  - Una línea de carrito repetida podía saltarse el control de existencias, y un objeto ofrecido dos veces en trueque contaba doble.
  - El carrito se ajusta solo cuando cambian las existencias o desaparece un artículo.
  - Los encargos para un personaje que ya no existe se conservan y se avisa al GM, en lugar de perderse.
- **Copia de seguridad**: ahora incluye relojes, redes, planos, edificios, calendarios, recursos, mercados y encargos (antes se perdían al exportar).
- **Reparto de botín**: ya no falla si un artículo desaparece durante el reparto.
- **Calendario**: la vista mensual conserva el scroll al refrescarse.

### Novedades
- Buscador rápido (`Mayús+K` o `/af`), atajo `Mayús+C` para el calendario y comandos de chat `/af`.
- Pestaña Inicio en el panel, menú agrupado y plegable, última pestaña recordada, y duplicar elementos de las colecciones.
- Recursos: paquetes predefinidos, deshacer desde el historial y recursos fijados en la barra flotante.
- Tiendas con moneda en un recurso personalizado y aviso de saldo insuficiente en el carrito.
- Re-render agrupado que no quita el foco mientras se escribe.

## 2.3.0
- Recursos personalizados por personaje, grupo, facción o mundo, usados en recetas, actividades, construcción y recompensas.

## 2.2.0
- Calendarios personalizados con vista mensual, eventos, lunas, estaciones e indicador flotante.

## 2.1.0
- Simulación económica, relojes de facción, redes y árboles genealógicos, y construcción de edificios.

## 2.0.0
- Arquitectura modular, adaptadores de sistema (dnd5e, pf2e, La Marca del Este, Vieja Escuela, Hitos) y publicación automática.
