# Referencias de diseño

Adventure Forge toma **ideas de mecánica** de manuales de distintos sistemas y las reescribe para que funcionen con cualquiera. No se copia ningún texto ni ninguna tabla: los nombres, listas, números y descripciones del módulo son propios. Todo lo que sale de aquí se puede configurar y apagar desde **Configurar ajustes → Funciones y características**.

Esta tabla recoge la revisión de la versión 2.14. Las ideas de versiones anteriores están en el [CHANGELOG](../CHANGELOG.md).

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

## Cómo se interconecta

- **Recolectar → fabricar:** lo recolectado y despiezado lleva su categoría, que usan las recetas por categoría y el paquete de herrería y cocina.
- **Edificios → Taller:** una estancia de herrería, laboratorio o cocinas da el *taller de maestro* para ese oficio.
- **Edificios → mundo:** establos (viajes), enfermería (lesiones), cuarteles (reclutas), biblioteca (esquemas), escenario (propinas en la taberna) y muelles (barcos).
- **Barcos → exploración:** el barco a bordo cambia los días por hexágono de agua; los sueldos se cobran en la simulación de días.
- **Generadores → misiones:** el encargo de caza crea una misión con un objetivo de objeto que avanza solo al recibir la pieza.
