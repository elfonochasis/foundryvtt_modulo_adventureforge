# Referencias de diseño

Adventure Forge toma **ideas de mecánica** de manuales de distintos sistemas y las reescribe para que funcionen con cualquiera. No se copia ningún texto ni ninguna tabla: los nombres, listas, números y descripciones del módulo son propios. Todo lo que sale de aquí se puede configurar y apagar desde **Configurar ajustes → Funciones y características**.

Estas tablas recogen las revisiones de las versiones 2.14, 2.15, 2.16 y 2.17. Las ideas de versiones anteriores están en el [CHANGELOG](../CHANGELOG.md).

| Documento (tema) | Idea de mecánica | Dónde está en el módulo | Interruptor |
|---|---|---|---|
| Manual de artesanos (esquemas, CD por rareza) | Recetas que solo se fabrican tras estudiar un esquema | Recetas → *Necesita esquema*; Taller → Proyectos → Esquemas | `crafting.schematics` |
| Artesanía por unidades y categorías | Ingredientes por categoría de material («cualquier metal») | Ingredientes `@metal`, `@madera`…; categoría en fuentes, materiales y despiece | `crafting.categories` |
| Artesanía por unidades (agotamiento de minas) | Explotar un lugar sin descanso lo agota | Sobreexplotación por territorio en la recolección | `professions.depletion` |
| Profesiones de personaje (fuego de cocina, comidas, fundición) | Dónde se trabaja cambia la dificultad; platos con efecto; menas → lingotes | Lugar de trabajo; paquete de herrería y cocina; comidas en el Taller | `crafting.workplace`, `professions.meals` |
| Materiales de los reinos (dónde se encuentran) | Materiales especiales ligados a terrenos | Campo *Terrenos* de los materiales; hallazgo especial al recolectar | `professions.rareFinds` |
| Guías de despiece y tasación (tablón de encargos) | Encargos de piezas de monstruos por nivel de peligro | Generador *Encargo de caza* (crea una misión que avanza al recibir la pieza) | Función *Generadores* |
| Fortalezas (catálogo de estancias, ingresos, personal) | Estancias con puntos, coste, días, ingresos y ventajas | Estancias en los edificios; ventajas conectadas con Taller, viajes, lesiones, ejércitos, taberna y barcos | `buildings.rooms` |
| Navegación ampliada (barcos, mejoras, tripulación) | Tipos de barco, umbral de casco, mejoras por puntos, sueldos | Función *Barcos*; velocidad en hexágonos de agua | Función `ships`, `ships.crewWages`, `ships.upgrades` |
| Encuentros de selva y costa | La humedad estropea el equipo | Desgaste por clima en los viajes | `durability.climateWear` |
| Guía del director de un juego de supervivencia (castillos, monstruos, artefactos, aldeas) | Generadores por piezas: forma, rasgo, habilidad, debilidad; artefactos con precio; fama e instituciones de las aldeas | Generadores *Castillo*, *Monstruo*, *Artefacto*; campos nuevos de *Asentamiento* | Función *Generadores* |

## Versión 2.15

| Documento (tema) | Idea de mecánica | Dónde está en el módulo | Interruptor |
|---|---|---|---|
| Profesiones avanzadas de jugador (mensajero, botánica, rangos de aprendiz y maestro) | Mensajeros que llevan cartas por distancia; plantas medicinales con usos | Correo con cinco mensajeros; paquete de hierbas medicinales | Función `mail`; `mail.postage` |
| Guía de ciudad y naturaleza (supervivencia, tiempo de deterioro de la carne, tabernas por categoría) | Los alimentos se estropean en días; salar o secar los conserva | Perecederos en el Taller | `professions.spoilage` |
| Aventuras de una feria ambulante (sistema de bebida y embriaguez, juegos de feria, persecuciones, botín por clase social) | Fuerza de la bebida × cantidad contra el aguante por tamaño; fases de embriaguez; bolsillos según la clase; complicaciones de persecución | Pestaña *Beber* de la taberna; generadores *Bolsillos* y *Persecución* | `tavern.drinking` |
| Tablas de objetos en bolsillos y de objetos cotidianos | Lo que se encuentra al registrar a alguien o un sitio | Generadores *Bolsillos* y *Registrar un lugar* (crean un cofre) | Función *Generadores* |
| Libro de tablas aleatorias (objetos por lugar, rumores y trabajos) | Objetos según el tipo de habitación; rumores y trabajos menores | *Registrar un lugar* (doce lugares), *Trabajo menor* | Función *Generadores* |
| Cosas que se oyen en una taberna; rumores y trabajos | Frases sueltas que dan pistas | Generador *Se oye en la taberna* (crea un rumor) | Función *Generadores* |
| Tablón de anuncios con trasfondo | Avisos públicos que se convierten en aventuras | Generador *Aviso del tablón* (rumor público) | Función *Generadores* |
| Asentamientos fáciles y constructor de ciudades (centro, ley, saber, bases de poder, distritos) | Perfil de un asentamiento por tiradas | Campos nuevos del generador de asentamientos | Función *Generadores* |
| PNJ adaptables (arquetipos con varios rangos) | El mismo PNJ en distintos niveles de poder | Arquetipo y rango en el generador de PNJ | Función *Generadores* |
| Bosques y montañas (descripciones y folclore) | Ambiente y peligros por terreno | Hierbas por terreno y escenas de viaje existentes | `professions.rareFinds` |
| Ingredientes de pociones e hierbas medicinales | Componentes de alquimia y curación | Paquete de 12 hierbas medicinales con su uso | Función *Oficios* |

Las peticiones de la versión 2.15 que no salen de un documento (familia, semillas de mundo, compartir configuración, momentos de la partida y arrastrar y soltar) son diseño propio; la idea de la semilla compartible viene de los juegos de supervivencia y construcción.

## Versión 2.16

| Documento (tema) | Idea de mecánica | Dónde está en el módulo | Interruptor |
|---|---|---|---|
| Guía de supervivencia en la naturaleza (alquimia por esencias, contratar artesanos) | Los ingredientes llevan esencias y las parejas de esencias dan efectos; más ingredientes, más dificultad y valor | *Taller → Alquimia*; esencias en hierbas, materiales y despiece; colección «Esencias por nombre» | `crafting.essences` |
| Señores y damas de la tierra (señoríos: cultivos, ganado, minas e industrias) | Cosecha anual por acres y cultivo; ganado por cabeza; minas con probabilidad y vida | Fincas y minas en los edificios | `buildings.estates`, `buildings.mines` |
| Propiedades de los jugadores (precio del terreno, prospección, influencia por asentamiento) | El terreno cuesta según dónde; la influencia se gana con tiempo o dinero y se gasta en favores, con tope por tamaño | Precio del terreno al construir; *Mi aventura → Influencia* | `buildings.landPrice`, `realms.influence` |
| Adversarios y aliados (arquetipos de PNJ) | Variedad de papeles para PNJ | Más arquetipos en el generador de PNJ | Función *Generadores* |
| Equipo con durabilidad (desgaste) | Cada reparación deja el objeto un poco peor | Desgaste al reparar | `durability.repairWear` |
| Juegos de estrategia por turnos y de gestión de imperios | Informe de fin de turno con avisos agrupados; consejeros que señalan lo urgente; botón de siguiente turno | *Informe del turno* y *Consejeros* | Ajuste «Abrir el informe del turno» |

## Versión 2.17

| Fuente | Qué se ha tomado | Dónde está en el módulo | Interruptor |
|---|---|---|---|
| Anexos del Mapamundi de La Marca del Este (tablas de movimiento) | Velocidad por terreno de cada montura y vehículo; probabilidad de perder la dirección por terreno; desvío por dirección | Transporte del grupo y *Perderse en el viaje* | `realms.transports`, `realms.getLost` |
| Anexos del Mapamundi (movimiento marítimo) | Velocidad a vela y a remo de cada tipo de barco | Barcos nuevos (balsa, drakkar, galeras…) | Función *Barcos* |
| Anexos del Mapamundi (escala de hexágonos, calendario, leyenda) | Hexágono de un día y su distancia; doce meses de 30 días; tipos de terreno y de lugar | Ajustes de escala, plantilla de calendario, terrenos y asentamientos nuevos | — |
| Plano de hexágonos del mapamundi de La Marca del Este | Geografía, reinos y lugares | Mapa del mundo «La Marca del Este» | Función *Reinos* |
| Mapa de la Costa de la Espada (Reinos Olvidados) | Geografía, reinos y lugares | Mapa del mundo «Costa de la Espada» (contenido de fans no oficial) | Función *Reinos* |

Los mapas se han generado leyendo cada imagen casilla a casilla: el terreno es el color dominante de cada casilla y las fronteras se reparten desde cada capital. Son recreaciones aproximadas que no reproducen la ilustración original. Los nombres de lugares se han leído del mapa. Las tablas de la Marca se han revisado como imagen; los valores del módulo son propios aunque siguen sus proporciones.

## Versión 2.18

| Inspiración | Idea | Dónde está en el módulo |
|---|---|---|
| Total War | Ranuras de edificios con niveles y cadenas de mejora; avisos de fin de turno | Vista de ciudad «Ranuras de edificios»; avisos temáticos |
| Civilization | Distritos en hexágonos con adyacencias; avisos de sucesos con emblema | Vista «Distritos hexagonales»; avisos |
| Heroes of Might and Magic | Pantalla de ciudad con el castillo y los edificios sobre el paisaje | Vista «Panorámica» |
| Juegos de gestión por turnos | Previsión del turno antes de pasarlo | *Informe del turno → Previsión* |

## Versión 2.19

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Anexos del Mapamundi de La Marca del Este (tabla de huida) | Probabilidad de escapar por tamaño del grupo, ventaja numérica de los perseguidores y terreno | *Exploración → Persecución* | — |
| Anexos del Mapamundi de La Marca del Este (tabla de viento) | Viento diario: velocidad a vela, perder el rumbo, inundarse; remos sin viento | Viajes por mar con barco activo | `ships.wind` |
| Herramienta propia `tools/build-maps.py` | Leer un mapa ilustrado en una rejilla hexagonal | *Convertir un mapa*: agrupa colores, asigna terrenos y crea territorios desde Foundry | Función *Reinos* |

## Versión 2.20

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Crusader Kings, Europa Universalis | Reinos con carácter que actúan solos, vasallaje ante vecinos fuertes | *Mundo vivo → Reinos con IA* | `living.realmAI` |
| Civilization, Total War | Batallas entre la IA resueltas fuera de la vista del jugador | *Mundo vivo → Batallas automáticas* | `living.battles` |
| Kingmaker (Pathfinder), Hexplora | Sucesos del mundo, revueltas por inestabilidad y monstruos errantes | *Mundo vivo → Sucesos del mundo* | `living.worldEvents` |
| Tablones de recompensas de los juegos de rol | Misiones que nacen de amenazas reales | *Mundo vivo → Recompensas* | `living.bounties` |
| Dwarf Fortress (leyendas) | Crónica escrita del mundo | Diario *Crónica del mundo* | `living.chronicle` |

## Versión 2.21

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Crusader Kings | Sucesos personales con decisiones y consecuencias | Acontecimientos personales con opciones | `living.characterEvents` |
| Tablas de encuentros y sucesos de viaje (Forbidden Lands, Hexplora) | Sucesos del grupo según el lugar, el terreno y el tiempo | Acontecimientos del grupo | `living.partyEvents` |
| Kingmaker (Pathfinder) | Sucesos del reino con efectos en estabilidad y malestar | Acontecimientos del mundo y de los reinos | `living.globalEvents` |

## Versión 2.27

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Instant Traps | Trampas compuestas: acción, objeto y resultado | Generador de mazmorras | lista `dungeon.trap.action/object/result` |
| DMG 5e (trampas leves, peligrosas y mortales) | Nivel de la trampa según la profundidad | Salas de la mazmorra y guía en el diario | — |
| 200 Mundane Items | Objetos corrientes por el suelo | Salas de la mazmorra | lista `dungeon.junk` |
| 36 Dramatic Situations (Polti) | Situación dramática de la trama | Generador de tramas y notas del GM de la misión | lista `plot.situation` |
| Forests, Mountains (dicegeeks) | El terreno pone obstáculos, no sólo encuentros | Escena sin combate | listas `scene.hardship.*` |
| Time Tracker, B/X | Monstruos errantes cada dos turnos de exploración | Resumen de la mazmorra | — |

## Versión 2.28

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Pathfinder 1e (sistema pf1 de Foundry) | Dinero, precios y pruebas nativas | Adaptador `pf1` | *Ajustes → Adaptador de sistema* |
| Sistemas sin adaptador | Detectar vida, experiencia y nivel por rutas habituales | Adaptador genérico | `hpPath`, `xpPath`, `levelPath` vacíos |
| La Marca del Este (sistema propio) | Resultado de las pruebas según el motor de cada variante | Adaptador `marca-del-este` | — |

## Versión 2.29

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| 47 Holidays, Festivals and Special Events | Fiestas con motivo, costumbre y gancho de aventura | Generador de fiestas | listas `festival.*` |
| 100 Forest Encounters, 100 Scary Forest Encounters, Non-Combat Encounters (Coastal, Road) | Escenas sin combate por terreno | Escena sin combate | listas `scene.*` |

## Versión 2.30

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Ben Robbins, *Grand Experiments: West Marches* (ars ludi, 2007) | Mesa abierta: expediciones desde una base segura, volver antes de terminar, peligro según la distancia, información compartida entre grupos | Pestaña *West Marches* | función `marches` |
| Omnipresence (módulo de Foundry) | Compartir datos entre mundos del mismo servidor a través de la carpeta Data | Mundo compartido | nombre de campaña |
| Licencia de Foundry VTT | Un solo mundo activo por licencia: sin escrituras simultáneas en el mismo servidor | Revisiones del fichero compartido | — |

## Versión 2.31

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Ben Robbins, *West Marches* | Los jugadores organizan las salidas y eligen el objetivo | *Mi aventura → Expediciones propuestas* | función `marches` |

## Versión 2.33

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| The Book of Random Tables (dicegeeks) | Qué hay en la oficina del capitán de puerto, en un trasgo muerto y en un escritorio; títulos de libros | Generador «Registrar un lugar» | listas `search.portmaster`, `search.goblin`, `search.desk`, `book.title` |
| Wilderness Survival Guide; Book of Random Tables (encuentros de montaña, pantano y mar) | Peligros del viaje con decisiones | Acontecimientos del grupo | `avalanche`, `sinkMud`, `wreckage`, `stormShelter` |
| Ben Robbins, *West Marches* (compartir información entre grupos) | Marcas y mensajes de otras expediciones, grupos rivales, expediciones perdidas | Acontecimientos | `otherMarks`, `cairnNote`, `boastingRival`, `lostExpedition` |

## Versión 2.34

| Inspiración | Idea | Dónde está en el módulo | Opción |
|---|---|---|---|
| Heroes of Might and Magic I–III, Civilization I–II | Mapa de bloques con relieve, sprites con contorno, pantalla de ciudad con castillo y ranuras | Mapa del reino y vistas de ciudad | ajuste `mapStyle` |
| Mapa hexagonal 2,5D de referencia (imagen del usuario) | Paredes de tierra bajo los hexágonos y agua hundida | Mapa del reino | — |

## Versión 2.49

Sin fuentes nuevas: los cambios responden a lo que pidió el usuario (salas sin objetos, puertas con muro a ambos lados, numeración enlazada con el diario y rehacer una parte del plano).

## Versión 2.48

- **dungeondraft-dysonesque** (Thomas Seliger, GAL 1.0) y **Old School Map Symbols** (Mark Gosbell, CC0), de la biblioteca del usuario: las piezas de mobiliario y los símbolos del plano. No se usan los geomorfos hexagonales de la misma biblioteca, porque su licencia CC BY-SA obligaría a publicar lo derivado con esa licencia. El guion `generar_mazmorra.py` (librería dungeongen, MIT) no se integra: es Python y el generador del módulo ya cubre cuevas, muros y escenas.

## Versión 2.47

- **West Marches Party Ledger y Player Journal** (Karl Otto Kristoffersen): contratados, rencillas y registro de caídos.
- **Hexcrawl Player's Field Guide** (Matthijs Holter): cargos de cartógrafo, intendente (comida restante y punto de no retorno) y cronista (informe de expedición). El de guía ya existía.
- **Hexcrawl Worldbuilding Design Guidebook**: rastros de facción que van a más y terreno con su buena y su mala estación.
- La tirada de lealtad de los contratados es la de reacción de 2d6 de los mismos libros.

## Versión 2.46

- **Hexcrawl Encounter Design Guidebook** (Matthijs Holter, KR1): regla 60/40 de encuentros, rastros en dos partes (lo que se ve y a qué lleva), gente con gancho y tirada de reacción de 2d6, peligros del entorno con dos salidas, hallazgos concretos, técnica de capas, amenazas que crecen en tres etapas, salida para cada encuentro y qué tiene sentido de noche.
- **Hexcrawl Worldbuilding Design Guidebook**: región a partir de tres hechos y un giro, barreras, tres edades de historia con vestigios.
- **Hexcrawl Campaign Style Guidebook** y **Player's Field Guide**: confirman el turno de exploración por guardias y la reacción 2d6, que el módulo ya usaba.
- **A Kiwi GM's Ready-To-Use Villages** (Matt Belcher): papeles que puede tener un asentamiento en una sesión y la primera impresión en cuatro piezas (imagen, otro sentido, orientación y gancho). No se copia ningún asentamiento del libro.
- **15,000 NPCs** (M. T. Black): estructura de la gente corriente por estrato (oficio con su destreza, ojos, pelo, cara, complexión, dos rasgos unidos por «y» o «aunque», familia). Las listas del módulo son propias.
- **West Marches Game Master Workbook, Player Journal y Party Ledger** (Karl Otto Kristoffersen): el módulo ya cubre casi todos sus registros (misiones, facciones, PNJ, rumores, relaciones, logros y diario). Los contratados, las rencillas y los caídos llegan en la 2.47.

## Versión 2.44

El dibujo a tinta de las mazmorras toma el tratamiento de los mapas de referencia que aportó el usuario (planos en blanco y negro al estilo de Dyson Logos, Patka y MapEffects): roca rayada o punteada junto al muro, hilera de sillares por fuera de los muros de piedra, puertas con jambas en el hueco del muro y agua de orilla blanda. Se copia la técnica, no el arte: todo el dibujo se genera en el código.

## Versión 2.42

Los criterios de diseño de las mazmorras salen de la guía de mapas propia del proyecto: el plano nace de la historia (quién lo construyó y para qué), tiene más de un camino, bucles, atajos secretos y salas de tamaños distintos. Las facciones que se reparten una mazmorra son una idea de *Return of the Lazy Dungeon Master* y del *Codex of Chaos* (quién vive allí y cómo se llevan). La disposición de iglesias, fortalezas con patio y torres de varias plantas sigue la arquitectura histórica, no un libro concreto. Ríos que bajan de las montañas y ciudades junto al agua siguen la misma guía de mapas de región.

## Versión 2.41

Ampliación de 265 tablas con 1.592 entradas nuevas por idioma, todas de redacción propia. Los temas salen de lo ya leído (los ocho libros de *Gygaxian Fantasy Worlds* y *Engineering Towns*, *The Codex of Chaos*, *The Great Book of Random Tables*, los toolkits de taberna, ciudad, terror, piratas, wuxia y golpes de Eduardo Camps y *Return of the Lazy Dungeon Master*), sin copiar entradas de ninguno.

## Versión 2.40

Texto de las tablas propio; de los libros se toman los temas, la estructura y los procesos.

| Fuente | Idea | Dónde | Ajuste |
|---|---|---|---|
| Return of the Lazy Dungeon Master (Michael E. Shea) | Los ocho pasos de preparación: personajes, comienzo fuerte, escenas, diez secretos y pistas, lugares fantásticos, PNJ, monstruos y recompensas | Generador «Preparar la sesión» | listas `prep.*` |
| The Complete Tavern Gamemaster's Toolkit (Eduardo Camps) | Taberna por capas: tipo, sitio, personal, bebida, clientela, esta noche, cómo empieza y crece una pelea, juegos y normas | Generador de posadas | listas `inn.*` |
| The Complete City Gamemaster's Toolkit | Barrios (para qué son, calles, quién manda de verdad, peligros) y escenas al pasar | Generador «Barrio» | listas `district.*`, `street.moment` |
| The Complete Horror Gamemaster's Toolkit | Lugares encantados (origen, señales, qué quiere, cómo descansa) y cultos (tapadera, objetivo, líder, seña, punto débil) | Generadores «Lugar encantado» y «Culto secreto» | listas `haunt.*`, `cult.*` |
| The Codex of Chaos | Complicaciones, agendas ocultas, ofertas de patrón, problemas de aldea, supersticiones, leyendas, sonidos, olores y murales de mazmorra, qué hace el monstruo, magia salvaje, pifias de conjuro, libros y juergas | Varios generadores | listas `twist.*`, `village.*`, `dress.*`, `magic.*`, `tome.*`, `carouse.result` |
| The Great Book of Random Tables (2.ª ed.) | Críticos y pifias, por qué falta un personaje, juergas | Generadores «Crítico y pifia», «Por qué falta un personaje» | listas `crit.*`, `prep.absent` |
| Pirate, Wuxia, Martial Arts y Heist Toolkits | Barcos piratas, escuelas marciales y golpes | Generadores «Barco pirata», «Escuela marcial» y «Golpe» | listas `pirate.*`, `school.*`, `heist.*` |

No se ha tomado:
- **Los toolkits de otros géneros** (ciencia ficción, cyberpunk, estación espacial, steampunk, superhéroes, salvaje oeste, invasión alienígena, postapocalíptico, pulp y noir), ni **The Scrapper's Handbook**, que también es de ciencia ficción. Los generadores del módulo son de fantasía, y así se decidió mantenerlos.
- **Viking, Feudal Japan y Military Toolkits:** lo que encajaba ya lo cubren las compañías de armas, los barcos y los asedios.
- **Fantasy Mapmaker:** es un libro de dibujo a mano. Su clasificación de asentamientos y el orden en que crece una ciudad coinciden con los tamaños y las vistas de ciudad que ya hay.
- **Far Horizons' Guide to Mysterious Places:** sus lugares son de fantasía contemporánea (un bar en una biblioteca, una oficina de tasseomancia) y no encajan en ninguna tabla sin rehacerlos por completo.
- **Las listas de nombres y de objetos por habitación del Great Book of Random Tables:** el módulo ya tiene nombres por pueblo y 15 lugares que registrar.

## Versión 2.38

| Fuente | Idea | Dónde | Ajuste |
|---|---|---|---|
| The Battle for Wesnoth (arte, GPL-2.0-or-later) | Losetas de terreno pintadas, castillo, suelos y paisaje | Mapa del reino y ciudades | ajuste `mapStyle` (Pintado) |
| Unknown Horizons (arte, CC BY-SA 3.0) | Edificios pintados y casa consistorial por niveles | Vistas de ciudad | ajuste `mapStyle` (Pintado) |
| Engineering Towns (Castles & Crusades) | Función del asentamiento, trazado, y regla de oficios: del 20 al 90 % vive de oficios y uno de cada diez es maestro | Generador de asentamientos | listas `settlement.function`, `settlement.layout` |
| Gygaxian Fantasy Worlds VI: Nation Builder | Formas de gobierno | Generador de reinos | lista `realm.gov` |
| Gygaxian Fantasy Worlds V: Insidiae | Conflictos civiles por parejas de estamentos; papeles de los personajes en la trama (aliado, competidor, estorbo, comodín) | Generadores de reinos y de ganchos | listas `realm.strife`, `hook.role.*` |

De los otros cinco libros de la serie sólo se leyó entonces el índice. Lo que se tomó en la 2.39 está abajo.

## Versión 2.39

Todo el texto de las tablas es propio; de los libros se han tomado las ideas y la estructura de las tablas, no su redacción.

| Fuente | Idea | Dónde | Ajuste |
|---|---|---|---|
| Engineering Towns, paso 12 y tabla 12.1 | Cuántos habitantes hacen falta para que viva un oficio (valores de apoyo) | Generador de asentamientos, campo «Oficios y comercios» | lista `settlement.trade` (`oficio\|plural :: habitantes`) |
| Engineering Towns, tablas 13.1 y 13.2 | Número de lugares singulares según el tamaño, y la lista de lugares | Generador de asentamientos | lista `settlement.structure` |
| Engineering Towns, parte cuatro | Encuentros en la ciudad en dos tiradas: tipo de personaje y situación | Generador «Encuentro en la ciudad» | listas `townenc.type`, `townenc.*` |
| Engineering Towns, zonas y estilos | Dónde está el asentamiento y cómo se construye | Generador de asentamientos | listas `settlement.zone`, `settlement.roof` |
| Gygaxian Fantasy Worlds V: Insidiae | Motivaciones y objetivos inmediatos | Generador de PNJ | listas `npc.motive`, `npc.goal` |
| Gygaxian Fantasy Worlds II: Living Fantasy | Clases sociales y su peso en la población; servicios de la ciudad (agua, fuego, guardia) | Generador de PNJ; mitigación de catástrofes | lista `npc.class`; `mitigateCatastrophe` en `kingdom.js` |
| Gygaxian Fantasy Worlds VI: Nation Builder | Religiones: forma, organización, órdenes, tabúes, herejías; calamidades y cómo se previenen | Generador «Religión»; catástrofes | listas `faith.*`; ajuste `catastropheChance` |
| Gygaxian Fantasy Worlds VII: Cosmos Builder | Presagios celestes y planos de existencia con rasgos, accesos y habitantes | Generadores «Presagio celeste» y «Plano o semiplano» | listas `omen.*`, `plane.*` |
| Gygaxian Fantasy Worlds IV: Extraordinary Book of Names | Nombres por pueblos y nombres de compañías militares | Generadores «Nombres por pueblo» y «Compañía de armas» | listas `name.<pueblo>.a/b`, `unit.*` |
| Gygaxian Fantasy Worlds III: The Canting Crew | La idea de una jerga del hampa y los cargos de una banda | Generador «Jerga del hampa» | listas `cant.word`, `cant.rank` |

No se ha tomado:
- **The Canting Crew:** el texto extraído del PDF sale ilegible. Las palabras del generador vienen de la germanía española del Siglo de Oro y del *cant* inglés de los siglos XVI-XVIII, que son de dominio público, no del libro.
- **Gygaxian Fantasy Worlds I: World Builder:** sus tablas de clima, geografía y calendario ya estaban cubiertas por el generador de mundos, el clima por estación y los calendarios propios.
- **Engineering Towns, construcción de murallas y costes de obra:** el módulo ya tiene sus propios costes y tiempos de construcción, y cambiarlos rompería las partidas en curso.
- **Living Fantasy, alumbrado público y prensa:** no encajan en ningún sistema del módulo sin crear uno nuevo.

## Versión 2.36

| Fuente | Idea | Dónde | Ajuste |
|---|---|---|---|
| Heroes of Might and Magic III | Marco de madera con filete y tachones dorados, fondo granate, botones en tablilla biselada y cuadros de mensaje | Todas las ventanas, tarjetas de chat y rastreador | ajuste `theme` (Heroes) |
| Civilization II y III | Cuadros hundidos con cabecera para cada bloque de información; la opción elegida, hundida | Panel, asistentes y fichas | ajuste `theme` (Heroes) |

## Cómo se interconecta

- **Recolectar → fabricar:** lo recolectado y despiezado lleva su categoría, que usan las recetas por categoría y el paquete de herrería y cocina.
- **Edificios → Taller:** una estancia de herrería, laboratorio o cocinas da el *taller de maestro* para ese oficio.
- **Edificios → mundo:** establos (viajes), enfermería (lesiones), cuarteles (reclutas), biblioteca (esquemas), escenario (propinas en la taberna) y muelles (barcos).
- **Barcos → exploración:** el barco a bordo cambia los días por hexágono de agua; los sueldos se cobran en la simulación de días.
- **Generadores → misiones:** el encargo de caza crea una misión con un objetivo de objeto que avanza solo al recibir la pieza.
- **Familia → correo:** los sucesos familiares llegan como cartas; desde la familia se escribe a cada pariente.
- **Mapa → correo:** la distancia entre territorios fija los días y el coste; las amenazas del camino, el riesgo.
- **Tiempo → todo:** cartas, perecederos, embriaguez, edades, rumores y sucesos se resuelven con el reloj del mundo.
- **Momentos → paneles:** la fase que marca el GM abre o cierra tiendas, taberna, banco, Taller, correo y comercio.
- **Recolectar y despiezar → alquimia:** hierbas y componentes traen esencias; la biblioteca y los objetos del sistema, por nombre.
- **Reinos → fincas:** la estabilidad y las amenazas del territorio cambian la cosecha; la influencia calma territorios, acelera obras y mejora la reputación.
- **Simulación → informe y consejeros:** cada turno queda resumido por categorías y los consejeros enlazan con la pestaña donde se resuelve.
- **Mapa del mundo → todo lo demás:** al cargarlo, cada reino tiene facción (tesoro), capital (edificios y ciudad), terreno (producción, viaje, combate) y lugares con característica de asentamiento; los transportes y el riesgo de perderse dependen del terreno de cada casilla.
- **Semilla → mundo:** mapa, reinos, amenazas, lugares, rumores, facciones y tiendas salen del mismo código.
- **Imagen propia → mapa:** un mapa convertido crea territorios con terreno (producción, viaje, combate, perderse y huida), reinos con capital y la escala del viaje; un plano convertido fija la distribución de la ciudad.
- **Barco → viaje → casco:** el viento del día cambia los días por hexágono de agua y las inundaciones dañan el barco activo.
- **Mundo vivo → todo:** la IA usa ejércitos, edificios, territorios, edictos y vasallaje; sus sucesos crean amenazas, que crean recompensas; las batallas cambian fronteras; el mercado, los rumores, la crónica y el tiempo reflejan lo ocurrido.
- **Acontecimientos → todo:** sus efectos tocan dinero, experiencia, salud, lesiones, objetos, reputación, recursos, correo, rumores, misiones, territorios, reinos, amenazas, relojes, mercado y tiempo.
