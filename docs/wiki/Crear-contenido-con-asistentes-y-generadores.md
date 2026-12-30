# Crear contenido con asistentes y generadores


![Panel → Crear: asistentes y generadores](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/panel-crear.webp)

*Panel → Crear* reúne seis **asistentes** y doce **generadores**. También se abren desde el buscador rápido (`Mayús+K`).

- **Asistentes:** *Nuevo mundo*, *Nuevo reino*, *Nuevo asentamiento*, *Nuevo PNJ*, *Nueva misión* y *Nueva tienda*. Cada campo tiene un dado que lo rellena al azar y cada paso un botón **Tirar todo**; la vista previa de la derecha cambia con cada valor. **Crear** está disponible desde el primer paso.
- **Generadores:** PNJ, asentamiento, gancho de aventura, lugar de aventura, lugar de interés, encuentro (por terreno), rumor, facción, posada, nombre de reino, clima (por estación) y suceso de reino. Cada resultado se puede **enviar al chat** (sólo al GM) o convertir en actor, diario, misión, rumor o facción.
- **Listas propias:** en *Listas de los generadores* sustituyes cualquier lista. Una entrada por línea; `3|texto` pesa el triple, `{clave}` inserta otra lista (`{place}`, `{name}`, `{npc.role}`…) y `{d:2d6}` tira dados. En español, `herrer{o|a}` sale en masculino o femenino según el personaje. En un mismo resultado no se repite una entrada mientras queden otras. Los sucesos de reino aceptan efectos: `texto => stab:+2, treasury:-10, unrest:+1, pop:+5, threat:bandits`.

![Asistente Nuevo mundo con vista previa](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/asistente-mundo.webp)

![Asistente Nuevo reino: estandarte y vista previa](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/asistente-reino.webp)

El asistente **Nuevo mundo** genera un mapa de hexágonos con ruido de elevación y humedad: elige forma (continente, tierra abierta o costa), tamaño, porcentaje de agua, montañas, bosques y ruinas, número de reinos y la tierra que se reparten, amenazas y densidad de lugares de interés. La **semilla** repite el mismo mapa. Puede sustituir el mapa actual o añadirse a su derecha, y empezar con niebla de guerra.


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
