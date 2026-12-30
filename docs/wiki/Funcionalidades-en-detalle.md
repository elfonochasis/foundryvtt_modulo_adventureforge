# Funcionalidades en detalle


## Misiones
- Cada misión es una **página de diario** (subtipo `adventure-forge.quest`). Así tiene permisos propios y se puede guardar en compendios.
- **Estados:** oculta, disponible, en curso, completada y fallida. También tiene categoría, nivel, ubicación, quién la encarga y diario vinculado.
- **Textos:** descripción y notas del GM con editor enriquecido.
- **Objetivos:**
  - Con contador y ocultables.
  - **Disparadores automáticos:** conseguir un objeto, derrotar a un enemigo o entrar en una región. También se avanzan a mano o por API.
- **Cadenas** de requisitos, **desenlaces** con recompensas propias y **plazos** en días de juego.
- **Recompensas:** objetos (todos o uno a elegir), dinero, XP, reputación y recursos.
- **Asignación** a personajes y **marcadores** «!» y «?» sobre quien la encarga.
- **Rastreador** flotante, **tablón de anuncios** y avisos con sonido.

## Tiendas y economía
- **Venta:** carrito, **trueque**, **servicios** (posada, curación…) y **encargos** que llegan tras N días.
- **Precio final:** base × tienda × regateo × reputación con la facción × eventos de economía × región del mercado × hook.
- **Funcionamiento:** horario según la hora del mundo, reabastecimiento automático, fondos limitados y moneda propia en un recurso.
- **Gestión:**
  - Historial con **deshacer** y edición en lote.
  - Reordenar arrastrando y vista de jugador.
  - Rareza con colores y descripción al pasar el ratón.
  - Rumores a la venta.
- **Eventos de economía:** subidas o bajadas temporales por etiqueta, como un festival o un asedio.
- **Diseño adaptable:** en ventanas anchas el carrito se coloca al lado; en estrechas, los botones de cada fila quedan solo con icono.

## Contenedores y botín
- **Seguridad:** varias cerraduras, llave o herramienta obligatoria, trampas con salvación nativa y **mímicos**.
- **Capacidad** por número de objetos o por peso.
- **Contenedores ocultos** que aparecen al buscar.
- **Cadáveres saqueables** al terminar el combate.
- **Alijo del grupo** y **reparto** equitativo por valor, al azar o por necesidad/codicia.
- **Comportamientos de región:** *Trampa*, *Abrir tienda/contenedor* y *Objetivo de misión*.

## Tablas
- Constructor visual con arrastrar y soltar e importación con filtros por tipo, nombre o precio.
- **Pesos** por precio o por rareza.
- **Resultados avanzados:** cantidades (`1d4`), dinero (`2d6*10`) y condiciones (`@level >= 5`).
- **Simulador** de 1000 tiradas y **presupuesto de botín**, que sigue tirando hasta alcanzar un valor, con sugerencia según el nivel del grupo.

## Mundo vivo
- **Mercados:**
  - **Inflación** con historial.
  - **Regiones** con oferta y demanda por categoría. El multiplicador es `(demanda/oferta)^elasticidad`, con mínimo y máximo.
  - **Rutas comerciales** con riesgo de pérdida; en modo *Auto*, la mercancía va de donde es barata a donde es cara.
  - Recuperación diaria hacia el equilibrio, volatilidad y gráficas de tendencia.
  - Vista pública opcional en el diario.
- **Relojes:**
  - Avance manual, periódico o con tirada (con umbral).
  - Enlaces en cadena y efectos al completarse; pueden repetirse.
  - Los jugadores ven los relojes marcados como visibles.
- **Construcción:**
  - Planos con costes en dinero, objetos y recursos.
  - Obras con duración, mejoras por niveles y mantenimiento que desactiva el edificio si no se paga.
  - Producción, ingresos, reputación, relojes y oferta de mercado por periodo.
- **Redes:** árboles genealógicos y redes políticas vinculadas a actores, con cálculo de influencia, ordenación automática y elementos ocultables.

## Territorios, reinos y ejércitos
- **Mapa hexagonal al estilo 4X** con tres escalas (*mundo → reino → ciudad*): pintar terreno, asignar reinos y borrar arrastrando; zoom con la rueda, desplazamiento arrastrando, relieve y decoración dibujada de cada terreno, fronteras y nombres de reino, capitales, fortificaciones, edificios, revueltas, rutas de marcha, alcance, influencia, amenazas y batallas pendientes. Cada capa se puede ocultar.
- **Terrenos** compartidos con los viajes: dibujo (14 estilos), color, icono, coste de marcha, defensa, huecos para construir, producción por periodo y modificadores de combate por tipo de unidad.
- **Ciudades:** cuadrícula de cada territorio con casillas que se desbloquean con los huecos, construcción arrastrando planos, niveles, cadenas de mejoras, requisitos (terreno, desarrollo, edificio previo), bonificación de **adyacencia**, casillas especiales (calle, plaza, agua, muralla, jardín) y beneficios para el grupo.
- **Edificios con efectos** en el territorio (defensa, estabilidad, crecimiento, influencia, huecos) y que pueden **desbloquear unidades**.
- **Influencia** con expansión cultural y presión sobre territorios ajenos.
- **Amenazas** que crecen, se extienden, dañan territorios, bloquean la marcha y se combaten en el simulador.
- **Territorios:** población, estabilidad, desarrollo, fortificación, huecos (calculados o fijos), características, notas y visibilidad para los jugadores.
- **Características** combinables que modifican defensa, huecos, estabilidad, crecimiento, producción y combate.
- **Reinos** con color, escudo, facción (tesoro), gobernante y capital; resumen de territorios, población y estabilidad media.
- **Simulación por periodos:** producción escalada por estabilidad, deriva de estabilidad, ocupación enemiga, crecimiento de población y avisos de revuelta.
- **Tipos de unidad** totalmente editables, con coste y mantenimiento en cualquier recurso.
- **Ejércitos** con reino, comandante, mando, moral y unidades; reclutamiento pagado, marcha por la ruta más barata con vista previa y días de llegada, alcance semanal, zona de control, mantenimiento con deserciones y detección de batallas pendientes.
- **Simulador de batallas:** por rondas, con terreno, fortificación, defensor, ventajas entre tipos, moral, mando y fortuna; resultado con gráfica y registro de rondas; probabilidades con 400 simulaciones; aplicar bajas, retirada y conquista; parte en el chat.
- **Diario del jugador:** pestaña *Reinos* con los reinos, territorios, beneficios para el grupo, amenazas y ejércitos visibles, y acceso al mapa y a las ciudades (solo lectura).
- **Exploración:** niebla de guerra con tres estados, ficha del grupo que viaja arrastrándola, cargos de viaje, clima diario por estación, encuentros por terreno, lugares de interés que descubrir, rastro del viaje y diario en el chat.
- **Corte del reino:** nueve cargos con efectos, malestar con revueltas, sucesos por turno con registro y pilares (economía, lealtad, defensa, cultura).
- **Edictos** de impuestos, fiestas y levas; **estratagemas** en el simulador y **asedios** con máquinas, tácticas y asalto.
- **Tutoriales** de todas las funciones y **ejemplos** que se cargan y se quitan con un clic.

## Generadores y asistentes
- **Sesenta generadores** con más de 5.600 entradas en español y otras tantas en inglés: PNJ (con arquetipo y rango), asentamiento, gancho de aventura, lugar de aventura, lugar de interés, encuentro por terreno, rumor, facción, posada, nombre de reino, clima, suceso de reino, mazmorra con plano, escena sin combate, don oscuro, suceso en la fortaleza, trampa, historia de un arma, mercado negro, escena inquietante, compañero animal, catástrofe, lesión, maldición, situación dramática, mercader, tesoro, encargo de caza, castillo, monstruo, artefacto, bolsillos por clase social, registrar un lugar (quince lugares), se oye en la taberna, trabajo menor, aviso del tablón, complicaciones de persecución, fiesta (motivo, costumbre, comida y qué puede salir mal), encuentro en la ciudad (quién y qué le pasa), nombres por pueblo (élfico, enano, mediano, orco, dracónico, infernal y celestial), compañía de armas (capitán, colores y fama), jerga del hampa (germanía en español, *cant* en inglés), religión (forma, organización, templo, orden, tabú y herejía), presagio celeste y plano o semiplano. Desde la 2.40, también: preparar la sesión, complicación (con agenda oculta y oferta tentadora), noche de juerga, por qué falta un personaje, golpe (botín, seguridad, contacto dentro y lo que saldrá mal), barrio, aldea (problema, superstición y leyenda), ambiente de mazmorra (sonido, olor, paredes y qué hace el monstruo), lugar encantado, culto secreto, crítico y pifia, magia desbocada, libro o tomo, barco pirata y escuela marcial.
![Preparar la sesión: personajes, comienzo fuerte, escenas, diez secretos y pistas sacados de la partida](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/gen-preparar-sesion.webp)

- **Preparar la sesión** (*Panel → Crear → Generadores → Aventura*), siguiendo los ocho pasos de *Return of the Lazy Dungeon Master*:
  1. repaso de los personajes que tienen jugador;
  2. un comienzo fuerte;
  3. tres escenas posibles;
  4. diez secretos y pistas;
  5. tres lugares fantásticos con un rasgo que los hace memorables;
  6. tres PNJ;
  7. rivales y monstruos;
  8. tres recompensas.

  Los secretos salen primero de tu partida (el siguiente paso de las misiones abiertas, las amenazas, lo que quiere cada facción y los rumores que los jugadores no conocen) y se completan al azar. Con «Crear diario» queda un diario con los secretos en una lista para ir tachándolos.
![Posada con ambiente, bebida, bronca, juegos, norma de la casa y secreto](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/gen-posada.webp)

- **Posadas más completas:** qué clase de sitio es, dónde está, quién atiende, lo que se bebe, la clientela, qué pasa esta noche, cómo empieza la bronca, a qué se juega, la norma de la casa y su secreto.
- **PNJ más completos:** motivación, objetivo inmediato y clase social, con la clase repartida como en una población medieval (pocos nobles, muchos jornaleros).
![Asentamiento con situación, lugares singulares y oficios contados por población](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/gen-asentamiento.webp)

- **Asentamientos más completos:** dónde está (corazón del reino, frontera, cruce de rutas…), de qué son sus tejados y muros, unos cuantos lugares singulares (más cuanto mayor es) y **cuántos hay de cada oficio**. Cada oficio necesita cierta población para vivir de él: un pueblo de 1.200 vecinos tiene unos ocho zapateros y ningún librero.

  ![Generador de fiestas](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/festival.webp)
 El de asentamientos añade industria, ambiente, fama, institución, centro, ley, saber y poder local. En un mismo resultado no se repite una entrada mientras queden otras, y en español el oficio y el carácter concuerdan con el género del personaje. Resultados reproducibles con semilla, historial y conversión en actor, diario, misión, rumor o facción.
- **Listas editables** con pesos, plantillas anidadas, dados y efectos.
- **Seis asistentes** paso a paso con vista previa: mundo procedural, reino con corte, asentamiento con edificios, PNJ, misión y tienda.

![Pestaña de reinos en el panel](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/panel-reinos.webp)

![Inicio con amenazas, obras y ejércitos en marcha](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/panel-inicio-amenazas.webp)

## Oficios y artesanía
- **Oficios** de recolección y producción con niveles por personaje, títulos, usos por día y herramientas.
- **Recolección por terreno** con margen, hallazgos raros, XP y recursos.
- **Despiece** por tipo de criatura con tasación, forma de la muerte, descomposición y valor por nivel.
- **Proyectos** en varias sesiones con contratiempos, inspiraciones, trabajo en equipo, materiales especiales y cinco calidades; desguace de proyectos y objetos.
- **Gremios** con nivel, miembros, encargos y hallazgos; **desgaste** del equipo con reparación.
- **Mejoras de equipo** por rangos con coste creciente, **alquimia** con pociones y venenos y **compañeros animales** con órdenes, dones y adiestramiento.
- **Herrería y cocina**, **categorías de material**, **esquemas**, **lugar de trabajo**, **comidas** y **sobreexplotación** de territorios.
- **Estancias** en los edificios con ventajas conectadas y **barcos** con tripulación y mejoras.
- Todo en el **Taller**, una ventana para los jugadores con cinco pestañas.

## Calendarios
- Meses, días bisiestos, **meses intercalares**, semana con días de descanso, estaciones, lunas con fases, era y formato de fecha.
- **Gestor:** plantillas, copia del calendario de Foundry o del sistema, y exportar e importar en JSON.
- **Vista mensual** con eventos, plazos de misiones y fin de obras. El GM puede ir a una fecha con un clic.
- **Integración:** el calendario activo marca la duración del día en todo el módulo y puede sustituir al del núcleo de Foundry.

## Recursos
- **Ámbitos:** por personaje, grupo, facción o mundo, con límites, decimales y visibilidad.
- **Uso:** cambio automático periódico; costes y ganancias en recetas, actividades, edificios, recompensas y tiendas.
- **Cobro atómico:** si falta algo, no se cobra nada.
- **Herramientas:** historial con deshacer, avisos al agotarse o llenarse, paquetes predefinidos y recursos fijados en la barra flotante.

## Más funciones
- **Banco:** depósitos, retiradas, préstamos e intereses cada N días.
- **Fabricación:** recetas con ingredientes, herramientas, prueba, tiempo y recetas conocidas por personaje.
- **Actividades entre aventuras:** con prueba, dinero, tabla y recursos.
- **Rumores:** veraces, a medias o falsos; se venden, se averiguan o son públicos.
- **Viajes:** días según el ritmo y el terreno, raciones, encuentros y avance del reloj.
- **Facciones, relaciones con PNJ y logros**, con avisos y sonido.
- **Resumen de sesión** y registro de actividad con la fecha de juego.
- **Buscador rápido** sin distinguir tildes, con coincidencias resaltadas y manejo por teclado.
- **Interfaz:**
  - Ventanas que se adaptan a su tamaño, tema claro y oscuro, y navegación por teclado.
  - Desplegables que recuerdan si estaban abiertos.
  - Refresco agrupado que no te quita el foco mientras escribes.

![Tema claro de Foundry](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tema-claro.webp)

---


---
[Inicio de la wiki](Home.md)
