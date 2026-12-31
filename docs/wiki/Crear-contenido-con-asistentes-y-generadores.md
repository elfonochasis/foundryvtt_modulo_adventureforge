# Crear contenido con asistentes y generadores


![Panel → Crear: asistentes y generadores](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/panel-crear.webp)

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

![Encuentro de viaje](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/gen-encuentro.webp)

- **Listas propias:** en *Listas de los generadores* sustituyes cualquier lista. Una entrada por línea; `3|texto` pesa el triple, `{clave}` inserta otra lista (`{place}`, `{name}`, `{npc.role}`…) y `{d:2d6}` tira dados. En español, `herrer{o|a}` sale en masculino o femenino según el personaje. En un mismo resultado no se repite una entrada mientras queden otras. Los sucesos de reino aceptan efectos: `texto => stab:+2, treasury:-10, unrest:+1, pop:+5, threat:bandits`.

![Asistente Nuevo mundo con vista previa](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/asistente-mundo.webp)

![Asistente Nuevo reino: estandarte y vista previa](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/asistente-reino.webp)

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

![Mundo con ríos, caminos y pueblos](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/mundo-rios.webp)


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
