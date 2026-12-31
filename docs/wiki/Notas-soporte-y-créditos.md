# Notas, soporte y créditos


## Notas y límites
- **Tiradas:** se hacen en el cliente del jugador, para usar los diálogos nativos de cada sistema, y el GM confía en el resultado.
- **Actores de la Forja:** por defecto usan un tipo del sistema (`loot`, `npc`, `pnj`…), con permiso Limitado para los jugadores. El modo «subtipo propio» es experimental.
- **Privacidad:** Foundry envía todos los datos del mundo a todos los clientes. Las notas del GM y las misiones asignadas a otros no se muestran en la interfaz, pero no son secretas para quien inspeccione la consola.
- **Pruebas:** cada versión pasa pruebas automáticas (carga del módulo, plantillas, traducciones, cálculos de calendario, recursos, economía y comercio), pero conviene probar el módulo en un mundo de pruebas antes de usarlo en partida.

## Soporte y otros sistemas

Dentro de Foundry, en **Configurar ajustes → Adventure Forge · Forja de Aventuras → Soporte y otros sistemas** o con los botones de la sección **Soporte y comunidad** de la pestaña de ajustes, tienes:

- **Informar de un error:** abre una [incidencia en GitHub](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/issues) o un correo a [elfonochasis@gmail.com](mailto:elfonochasis@gmail.com) con el diagnóstico ya rellenado (versiones, módulos activos y últimos errores de la consola). También puedes copiarlo para pegarlo donde quieras.
- **Más sistemas y módulos:** el catálogo del [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt), con lo que ya usas marcado, aviso cuando hay una versión nueva y el manifiesto de cada uno listo para copiar.
- **Apoyar el proyecto** en [Ko-fi](https://ko-fi.com/elfonochasis): todo esto se hace en ratos libres y es gratis.

Los cambios de cada versión están en el [CHANGELOG](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/blob/main/CHANGELOG.md).

## Publicación
Cada commit en `main` publica una release con la acción `.github/workflows/release.yml`:
- **Versión:** sale de `module.json`. Si ya existe una release con ese número, se sube el último dígito.
- **Contenido:** la release incluye `module.json` y `module.zip`.
- **Sin publicar:** añade `[skip release]` al mensaje del commit.

## Capturas
Las capturas de `docs/screenshots` se generan sin Foundry: `npm install --no-save handlebars jsdom playwright` y `node tools/capturas/capturar.mjs` (o `node tools/capturas/capturar.mjs mapa-mundo` para una sola). El script carga el módulo con D&D 5e, importa la Biblioteca de la Forja y los ejemplos, y pinta cada ventana con sus plantillas y estilos reales; `tools/capturas/capturas.config.mjs` dice qué se captura. `panel-inicio`, `tema-claro`, `map-import` y las `tema-heroes-*` están hechas en Foundry y no las toca.

## Créditos
- **Referencias de diseño:** qué ideas de mecánica se han tomado de cada manual y dónde están en el módulo, en [docs/REFERENCES.md](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/blob/main/docs/REFERENCES.md). Los textos y tablas del módulo son originales.
- **Iconos del módulo** (`assets/icons`, 399 iconos de unidades, edificios, amenazas, recursos, estandartes, lugares de interés, clima, cargos y plantillas): creados por Lorc, Delapouite y el resto de autores de [game-icons.net](https://game-icons.net), con licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Se han recoloreado y montado como fichas; el script `tools/build-icons.mjs` los regenera. Detalle en `assets/icons/LICENSE.md`.
- **Compendios** (`packs`): generados con `tools/build-packs.mjs`. **Mapas del mundo** (`scripts/data/maps`): generados con `tools/build-maps.py` a partir de las imágenes de los mapas, que no se incluyen. La Costa de la Espada es contenido de fans no oficial permitido por la Política de Contenido de Fans de Wizards of the Coast; La Marca del Este es de sus autores.
- **Tipografía** (`assets/fonts`): [Cinzel](https://fonts.google.com/specimen/Cinzel) de Natanael Gama, [EB Garamond](https://fonts.google.com/specimen/EB+Garamond) de Georg Duffner y Octavio Pardo (textos del tema Heroes) y [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) de Stefie Justprince (rótulos del mapa en pixel art), todas con licencia [SIL Open Font License 1.1](https://openfontlicense.org) (textos incluidos). Con el tema Foundry, la interfaz usa las fuentes de Foundry.
- **Marcos y texturas del tema Heroes** (`assets/ui/heroes`): hechos para este módulo con `tools/theme-art.py` (ruido y biseles generados en código), sin imágenes de terceros.
- **Piezas a tinta de las mazmorras** (`assets/dungeon`): el mobiliario es de [dungeondraft-dysonesque](https://github.com/neovatar/dungeondraft-dysonesque) de **Thomas Seliger**, con licencia [General Asset License 1.0](https://generalassetlicense.org/GAL/1.0/) (pide atribución), y los símbolos de cueva, ataúd, jaula y trampa son los [Old School Map Symbols](https://github.com/abacus-tabletop-games/old-school-map-symbols) de Mark Gosbell (CC0). Detalle en [`assets/dungeon/LICENSE.md`](assets/dungeon/LICENSE.md).

- **Arte pintado del mapa y las ciudades** (`assets/tiles`): no es obra del autor del módulo y **tiene licencia propia**. Las losetas de terreno, los suelos, el paisaje y algunos edificios son de [The Battle for Wesnoth](https://www.wesnoth.org) (GPL-2.0-or-later); el resto de los edificios, de [Unknown Horizons](https://unknown-horizons.org) (CC BY-SA 3.0). El detalle, los cambios hechos y cómo regenerarlo están en [`assets/tiles/LICENSE.md`](assets/tiles/LICENSE.md). Si redistribuyes esas imágenes, hazlo bajo su misma licencia.
- **Sprites y texturas del mapa en pixel art:** dibujados para este módulo (`scripts/apps/pixel-art.js`), sin imágenes de terceros.
- **Capturas:** generadas con las plantillas y estilos reales del módulo. Algunos iconos de objetos y personajes de las capturas también son de game-icons.net.
- **Iconos de la interfaz:** [Font Awesome](https://fontawesome.com), incluido en Foundry VTT.


---
[Inicio de la wiki](Home.md)
