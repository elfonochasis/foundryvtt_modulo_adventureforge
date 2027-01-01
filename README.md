[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/B0B83H7BQ)

# Adventure Forge · Forja de Aventuras

[![Última versión](https://img.shields.io/github/v/release/elfonochasis/foundryvtt_modulo_adventureforge?label=versi%C3%B3n)](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/releases/latest)
![Foundry v13–v14](https://img.shields.io/badge/Foundry-v13%20%E2%80%93%20v14-orange)
[![Descargas](https://img.shields.io/github/downloads/elfonochasis/foundryvtt_modulo_adventureforge/total?label=descargas)](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/releases)

**Módulo para Foundry VTT v13 y v14** que añade a cualquier sistema de juego todo lo que rodea a la aventura: misiones, tiendas, cofres y botín, tablas, facciones, economía viva, relojes, calendarios, recursos, construcción de dominios, mapas de reinos al estilo 4X con ciudades, influencia y amenazas, exploración con niebla de guerra y viajes, corte y sucesos de reino, ejércitos con simulador de batallas, generadores aleatorios y asistentes paso a paso, tutoriales y ejemplos integrados, redes de personajes y mucho más.

Funciona con **cualquier sistema** gracias a su adaptador genérico, y trae adaptadores nativos para **D&D 5e, Pathfinder 1e y 2e, La Marca del Este, Vieja Escuela e Hitos**. Cada parte se activa o desactiva por separado.

![Panel del GM con el tema Heroes: pestaña Inicio](docs/screenshots/panel-inicio.webp)

**Documentación por páginas:** la [wiki](docs/wiki/Home.md) tiene este mismo contenido repartido en páginas, con una por cada guía, y tres páginas de referencia que se generan a partir del código: [todos los ajustes](docs/wiki/Referencia-ajustes.md), [todas las funciones activables](docs/wiki/Referencia-funciones-activables.md) y [todos los generadores con sus tablas](docs/wiki/Referencia-generadores-y-tablas.md).

**Manifest para instalar:**
```
https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/releases/latest/download/module.json
```

---

## Índice

1. [Instalación](#instalación)
2. [Inicio rápido en 5 minutos](#inicio-rápido-en-5-minutos)
3. [Dónde está cada cosa](#dónde-está-cada-cosa)
4. [Guías paso a paso](#guías-paso-a-paso)
5. [Funcionalidades en detalle](#funcionalidades-en-detalle)
6. [Personalización y sistemas](#personalización-y-sistemas)
7. [Referencia: atajos, chat, API y hooks](#referencia-atajos-chat-api-y-hooks)
8. [Preguntas frecuentes y problemas](#preguntas-frecuentes-y-problemas)
9. [Notas, soporte y créditos](#notas-soporte-y-créditos)

---

## Instalación

**Desde Foundry (recomendado).** En **Configuración → Módulos complementarios → Instalar módulo**, pega la URL del manifest de arriba y pulsa *Instalar*. Foundry avisará de cada versión nueva.

**A mano.** Descarga `module.zip` de la [última release](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/releases/latest) y descomprímelo en `Data/modules/adventure-forge/` (debe quedar `Data/modules/adventure-forge/module.json`).

Después:
1. Activa **Adventure Forge** en *Gestionar módulos* de tu mundo.
2. Entra como GM. Si vienes de una versión 1.x, los datos se migran solos.
3. Abre **Configurar ajustes → Adventure Forge → Configurar** y desactiva lo que no vayas a usar. Cuanto menos actives, más limpia queda la interfaz.

> **Requisito:** hace falta un **GM conectado** para que los jugadores compren, abran cofres o comercien. El GM valida y ejecuta cada acción.

---

La [wiki](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/wiki) explica cómo se usa el módulo en Foundry: la hoja, las tiradas, las herramientas del director y los ajustes.

## Inicio rápido en 5 minutos

1. **Abre el panel del GM** con `Mayús+H` o con el botón *Panel del GM* (martillo) de los controles de token. La pestaña **Inicio** resume lo urgente de la partida.
2. **Crea una tienda:** *Tiendas → Desde plantilla → Herrería*. Se abre su ficha con artículos de ejemplo.
3. **Ponla en la escena:** botón *Colocar token en la escena*. Los jugadores podrán hacer doble clic en el token para comprar.
4. **Crea una misión:** *Misiones → Nueva misión*. Escribe título, objetivos y recompensas y guarda. Los jugadores la ven en su diario (`Mayús+J`).
5. **Busca cualquier cosa** con `Mayús+K`: misiones, tiendas, recursos o acciones como *Resolver días*.
6. **Importa la biblioteca:** *Panel → Inicio → Biblioteca de la Forja* crea objetos con los datos de tu sistema, tiendas, cofres, misiones, tablas, macros y los paquetes de oficios, terrenos y unidades. El módulo también trae **compendios** listos (objetos y tiendas para D&D 5e, Pathfinder 1e y 2e, La Marca del Este, Vieja Escuela e Hitos; guía, misiones, tablas y macros para cualquier sistema).
7. **Aprende probando:** abre los **Tutoriales** (botón de los controles o *Panel → Inicio → Tutoriales*) y pulsa **Cargar ejemplo** en cualquier tema: crea reinos, ciudades, ejércitos, misiones, tiendas, relojes… listos para jugar.

A partir de aquí, las [guías](#guías-paso-a-paso) explican cada sistema con calma.

---

## Dónde está cada cosa

| Dónde | Qué encontrarás |
|---|---|
| **Controles de token** (barra izquierda) | Diario, Panel del GM, Buscador rápido, Calendario, Mapa del reino, Taller, Tutoriales, Buscar objetos ocultos y Comerciar |
| **Directorio de diarios** | Botones *Diario de aventuras* y *Forja de Aventuras* |
| **Atajos de teclado** | `Mayús+K` buscador · `Mayús+J` diario · `Mayús+H` panel · `Mayús+C` calendario · `Mayús+M` mapa del reino · `Mayús+B` buscar (se cambian en *Configurar controles*) |
| **Chat** | `/af` · `/af fecha` · `/af recurso Madera +5 grupo` · `/af ayuda` |
| **HUD del token** (GM) | Abrir/cerrar, cerrar con llave, llenar con botín, repartir, convertir en botín |
| **Menú contextual de actores** | Convertir en tienda, contenedor o tablón; duplicar; volver a la hoja del sistema |
| **Ficha de actor** | Botón *Redes* para ver sus árboles y redes de influencia |
| **Barra flotante** (arriba) | Fecha, hora, estación, lunas y recursos fijados; el GM avanza el tiempo desde ahí |

El **panel del GM** agrupa las pestañas por tema: *Inicio*, *Escenario* (tiendas, contenedores, tablones, tablas, viajes), *Historia* (misiones, facciones, relaciones, compañeros, redes, relojes, calendario, rumores, logros), *Economía* (recursos, mercados, eventos, construcción, banco), *Oficios* (recetas, actividades, oficios, proyectos, materiales, despiece, desgaste, mejoras, gremios), *Dominios* (reinos, ejércitos, asedios y exploración) y *Sistema* (campos propios, datos). El botón « pliega el menú a solo iconos, y recuerda la última pestaña que usaste.

![Buscador rápido](docs/screenshots/buscador-rapido.webp)

---

## Guías paso a paso

### Generador de mazmorras

![Mazmorras generadas](docs/screenshots/dungeons.webp)

![Interiores: posada, mansión y prisión, dos pisos cada una](docs/screenshots/interiores.webp)

![Rehacer una parte de la mazmorra](docs/screenshots/dungeon-rehacer.webp)

*Panel → Crear → Generadores → Mazmorra.* Elige el **tamaño** (pequeña, mediana, grande o enorme), el **tema** (cripta, cuevas, mina, templo, fortaleza, guarida, cloacas o torre de mago), el **terreno** donde está y cuántos **niveles** tiene (uno, dos o tres), o deja que salgan al azar.

- **Cada tema tiene su arquitectura:**
  - **Cripta y templo:** planta de iglesia. Un vestíbulo, una nave larga, capillas en parejas a los lados (el templo, con crucero), el santuario al fondo y una cripta debajo.
  - **Fortaleza:** puerta fortificada, patio de armas, torreones en las esquinas, alas unidas por el adarve, torre del homenaje y una cámara detrás.
  - **Mina:** bocamina, una galería principal que serpentea y ramales hacia cámaras, algunos sin salida.
  - **Cloacas:** cámaras en retícula unidas por canales de agua con andén; casi todo se comunica con todo.
  - **Torre de mago:** varias plantas una al lado de otra, cada una con su sala central y estancias, unidas por escaleras.
  - **Cuevas y guarida:** paredes irregulares y casi sin puertas; la guarida tiene una gran caverna para el jefe.
- **El terreno se nota:** si no eliges tema, el terreno lo decide (en el desierto, criptas, templos o torres; en la montaña, minas y fortalezas). El pantano, la costa, el lago y la selva encharcan algunas salas, el volcán las cruza con lava y la tundra y la montaña las hielan. Cada terreno añade detalles propios: raíces en el bosque, arena en el desierto, cimientos de casas en la ciudad.
- **Dos facciones** se reparten las salas desde dos bases alejadas, con su relación (en guerra, en tregua, una sirve a la otra…). En el plano, las salas de cada una llevan el número con un aro azul o morado.
- **Varios niveles:** cada uno con su plano y su escena. Los de arriba terminan en una bajada guardada y empiezan en una llegada; el jefe está en el último. Los niveles hondos de una cripta, un templo o una fortaleza pueden acabar en cuevas.
- **Plano a tinta, en blanco y negro:** la roca que rodea muros y pasillos va rayada a haces de trazos, con un halo gris de sombra; los muros son líneas negras gruesas y la cuadrícula sólo se ve en el suelo. Hay agua con ondas, columnas, escombros, escaleras y mobiliario según el tema: sarcófagos en la cripta, altares y braseros en el templo, mesas, camas, cajas y toneles en la fortaleza, carretillas en la mina, estanterías y círculos de invocación en la torre, rejillas en las cloacas, y huesos y rocas en las cuevas.
- **Salas despejadas:** el plano no pone muebles ni objetos; sólo las escaleras (de piedra, naturales o de caracol, dibujadas a tinta) y, en el plano del director, el símbolo de cada trampa en su casilla. Las antorchas siguen dando luz en la escena aunque no se dibujen.
- **Puertas con muro a los dos lados:** cada puerta se comprueba antes de colocarla. Sus dos extremos tienen que tocar un muro y a ambos lados tiene que haber paso. Si no cabe en el muro de la sala, se prueba en mitad del pasillo; si tampoco, queda como vano abierto. En la escena de Foundry cada una se crea según lo que es: cerrada, abierta (una de cada cuatro), con llave, secreta (se ve como muro), reja (deja ver) o vano (sin muro). Las ventanas dejan pasar la vista y la luz.
- **El número de cada sala lleva a su página:** el diario de la mazmorra tiene una página por sala con todo lo que hay, sus salidas enlazadas («3, puerta cerrada · 5, vano abierto») y un índice con enlaces a todas. En la escena, cada número tiene una nota que abre su página, y la escena queda asociada al diario.
- **Rehacer una parte:** en el resultado del generador eliges una sala y pulsas *Rehacer sala*, o pulsas *Marcar zona*, arrastras sobre el plano y pulsas *Rehacer zona marcada*. Sólo cambia esa parte: salen salas nuevas, se vuelven a unir con pasillos y puertas comprobadas, y todo lo demás conserva su número y su contenido. La entrada, la llegada, la bajada, el jefe y las salas con escalera no se tocan.
- **Interiores de edificio:** posada, mansión y prisión. Las estancias se tocan con muros finos y cada una tiene su función según el piso: sala común con barra y chimenea, cocina junto al salón o el comedor, despensas, biblioteca, capilla, dormitorios arriba, celdas con reja que dan al pasillo, sala de interrogatorios, pozo del olvido. Los muebles van contra la pared o en medio según lo que son, y nunca delante de una puerta. Hay ventanas en las fachadas y puerta a la calle.
- **Varios pisos o niveles que encajan:** la escalera de llegada cae justo encima o debajo de la de bajada del nivel anterior, en edificios y en mazmorras, y todos los niveles tienen el mismo tamaño.
- **Una escena con varios niveles (Foundry 14):** cada piso es un nivel de la misma escena, con sus muros, notas y luces, y la escalera es una región que cambia de nivel. En Foundry 13 se crea una escena por piso.
- **Llaves con sentido:** cada puerta cerrada con llave tiene su llave en una sala a la que se llega antes, y la sala lo dice.
- **Cuatro estilos de muro, a tinta:** piedra labrada (una hilera de sillares por fuera del muro y dovelas en las salas redondas), roca natural (haces de trazos y piedras sueltas), tierra (punteado) y hielo (grietas rectas que se ramifican). Sale del tema y del terreno, o se elige en el generador.
- **Puertas en el muro:** cada puerta está en el hueco del muro de la sala, con sus jambas, tanto en el dibujo como en la escena. Las secretas se ven como muro en el fondo de la escena y llevan una S en el plano del director.
- **Mobiliario que cuenta la sala:** cofre en la sala del tesoro y en la secreta, trono o nido en la del jefe, pedestal en la de la prueba, antorchas en las paredes, fuentes y bancos en el templo, armeros en la fortaleza y hongos en las cuevas.
- **Agua, lava y hielo con orilla:** charcas de borde blando que crecen por la sala sin tapar el mobiliario ni la boca de los pasillos; las cloacas conservan sus canales rectos.
- **Escena lista para jugar:** muros siguiendo el dibujo, puertas en su sitio, columnas, estatuas, rocas y fuentes que tapan la vista, y luces en antorchas, braseros, círculos mágicos, hongos y lava.
- **Salas de muchas formas:** rectangulares, redondas, en cruz y en L, con columnatas en las salas grandes y nichos funerarios en las paredes de las criptas. Los pasillos de piedra labrada (cripta, templo, fortaleza y torre) tienen dos casillas de ancho, con puertas dobles. Las cuevas y guaridas tienen un contorno quebrado de verdad, y la escena de Foundry pone los muros siguiendo ese mismo contorno.
- **Plano de verdad:** el plano se recorta a lo que se usa. Las puertas pueden ser normales, cerradas con llave, con trampa, secretas o arcos abiertos; en la fortaleza abundan las cerradas y en la cripta, las trampas y las secretas.
- **Cada sala tiene un papel** según lo lejos que está de la entrada: guardia junto a la entrada, una prueba a media altura, una sala secreta escondida, el tesoro y el jefe al fondo (con escaleras hacia abajo).
- **Contenido según el tema:** tipo de sala, detalle, ocupantes, trampas, pruebas, secretos y tesoros; además la historia (quién la hizo, por qué y qué pasó), luz, sonidos, olores y una tabla de monstruos errantes de 1d6.
- **Crear escena y diario:** genera una escena de Foundry con el plano de fondo (una casilla por cuadro), **muros, puertas** (las cerradas, cerradas con llave y las secretas como puertas secretas) y una **nota en cada sala** enlazada a su página del diario. El diario trae el resumen, la leyenda y una página por sala.
- **Trampas con nivel:** leve, peligrosa o mortal (las mortales, sólo al fondo). La mitad se componen con tres listas: qué hace alguien, con qué y qué pasa. El diario incluye una guía para ajustar la dificultad y el daño a tu sistema, y la regla para los monstruos errantes.
- **Restos por el suelo** en algunas salas: objetos corrientes que dan vida (y alguna pista).

![Trampas y restos en la lista de salas](docs/screenshots/dungeon-traps.webp)

- Todas las listas se pueden cambiar en *Generadores → Listas* (`dungeon.crypt.room`, `dungeon.trap`, `dungeon.trap.action`, `dungeon.junk`…). La misma semilla da la misma mazmorra.

### Configurador guiado

![Configurador guiado](docs/screenshots/setup.webp)

En un mundo nuevo, el panel ofrece el **Configurador guiado** (también en *Panel → Crear*). En tres pasos:
1. **Tipo de campaña:** *Aventuras* (misiones, tiendas, botín, tablas, oficios), *Exploración* (además mapa, viajes, barcos, recursos, mercado y mundo vivo) o *Dominios y guerra* (todo el módulo).
2. **Mundo:** calendario, mapa del mundo (La Marca del Este, la Costa de la Espada o ninguno) y ritmo del mundo vivo.
3. **Contenido:** terrenos, unidades, edificios, acontecimientos, recursos y la biblioteca.

El resumen muestra qué funciones se activan y cuáles se desactivan antes de aplicar. Sólo se cambian funciones y se añade lo que falta; tus datos no se tocan. Si cambian funciones, Foundry pide recargar el mundo.

### 1. Montar una tienda y ponerla en la escena

![Tienda vista por un jugador, con carrito y trueque](docs/screenshots/tienda-jugador.webp)

1. **Crea la tienda.** En *Panel → Tiendas* pulsa **Nueva** o elige una plantilla (herrería, botica, taberna con servicios, mercado negro, templo) y pulsa **Desde plantilla**.
2. **Llena el inventario.** Arrastra objetos a la ficha desde el directorio, desde compendios o desde una **carpeta** o **tabla** entera.
3. **Ajusta cada artículo** en la pestaña *Inventario*: precio, existencias (`-1` = infinitas), rareza y días de **encargo** si no está en stock. Con las casillas puedes cambiar precios en lote (por ejemplo, −10 %), ocultar o borrar.
4. **Configura la tienda** en la pestaña *Ajustes*:
   - **General:** tendero, multiplicador de precios, a qué porcentaje compra a los jugadores, fondos de la tienda y moneda. La moneda puede ser el dinero del sistema o un [recurso personalizado](#6-definir-recursos-y-usarlos), como «Puntos de gremio».
   - **Horario:** abre y cierra según la hora del mundo.
   - **Regateo:** prueba, dificultad, descuento si se supera y recargo si se falla.
   - **Facción:** descuentos o recargos según la reputación del comprador.
   - **Reabastecimiento:** cada N días desde una tabla.
5. **Comprueba cómo la ve un jugador** con el botón *Ver como jugador*.
6. **Colócala en la escena** con *Colocar token en la escena*, o enséñasela a todos con *Mostrar a los jugadores*.

**Lo que hace el jugador:**
- **Comprar:** elige su personaje, añade artículos al carrito y pulsa **Pagar**.
- **Trueque:** arrastra objetos suyos a la zona de trueque para descontarlos del total.
- **Vender:** suelta un objeto de su inventario sobre la ficha.
- **Regatear:** prueba una vez para conseguir descuento.

Si no le llega el dinero, el carrito lo avisa antes de pagar.

![Tienda vista por el GM: inventario editable](docs/screenshots/tienda-gm.webp)

### 2. Preparar un cofre con cerradura y trampa

![Cofre cerrado con trampa y botín abierto](docs/screenshots/contenedores.webp)

1. *Panel → Contenedores → Desde plantilla → Cofre con trampa* (o **Nueva** para empezar de cero).
2. Arrastra el botín a la ficha y añade monedas en *Ajustes → Monedas*.
3. En *Ajustes → Cerradura*:
   - Marca **Tiene cerradura** y **Cerrado**.
   - Elige la **prueba** y la dificultad, cuántos éxitos hacen falta y, si quieres, una **llave** o herramienta obligatoria.
4. En *Ajustes → Trampa*:
   - Ponle nombre, daño y descripción.
   - Configura la prueba para **detectarla**, la de **desactivarla** y la **salvación**. Todas usan las tiradas nativas del sistema.
5. **Opcional:**
   - **Mímico:** arrastra una criatura para que salte al abrirlo.
   - **Escondido:** el token aparece cuando alguien supera *Buscar* cerca (`Mayús+B`).
   - **Capacidad:** límite por número de objetos o por peso.
6. Colócalo en la escena con *Colocar token en la escena*.

**Lo que hace el jugador:** primero *Buscar trampas*, luego *Desactivar trampa*, después *Abrir cerradura* y por último **Abrir**. Dentro, coge objetos uno a uno o **Cogerlo todo**. Al terminar, el GM puede **repartir el botín** de forma equitativa, al azar o por necesidad/codicia.

> **Cadáveres saqueables:** al acabar un combate, el módulo puede crear un contenedor con el inventario y el dinero de cada enemigo derrotado. Se activa en los ajustes del módulo.

### 3. Crear una misión con objetivos, plazo y recompensas

![Diario de misiones del jugador](docs/screenshots/diario-misiones.webp)

1. *Panel → Misiones → Nueva misión*. El GM también puede crearlas con el **+** del diario.
2. **General:**
   - Título, estado (*oculta*, *disponible*, *en curso*…), categoría, nivel y ubicación.
   - Arrastra quién la encarga (un actor) y un diario relacionado.
3. **Objetivos:** añade los que quieras.
   - **Contador:** útil para cosas como «recuperar 5 escamas».
   - **Ocultos:** no los ven los jugadores hasta que los reveles.
   - **Disparadores:** avanzan solos al conseguir un objeto, derrotar a un enemigo o entrar en una región.
4. **Recompensas:**
   - Arrastra objetos (puedes marcar que el jugador elija **uno**).
   - Pon dinero, XP, reputación con facciones y [recursos](#6-definir-recursos-y-usarlos).
5. **Ramas y cadena:**
   - **Plazo** en días de juego; si vence, la misión falla sola.
   - **Requisitos:** la misión aparece al completar otras.
   - **Desenlaces:** cada uno con sus propias recompensas.
6. **Guardar y cerrar.**

Al completarla, usa **Repartir recompensas** en el diario y elige quién recibe qué.

**Más opciones:**
- **Asignar** la misión a personajes concretos, para que solo la vean sus jugadores.
- **Rastreador:** el botón ⌖ la muestra en un panel flotante.
- **Tablón de anuncios:** los jugadores aceptan misiones colgadas en un tablón de la escena.

![Editor de misiones: recompensas](docs/screenshots/editor-mision.webp)

### 4. Crear el calendario de tu mundo

![Vista mensual del calendario](docs/screenshots/calendario.webp)

1. *Panel → Calendario → Gestionar calendarios*.
2. Elige una plantilla (gregoriano, fantasía, lunar) y pulsa **Crear**. Si tu sistema ya trae calendario (dnd5e, pf2e…), puedes pulsar **Desde Foundry** para copiarlo y editarlo.
3. Edita:
   - **General:** año inicial, era, primer día de la semana, horas por día, años bisiestos y **formato de fecha**. Se ve una vista previa en vivo.
   - **Meses:** días de cada uno, días en año bisiesto y si son **intercalares** (festivales fuera de la semana).
   - **Días de la semana:** nombres y cuáles son de descanso.
   - **Estaciones** y **lunas:** ciclo, desfase y color.
4. Pulsa **Activar**.
5. **Fija la fecha actual** al final del editor.

En la **vista mensual** (`Mayús+C`):
- **GM:** pulsa un día para ver sus eventos, **Añadir evento** (anual o de un año concreto, visible u oculto) o **Ir a esta fecha**.
- **Automático:** los plazos de misiones y el fin de las obras aparecen solos.

> ¿Quieres que Foundry y tu sistema usen también este calendario? Activa **«Usar el calendario propio en Foundry»** en los ajustes del módulo y recarga.

![Gestor de calendarios](docs/screenshots/gestor-calendarios.webp)

![Barra flotante con fecha, lunas y recursos fijados](docs/screenshots/barra-flotante.webp)

### 5. Simular el mundo entre sesiones

El mundo puede avanzar solo mientras los personajes viajan o descansan:

1. **Relojes de facción** (*Panel → Relojes*):
   - Crea un reloj, elige segmentos y facción.
   - En **Configurar**, indica cada cuántos días avanza y si lo hace con una cantidad fija o con una tirada.
   - Con **Enlaces**, un reloj empuja, frena o reinicia a otros.
   - En **Al completarse**, puede anunciarlo en el chat, cambiar una misión, dar reputación o lanzar una macro.
2. **Mercados** (*Panel → Mercados*):
   - Crea categorías de mercancía (por tipo de objeto o por palabras del nombre) y regiones con su oferta y demanda.
   - Asigna cada tienda a una región.
   - Añade **rutas comerciales** con su riesgo de pérdida.
3. **Construcción** (*Panel → Construcción*): define planos y levanta edificios (más abajo).
4. Cuando pase el tiempo, pulsa **Resolver días** y elige cuántos. También pasa solo si avanzas el reloj del mundo.

Al terminar, el GM recibe en el chat un resumen «**Mientras tanto…**» con todo lo que ha cambiado: relojes, precios, rutas, producción, mantenimiento y recursos.

![Relojes de facción](docs/screenshots/panel-relojes.webp)

![Simulación de mercados](docs/screenshots/panel-mercados.webp)

### 6. Definir recursos y usarlos

![Recursos del grupo, por personaje y por facción](docs/screenshots/panel-recursos.webp)

1. *Panel → Recursos*. Para empezar rápido, elige un **paquete** (*Supervivencia*, *Reino y dominios* o *Heroico*) y pulsa **Añadir paquete**.
2. O define los tuyos en *Definir recursos → Añadir*:
   - **Ámbito:** de cada personaje, del grupo, de cada facción o del mundo.
   - **Límites:** valor inicial, mínimo y máximo (sin mínimo se permiten deudas), unidad y decimales.
   - **Cambio automático:** por ejemplo `-1` cada día para el consumo de suministros, o `10` cada día para recuperar maná.
   - **Visibilidad:** si lo ven los jugadores, si pueden ajustar el suyo y si aparece **en la barra** flotante.
3. **Úsalos:**
   - **Recetas** (*Panel → Fabricación*): *Consume recursos* y *Produce recursos*.
   - **Actividades** (*Panel → Actividades*): coste y ganancias si salen bien.
   - **Planos** de construcción: coste, mantenimiento y producción.
   - **Recompensas** de misión.
   - **Moneda** de una tienda.
4. **Ajusta valores** con − / + (con Mayús, de 10 en 10), escribiéndolos, o desde el chat: `/af recurso Suministros -3 grupo`. Cualquier cambio se puede **deshacer** desde el historial.

Los jugadores ven sus recursos en la pestaña **Recursos** del diario.

![Receta que consume y produce recursos](docs/screenshots/recetas.webp)

![Recursos en el diario del jugador](docs/screenshots/diario-recursos.webp)

### 7. Levantar edificios y dominios

![Construcción de edificios](docs/screenshots/panel-construccion.webp)

1. **Define un plano** en *Panel → Construcción → Planos → Añadir*:
   - **Coste:** dinero, objetos y recursos.
   - **Obras:** días que tarda y nivel máximo.
   - **Por periodo:** mantenimiento e ingresos, producción de objetos y recursos, reputación, avance de un reloj y oferta en su región.
   - Marca *Los jugadores pueden construirlo* si quieres que lo hagan desde su diario.
2. En **Nueva obra** elige el plano, quién paga, el propietario, la región y el almacén, y pulsa **Construir**.
3. Las obras avanzan con el tiempo. Cuando terminan, el edificio produce y paga mantenimiento cada periodo. Si no puede pagar, queda **inactivo** hasta que lo reactives.
4. Usa ↑ para **mejorar** de nivel (el coste y los beneficios escalan), ⏭ para terminar una obra al instante y ⏻ para activar o desactivar.

### 8. Árboles genealógicos y redes de influencia

![Red de influencia política](docs/screenshots/red-influencia.webp)

1. *Panel → Redes → Nuevo árbol genealógico* o *Nueva red de influencia*.
2. **Arrastra actores** al lienzo. Su nombre e imagen se actualizan solos. También puedes añadir personas que no tengan actor.
3. Pulsa **Conectar**, haz clic en una persona y luego en otra, y elige el tipo de lazo: progenitor, cónyuge, hermanos, aliados, rivales, vasallaje, mecenazgo, pertenencia o personalizado. Cada lazo tiene fuerza y etiqueta.
4. Ordénalo con un clic como **árbol genealógico** o **por fuerzas**.
5. En las redes políticas, el botón *Influencia* muestra la **influencia** calculada de cada persona.
6. Oculta personas o lazos que los jugadores no deban ver.

Desde la ficha de cualquier actor, el botón **Redes** abre las redes en las que aparece.

### 9. Dibujar el mapa de territorios y reinos

![Mapa del mundo con dos reinos, amenazas y ejércitos](docs/screenshots/mapa-mundo.webp)

El mapa se dibuja con **losetas pintadas**, como en los Heroes of Might and Magic clásicos:
- **Terrenos:** hierba, bosques, selvas, colinas, montañas, nieve, pantanos, desiertos, volcanes, costas y mares, con tres variantes de cada uno para que no se repitan. Los bordes entre terrenos se funden y lo alto (árboles, cumbres, tejados) asoma sobre la casilla de arriba.
- **Terrenos que comparten estilo:** la estepa y la sabana usan hierba seca, la taiga pinos, las tierras baldías colinas áridas y el glaciar hielo. Se distinguen por el color del terreno, así que también sirve para los que crees tú.
- **Capitales:** llevan un castillo.
- **Ciudades:** los edificios se ven como edificios (molino, herrería, taberna, templo, cuartel… unos 60 distintos) sobre calles empedradas. La vista de ciudad es isométrica: los edificios, a su tamaño real, ocupan manzanas entre calles empedradas, con el ayuntamiento en la plaza, campos y bosque alrededor y muralla si la ciudad está fortificada.

En *Configurar → Estilo del mapa* puedes volver al **pixel art** (texturas de bloques y relieve 2,5D) o al **vectorial clásico**. El arte pintado viene de dos juegos libres, The Battle for Wesnoth y Unknown Horizons, y conserva sus licencias (ver [Créditos](#notas-soporte-y-créditos)).

![Detalle del mapa pintado](docs/screenshots/mapa-pintado.webp)

**No todos los territorios tienen nombre.** Sólo llevan rótulo en el mapa los que lo tienen: capitales, ciudades, ruinas, parajes con algo dentro o los que tú bautices. Los demás se ven por su terreno y, en listas, avisos y crónicas, se nombran por terreno y coordenadas («Bosque (3, −2)»). Los mundos generados al azar y los hexágonos que pintas a mano nacen sin nombre; escríbelo en el panel del territorio cuando lo necesites.

![El mismo mapa con el estilo pixel art](docs/screenshots/mapa-pixel.webp)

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

### 10. Ejércitos: reclutar, mantener y marchar

![Pestaña de ejércitos en el panel](docs/screenshots/panel-ejercitos.webp)

1. Activa **Ejércitos y batallas** en *Configurar*. En *Panel → Ejércitos* pulsa **Unidades de ejemplo**: leva, piqueros, espadachines, arqueros, ballesteros, caballería ligera, caballeros, catapultas y ogros.
2. Edita los **tipos de unidad** a tu gusto: tipo (infantería, caballería, a distancia, asedio, naval, monstruo), ataque, defensa, salud, velocidad, **ventajas** contra otros tipos (p. ej. `cavalry:+100` en los piqueros), coste por soldado y mantenimiento por soldado y periodo.
3. **Nuevo ejército** y, en *Configurar*, elige reino, comandante, mando (%), moral y ubicación.
4. **Recluta** eligiendo unidad y cantidad. El coste sale del tesoro del reino; el botón ＋ añade tropas sin pagar.
5. **Marcha**: elige un destino y pulsa *Marchar*, o **arrastra el ejército en el mapa**. La ruta más barata se calcula según el coste de marcha de cada terreno y avanza al resolver días. Con `Mayús` llega al instante.
6. Cada periodo el reino paga el **mantenimiento**. Si no puede, el ejército pierde moral y sufre deserciones.

![Ejército seleccionado: alcance en días de marcha y ruta](docs/screenshots/mapa-reino-alcance.webp)

**Movimiento en el mapa:**
- Al **seleccionar un ejército** se marcan los territorios a los que llega en una semana, con los días de marcha (en verde, 3 días o menos).
- Al **arrastrarlo** verás la ruta y los días que tardará antes de soltarlo. En marcha, el destino muestra los días que faltan.
- **Zona de control:** un ejército enemigo o una amenaza detiene la marcha al entrar en su territorio.
- **Unidades de élite:** si un plano *desbloquea* una unidad (el Cuartel, los caballeros), sólo se recluta en territorios con ese edificio.

Cuando dos ejércitos de reinos distintos coinciden en un territorio (o un ejército y una amenaza), aparecen dos espadas cruzadas en rojo sobre el mapa y un aviso de **batalla pendiente** en *Inicio* y en *Ejércitos*.

### 11. Resolver batallas con el simulador

![Simulador de batallas con resultado y probabilidades](docs/screenshots/simulador-batallas.webp)

1. Pulsa **Resolver batalla** en el aviso (o **Combatir** en una amenaza), o abre el **Simulador de batallas** desde *Panel → Ejércitos* o desde el panel lateral del mapa. Si vienes de una batalla pendiente, los bandos ya están rellenos.
2. **Campo de batalla:** elige el territorio (aporta su terreno, defensa, fortificación y modificadores) o, sin territorio, un terreno y una fortificación a mano. Indica qué bando **defiende** y el máximo de rondas.
3. **Bandos:** marca los ejércitos (y amenazas) de cada lado y añade unidades sueltas si quieres probar «¿y si…?». Ajusta moral y mando.
4. **Simular batalla** resuelve ronda a ronda: daño según ataque, ventajas, terreno, moral, mando y una tirada de fortuna; bajas según defensa y salud; y la moral baja con las bajas hasta que un bando huye. Verás el ganador, las bajas por unidad, la gráfica de fuerza y el detalle de cada ronda.
5. **Probabilidad de victoria** repite la batalla 400 veces y muestra el porcentaje de cada bando y las bajas medias. Es ideal para que el GM calibre un encuentro antes de la sesión.
6. **Aplicar resultado** actualiza las tropas y la moral de los ejércitos. El perdedor se retira a un territorio vecino y, si lo marcas, el ganador **conquista** el territorio (su estabilidad baja 25). **Publicar en el chat** deja el parte de batalla.

> El motor es independiente del sistema de juego y también se puede usar desde macros (mira la [API](#api)).

### 12. Ciudades: construir, mejorar y aprovechar la adyacencia

![Vista de ciudad con un mercado seleccionado y sus bonificaciones de adyacencia](docs/screenshots/ciudad.webp)

1. **Entra en la ciudad** con doble clic en un territorio o con *Ver ciudad* en su panel. La cuadrícula tiene tantas casillas desbloqueadas como **huecos** tenga el territorio; se abren desde el centro y el resto aparece con candado. Subir el **desarrollo** o construir edificios que dan huecos (por ejemplo, un taller) abre más.
2. **Construye arrastrando** un plano de la **paleta** a una casilla libre, o pulsa *Construir* para usar la casilla elegida (o la primera libre). Paga el **tesoro del reino**; con `Mayús`, gratis. Cada plano muestra coste, días, efectos, producción, adyacencia y mejora.
3. **Requisitos:** un plano puede pedir **terrenos** concretos (el puerto, la costa), un **desarrollo mínimo** o **otro edificio** previo (el molino necesita una granja). Si no se cumplen, aparece bloqueado con el motivo.
4. **Selecciona un edificio** para ver su nivel, producción por periodo (con la adyacencia ya sumada), mantenimiento, efectos y **beneficio para el grupo**. Desde ahí:
   - **Subir de nivel** (hasta su nivel máximo).
   - **Mejorar a** el siguiente plano de su cadena (Granja → Granja grande; Mercado → Gran mercado), que se ve como *Granja → Granja grande*.
   - **Derribar** o **moverlo** arrastrándolo a otra casilla (si está ocupada, se intercambian).
5. **Adyacencia:** un plano con `economy:+10, plaza:+15, water:+25` produce un % más por cada vecino de esa categoría, tipo de casilla o nombre de plano. Al seleccionar el edificio se dibujan las líneas y los porcentajes.
6. **Diseña la ciudad** con la herramienta *Pintar casillas*: pinta calles, plazas, agua, murallas, jardines o casillas bloqueadas. En *Distribución* cambias el tamaño de la cuadrícula. La fortificación del territorio dibuja una muralla alrededor.

**Efectos de los edificios en el territorio** (por nivel): defensa, estabilidad, crecimiento, influencia y huecos extra. Los edificios sin dueño trabajan para el reino: pagan su mantenimiento y entregan su producción a la facción del reino. Los jugadores ven los **beneficios para el grupo** en la ciudad y en la pestaña *Reinos* de su diario.

![Pintar casillas de la ciudad](docs/screenshots/ciudad-casillas.webp)

### 13. Influencia y expansión cultural

![Capa de influencia: color del reino dominante y fuerza en cada territorio](docs/screenshots/mapa-influencia.webp)

1. Activa la capa con el botón *Mostrar influencia* del mapa. Cada territorio muestra el color del reino que más influye y su fuerza; el rayado indica una zona **disputada**.
2. Cada territorio de un reino **irradia** influencia: 10 + desarrollo × 5 + fortificación × 3 + 20 si es la capital + la influencia de sus edificios + estabilidad / 10. Pierde 15 puntos por cada paso de distancia.
3. **Expansión:** un territorio libre con influencia dominante igual o mayor que el umbral (*Ajustes → Anexión por influencia*, 50 por defecto; 0 la desactiva) durante tres periodos seguidos se une al reino.
4. **Presión cultural:** si otro reino tiene una vez y media más influencia que el dueño en un territorio, este pierde 2 de estabilidad por periodo.

Templos, teatros, bibliotecas o fortalezas con *Influencia* son la forma de crecer sin ejércitos.

### 14. Amenazas: bandidos, monstruos, plagas…

![Amenaza seleccionada en el mapa](docs/screenshots/mapa-amenaza.webp)

1. **Crea una amenaza:** selecciona un territorio y pulsa **Amenaza**, o usa *Panel → Reinos → Amenazas*. Hay 8 tipos (bandidos, monstruos, rebeldes, plaga, no muertos, invasión, culto y otra), cada uno con valores y tropas por defecto.
2. **Crece:** cada periodo suma su *crecimiento* al progreso; al llegar a 100 sube de nivel. A nivel máximo, si *se extiende*, aparece otra en un territorio vecino.
3. **Daña:** por nivel, resta estabilidad y un % de producción al territorio, y detiene a los ejércitos que entren.
4. **Combátela:** lleva un ejército a su territorio y pulsa **Combatir**. El simulador la pone como enemigo; sus tropas crecen un 25 % por nivel. Si pierde, desaparece y entrega su **recompensa** (en recursos) al reino vencedor; si gana, conserva las tropas que le queden.

Las amenazas de nivel 3 o más aparecen en *Inicio*, y los jugadores ven las visibles en su diario. Son un buen gancho para misiones.

### 15. Tutoriales y ejemplos integrados

![Tutoriales integrados](docs/screenshots/tutoriales.webp)

- Abre los **Tutoriales** con el botón *Tutoriales* de los controles, desde *Panel → Inicio*, desde el mapa o con `Mayús+K` → *Tutoriales*. Hay 28 temas, de los primeros pasos a la API, en español e inglés.
- Cada paso tiene un botón **Muéstramelo** que abre la ventana correcta.
- **Cargar ejemplo** crea datos de muestra: reinos 4X completos (77 territorios, dos reinos, ciudades con edificios, cadenas de mejoras, ejércitos y amenazas), misiones, tiendas y cofres, facciones y rumores, mercados, relojes enlazados, una red de la corte, un calendario y recursos.
- **Quitar ejemplos** borra todo lo creado como ejemplo (las misiones de ejemplo se borran a mano).
- Marca cada tema como **Hecho** para seguir tu progreso.

### 16. Crear contenido con asistentes y generadores

![Panel → Crear: asistentes y generadores](docs/screenshots/panel-crear.webp)

*Panel → Crear* reúne seis **asistentes** y doce **generadores**. También se abren desde el buscador rápido (`Mayús+K`).

- **Asistentes:** *Nuevo mundo*, *Nuevo reino*, *Nuevo asentamiento*, *Nuevo PNJ*, *Nueva misión* y *Nueva tienda*. Cada campo tiene un dado que lo rellena al azar y cada paso un botón **Tirar todo**; la vista previa de la derecha cambia con cada valor. **Crear** está disponible desde el primer paso.
- **Generadores:** PNJ, asentamiento, gancho de aventura, lugar de aventura, lugar de interés, encuentro (por terreno), rumor, facción, posada, nombre de reino, clima (por estación) y suceso de reino. Cada resultado se puede **enviar al chat** (sólo al GM) o convertir en actor, diario, misión, rumor o facción.
- **Encuentros de viaje con oficio** (en el generador y en los viajes del mapa):
  - Sólo cuatro de cada diez son criaturas. El resto son rastros que llevan a algo (a veces a un lugar ya conocido cerca), gente con un gancho (lo que sabe, quiere o lleva), peligros del entorno con dos salidas de distinto coste y hallazgos concretos.
  - Criaturas y gente llevan una tirada de reacción de 2d6 (hostil con 2-3, amistosa con 11-12, casi siempre en medio). Cada criatura trae una forma de evitarla y lo que cuesta.
  - De noche salen las cosas que tienen sentido a oscuras. Los peligros y las criaturas detienen el viaje; rastros, gente y hallazgos quedan anotados y el viaje sigue.
- **Amenaza que se acerca:** un depredador, una tormenta, un río que crece o un sendero que se pierde, en tres etapas (señal, presión y crisis) que avanzan guardia a guardia.
- **Gente corriente:** campesinos, peones, pobres y oficios de aldea, villa y ciudad, con su destreza, aspecto, dos rasgos que casan o chocan y familia.
- **Región en una tarde:** tres hechos y un giro, dos barreras y tres edades que dejaron rastro en el paisaje.
- **Asentamientos con papel en la sesión:** base de operaciones, centro de encargos, refugio, olla a presión, mazmorra urbana… con cómo llevarlo, qué preparar en cinco minutos, cómo se complica y un gancho, más una primera impresión lista para leer.

![Encuentro de viaje](docs/screenshots/gen-encuentro.webp)

- **Listas propias:** en *Listas de los generadores* sustituyes cualquier lista. Una entrada por línea; `3|texto` pesa el triple, `{clave}` inserta otra lista (`{place}`, `{name}`, `{npc.role}`…) y `{d:2d6}` tira dados. En español, `herrer{o|a}` sale en masculino o femenino según el personaje. En un mismo resultado no se repite una entrada mientras queden otras. Los sucesos de reino aceptan efectos: `texto => stab:+2, treasury:-10, unrest:+1, pop:+5, threat:bandits`.

![Asistente Nuevo mundo con vista previa](docs/screenshots/asistente-mundo.webp)

![Asistente Nuevo reino: estandarte y vista previa](docs/screenshots/asistente-reino.webp)

El asistente **Nuevo mundo** genera un mapa de hexágonos con ruido de elevación y humedad. Estas son sus opciones:
- **Forma:** continente, tierra abierta, costa, archipiélago (muchas islas) o tierras altas (lagos de valle).
- **Clima:** templado, frío, cálido, árido o húmedo. Cambia la temperatura y la humedad de todo el mapa: más tundra, más desierto o más selva.
- **Tamaño** del mapa y porcentaje de agua, montañas, bosques y ruinas.
- **Ríos:** nacen en las montañas y bajan hasta el mar o un lago; si se atascan en un hoyo, allí queda un lago. Sus orillas se vuelven tierra de cultivo, también en el desierto.
- **Reinos y la tierra que se reparten.** Las capitales nacen junto a ríos o costas, y cada reino recibe un carácter según el terreno que más abunda en sus tierras (clanes mineros en la montaña, caravanas en el desierto…).
- **Pueblos por reino:** junto al agua, lejos de la capital.
- **Caminos:** unen cada capital con sus pueblos y con la capital vecina por donde menos cuesta marchar, y se juntan en una red.
- **Amenazas** según el terreno (no muertos en pantanos y ruinas, bandidos en colinas y llanos, cultos en desiertos y volcanes) y densidad de lugares de interés.

Las montañas salen en cordilleras. Ríos, caminos y pueblos se dibujan en el mapa del reino con cualquier estilo y en la vista previa del asistente. La **semilla** repite el mismo mapa. El mundo puede sustituir al mapa actual o añadirse a su derecha, y empezar con niebla de guerra.

![Mundo con ríos, caminos y pueblos](docs/screenshots/mundo-rios.webp)

### 17. Explorar: niebla de guerra, viajes y lugares de interés

![Vista del jugador con niebla de guerra](docs/screenshots/mapa-niebla-jugador.webp)

1. **Activa la niebla** en *Panel → Exploración*. Cada territorio está *sin explorar*, *avistado* o *explorado*. Los jugadores ven la niebla y, en lo avistado, el terreno sin detalles; tú ves la niebla atenuada (se puede ocultar). Con la herramienta **Niebla** del mapa pintas el estado a mano.
2. **Coloca al grupo:** selecciona un territorio → **Poner al grupo aquí**, o elige su ubicación en *Panel → Exploración*.

![Panel → Exploración: niebla, clima, grupo y cargos](docs/screenshots/panel-exploracion.webp)

3. **Reparte los cargos de viaje** (al estilo de *Forbidden Lands* y de los hexcrawls de Matthijs Holter):
   - guía (más descubrimientos) y vigía (sin emboscadas);
   - forrajeador y cazador (comida);
   - explorador (avista a dos hexágonos) y cartógrafo (encuentra más lugares);
   - **intendente:** al acabar el viaje dice para cuántos días queda comida y cuánto cuesta volver a la base de West Marches, y avisa del punto de no retorno;
   - **cronista:** cada viaje queda escrito en el diario *Informe de expedición*.
4. **Viaja arrastrando la ficha del grupo**: verás la ruta y los días. Cada hexágono cuesta días según el terreno, el clima del día y el ritmo (lento, normal o rápido). Al entrar se explora, se tira encuentro (más probable si hay una amenaza) y se pueden descubrir sus lugares de interés. El viaje se detiene en el primer encuentro y el **diario de viaje** llega al chat. Si quieres, el reloj del mundo avanza y se descuentan raciones de un recurso de comida.
   Cada terreno tiene su **mala estación**: el invierno cierra los pasos de montaña, la primavera desborda las ciénagas, el verano abrasa el desierto. Se puede apagar en *Funciones*.
5. **Lugares de interés:** ruinas, cuevas, torres, santuarios, mazmorras, monolitos, tumbas, aldeas, guaridas, manantiales… Cada uno con detalle, peligro y botín. Añádelos al azar y decide cuáles ven los jugadores.

![Territorio con sus lugares de interés y el viaje del grupo](docs/screenshots/mapa-exploracion.webp)

**Libro del grupo** (*Panel → Contratados, Rencillas y Caídos*), a partir de los registros de West Marches:
- **Contratados:** porteadores, portaantorchas, guías, guardias, cocineros, batidores, sanadores y sabios, con sueldo diario, lealtad y estado. Cobran en cada viaje; si el viaje se detiene por un peligro o una criatura, cada uno tira 2d6 contra su lealtad y quien saca más se planta. El generador *Contratado* crea uno con su manía y lo que quiere de verdad y lo añade a la lista.
- **Rencillas:** quién os la tiene jurada, o a quién se la tenéis, qué pasó y en qué quedó.
- **Caídos:** cómo, dónde y cuándo murieron, con su epitafio. Los personajes que mueren en una expedición de West Marches entran solos.
- El generador *Rastros de una facción* da tres huellas que van a más (rastro, contacto y reclamación) para que una facción se note antes de aparecer.

![Contratados con sueldo y lealtad](docs/screenshots/contratados.webp)

### 18. La corte del reino: cargos, malestar y sucesos

![Corte, pilares y sucesos de un reino](docs/screenshots/mapa-corte.webp)

Inspirado en *Kingmaker*, *Strongholds & Followers* y el Arca de *Mutant: Year Zero*:

- **Nueve cargos:** gobernante, consejero, general, tesorero, diplomático, sumo sacerdote, mariscal, jefe de espías y mayordomo. Asigna un actor a cada uno desde el panel del reino; cada cargo ocupado da una ventaja (estabilidad, defensa, producción, influencia, crecimiento, menos daño de amenazas…). Sin gobernante, el malestar sube cada turno.
- **Malestar (0–20):** sube con territorios inestables y cargos vacantes, y baja con el consejero. Resta estabilidad y producción; a partir de 15 estalla una revuelta que crea rebeldes en el territorio más inestable.
- **Sucesos:** cada turno, cada reino puede tener uno (ajuste *Probabilidad de suceso de reino*): cosechas, festivales, colonos, plagas, bandidos, traiciones, incendios… Se aplican solos y quedan en el registro del reino.
- **Pilares:** Economía, Lealtad, Defensa y Cultura resumen el estado del reino en barras.

### 19. Oficios y recolección

![El Taller con los oficios del personaje y las fuentes del lugar](docs/screenshots/crafts-ws-prof.webp)

1. *Panel → Oficios → Cargar oficios y fuentes* crea trece oficios (cinco de recolección y ocho de producción) y una treintena de fuentes de recolección repartidas por terreno. Todo es editable.
2. Cada oficio define su tirada (habilidad, característica o fórmula, igual que el resto del módulo), sus niveles por XP con título, los usos por día de juego y las herramientas que bajan la CD.
3. Los jugadores abren el **Taller** (desde los controles de escena, el diario o el buscador rápido). En *Oficios* ven su nivel en cada oficio y las fuentes del territorio donde está el grupo en el mapa.
4. **Recolectar** tira contra la CD: cada 5 puntos de margen dan una unidad más y puede salir un hallazgo raro. Da XP en el oficio y, si la fuente lo indica, recursos al reino.
5. La tabla del panel muestra el nivel de cada personaje en cada oficio y deja cambiar la XP a mano.

![Niveles del grupo en el panel](docs/screenshots/crafts-hub-prof.webp)

> **Otros sistemas:** las CD están pensadas para d20. Para d100 o reservas de dados, cambia *Escala de CD* y *Ajuste de CD* en los ajustes (por ejemplo, escala 5 para d100), o pon en cada oficio la tirada propia de tu sistema.

### 20. Despiece de criaturas

![Despiece de un ogro con las CD tasadas](docs/screenshots/crafts-ws-harvest.webp)

1. *Panel → Despiece → Cargar tablas por tipo* crea una tabla por tipo de criatura (bestia, dragón, muerto viviente…). Cada línea es `CD | nombre | valor | conservación | cantidad`; una tabla también puede aplicarse a nombres concretos.
2. En el Taller, pestaña *Despiece*, aparecen las criaturas derrotadas de la escena.
3. **Tasar** revela las CD y baja 2 la dificultad. **Cómo murió:** violenta +5, limpia −5.
4. **Despiezar** hace una sola tirada y entrega todos los componentes con CD igual o menor que el resultado. Puedes desmarcar los que no quieras.
5. Las partes blandas, la sangre y las esencias se estropean con las horas (la hora de la muerte se apunta sola al derrotar a la criatura). El valor puede subir con el nivel de la criatura.

> Si tu sistema guarda el tipo de criatura en otro campo, indica la ruta en *Ruta del tipo de criatura*.

### 21. Proyectos de artesanía, materiales y calidad

![Proyecto en curso con contratiempos e inspiraciones](docs/screenshots/crafts-ws-proj.webp)

1. En *Panel → Recetas*, pon una receta en **modo proyecto**: progreso necesario, contratiempos que aguanta, oficio y nivel mínimo, y unidades de material especial.
2. *Panel → Materiales → Cargar materiales* añade dieciocho materiales (metales, maderas, cueros, telas, cristales, huesos, piedras y esencias) con multiplicadores de precio y peso, modificador de CD y efecto para armas y armaduras.
3. Al empezar se pagan los ingredientes y el material. Cada sesión de trabajo es una tirada: éxito suma 1 más 1 por cada 5 de margen; fallar por 5 o más es un **contratiempo**; superar por 10 o más (o sacar un 20 natural) es una **inspiración**. Varios personajes pueden trabajar en el mismo proyecto.
4. Al terminar, la **calidad** (tosco, normal, fino, obra maestra, legendario) sale de inspiraciones y contratiempos y cambia el precio y la durabilidad. El objeto lleva el material y la calidad en el nombre y sus efectos en la descripción.
5. Un proyecto abandonado devuelve la mitad de los ingredientes; un objeto fabricado se puede desguazar desde la pestaña *Equipo*.

### 22. Gremios y desgaste del equipo

![Gremio con miembros y tablón de encargos](docs/screenshots/crafts-hub-guilds.webp)

- **Gremios:** sede con nivel (sube con la XP de los encargos; cada nivel admite un miembro más), miembros que pueden ser personajes o PNJ y un tablón de encargos de cinco dificultades. Asigna hasta cuatro miembros (cada uno más suma un 5 %), envíalos y el encargo se resuelve al pasar los días: fracaso, éxito o éxito con hallazgo (tirada en una tabla aleatoria o recursos para la facción).
- **Desgaste:** los objetos equipados de los tipos indicados tienen durabilidad (base + calidad + magia + material). *Desgaste* resta puntos tras un combate; al agotarse cada bloque el objeto pasa a dañado, muy dañado y destrozado, con el estado en el nombre. *Reparar* cuesta un porcentaje del precio por grado.

![Estado del equipo del grupo](docs/screenshots/crafts-hub-dur.webp)

### 23. Generadores de mazmorras, escenas y dones oscuros

![Mazmorra generada con su plano](docs/screenshots/crafts-hub-dungeon.webp)

- **Mazmorra:** constructor, propósito y destino, de 4 a 24 salas por nivel según el tamaño, con la arquitectura de su tema, su plano dibujado y una línea por sala (rasgo, terreno, ocupante, facción y botín). Detalle en la guía «Generador de mazmorras».
- **Escena sin combate:** encuentros por terreno que no son peleas; también aparecen durante los viajes cuando el hexágono no tiene amenaza.
- **Don oscuro:** quién lo ofrece, qué da y qué precio pide.
- **Suceso en la fortaleza:** lo que pasa en la sede del grupo entre aventuras.

### 24. Guerra: estratagemas, asedios y edictos

![Estratagemas en el simulador](docs/screenshots/war-stratagems.webp)

- **Estratagemas:** en el simulador, cada bando elige una de catorce (emboscada, envolvimiento, punta de lanza, carga, golpe al mando, yunque y martillo, orden oblicuo, hostigamiento, reconocimiento, defensa en profundidad, muro de escudos, aprovechar el terreno, engaño y furia). Cambian el ataque, la resistencia, la moral o el umbral de huida; algunas exigen ser atacante o defensor o tener caballería o tropas a distancia, y unas anulan a otras.
- **Asedios** (*Panel → Asedios*): murallas y puerta con puntos y umbral según el material (de empalizada a muralla arcana) y el nivel de fortificación. Siete máquinas (ariete, balista, mangonel, trebuchet, cañón, torre y zapadores) y cuatro tácticas: bombardeo, hambre, subterfugio y zapa. Los asedios avanzan con la simulación por días o a mano, y *Asaltar* abre el simulador con la fortificación que quede.
- **Edictos** en el panel del reino: impuestos (de ninguno a abusivos), fiestas y levas. Cada nivel cambia la producción, la estabilidad, la defensa, el crecimiento o el malestar.

![Asedio con murallas, máquinas y táctica](docs/screenshots/war-sieges.webp)

### 25. Compañeros animales

![Compañeros en el panel](docs/screenshots/companions-hub.webp)

1. *Panel → Compañeros*: elige una de catorce especies o pulsa *Compañero al azar* (nombre, manías y cicatrices). Asigna el dueño y, si quieres, el actor de la criatura.
2. Cada compañero tiene **órdenes** (tres al empezar, más en los niveles 5 y 9) y **dones** (niveles 1, 4, 7 y 10). El jugador activa una orden cada vez desde el *Taller → Compañeros*; la ventaja se anuncia en el chat.
3. **Interponerse:** el compañero recibe un golpe dirigido a su dueño (la mitad de daño) y queda herido hasta que lo curen.
4. **Adiestrar:** tirada contra 10 + nivel; con éxito gana experiencia y vínculo y puede aprender una orden. Pasa una semana de juego y puede costar dinero (ajustes).

![Compañero en el Taller](docs/screenshots/companions-workshop.webp)

### 26. Mejoras de equipo, alquimia y venenos

![Mejoras en el Taller](docs/screenshots/upgrades-workshop.webp)

- **Mejoras:** *Panel → Mejoras → Cargar mejoras* añade dieciséis mejoras para armas, armaduras y escudos (físicas, elementales y de utilidad) con rango máximo. En el Taller, pestaña *Equipo*, el jugador compra el siguiente rango: el primero cuesta la base (ajuste) y cada rango después cuesta el doble. El objeto pasa a llamarse «+N» y lleva sus mejoras en la descripción.
- **Alquimia:** *Panel → Recetas → Cargar recetas de alquimia* crea catorce pociones y venenos con ingredientes de las fuentes de recolección. Los venenos indican su tipo: contacto, ingerido, inhalado o herida.
- **Despiece ampliado:** doce tablas de criaturas concretas (lobo, oso, araña gigante, serpiente, guiverno, trol…) que se usan antes que la del tipo, componentes marcados como trofeo, práctico o arcano, y glándulas de veneno que se estropean pronto y exponen al veneno a quien falle por 5 o más.

### 27. Funciones y características: un módulo a tu medida

![Funciones y características en la configuración](docs/screenshots/config-options.webp)

Cada función del módulo se activa o desactiva en *Configuración del módulo*; las que dependen de otra se apagan con ella. Debajo de cada función aparecen sus **características**, que se apagan por separado y sin recargar. Algunos ejemplos:

| Función | Características |
|---|---|
| Ejércitos | estratagemas, sucesos de batalla, experiencia de las tropas, héroes al mando, lesiones |
| Territorios y reinos | corte, malestar, edictos, sucesos, catástrofes, vasallaje, reloj de exploración, escenas de viaje |
| Oficios | usos por día, herramientas, hallazgos raros, clima y forrajeador |
| Despiece | tasación, descomposición, veneno, valor por nivel |
| Fabricación | calidad, materiales especiales, contratiempos |
| Asedios | hambre, subterfugio, zapa |
| Taberna | apuestas, desafíos, actuaciones |
| Calendario, construcción, compañeros, maldiciones, desgaste | fiestas · personal · interponerse y coste · botín maldito · estado en el nombre |

### 28. Fiestas, catástrofes y reloj de exploración

![Reloj de exploración](docs/screenshots/explore-clock.webp)

- **Fiestas:** en el calendario, *Cargar fiestas* añade doce fiestas repartidas por el año. Cualquier evento puede ser fiesta: al llegar el día crea un suceso de mercado temporal (los precios de las tiendas cambian mientras dura), sube la estabilidad de los territorios, baja el malestar de los reinos y puede traer un rumor.
- **Catástrofes:** riadas, plagas, terremotos, profetas falsos o un dragón. Con la probabilidad de los ajustes, afectan al tesoro, la población, la estabilidad y el malestar, y pueden crear amenazas en el mapa.
- **Edificios que protegen:** si el reino tiene terminado y en uso un edificio adecuado, la catástrofe hace la mitad de daño y no deja amenaza. El informe lo dice («mitigado por Granero»). Granero, almacén o molino frenan el hambre, la sequía y las plagas de langosta o de ratas; hospital, baños, templo, acueducto o monasterio, las epidemias y el agua envenenada; pozo, fuente o acueducto, los incendios; acueducto, murallas o molino de agua, las riadas; fortaleza, torreón o casa gremial, los terremotos; murallas, empalizada, fortaleza, cuartel, atalaya o puerta, los saqueos; y murallas, fortaleza, templo, torre de magia o cuartel, los muertos vivientes y los monstruos.
- **Reloj de exploración** (*Panel → Exploración*): el día en seis tramos, el tiempo en turnos de diez minutos (ajustable), acciones con su coste (registrar, forzar una cerradura, descansar…), temporizadores para antorchas o conjuros y una comprobación de encuentro cada pocos turnos según el clima. En ciudades salen escenas urbanas; en el campo, de camino o del terreno.
- **Clima y recolección:** el clima sube la dificultad de recolectar y el forrajeador del grupo la baja.

### 29. Vasallos, veteranos, héroes y lesiones

![Ejércitos con su rango](docs/screenshots/armies-veterancy.webp)

- **Vasallaje:** un reino puede jurar fidelidad a otro y pagarle un tributo (porcentaje de su producción, que se transfiere solo cada turno). No se permiten ciclos. El **título** (señorío, baronía, condado, ducado, reino, imperio) depende del número de territorios, con umbrales configurables.
- **Experiencia de las tropas:** cada batalla superada da experiencia (más si se gana): bisoños, instruidos, disciplinados, curtidos, veteranos, escogidos y élite, con más ataque y moral. Los reemplazos diluyen la experiencia.
- **Héroes al mando:** el actor que dirige un ejército aporta mando según su nivel; si el ejército pierde, puede caer herido.
- **Lesiones:** duran días y se curan con la simulación. Se ven en el *Taller → Equipo*; el generador de lesiones las aplica al token seleccionado.
- **Sucesos de batalla:** cansancio, lluvia, refuerzos, campeones o pánico en mitad de la batalla, anotados en el registro de rondas.
- **Personal:** los planos de edificio pueden pedir trabajadores con sueldo; sin ellos el edificio produce en proporción.

### 30. Taberna, maldiciones y tesoros

![La taberna](docs/screenshots/tavern-crowns.webp)

- **Taberna:** *Huesos* (tres dados contra la casa), *Tres coronas* (suma dados y plántate antes de un 1), *Pulso*, *Concurso de bebida* y *Faroles* (tiradas de tu sistema contra un rival) y *Actuar* (propinas según el local). Se abre desde los controles de escena, el buscador o cualquier tienda etiquetada como taberna o posada. El dinero lo mueve el GM con una apuesta máxima.
- **Maldiciones:** el GM maldice un objeto desde el Taller (efecto, cuándo se activa y cómo se quita), la revela cuando el personaje la descubre y la quita al romperla. El botín mágico generado puede salir maldito.
- **Tesoros por rango:** monedas, gemas, objetos de arte y objetos que se convierten en un cofre con un clic.

![Lesiones y maldiciones en el Taller](docs/screenshots/workshop-injuries-curses.webp)

### 31. Herrería, cocina, esquemas y lugar de trabajo

![Comidas en el Taller](docs/screenshots/workshop-meals.webp)

1. En *Panel → Recetas* pulsa **Cargar herrería y cocina**: lingotes de cobre, hierro, plata, oro y acero, clavos, hojas y placas; guiso, asado, trucha, caldo, banquete y pan de marcha.
2. **Categorías de material:** un ingrediente `@metal`, `@madera`, `@carne`… acepta cualquier objeto de esa categoría. Lo recolectado, lo despiezado y lo fabricado ya la lleva; en fuentes y materiales se elige.
3. **Lugar de trabajo:** en *Taller → Proyectos* eliges dónde trabajas: a la intemperie (+4), campamento (+2), taller (0) o taller de maestro (−2, si un edificio tiene la estancia del oficio).
4. **Comidas:** los platos se comen desde *Taller → Oficios* y su efecto dura hasta el día siguiente.
5. **Esquemas:** marca *Necesita esquema* en una receta y pulsa **Crear esquemas**; quien lo lea en el Taller aprende la receta.
6. **Sobreexplotación:** recolectar mucho en el mismo territorio sube la dificultad unos días. Los **materiales especiales** con terrenos aparecen como hallazgo raro al recolectar allí.

![Esquemas y lugar de trabajo](docs/screenshots/workshop-schematics.webp)

### 32. Estancias, barcos y generadores nuevos

![Estancias de un edificio](docs/screenshots/holding-rooms.webp)

- **Estancias:** los planos tienen *puntos de estancia* por nivel. Cada estancia ocupa puntos, cuesta, tarda días, puede rendir y pide personal. Sus ventajas conectan con el resto: taller de maestro, establos (viajes un 10 % más rápidos), enfermería (lesiones al doble de velocidad), cuarteles (reclutas instruidos), biblioteca (los esquemas no se gastan), escenario (más propinas en la taberna) y muelles (reparación de barcos gratis).
- **Barcos:** siete tipos con velocidad, carga, casco, umbral, tripulación y puntos de mejora. El barco *a bordo* acelera los hexágonos de costa, lago o río; la tripulación cobra por periodo y, sin paga, pierde moral y velocidad.
- **Desgaste por clima:** viajar por selva, pantano o costa puede desgastar el equipo del grupo.
- **Generadores:** encargo de caza (crea una misión que avanza al recibir la pieza), castillo, monstruo por piezas y artefacto con su precio; los asentamientos añaden fama e institución.

![Barcos](docs/screenshots/ships.webp)

### 33. Mi aventura y los momentos de la partida

![Mi aventura](docs/screenshots/player-hub.webp)

- **Mi aventura** es la ventana de cada jugador (botón en los controles de escena y en el diario): retrato, fecha, dinero, estado del día (bien alimentado, embriaguez, lesiones, perecederos a punto de estropearse) y una baldosa por cada cosa que puede hacer, con avisos (cartas sin leer, parientes en apuros, proyectos en curso) y las tiendas de la escena.
- **Momentos de la partida:** el GM elige *libre, exploración, viaje, ciudad, entre aventuras, combate* o *descanso* desde la misma ventana; el cambio se anuncia en el chat. Cada momento abre o cierra paneles (tiendas, taberna, banco, Taller, correo, comercio…) y las acciones de los jugadores lo respetan.
- La tabla momento × panel se edita en la configuración; el candado de cada baldosa la cambia al vuelo para el momento actual.

![Paneles por momento](docs/screenshots/phase-matrix.webp)

### 34. Familia

![Familia de un personaje](docs/screenshots/family.webp)

1. En *Correo → Familia* el GM genera la familia de un personaje (pequeña, normal o grande; con semilla para repetirla) o añade parientes a mano.
2. Cada pariente tiene parentesco, edad, estado (vivo, enfermo, desaparecido, distanciado, fallecido), oficio, dónde vive (texto o territorio), actitud, notas y un secreto que solo ve el GM. Soltar un actor sobre un pariente lo enlaza.
3. Con el paso del tiempo **envejecen** (los mayores pueden morir) y les pasan cosas: bodas, nacimientos, enfermedades, mudanzas, problemas, buena suerte, reconciliaciones. Cada suceso puede llegar como **carta** al buzón del personaje.
4. **Ver árbol** vuelca la familia en una red familiar. Los jugadores ven a sus parientes, escriben sus notas y les mandan cartas.

### 35. Correo

![Buzón](docs/screenshots/mail-inbox.webp)

- Cartas entre personajes, a la familia, a PNJ y al GM. El GM contesta como cualquier PNJ o pariente desde el *buzón del GM*.
- Cinco mensajeros: posta, mensajero a caballo, ave, caravana y mensaje mágico. La **distancia** sale del mapa (camino más corto entre territorios) y fija los días y el coste; las **amenazas** del camino aumentan el riesgo de pérdida.
- **Paquetes:** arrastra objetos de tu ficha a la carta y añade dinero; se quitan al enviar y se recogen al recibir.
- La entrega va con el reloj del mundo y avisa al destinatario con una notificación.

![Escribir una carta](docs/screenshots/mail-compose.webp)

### 36. El tiempo pasa

- **Perecederos:** la carne, el pescado, las plantas y las comidas caducan (se ven en *Taller → Oficios*); se pueden salar o secar una vez. Lo estropeado cambia de nombre.
- **Rumores viejos:** pasados unos días dejan de mostrarse a los jugadores.
- **Embriaguez:** en la taberna, cada bebida suma según su fuerza y la cantidad; seis fases con sus efectos que se pasan con las horas.
- **Edad:** personajes y parientes cumplen años según el calendario activo.
- Se suma a lo que ya avanzaba con los días: economía, edificios, relojes, reinos, ejércitos, asedios, fiestas, lesiones, barcos, gremios y plazos de misión.

![Beber en la taberna](docs/screenshots/tavern-drink.webp)

### 37. Semillas de mundo y compartir

![Semilla de mundo](docs/screenshots/world-seed.webp)

- **Semillas:** un código como `AF-10002-N9C06-45364-39490-4016` guarda la semilla y todos los parámetros del generador. El mismo código genera siempre el mismo mapa, reinos, amenazas, lugares, rumores, facciones y tiendas. También vale una frase («dragones del norte»). Lleva una letra de control que detecta errores al copiarlo.
- **Compartir:** exporta un paquete con lo que elijas (ajustes y funciones, mundo, economía, tiendas y cofres con sus objetos, oficios, historia, misiones, edificios, guerra, calendario, listas de generadores…). Al importar se ve qué trae, se eligen las categorías y si se fusiona (por id) o se reemplaza.

![Exportar un paquete](docs/screenshots/share-export.webp)

### 38. Arrastrar y soltar con objetos del sistema

- **Tiendas y cofres:** el GM suelta objetos, carpetas o tablas; los jugadores sueltan objetos de su ficha para vender o guardar (ya existía).
- **Taller:** suelta un objeto de tu ficha: un esquema se aprende, una comida se come, un perecedero se conserva, la zona de desguace lo desguaza y el resto se marca en *Mejoras*.
- **Correo:** suelta objetos en la carta para enviarlos; en *Mi aventura*, soltar un objeto en *Correo* abre una carta con él y en *Taller* lo lleva a mejoras.
- **Panel del GM:** soltar un objeto en el fondo de *Recetas*, *Oficios* o *Materiales* crea una receta, una fuente o un material con él; en los campos de objeto e ingredientes, lo enlaza.
- Todo usa los objetos del sistema del mundo: precios, cantidades y tipos los lee el adaptador.

### 39. Alquimia por esencias

![Alquimia en el Taller](docs/screenshots/workshop-alchemy.webp)

- Cada ingrediente lleva una o dos **esencias**: agua, aire, fuego, tierra, vida y sombra. Las hierbas, los materiales de la biblioteca y los componentes de despiece (según el tipo de criatura) ya las traen; cualquier objeto del sistema las tiene si su nombre aparece en *Materiales → Esencias por nombre* (hay un paquete de ingredientes clásicos).
- En *Taller → Alquimia* arrastra hasta seis ingredientes al banco. Las esencias se emparejan en orden y cada pareja da un efecto (curación, niebla, ácido, piel de piedra, destello…); repetir la pareja duplica su fuerza. Elige **poción** o **bomba**.
- La dificultad sube con los ingredientes (6 + 2 por cada uno), el valor también, y tarda unas horas. Si falla, se pierden los ingredientes. El resultado es un objeto de tu sistema.

### 40. Fincas, minas, precio del terreno e influencia

![Fincas y minas](docs/screenshots/estates-mines.webp)

- **Fincas:** un edificio puede tener acres de cultivo (cereal, legumbres, tubérculos, viñedo, frutales o pastos) y ganado. Cada año de juego da su cosecha, que sube con la estabilidad del territorio y baja con las amenazas; se descuenta el impuesto.
- **Minas:** *Prospectar* busca una veta (más fácil en montañas y colinas). La veta tiene material, tamaño y años de vida; produce cada periodo en dinero o en material para el almacén y, agotada, da una décima parte.
- **Precio del terreno:** los planos pueden pedir acres de terreno; al construir se pagan según el terreno o el barrio.
- **Influencia local:** en *Mi aventura*, cada personaje gana influencia en el territorio del grupo (con días y dinero o comprándola, hasta un tope según el desarrollo) y la gasta en favores: un rumor, acelerar una obra, calmar al pueblo o una audiencia con la facción del reino.

![Influencia local](docs/screenshots/influence.webp)

### 41. Informe del turno y consejeros

![Informe del turno](docs/screenshots/turn-report.webp)

- Al resolver días, el **informe del turno** agrupa lo ocurrido por categorías (economía, edificios, reinos, ejércitos, familias, fincas…) y guarda los últimos turnos. Los botones **Siguiente día** y **Siguiente semana** resuelven otro turno.
- Los **consejeros** avisan de lo que pide atención, por prioridad: territorios a punto de rebelarse, amenazas fuertes, ejércitos desmoralizados, plazos que vencen, edificios parados, minas agotadas, tripulaciones descontentas, cartas sin leer o parientes en apuros. También aparecen en *Panel → Inicio*.

### 42. Biblioteca y compendios

![Biblioteca de la Forja](docs/screenshots/library.webp)

- **Biblioteca de la Forja** (*Panel → Inicio* o *Datos*): importa objetos con los datos de tu sistema (armas, armaduras, consumibles, equipo, materiales con categoría y esencias, tesoros), cuatro tiendas con existencias, tres cofres, tres misiones, tablas aleatorias, macros y los paquetes de cada función. Puede copiar los objetos a un compendio del mundo.
- **Compendios del módulo:** objetos y tiendas para D&D 5e, Pathfinder 1e y 2e, La Marca del Este, Vieja Escuela e Hitos (cada uno solo se ve en su sistema), y para cualquier sistema una guía con un capítulo por tutorial, misiones de ejemplo, tablas y macros. Todo en español y en inglés.
- En otros sistemas, la biblioteca usa un perfil genérico con las rutas de datos de la configuración.

### 43. Ventanas con menú lateral

- Diario, Taller, Correo, Taberna, Semillas y compartir, Informe del turno, editor de misiones, fichas de tienda y cofre usan un **menú vertical a la izquierda** como el panel. En ventanas estrechas se queda en iconos.
- El menú del panel conserva su posición y deja visible la opción activa al cambiar de pestaña.

### 44. Mapas del mundo: La Marca del Este y la Costa de la Espada

![La Marca del Este](docs/screenshots/mapa-marca.webp)

- En *Panel → Reinos → Mapas del mundo* se carga un mundo completo con un clic: terreno casilla a casilla, mar costero para navegar, lagos, reinos con su color, estandarte, capital y facción, y los lugares con nombre (capitales, ciudades, puertos, fortalezas, templos, ruinas…). Los nombres grandes del mapa son las regiones y los mares.
- **La Marca del Este:** unas 1.600 casillas y 17 reinos (la Marca del Este, la Marca del Oeste, Esmeril, los Reinos Enanos, Ungoloz, Visirtán, Neferu, Salmanasar, Kang, Losang, Endo, las Tierras Nómadas, Scandia, Dormunder, Boreal, Barambali y Vankor). Cada casilla son unos 180 km.
- **Costa de la Espada (Reinos Olvidados):** unas 1.300 casillas y 15 reinos, de Luskan y las Marcas Argénteas a Amn, Cormyr, Sembia y los Valles. Cada casilla son unos 80 km. Es contenido de fans no oficial, permitido por la Política de Contenido de Fans; no está aprobado ni respaldado por Wizards of the Coast.
- Cargar un mapa sustituye el mapa del mundo anterior y los territorios de ejemplo (con sus edificios, ejércitos y amenazas); tus territorios se conservan. Ajusta la escala: *Kilómetros por hexágono* y *Hexágonos por día*.
- Los mapas son una recreación aproximada: el terreno se ha leído de la imagen original casilla a casilla y las fronteras de los reinos se reparten desde cada capital. Se pueden retocar con las brochas del mapa.

![Costa de la Espada](docs/screenshots/mapa-costa-espada.webp)

### 45. Viajes: transportes, perderse y escala

![Transporte del grupo](docs/screenshots/transportes.webp)

- **Transporte del grupo** (*Exploración*): a pie, elfo a pie, burro, mula, caballo de monta, de guerra o de tiro, camello, elefante, carro, carreta, diligencia, trineo de perros o palanquín. Cada uno va más o menos rápido según el terreno (un caballo triplica la marcha en la llanura; un camello brilla en el desierto y sufre en el pantano).
- **Perderse:** cada terreno tiene su probabilidad (llanura 15 %, bosque 30 %, desierto, pantano y selva 50 %…); la niebla y la ventisca la aumentan y el guía la reduce a la mitad. Perderse cuesta medio día y el diario dice hacia dónde os desviasteis.
- **Barcos de la Marca:** balsa, canoa, bote, velero pequeño, mercante y grande, drakkar, galeras, carraca, dromón y junco, con su velocidad a vela y a remo.
- **Calendario de La Marca del Este:** doce meses de 30 días (Sibitum a Eburum) entre las plantillas de calendario.

### 46. Catálogo ampliado

- **Unidades:** más de 80 tipos, de la milicia a los dragones: piqueros, alabarderos, templarios, samuráis, piratas, arqueros de arco largo, magos de batalla, caballería pesada, carros, jinetes de grifo, balistas, trebuchets, torres de asedio, drakkars, galeras, elefantes, trols, gigantes, gólems, espectros o hidras; y desde la 2.22 hoplitas, legionarios, vikingos, asesinos, mosqueteros, cañones, jinetes de oso y de mamut, hombres lagarto, nigromantes, vampiros, elementales, ángeles, demonios, druidas, krakens y serpientes marinas. *Ejércitos → Añadir unidades*.
- **Edificios:** más de 80 planos con coste, obra, ingresos, mantenimiento, efectos, adyacencias, terreno y ventaja para el grupo (granjas, viñedos, pesquerías, aserraderos, minas de oro, salinas, mercados, caravasares, astilleros, acueductos, termas, arenas, monasterios, academias, torres de hechicería, ciudadelas, y desde la 2.22 almacenes, panaderías, invernaderos, casas solariegas, escuelas, cecas, mausoleos, gremios de ladrones y de mercenarios, halconeras, torres del reloj, fundiciones, salones del trono y almenaras…). *Construcción → Planos predefinidos*.
- **Terrenos:** 24, con mar, arrecife, playa, glaciar, estepa, taiga, sabana, oasis, meseta y tierras baldías.
- **Recursos:** paquetes de comercio, lujo, estratégicos y cultura (sal, especias, vino, madera noble, aceite, cerveza, seda, marfil, ámbar, porcelana, hierro, mithril, salitre, caballos de guerra, flechas, reclutas, fe, saber, prestigio, gloria, secretos…).
- **Tiendas:** 35 plantillas (tienda general, armero, joyería, magia, establos, carpintero de ribera, escribano, herbolario, cartógrafo, cambista, caravana, perista, posada, médico, contrabandistas, tienda del templo, barbero cirujano, garito de juego, casa de fieras, taller de asedio, casa de gremios…), con servicios de ejemplo.
- **Asentamientos:** 22: capital, ciudad, villa, aldea, puerto, fortaleza, templo, monasterio, ruinas, minas, torre, oasis, caserío, castillo, academia, villa de mercado, campamento, santuario, puesto fronterizo, faro… como características de territorio con su defensa, huecos y estabilidad.
- **Rumores:** 65 por idioma en el generador.

### 47. Previsión del director

![Previsión](docs/screenshots/prevision.webp)

- En *Informe del turno → Previsión* (también desde *Inicio* y el buscador rápido) eliges 1, 7, 30 o los días que quieras y ves **lo que va a pasar antes de que pase**: obras que terminan, producción, ejércitos que llegan, amenazas que crecen, sucesos del reino, fiestas, familias… y una **agenda** con plazos de misiones, cartas en camino, fiestas del calendario y temporizadores.
- Nada se guarda mientras se calcula. Con el **azar fijado** (ajuste activo por defecto), la simulación real usa el mismo azar: si después resuelves esos días de una vez (botón *Resolver estos días*), ocurre exactamente lo previsto. *Otro destino* cambia el azar y vuelve a prever.
- Si resuelves los días poco a poco o algo cambia entretanto, el resultado puede variar.

### 48. Avisos temáticos en pantalla

![Avisos](docs/screenshots/avisos.webp)

- Cuando pasa algo importante (batallas, sucesos del reino, obras, misiones, fiestas, familia, cartas, logros, catástrofes y el resumen de cada turno) aparece una tarjeta con el emblema y el color del tipo de suceso. Se apilan, se agrupan si son del mismo tipo y se cierran solas o con un clic.
- Ajustes: para todos, sólo el director o apagados; duración, cuántas a la vez, sonido y qué tipos se muestran. Las misiones, fiestas, cartas y logros llegan también a los jugadores; lo militar y lo político, sólo al director.

### 49. Vistas de ciudad

| Cuadrícula | Distritos hexagonales |
|---|---|
| ![](docs/screenshots/ciudad-cuadricula.webp) | ![](docs/screenshots/ciudad-distritos.webp) |
| **Ranuras de edificios** | **Vista de ciudad** |
| ![](docs/screenshots/ciudad-ranuras.webp) | ![](docs/screenshots/ciudad-panoramica.webp) |

- Ajuste *Vista de las ciudades*: **cuadrícula** con calles, plazas y murallas; **distritos hexagonales** con adyacencias de seis vecinos, al estilo de Civilization; **ranuras de edificios** con niveles, cadena de mejoras y progreso de obra, al estilo de Total War; o **vista de ciudad**, al estilo de Heroes of Might and Magic. Con el mapa pintado es isométrica: el ayuntamiento crece con el desarrollo (de campamento a plaza de piedra), los edificios ocupan manzanas alrededor de la plaza y la luz cambia con la hora. Con el pixel art o el vectorial es la panorámica de siempre, con el castillo al fondo y los edificios en filas sobre el paisaje.
- Las cuatro usan los mismos edificios y la misma paleta: se construye arrastrando un plano o eligiendo una casilla libre y pulsando construir.

### 50. Rendimiento y parámetros

- **Mapas más fluidos:** el mapa del mundo no se redibuja al seleccionar un territorio ni al volver de una ciudad; al alejar la vista se oculta el detalle pequeño (ajuste *Detalle del mapa*); al arrastrar se aligera el dibujo; el minimapa se dibuja con unas decenas de trazos en lugar de miles. La simulación de un mundo de 1.600 casillas es unas diez veces más rápida.
- **Parámetros nuevos:** coste, tiempo e ingresos de las obras; producción de los territorios; crecimiento de la población; avance de las amenazas; probabilidad de perderse; días de previsión; azar fijado; nombres de regiones; mar costero al cargar mapas; y todos los de los avisos.
- **Biblioteca ampliada:** 134 objetos por sistema (armas, armaduras, pociones, herramientas, materiales, gemas y tesoros), 13 tiendas, 9 cofres, 10 misiones, 12 tablas y 16 macros, también en los compendios.

### 51. Convertir un mapa propio

![Convertir un mapa](docs/screenshots/map-import.webp)

1. *Panel → Reinos → Convertir un mapa propio* (o `game.modules.get("adventure-forge").api.mapImport.open()`).
2. Arrastra una imagen, súbela desde tu equipo o elígela en el servidor.
3. Di **qué es**: mundo o continente, región, reino o comarca, o plano de ciudad. Cada tipo propone un ancho de cuadrícula y una escala (kilómetros por hexágono y hexágonos por día) que puedes cambiar.
4. El módulo agrupa los colores de la imagen y adivina el terreno de cada uno (mar, llanura, bosque, montaña, playa, glaciar…). Revisa la lista: cambia el terreno de un color o márcalo como *Ignorar* (leyendas, rosas de los vientos, marcos). Recorta los bordes si el mapa tiene marco.
5. La vista previa muestra los hexágonos resultantes. Elige si quieres el agua sólo en la costa, todo el mar o nada, y cuántos reinos repartir automáticamente.
6. **Convertir en territorios**: se crean los territorios (y los reinos con su capital) a la derecha de lo que ya tengas. Convertir otra vez la misma imagen con el mismo nombre la sustituye.

Para un **plano de ciudad**, abre la ciudad en el mapa y pulsa *Distribución → Importar plano*. Cada color se convierte en calle, plaza, agua, muralla, jardín, casilla bloqueada o casilla edificable (hasta 24 × 24 casillas).

Funciona mejor con mapas de colores planos. Con mapas pintados o con relieve, sube el número de colores y revisa la asignación.

### 52. Persecución

![Persecución](docs/screenshots/chase.webp)

- *Panel → Exploración → Persecución* calcula la probabilidad de escapar con la tabla de huida de La Marca del Este: 50 % si huyen 4 o menos, 35 % de 5 a 12, 25 % de 13 a 24 y 10 % si son más.
- Si los perseguidores os superan en número entre un 26 % y un 75 %, sumad 20, 15, 10 o 15 puntos según vuestro tamaño; si os superan en más, 40, 25, 25 o 25. Los grupos grandes son más lentos.
- El terreno donde está el grupo suma su modificador de huida (bosque +15, selva +25, pantano +20…), que puedes cambiar en cada terreno. Un ajuste libre cubre monturas, conjuros o lo que decidas.
- *Tirar huida* publica la tirada en el chat. API: `api.chase.chance({ fleeing, pursuers, terrain })` y `api.chase.roll(...)`.

### 53. Viento en el mar

- Con la opción *Barcos → Viento*, cada día en el mar con un barco activo se tiran 2d6 en la tabla de viento: calma, flojo, brisa, moderado, fresco, temporal o huracanado.
- La velocidad a vela cambia con el viento (de un 40 % en calma a un 300 % con huracán). Los barcos de remo no dependen del viento, y los que tienen vela y remo usan lo que vaya más rápido.
- A vela se puede **perder el rumbo** (medio día más) y, con temporal o huracán, **inundarse**: el barco pierde puntos de casco y puede hundirse. Los sucesos salen en el diario del viaje.

### 54. Mundo vivo

![Mundo vivo](docs/screenshots/living.webp)

El mundo se mueve solo mientras pasa el tiempo, una vez por cada periodo de reino. Se configura en *Panel → Mundo vivo*:

- **Ritmo:** tranquilo, normal, animado o caótico, con un ajuste fino (a 0 el mundo se detiene).
- **Qué se mueve solo**, cada parte por separado:
  - **Reinos con IA:** levantan guarniciones, reclutan, construyen, desarrollan territorios, se anexionan tierras libres, atacan a vecinos más débiles, ajustan sus edictos según el malestar y pueden jurar vasallaje a un vecino mucho más fuerte.
  - **Batallas automáticas:** los choques entre reinos de la IA, o contra amenazas, se resuelven con el simulador y se publican en el chat. Las batallas en las que participa un reino del director o de un jugador se dejan para ti, salvo que elijas *Todas*.
  - **Sucesos del mundo:** revueltas donde la estabilidad es muy baja, monstruos y bandidos en tierras salvajes, caravanas y migraciones hacia los territorios prósperos. Un máximo de amenazas evita que el mundo se desborde.
  - **Mercado que reacciona:** la guerra sube la demanda de armas; la plaga, la de medicinas, y baja la oferta de comida; las caravanas traen abundancia. Se aplica a las categorías del mercado por su nombre.
  - **Recompensas:** las amenazas de cierto nivel publican una misión disponible con recompensa. Si la amenaza desaparece antes de que alguien la acepte, la misión se cierra; si estaba activa, se marca para cobrarla.
  - **Rumores del turno:** lo que pasa llega a las tiendas como rumores, a veces exagerados.
  - **Crónica:** un diario *Crónica del mundo* recoge cada turno con su fecha, por capítulos; puede ser visible para los jugadores.
  - **Tiempo diario:** el tiempo atmosférico cambia solo según la estación.
- **Quién lleva cada reino:** IA, director o jugador (un reino cuyo gobernante es de un jugador es suyo por defecto). Cada reino de la IA tiene un **carácter**: equilibrado, constructor, expansionista, belicoso, defensivo o mercantil.
- *Avanzar un periodo* ejecuta un periodo ahora mismo, sin mover el reloj. Todo sale en el registro del panel, en el informe del turno y en la previsión, que lo muestra sin aplicarlo.
- Si un reino de la IA tiene facción con recursos, paga sus levas y obras; si no, usa un tesoro abstracto.

### 55. Acontecimientos del mundo, del grupo y de cada personaje

![Editor de acontecimientos](docs/screenshots/events-editor.webp)

Con el *Mundo vivo* activo, cada periodo de reino pueden ocurrir acontecimientos en cuatro ámbitos:

- **Mundo** (27 de ejemplo): cosechas buenas y malas, sequías, inviernos crueles, terremotos, peste, peregrinaciones, auges comerciales, dragones, un rey de los bandidos, accidentes arcanos, refugiados, incendios, fiebre del oro, huelgas, cometas, riadas, langostas, eclipses, vetas de hierro, piratas, milagros, meteoritos, incendios forestales, grandes ferias, muertos que se levantan y augurios de las aves.
- **Reino** (14): bodas reales, magnicidios, crisis sucesorias, torneos, protestas por los impuestos, embajadas, nacimiento de un heredero, traiciones, hambrunas, reformas de leyes, coronaciones, escaramuzas fronterizas, cuarentenas y edades doradas.
- **Grupo** (28), donde esté el grupo: buhoneros, emboscadas, viajeros perdidos, campamentos abandonados, fiestas, carteles de se busca, santuarios, lobos, recaudadores, tormentas, juglares, invitaciones de la corte, escoltas de caravana, ruinas, duelos, aldeas enfermas, niños perdidos, corros de hadas, puentes rotos, peregrinos, posadas encantadas, el trol del puente, desertores, setas, contrabandistas, ermitaños, estampidas y torneos.
- **Personaje** (27), a cada uno por separado: deudas, herencias, admiradores, rivales, fiebres, golpes de suerte, pesadillas, apuestas, maestros, carteristas, buena fama, noticias de casa, chantajes, viejos amigos, malos presagios, precio por su cabeza, libros raros, viejas heridas, regalos, sueños reveladores, aprendices, viejos amores, ofensas de honor, mapas escondidos, agotamiento, profecías y mecenas.

Cuando una versión nueva trae acontecimientos de ejemplo, se añaden solos a tu lista. Los que hayas borrado no vuelven.

Los acontecimientos con **opciones** llegan al chat con botones. El jugador implicado (o el director) elige; si la opción tiene **prueba**, se tira en su cliente con la tirada del sistema o una fórmula, y se aplican los efectos de éxito o de fallo.

**Todo es editable** en *Panel → Mundo vivo → Editor de acontecimientos*:
- ámbito, activo o no, peso, probabilidad, espera en días entre repeticiones y máximo de veces;
- condiciones: lugar (asentamiento, tierras salvajes, agua), terrenos, tiempo, estaciones, estabilidad mínima y máxima, nivel del personaje y si debe estar dentro de un reino;
- texto con marcadores `{actor}`, `{place}`, `{realm}` y `{party}`, y quién lo ve;
- efectos inmediatos y opciones con efectos de éxito y de fallo. Hay 18 tipos de efecto: dinero, experiencia, daño, lesión, objeto, reputación, recurso, carta, rumor, misión, estabilidad, malestar del reino, población, amenaza, reloj, mercado, tiempo y texto. Los valores admiten fórmulas de dados (`2d6*5`, `-1d10`);
- probar un acontecimiento ahora, duplicarlo, crear los tuyos, importarlos y exportarlos en JSON, y reponer los de ejemplo sin tocar los tuyos.

La frecuencia se ajusta por ámbito (intentos del mundo por periodo, probabilidad del grupo y probabilidad personal) y se multiplica por el ritmo del mundo. Cada ámbito se puede apagar por separado. Los acontecimientos se incluyen en *Compartir configuración* y en la exportación completa.

### 56. Comerciar entre jugadores

1. Un jugador pulsa **Comerciar** y elige con quién.
2. Cada uno arrastra objetos y pone dinero en su lado. Cualquier cambio quita el «Listo» de los dos.
3. Cuando los dos pulsan **Listo** con la misma oferta, el GM ejecuta el intercambio y lo anuncia en el chat.

### 57. Guardar, migrar y resumir sesiones

- *Panel → Datos → Exportar todo*: guarda en un JSON las misiones, tiendas, contenedores, tablones, colecciones, calendarios, recursos, relojes, redes, edificios, mercados y ajustes. Con **Importar** se recupera en otro mundo.
- **Exportar perfil** guarda solo los ajustes, para reutilizar tu configuración.
- **Empezar sesión** marca el inicio y **Crear resumen** genera un diario con todo lo que pasó desde entonces.

### 58. West Marches: varios grupos, un solo mundo

Una campaña West Marches (Ben Robbins, 2007) es una mesa abierta: no hay grupo fijo ni trama, cada sesión es una expedición que sale de una base segura y debe volver antes de terminar, y lo que descubre un grupo lo aprovechan los demás. Lo más lejos de la base es lo más peligroso.

![West Marches](docs/screenshots/west-marches.webp)

- **Mundo compartido entre mundos de Foundry.** Foundry sólo sirve un mundo a la vez por licencia, pero todos los mundos de un mismo servidor (o de una misma cuenta de The Forge) ven la misma carpeta de datos. En *Panel → West Marches* escribe el mismo **nombre de campaña** en cada mundo: el estado se guarda en `Data/adventure-forge-shared/<campaña>.json`.
- **Qué se comparte:** por defecto, todo el mundo de juego: mapa, reinos y territorios, facciones, relaciones, relojes, rumores, misiones, influencia, economía y mercados, calendario y fecha, el tiempo que hace, ejércitos y asedios, edificios, oficios, y el mundo vivo en marcha (guerras, batallas, sucesos y su crónica). Puedes quitar partes. Sólo se quedan en cada mundo la posición del grupo, el reloj de exploración y el estado interno del propio módulo.
- **Se guarda solo:** unos segundos después de cualquier cambio (una facción, una misión, un día que pasa), el mundo compartido se actualiza. Si otro mundo guardó antes, no se pisa: el panel avisa y queda pendiente hasta que traigas sus cambios. Traer con cambios sin guardar pide confirmación.
- **Misiones entre mundos:** cada misión recibe un identificador común; al traer, se actualiza la que ya existe en vez de duplicarla, y las que sólo hay en un mundo se respetan. Los encargados se reconocen por el nombre del personaje.
- **Personajes de los jugadores:** la ficha viaja entera, con sus objetos y efectos, y con todo lo que el módulo guarda en ella (heridas, borracheras, usos de oficio, desgaste del equipo, maldiciones, comidas). La primera vez se reconoce por el nombre; después, por un identificador común. Los permisos de cada mundo no se tocan. Si un personaje no existe aún en un mundo, se crea en la carpeta *West Marches* para que le asignes jugador.
- **Tiendas, cofres y tablones** viajan igual, con su inventario: la herrería de la base es la misma en todos los mundos.
- **Los jugadores proponen las salidas,** como en el original: en *Mi aventura* cualquiera propone una expedición (objetivo y cuándo) y los demás se apuntan o se borran. Las propuestas se ven en todos los mundos de la campaña. El director sale con una propuesta de un clic y la retira de la lista.

  ![Propuestas de expedición en Mi aventura](docs/screenshots/west-marches-player.webp)

- **Revisiones:** cada guardado sube la revisión. Si otro mundo guardó después, el botón de guardar se bloquea hasta que traigas sus cambios, para no pisarlos. Al abrir un mundo, el módulo avisa (o trae solo) si hay una versión más nueva.
- **La fecha:** al traer, el reloj se adelanta hasta la fecha del otro mundo sin repetir la simulación de esos días. Nunca retrocede.
- **Expediciones:** elige los personajes y el objetivo y pulsa **Salir de expedición**; el grupo empieza en la base. Al acabar, marca quién volvió, quién se quedó fuera y quién murió, y escribe el informe: va al chat, al registro y al mundo compartido.
- **Personajes:** un registro común dice dónde está cada uno. Un personaje que está de expedición en otro mundo no puede salir en este.
- **Peligro por distancia:** con una base elegida, cada pocos hexágonos (3 por defecto) la probabilidad de encuentro sube un 10 %. El diario de viaje avisa al entrar en una franja nueva.
- **Servidores distintos:** no comparten disco, así que no hay sincronización automática. Usa *Panel → Datos → Compartir* para pasar un paquete a mano.

---

## Funcionalidades en detalle

### Misiones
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

### Tiendas y economía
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

### Contenedores y botín
- **Seguridad:** varias cerraduras, llave o herramienta obligatoria, trampas con salvación nativa y **mímicos**.
- **Capacidad** por número de objetos o por peso.
- **Contenedores ocultos** que aparecen al buscar.
- **Cadáveres saqueables** al terminar el combate.
- **Alijo del grupo** y **reparto** equitativo por valor, al azar o por necesidad/codicia.
- **Comportamientos de región:** *Trampa*, *Abrir tienda/contenedor* y *Objetivo de misión*.

### Tablas
- Constructor visual con arrastrar y soltar e importación con filtros por tipo, nombre o precio.
- **Pesos** por precio o por rareza.
- **Resultados avanzados:** cantidades (`1d4`), dinero (`2d6*10`) y condiciones (`@level >= 5`).
- **Simulador** de 1000 tiradas y **presupuesto de botín**, que sigue tirando hasta alcanzar un valor, con sugerencia según el nivel del grupo.

### Mundo vivo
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

### Territorios, reinos y ejércitos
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

### Generadores y asistentes
- **Sesenta generadores** con más de 5.600 entradas en español y otras tantas en inglés: PNJ (con arquetipo y rango), asentamiento, gancho de aventura, lugar de aventura, lugar de interés, encuentro por terreno, rumor, facción, posada, nombre de reino, clima, suceso de reino, mazmorra con plano, escena sin combate, don oscuro, suceso en la fortaleza, trampa, historia de un arma, mercado negro, escena inquietante, compañero animal, catástrofe, lesión, maldición, situación dramática, mercader, tesoro, encargo de caza, castillo, monstruo, artefacto, bolsillos por clase social, registrar un lugar (quince lugares), se oye en la taberna, trabajo menor, aviso del tablón, complicaciones de persecución, fiesta (motivo, costumbre, comida y qué puede salir mal), encuentro en la ciudad (quién y qué le pasa), nombres por pueblo (élfico, enano, mediano, orco, dracónico, infernal y celestial), compañía de armas (capitán, colores y fama), jerga del hampa (germanía en español, *cant* en inglés), religión (forma, organización, templo, orden, tabú y herejía), presagio celeste y plano o semiplano. Desde la 2.40, también: preparar la sesión, complicación (con agenda oculta y oferta tentadora), noche de juerga, por qué falta un personaje, golpe (botín, seguridad, contacto dentro y lo que saldrá mal), barrio, aldea (problema, superstición y leyenda), ambiente de mazmorra (sonido, olor, paredes y qué hace el monstruo), lugar encantado, culto secreto, crítico y pifia, magia desbocada, libro o tomo, barco pirata y escuela marcial.
![Preparar la sesión: personajes, comienzo fuerte, escenas, diez secretos y pistas sacados de la partida](docs/screenshots/gen-preparar-sesion.webp)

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
![Posada con ambiente, bebida, bronca, juegos, norma de la casa y secreto](docs/screenshots/gen-posada.webp)

- **Posadas más completas:** qué clase de sitio es, dónde está, quién atiende, lo que se bebe, la clientela, qué pasa esta noche, cómo empieza la bronca, a qué se juega, la norma de la casa y su secreto.
- **PNJ más completos:** motivación, objetivo inmediato y clase social, con la clase repartida como en una población medieval (pocos nobles, muchos jornaleros).
![Asentamiento con situación, lugares singulares y oficios contados por población](docs/screenshots/gen-asentamiento.webp)

- **Asentamientos más completos:** dónde está (corazón del reino, frontera, cruce de rutas…), de qué son sus tejados y muros, unos cuantos lugares singulares (más cuanto mayor es) y **cuántos hay de cada oficio**. Cada oficio necesita cierta población para vivir de él: un pueblo de 1.200 vecinos tiene unos ocho zapateros y ningún librero.

  ![Generador de fiestas](docs/screenshots/festival.webp)
 El de asentamientos añade industria, ambiente, fama, institución, centro, ley, saber y poder local. En un mismo resultado no se repite una entrada mientras queden otras, y en español el oficio y el carácter concuerdan con el género del personaje. Resultados reproducibles con semilla, historial y conversión en actor, diario, misión, rumor o facción.
- **Listas editables** con pesos, plantillas anidadas, dados y efectos.
- **Seis asistentes** paso a paso con vista previa: mundo procedural, reino con corte, asentamiento con edificios, PNJ, misión y tienda.

![Pestaña de reinos en el panel](docs/screenshots/panel-reinos.webp)

![Inicio con amenazas, obras y ejércitos en marcha](docs/screenshots/panel-inicio-amenazas.webp)

### Oficios y artesanía
- **Oficios** de recolección y producción con niveles por personaje, títulos, usos por día y herramientas.
- **Recolección por terreno** con margen, hallazgos raros, XP y recursos.
- **Despiece** por tipo de criatura con tasación, forma de la muerte, descomposición y valor por nivel.
- **Proyectos** en varias sesiones con contratiempos, inspiraciones, trabajo en equipo, materiales especiales y cinco calidades; desguace de proyectos y objetos.
- **Gremios** con nivel, miembros, encargos y hallazgos; **desgaste** del equipo con reparación.
- **Mejoras de equipo** por rangos con coste creciente, **alquimia** con pociones y venenos y **compañeros animales** con órdenes, dones y adiestramiento.
- **Herrería y cocina**, **categorías de material**, **esquemas**, **lugar de trabajo**, **comidas** y **sobreexplotación** de territorios.
- **Estancias** en los edificios con ventajas conectadas y **barcos** con tripulación y mejoras.
- Todo en el **Taller**, una ventana para los jugadores con cinco pestañas.

### Calendarios
- Meses, días bisiestos, **meses intercalares**, semana con días de descanso, estaciones, lunas con fases, era y formato de fecha.
- **Gestor:** plantillas, copia del calendario de Foundry o del sistema, y exportar e importar en JSON.
- **Vista mensual** con eventos, plazos de misiones y fin de obras. El GM puede ir a una fecha con un clic.
- **Integración:** el calendario activo marca la duración del día en todo el módulo y puede sustituir al del núcleo de Foundry.

### Recursos
- **Ámbitos:** por personaje, grupo, facción o mundo, con límites, decimales y visibilidad.
- **Uso:** cambio automático periódico; costes y ganancias en recetas, actividades, edificios, recompensas y tiendas.
- **Cobro atómico:** si falta algo, no se cobra nada.
- **Herramientas:** historial con deshacer, avisos al agotarse o llenarse, paquetes predefinidos y recursos fijados en la barra flotante.

### Más funciones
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

![Tema claro de Foundry](docs/screenshots/tema-claro.webp)

---

## Personalización y sistemas

### Tema visual: Heroes o Foundry
Las ventanas, las tarjetas de chat y el rastreador usan por defecto el tema **Heroes**, inspirado en Heroes of Might and Magic III y en los Civilization de esa época:
- **Ventanas:** marco de madera con biseles y tachones dorados, fondo de cuero granate y títulos en oro.
- **Botones y menú lateral:** tablillas biseladas. La pestaña activa y la opción elegida se ven hundidas y en granate.
- **Paneles:** cuadros hundidos con cabecera de madera.
- **Chat:** cada suceso llega como un cuadro de mensaje enmarcado.

Para volver al aspecto de Foundry, cambia *Ajustes del módulo → Tema visual* a **Foundry**. Es un ajuste de cada navegador: cada jugador elige el suyo, y hace falta recargar. Los temas Pergamino, Ciencia ficción, Minimalista y Oscuro siguen disponibles.

![Tema Heroes: panel del GM y tarjeta de chat](docs/screenshots/tema-heroes.webp)

![Tema Heroes: vista de ciudad](docs/screenshots/tema-heroes-ciudad.webp)

![Tema Heroes: configurador guiado](docs/screenshots/tema-heroes-asistente.webp)

![Tema Heroes: reinos](docs/screenshots/tema-heroes-reinos.webp)

![Tema Heroes: Mi aventura](docs/screenshots/tema-heroes-jugador.webp)

### Funciones activables
En **Configurar** puedes activar o desactivar cada parte. Hace falta recargar. Lo desactivado no carga ni botones, ni pestañas, ni hooks:

misiones · rastreador · marcadores · tablones · tiendas · economía · contenedores · botín · regiones · tablas · facciones · relaciones · monederos · banco · comercio · fabricación · rumores · viajes · entre aventuras · logros · HUD de token · mercados · relojes · redes · construcción · calendario · recursos.

### Adaptadores de sistema
El adaptador decide cómo se leen el dinero, los precios, las cantidades, los PG, la XP y las tiradas. Se elige solo según el sistema, o a mano en *Ajustes → Adaptador de sistema*.

| Sistema | Dinero | Precio | Tiradas nativas |
|---|---|---|---|
| **dnd5e** | `system.currency.{pp,gp,ep,sp,cp}`, con cambio | `system.price` + denominación | `rollSkill`, `rollAbilityCheck`, `rollSavingThrow`, `rollToolCheck` con `target` |
| **pf1** | `system.currency.{pp,gp,sp,cp}`, con cambio (la moneda sin peso no se toca) | `system.price` (oro) | `rollSkill`, `rollAbilityTest`, `rollSavingThrow` sin diálogo |
| **pf2e** | Monedas como objetos (`inventory.addCoins/removeCoins`) | `system.price.value` / `per` | `Statistic#roll({ dc })` y grados de éxito |
| **La Marca del Este** | `system.money` en cobre según la variante (`spendCopper`) | `system.cost` (oro) | `CONFIG.MARCA.engine.rollAbility/rollSave/rollSkill` (habilidades sólo en Estelar; el crítico cuenta como éxito) |
| **Vieja Escuela** | `system.dinero.valor`; en ambientaciones de «nivel adquisitivo» usa el monedero del módulo | `system.precio` («10 mo», «1.000 Ryō») | `tirarPrueba` del motor con la CD del módulo |
| **Hitos** | `system.dinero` | `system.precioNum` o el texto de `system.price` | `game.hitos.Dice.rollCheck/rollStat` con `difficulty` |
| **Genérico** | Rutas configurables (`etiqueta:valor:ruta`) | Ruta configurable o detección automática | Fórmulas `1d20 + @…` |

Con el adaptador genérico, si dejas vacías las rutas de vida, experiencia y nivel, el módulo prueba las habituales (`system.attributes.hp.value`, `system.hp.value`, `system.health.value`, `system.details.xp.value`, `system.level`…) y usa la primera que exista en el personaje.

**Comprueba la integración** en *Panel → Datos → Integración con el sistema*: muestra, con el token elegido o el primer personaje del grupo, si el dinero sale de la hoja o del monedero del módulo, qué rutas de vida y experiencia ha encontrado, el nivel y cuántas pruebas nativas hay. Lo que falta sale marcado y el botón lleva a los ajustes.

![Integración con el sistema](docs/screenshots/system-integration.webp)

**Pruebas.** En cada tienda, cofre, receta o rumor eliges la prueba en un desplegable:
- **Por defecto:** la de *Configurar → Pruebas por defecto* o la del adaptador.
- **Éxito automático** o, en cerraduras y salvaciones, **Ninguna**.
- **Tirada nativa**, por ejemplo:
  - `sys:skill:per` (dnd5e)
  - `sys:skill:thievery` (pf2e)
  - `sys:skill:dev` (pf1)
  - `sys:ability:des` (Marca)
  - `sys:attr:car` (Vieja Escuela)
  - `sys:skill:interaccion` (Hitos)
- **Fórmula libre**, como `1d20 + @abilities.dex.mod`.

Pruebas por defecto de cada adaptador:

| | Regatear | Cerradura | Detectar | Salvación |
|---|---|---|---|---|
| dnd5e | Persuasión | Herram. de ladrón | Investigación | Salv. DES |
| pf1 | Diplomacia | Inutilizar mecanismo | Percepción | Reflejos |
| pf2e | Diplomacia | Latrocinio | Percepción | Reflejos |
| Marca | CAR | DES | SAB | TS aliento |
| Vieja Escuela | CAR | DES | Alerta / SAB | DES |
| Hitos | Interacción | Subterfugio | Percepción | REF |

#### Escribir un adaptador propio
```js
Hooks.on("adventure-forge.registerAdapters", ({ register, GenericAdapter }) => {
  class MiSistemaAdapter extends GenericAdapter {
    static id = "mi-sistema";
    static label = "Mi sistema";
    static systems = ["mi-sistema"];
    nativeMoney(actor) { return "oro" in (actor.system ?? {}); }
    _nativeFunds(actor) { return actor.system.oro; }
    async _nativeAdjust(actor, delta) { return actor.update({ "system.oro": actor.system.oro + delta }); }
    getPrice(item) { return item.system?.coste ?? 0; }
    checkOptions() { return [{ value: "sys:skill:labia", label: "Labia", group: "Habilidades" }]; }
    async _rollSystem(actor, type, key, { dc }) {
      const r = await actor.tirarHabilidad(key, { dificultad: dc });
      return r ? { total: r.total, success: r.exito } : null;
    }
  }
  register(MiSistemaAdapter);
});
```

### Biblioteca de iconos

El módulo trae **185 iconos** con aspecto de ficha de juego, organizados en `modules/adventure-forge/assets/icons/`: `units`, `buildings`, `threats`, `resources`, `banners`, `pois` (lugares de interés), `weather`, `roles` (cargos) y `presets`. Son los iconos por defecto de unidades, amenazas, recursos, edificios de ejemplo, reinos, facciones, logros, misiones, tiendas y cofres. Al pulsar una imagen en el panel, el selector se abre directamente en esa biblioteca. *Panel → Datos → Modernizar iconos* cambia los iconos genéricos de Foundry que usaban versiones anteriores por los nuevos (sólo los que coinciden con los antiguos valores por defecto).

### Temas, plantillas y campos propios
- **Tema visual** (cada usuario elige el suyo): automático, pergamino, ciencia ficción, minimalista u oscuro. Todo usa variables CSS (`--af-accent`, `--af-soft`…).
- **Sustituir plantillas:** en *Ajustes → Sustituir plantillas*, un JSON como `{"shop-sheet": "worlds/mi-mundo/tienda.hbs"}`.
- **Campos propios** (*Panel → Campos propios*): texto, número, casilla o lista, para misiones, tiendas o contenedores. Se puede elegir si los ven los jugadores.

---

## Referencia: atajos, chat, API y hooks

### Comandos de chat
| Comando | Qué hace |
|---|---|
| `/af` | Abre el buscador rápido |
| `/af fecha` | Anuncia la fecha y la hora de juego |
| `/af recurso <nombre> <+n\|-n\|=n> [grupo\|mundo\|personaje\|facción]` | Ajusta un recurso. Ejemplos: `/af recurso Madera +5`, `/af recurso Maná =10 Elara` |
| `/af ayuda` | Lista de comandos |

### API
Disponible en `game.modules.get("adventure-forge").api`:
```js
const af = game.modules.get("adventure-forge").api;
af.openHub(); af.openQuestLog(); af.quickFind();
const tienda = await af.createFromPreset("shop", "blacksmith");
await af.placeToken(tienda);
await af.generateLoot({ tableUuid: "RollTable.xxxx", budget: 300, destination: "new" });
const q = await af.quests.create({ title: "Ratas en la bodega", status: "available" });
await af.quests.checkTriggers("custom", "hablar con el alcalde");
await af.awardAchievement(achievementId, actor.id);
af.adapter().getFunds(actor);
await af.simulation.resolve(30);              // simula 30 días entre sesiones
af.simulation.prompt();                        // diálogo «Resolver días»
await af.clocks.advance(clockId, 2);
af.networks.openFor(actor);
await af.buildings.build({ blueprintId, payerUuid: actor.uuid, ownerId: actor.id });
af.resources.add("Madera", "party", 10);      // también: un actor, "world" o { faction: id }
af.resources.get("Maná", actor);
af.calendar.open();                           // vista mensual
af.calendar.format();                         // «Vientodía, 14 de Siembra de 1023 d.F.»
af.calendar.now();                            // { year, month, day, weekday, hour, minute… }
const s = af.calendar.toSeconds({ year: 1492, month: 5, day: 1 });
af.realms.openMap({ territoryId });           // mapa del reino (también { armyId })
af.realms.stats(territoryId);                 // defensa, huecos, producción, modificadores…
af.realms.path(desdeId, hastaId);             // { path: [ids], cost }
await af.armies.recruit(armyId, unitTypeId, 100);
await af.armies.march(armyId, territoryId);   // { instant: true } para llegar ya
af.armies.contested();                        // batallas pendientes
af.battles.open({ armiesA: [id], armiesB: [id], territoryId });
// Motor puro, sin datos del mundo:
const r = af.battles.simulate([
  { name: "Rebeldes", units: [{ name: "Leva", category: "infantry", count: 300, attack: 1, defense: 1, health: 1 }], morale: 60 },
  { name: "Guardia", defender: true, units: [{ name: "Piqueros", category: "infantry", count: 120, attack: 2, defense: 3, health: 1, bonusVs: { cavalry: 100 } }] }
], { terrain: { defense: 25, mods: {} }, fort: 1 });
af.battles.odds(sides, opts, 500);            // { win: [%A, %B], draw, avgLosses }
af.realms.openMap({ realmId });               // entrar en un reino ({ cityId } abre una ciudad)
af.realms.influence();                        // { territorio: { values, dominant, strength, contested } }
af.armies.reachable(armyId, 7);               // { territorio: días }
await af.threats.spawn(territoryId, "bandits", { level: 2 });
af.cities.grid(territoryId);                  // { cols, rows, cells: [...] }
await af.cities.build(territoryId, blueprintId, "2,3");
af.tutorials.open("cities");
// Generadores y asistentes
const pnj = await af.generators.generate("npc");     // también: settlement, hook, site, poi, encounter, rumor, faction, inn, realmName, weather, realmEvent
await af.generators.post(pnj);                       // tarjeta al chat (GM)
await af.generators.create(pnj);                     // actor + diario
await af.generators.roll("hook");                    // tirada en una lista
const plan = await af.generators.planWorld({ cols: 16, rows: 10, seed: 42, realms: 3 });
await af.generators.applyWorld(plan, { replace: false });
af.wizards.open("world");                            // world, realm, settlement, npc, quest, shop
// Exploración y corte
await af.exploration.place(territoryId);
await af.exploration.travel(territoryId);           // devuelve el diario de viaje
await af.exploration.setWeather("rain");
await af.exploration.setExplored([territoryId], 0); // 0 sin explorar, 1 avistado, 2 explorado
await af.kingdom.setRole(realmId, "general", actor.id);
await af.kingdom.setUnrest(realmId, 5);
await af.examples.load("realms");             // y af.examples.remove()
// Oficios, despiece, proyectos, gremios y desgaste
af.workshop.open();                              // abre el Taller
await af.professions.loadPack();
await af.professions.gather(nodeId, actor);
await af.professions.addXP(actor, professionId, 5);
const plan = await af.harvest.plan(corpse, { death: "violent", appraised: true });
await af.harvest.harvest(corpse, actor, { death: "clean" });
await af.projects.start(recipeId, actor, materialId);
await af.projects.work(projectId, actor);
await af.guilds.missions(guildId, 3);
await af.durability.wear(1);
// Guerra, compañeros y mejoras
const siege = await af.sieges.start(territoryId, { material: "stone", attackerIds: [armyId] });
await af.sieges.engines(siege.id, "trebuchet", 2);
await af.sieges.advance(siege.id, 7);
await af.kingdom.setEdict(realmId, "taxation", 3);
const pet = await af.companions.add({ kind: "wolf", ownerId: actor.id });
await af.companions.command(pet.id, "track");
await af.upgrades.apply(item, actor, upgradeId);
await af.professions.loadAlchemy();
// Vasallaje, fiestas, reloj, taberna, lesiones y maldiciones
await af.kingdom.setLiege(vassalRealmId, liegeRealmId, 15);
await af.festivals.loadPack();
await af.clock.spend(1, "Registrar"); await af.clock.timer("Antorcha", 6);
await af.tavern.bones(actor, 10);
await af.injuries.add(actor, { name: "Costilla rota", effect: "…", days: 21 });
await af.curses.apply(item); await af.curses.reveal(item);
// v2.14: barcos, estancias, comidas, esquemas y lugar de trabajo
await af.ships.damage(shipId, 12); await af.ships.repair(shipId); const ship = await af.ships.active();
await af.rooms.loadPack(); await af.rooms.add(holdingId, roomId); const perks = await af.rooms.perks({ territoryId });
await af.meals.loadPack(); await af.meals.eat(actor, item);
const data = await af.schematics.item(recipe); await af.workplace.set("camp");
const { load, mod } = await af.depletion(territoryId);
// v2.15: familia, correo, semillas, compartir, momentos y tiempo
await af.families.generate(actor, { seed: 42, size: "large" }); await af.families.toNetwork(actor);
await af.mail.letter({ toActorId: actor.id, fromName: "La alcaldesa", subject: "Un encargo", body: "…", days: 2 });
const code = await af.seeds.encode({ seed: 1234, realms: 4 }); await af.seeds.generate(code, { replace: true });
const pkg = await af.share.build(["world", "crafts"], { name: "Mi campaña" }); await af.share.apply(pkg, { mode: "merge" });
await af.phases.set("town"); const ok = await af.phases.allowed("shops");
await af.time.drink(actor, { drink: "wine", serving: "jug" }); await af.herbs.loadPack();
const next = await af.forecast.run(7); await af.banner({ kind: "war", title: "Victoria", text: "…" }, "all");
af.mapImport.open({ kind: "region" }); const { clusters, grid } = await af.mapImport.analyze(imageData, 8, { cols: 40 });
const flee = await af.chase.chance({ fleeing: 4, pursuers: 10 }); await af.chase.roll({ fleeing: 4, pursuers: 10 });
const wind = await af.wind(shipId); // { roll, key, factor, lost, flood, sailing }
await af.events.fire(defId); await af.events.apply([{ type: "money", value: "2d6", target: "each" }], {}); af.events.open();
await af.living.pulse(); await af.living.setRealm(realmId, { control: "ai", personality: "mercantile" });
```

### Hooks públicos
Los hooks `pre…` se pueden cancelar devolviendo `false`, y su `ctx` se puede modificar.

| Hook | Contexto |
|---|---|
| `adventure-forge.preBuy` / `buy` | `{ shop, actor, user, lines, offered, gross, credit, total }` |
| `adventure-forge.preSell` / `sell` | `{ shop, actor, item, qty, unit, total }` |
| `adventure-forge.haggle` | `{ shop, actor, success, mod }` |
| `adventure-forge.calculatePrice` | `{ shop, entry, actor, selling, base, multipliers[] }`: añade `{ id, value }` |
| `adventure-forge.preOpenContainer` / `openContainer` | `{ container, actor, user }` |
| `adventure-forge.preTake` / `take` | `{ container, actor, entries, all }` |
| `adventure-forge.trapTriggered` | `{ container \| region, actor }` |
| `adventure-forge.questStatusChanged` | `{ quest, from, to }` |
| `adventure-forge.questCompleted` · `objectiveCompleted` | `{ quest, objective? }` |
| `adventure-forge.preCraft` / `craft` | `{ recipe, actor, success }` |
| `adventure-forge.preResources` / `resources` | `{ changes, reason }` |
| `adventure-forge.resourcesChanged` · `calendarChanged` | — |
| `adventure-forge.downtime` · `travel` · `tradeCompleted` · `lootGenerated` · `rumorRevealed` · `achievementAwarded` | — |
| `adventure-forge.battle` | `{ result, territoryId, conquer }` al aplicar una batalla |
| `adventure-forge.realmsTick` | `{ periods }` tras cada periodo de territorios |
| `adventure-forge.threatsTick` | `{ threats }` tras el crecimiento de las amenazas |
| `adventure-forge.partyTravel` | `{ log, totalDays, at }` al terminar un viaje del grupo |
| `adventure-forge.preGather` / `gather` | `{ node, actor, total, success }` y después `ok`, `qty`, `rare` |
| `adventure-forge.preHarvest` / `harvest` | `{ corpse, actor, plan, total, success }` y después `got` |
| `adventure-forge.preProjectStart` / `projectStart` · `projectWork` | `{ recipe, actor, material }` · `{ project, actor, delta }` |
| `adventure-forge.projectDone` | `{ project, actor, item, quality, material }` |
| `adventure-forge.professionLevel` | `{ actor, profession, level }` |
| `adventure-forge.guildMission` | `{ guild, mission, text }` |
| `adventure-forge.companionTrained` | `{ companion, owner, success, learned }` |
| `adventure-forge.itemUpgraded` | `{ actor, item, upgrade, cost }` |
| `adventure-forge.festival` | `{ event, effects }` al empezar una fiesta |
| `adventure-forge.injury` | `{ actor, injury }` |
| `adventure-forge.tavern` | `{ actor, delta, bet }` |
| `adventure-forge.ready` | la API |

Ejemplo: descuento para los enanos en una herrería.
```js
Hooks.on("adventure-forge.calculatePrice", ctx => {
  if (!ctx.selling && ctx.shopData.tags.includes("metal") && ctx.actor?.system?.details?.race === "Enano")
    ctx.multipliers.push({ id: "enanos", value: 0.9 });
});
```

---

## Preguntas frecuentes y problemas

**Los jugadores no pueden comprar ni abrir cofres.**
Tiene que haber un GM conectado: las acciones de los jugadores las ejecuta el GM. Comprueba también que el jugador tiene un personaje propio seleccionado en la barra de la ficha. En Foundry v14, el jugador necesita además el permiso *Consultar a otros usuarios* (lo tiene por defecto).

**¿Pueden los jugadores hacer trampas?**
En Foundry v14, el GM sabe quién envía cada petición y comprueba sus permisos. En v13 Foundry no permite saberlo con certeza, así que un jugador con conocimientos técnicos podría hacerse pasar por otro. Las tiradas de los jugadores se hacen en su navegador, como en el resto de Foundry.

**No veo una pestaña o un botón.**
Puede que esa función esté desactivada en *Configurar*. Tras activarla, recarga el mundo.

**Las tiradas no usan el diálogo de mi sistema.**
Revisa *Ajustes → Adaptador de sistema*. Si tu sistema no tiene adaptador propio, el genérico usa fórmulas; puedes elegir otra prueba en cada tienda o cofre, o [escribir un adaptador](#escribir-un-adaptador-propio).

**El calendario de Foundry no cambia aunque he activado el mío.**
Activa *«Usar el calendario propio en Foundry»* y recarga. Sin ese ajuste, el calendario solo se usa dentro del módulo.

**¿Cómo paso todo a otro mundo?**
*Panel → Datos → Exportar todo* en el mundo de origen e *Importar* en el de destino.

**He cambiado algo por error.**
Las compras y ventas se deshacen desde el *Historial* de la tienda, y los cambios de recursos desde *Últimos cambios* en *Panel → Recursos*.

---

## Notas, soporte y créditos

### Notas y límites
- **Tiradas:** se hacen en el cliente del jugador, para usar los diálogos nativos de cada sistema, y el GM confía en el resultado.
- **Actores de la Forja:** por defecto usan un tipo del sistema (`loot`, `npc`, `pnj`…), con permiso Limitado para los jugadores. El modo «subtipo propio» es experimental.
- **Privacidad:** Foundry envía todos los datos del mundo a todos los clientes. Las notas del GM y las misiones asignadas a otros no se muestran en la interfaz, pero no son secretas para quien inspeccione la consola.
- **Pruebas:** cada versión pasa pruebas automáticas (carga del módulo, plantillas, traducciones, cálculos de calendario, recursos, economía y comercio), pero conviene probar el módulo en un mundo de pruebas antes de usarlo en partida.

### Soporte y otros sistemas

Dentro de Foundry, en **Configurar ajustes → Adventure Forge · Forja de Aventuras → Soporte y otros sistemas** o con los botones de la sección **Soporte y comunidad** de la pestaña de ajustes, tienes:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/issues) o un correo a [elfonochasis@gmail.com](mailto:elfonochasis@gmail.com) con el diagnóstico ya rellenado (versiones, módulos activos y últimos errores de la consola). También puedes copiarlo para pegarlo donde quieras.
- **Más sistemas y módulos:** el catálogo del [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con lo que ya usas marcado, aviso cuando hay una versión nueva y el manifiesto de cada uno listo para copiar.
- **Apoyar el proyecto** en [Ko-fi](https://ko-fi.com/elfonochasis): todo esto se hace en ratos libres y es gratis.

Los cambios de cada versión están en el [CHANGELOG](CHANGELOG.md).

### Publicación
Cada commit en `main` publica una release con la acción `.github/workflows/release.yml`:
- **Versión:** sale de `module.json`. Si ya existe una release con ese número, se sube el último dígito.
- **Contenido:** la release incluye `module.json` y `module.zip`.
- **Sin publicar:** añade `[skip release]` al mensaje del commit.

### Capturas
Las capturas de `docs/screenshots` se generan sin Foundry: `npm install --no-save handlebars jsdom playwright` y `node tools/capturas/capturar.mjs` (o `node tools/capturas/capturar.mjs mapa-mundo` para una sola). El script carga el módulo con D&D 5e, importa la Biblioteca de la Forja y los ejemplos, y pinta cada ventana con sus plantillas y estilos reales; `tools/capturas/capturas.config.mjs` dice qué se captura. `panel-inicio`, `tema-claro`, `map-import` y las `tema-heroes-*` están hechas en Foundry y no las toca.

### Créditos
- **Referencias de diseño:** qué ideas de mecánica se han tomado de cada manual y dónde están en el módulo, en [docs/REFERENCES.md](docs/REFERENCES.md). Los textos y tablas del módulo son originales.
- **Iconos del módulo** (`assets/icons`, 399 iconos de unidades, edificios, amenazas, recursos, estandartes, lugares de interés, clima, cargos y plantillas): creados por Lorc, Delapouite y el resto de autores de [game-icons.net](https://game-icons.net), con licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Se han recoloreado y montado como fichas; el script `tools/build-icons.mjs` los regenera. Detalle en `assets/icons/LICENSE.md`.
- **Compendios** (`packs`): generados con `tools/build-packs.mjs`. **Mapas del mundo** (`scripts/data/maps`): generados con `tools/build-maps.py` a partir de las imágenes de los mapas, que no se incluyen. La Costa de la Espada es contenido de fans no oficial permitido por la Política de Contenido de Fans de Wizards of the Coast; La Marca del Este es de sus autores.
- **Tipografía** (`assets/fonts`): [Cinzel](https://fonts.google.com/specimen/Cinzel) de Natanael Gama, [EB Garamond](https://fonts.google.com/specimen/EB+Garamond) de Georg Duffner y Octavio Pardo (textos del tema Heroes) y [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) de Stefie Justprince (rótulos del mapa en pixel art), todas con licencia [SIL Open Font License 1.1](https://openfontlicense.org) (textos incluidos). Con el tema Foundry, la interfaz usa las fuentes de Foundry.
- **Marcos y texturas del tema Heroes** (`assets/ui/heroes`): hechos para este módulo con `tools/theme-art.py` (ruido y biseles generados en código), sin imágenes de terceros.
- **Piezas a tinta de las mazmorras** (`assets/dungeon`): el mobiliario es de [dungeondraft-dysonesque](https://github.com/neovatar/dungeondraft-dysonesque) de **Thomas Seliger**, con licencia [General Asset License 1.0](https://generalassetlicense.org/GAL/1.0/) (pide atribución), y los símbolos de cueva, ataúd, jaula y trampa son los [Old School Map Symbols](https://github.com/abacus-tabletop-games/old-school-map-symbols) de Mark Gosbell (CC0). Detalle en [`assets/dungeon/LICENSE.md`](assets/dungeon/LICENSE.md).

- **Arte pintado del mapa y las ciudades** (`assets/tiles`): no es obra del autor del módulo y **tiene licencia propia**. Las losetas de terreno, los suelos, el paisaje y algunos edificios son de [The Battle for Wesnoth](https://www.wesnoth.org) (GPL-2.0-or-later); el resto de los edificios, de [Unknown Horizons](https://unknown-horizons.org) (CC BY-SA 3.0). El detalle, los cambios hechos y cómo regenerarlo están en [`assets/tiles/LICENSE.md`](assets/tiles/LICENSE.md). Si redistribuyes esas imágenes, hazlo bajo su misma licencia.
- **Sprites y texturas del mapa en pixel art:** dibujados para este módulo (`scripts/apps/pixel-art.js`), sin imágenes de terceros.
- **Capturas:** generadas con las plantillas y estilos reales del módulo. Algunos iconos de objetos y personajes de las capturas también son de game-icons.net.
- **Iconos de la interfaz:** [Font Awesome](https://fontawesome.com), incluido en Foundry VTT.

## Traducir

Todo el texto del módulo está en `lang/es.json`. Para traducirlo, copia ese archivo como `lang/xx.json` (con el código del idioma), traduce los textos sin tocar las claves ni lo que va entre llaves, como `{nombre}`, y añádelo a `languages` en `module.json`. Los pasos y detalles están en la [wiki](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/wiki/Traducir). Las traducciones son bienvenidas como *pull request*.

