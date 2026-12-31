# Referencia: funciones activables

Cada parte del módulo se enciende o se apaga por separado en **Ajustes → Funciones**. Si una depende de otra, se activa con ella. Esta lista sale del código.

| Función | Para qué sirve | Necesita |
|---|---|---|
| **Misiones** <br>`quests` | Diario de misiones con objetivos, recompensas, ramas y plazos. | — |
| **Rastreador de misiones** <br>`tracker` | Panel flotante con las misiones que sigues. | Misiones |
| **Marcadores sobre tokens** <br>`markers` | «!» y «?» sobre quien encarga misiones. | Misiones |
| **Tablones de anuncios** <br>`board` | Actores en la escena donde los jugadores aceptan misiones. | Misiones |
| **Tiendas** <br>`shops` | Compra, venta, carrito, trueque, servicios, encargos y regateo. | — |
| **Economía dinámica** <br>`economy` | Eventos que suben o bajan precios por tipo, nombre o etiqueta. | Tiendas |
| **Contenedores** <br>`containers` | Cofres con cerraduras, trampas, mímicos y objetos ocultos. | — |
| **Botín** <br>`loot` | Cadáveres saqueables, reparto y necesidad/codicia. | Contenedores |
| **Comportamientos de región** <br>`regions` | Trampas y disparadores al entrar en una región de la escena. | — |
| **Tablas y botín aleatorio** <br>`tables` | Constructor de tablas, generador y presupuesto de botín. | — |
| **Facciones** <br>`factions` | Reputación por personaje y descuentos en tiendas. | — |
| **Relaciones con PNJ** <br>`relations` | Actitud de cada PNJ hacia cada personaje. | — |
| **Monederos** <br>`wallets` | Gestión del dinero de los personajes desde el panel. | — |
| **Banco** <br>`bank` | Cuentas, depósitos, préstamos e intereses. | — |
| **Comercio entre jugadores** <br>`trade` | Ventana de intercambio con doble confirmación. | — |
| **Fabricación** <br>`crafting` | Recetas con ingredientes, herramientas y tirada. Opciones: Calidad, Materiales especiales, Contratiempos, Categorías de material, Esquemas, Lugar de trabajo, Alquimia por esencias. | — |
| **Rumores** <br>`rumors` | Rumores que se compran o se averiguan. Opciones: Rumores viejos. | — |
| **Viajes** <br>`travel` | Días de marcha, raciones y encuentros por terreno. | — |
| **Entre aventuras** <br>`downtime` | Actividades de descanso con tirada y resultado. | — |
| **Logros** <br>`achievements` | Logros del grupo con aviso y sonido. | — |
| **HUD de token** <br>`tokenUI` | Botones rápidos en el HUD de tokens para el GM. | — |
| **Simulación económica** <br>`market` | Inflación, regiones con oferta y demanda, y rutas comerciales que mueven los precios. | — |
| **Relojes de facción** <br>`clocks` | Relojes interconectados que avanzan solos entre sesiones. | — |
| **Redes y árboles genealógicos** <br>`networks` | Árboles familiares y redes de influencia vinculadas a actores. | — |
| **Construcción y dominios** <br>`buildings` | Edificios con obras, costes, mantenimiento y beneficios periódicos. Opciones: Personal, Estancias, Fincas, Minas, Precio del terreno. | — |
| **Calendarios personalizados** <br>`calendar` | Calendarios propios con meses, semanas, bisiestos, estaciones, lunas y eventos, con vista mensual e indicador de fecha. Opciones: Fiestas. | — |
| **Recursos personalizados** <br>`resources` | Define recursos propios (madera, suministros, influencia, maná…) por personaje, grupo, facción o mundo, y úsalos en recetas, construcción, recompensas y generación automática. | — |
| **Territorios y reinos** <br>`realms` | Mapa hexagonal al estilo 4X: terrenos dibujados, reinos, influencia, ciudades con edificios y amenazas. Opciones: Corte, Malestar y revueltas, Edictos, Sucesos de reino, Catástrofes, Vasallaje y títulos, Reloj de exploración, Escenas de viaje, Influencia local, Perderse en el viaje, Transportes (monturas y carros), Terreno según la estación. | — |
| **Ejércitos y batallas** <br>`armies` | Tipos de unidad, ejércitos con reclutamiento, marcha y mantenimiento, y simulador de batallas. Opciones: Estratagemas, Sucesos de batalla, Experiencia de las tropas, Héroes al mando, Lesiones. | — |
| **Oficios y recolección** <br>`professions` | Oficios con niveles por personaje y recolección por terreno. Opciones: Usos por día, Herramientas, Hallazgos raros, Clima y forrajeador, Sobreexplotación, Comidas, Caducidad. | — |
| **Despiece de criaturas** <br>`harvest` | Obtener componentes de criaturas derrotadas según su tipo. Opciones: Tasación, Descomposición, Veneno, Valor por nivel. | — |
| **Gremios** <br>`guilds` | Sedes con miembros, nivel y encargos. | — |
| **Desgaste del equipo** <br>`durability` | Durabilidad, daño y reparación del equipo. Opciones: Estado en el nombre, Desgaste por clima, Desgaste al reparar. | — |
| **Compañeros animales** <br>`companions` | Animales con órdenes, dones, vínculo y adiestramiento. Opciones: Interponerse, Coste de adiestrar. | — |
| **Mejoras de equipo** <br>`upgrades` | Mejoras por rangos con coste creciente. | — |
| **Asedios** <br>`sieges` | Asedios con máquinas, tácticas y asalto. Opciones: Hambre, Subterfugio, Zapa. | Ejércitos y batallas |
| **Taberna** <br>`tavern` | Juegos de apuestas, desafíos y actuaciones. Opciones: Apuestas con dados, Desafíos, Actuaciones, Beber. | — |
| **Maldiciones** <br>`curses` | Objetos malditos que el GM revela o quita. Opciones: Botín maldito. | — |
| **Barcos** <br>`ships` | Barcos con casco, tripulación y mejoras que aceleran los viajes por agua. Opciones: Sueldos de tripulación, Mejoras de barco, Viento. | Viajes |
| **Familias** <br>`families` | Parientes de cada personaje que envejecen, viven sucesos y escriben. Opciones: Envejecer, Sucesos, Cartas. | — |
| **Correo** <br>`mail` | Cartas y paquetes que tardan según la distancia y el mensajero. Opciones: Franqueo, Pérdidas, Paquetes. | — |
| **Momentos de la partida** <br>`phases` | El GM elige el momento y eso abre o cierra los paneles de los jugadores. | — |
| **Mundo vivo** <br>`living` | El mundo se mueve solo entre sesiones: reinos con IA, batallas, sucesos, mercado, recompensas, rumores y crónica. Opciones: Reinos con IA, Batallas automáticas, Sucesos del mundo, Mercado que reacciona, Recompensas, Rumores del turno, Crónica, Tiempo diario, Acontecimientos del mundo, Acontecimientos del grupo, Acontecimientos personales. | — |
| **West Marches** <br>`marches` | Mesa abierta con varios grupos: un mundo compartido entre mundos de Foundry, expediciones, registro de personajes y peligro según la distancia a la base. | — |
| **Libro del grupo** <br>`ledger` | Contratados con sueldo y lealtad, rencillas y caídos. | — |

45 funciones.

---
[Inicio de la wiki](Home.md) · Página generada a partir del código con `tools/build-wiki.py`.
