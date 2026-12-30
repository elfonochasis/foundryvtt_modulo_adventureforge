# West Marches: varios grupos, un solo mundo


Una campaña West Marches (Ben Robbins, 2007) es una mesa abierta: no hay grupo fijo ni trama, cada sesión es una expedición que sale de una base segura y debe volver antes de terminar, y lo que descubre un grupo lo aprovechan los demás. Lo más lejos de la base es lo más peligroso.

![West Marches](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/west-marches.webp)

- **Mundo compartido entre mundos de Foundry.** Foundry sólo sirve un mundo a la vez por licencia, pero todos los mundos de un mismo servidor (o de una misma cuenta de The Forge) ven la misma carpeta de datos. En *Panel → West Marches* escribe el mismo **nombre de campaña** en cada mundo: el estado se guarda en `Data/adventure-forge-shared/<campaña>.json`.
- **Qué se comparte:** por defecto, todo el mundo de juego: mapa, reinos y territorios, facciones, relaciones, relojes, rumores, misiones, influencia, economía y mercados, calendario y fecha, el tiempo que hace, ejércitos y asedios, edificios, oficios, y el mundo vivo en marcha (guerras, batallas, sucesos y su crónica). Puedes quitar partes. Sólo se quedan en cada mundo la posición del grupo, el reloj de exploración y el estado interno del propio módulo.
- **Se guarda solo:** unos segundos después de cualquier cambio (una facción, una misión, un día que pasa), el mundo compartido se actualiza. Si otro mundo guardó antes, no se pisa: el panel avisa y queda pendiente hasta que traigas sus cambios. Traer con cambios sin guardar pide confirmación.
- **Misiones entre mundos:** cada misión recibe un identificador común; al traer, se actualiza la que ya existe en vez de duplicarla, y las que sólo hay en un mundo se respetan. Los encargados se reconocen por el nombre del personaje.
- **Personajes de los jugadores:** la ficha viaja entera, con sus objetos y efectos, y con todo lo que el módulo guarda en ella (heridas, borracheras, usos de oficio, desgaste del equipo, maldiciones, comidas). La primera vez se reconoce por el nombre; después, por un identificador común. Los permisos de cada mundo no se tocan. Si un personaje no existe aún en un mundo, se crea en la carpeta *West Marches* para que le asignes jugador.
- **Tiendas, cofres y tablones** viajan igual, con su inventario: la herrería de la base es la misma en todos los mundos.
- **Los jugadores proponen las salidas,** como en el original: en *Mi aventura* cualquiera propone una expedición (objetivo y cuándo) y los demás se apuntan o se borran. Las propuestas se ven en todos los mundos de la campaña. El director sale con una propuesta de un clic y la retira de la lista.

  ![Propuestas de expedición en Mi aventura](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/west-marches-player.webp)

- **Revisiones:** cada guardado sube la revisión. Si otro mundo guardó después, el botón de guardar se bloquea hasta que traigas sus cambios, para no pisarlos. Al abrir un mundo, el módulo avisa (o trae solo) si hay una versión más nueva.
- **La fecha:** al traer, el reloj se adelanta hasta la fecha del otro mundo sin repetir la simulación de esos días. Nunca retrocede.
- **Expediciones:** elige los personajes y el objetivo y pulsa **Salir de expedición**; el grupo empieza en la base. Al acabar, marca quién volvió, quién se quedó fuera y quién murió, y escribe el informe: va al chat, al registro y al mundo compartido.
- **Personajes:** un registro común dice dónde está cada uno. Un personaje que está de expedición en otro mundo no puede salir en este.
- **Peligro por distancia:** con una base elegida, cada pocos hexágonos (3 por defecto) la probabilidad de encuentro sube un 10 %. El diario de viaje avisa al entrar en una franja nueva.
- **Servidores distintos:** no comparten disco, así que no hay sincronización automática. Usa *Panel → Datos → Compartir* para pasar un paquete a mano.

---


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
