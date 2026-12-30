# Arte pintado del mapa y las ciudades

Las imágenes de esta carpeta no son obra del autor del módulo. Son composiciones hechas con arte libre de dos juegos,
y **conservan la licencia de su origen**, distinta de la del resto del módulo.

| Ficheros | Origen | Autores | Licencia |
|---|---|---|---|
| `*-0.webp` … `*-2.webp` (losetas de terreno), `castle.webp`, `ground/*`, en `iso/`: `ground`, `front` (árboles y suelo) y, en `bld/`: `temple`, `lighthouse`, `mausoleum`, `well`, `mine`, `tent`, `obelisk`, `portal`, `stall`, `ruin`, `keep` | [The Battle for Wesnoth](https://github.com/wesnoth/wesnoth) (`data/core/images`, commit 7eb4409) | The Battle for Wesnoth Project y sus artistas | [GPL-2.0-or-later](COPYING-GPL-2.0.txt) |
| El resto de `bld/*` e `iso/*`: edificios, `hall-*`, la muralla y sus torres (`iso/wall-back`, `iso/wall-front`) y el fortín (`iso/keep`), montados con las piezas de muralla; los campos de cultivo de `iso/ground` y `iso/front` | [Unknown Horizons](https://github.com/unknown-horizons/unknown-horizons) (`content/gfx/buildings`, commit 199332c) | The Unknown Horizons Team | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

## Cambios respecto al original

- Wesnoth dibuja para hexágonos de lado plano. Los suelos se han girado 90° y ajustado a hexágonos de punta, con el borde difuminado; encima se han pegado, sin girar, árboles, montañas y casas, con una sombra corta.
- Los edificios se han recortado a su contenido y encajado en un lienzo cuadrado. De Unknown Horizons se usa la vista a 45° en reposo.
- La vista de ciudad isométrica proyecta texturas de suelo de Wesnoth (hierba, empedrado) a isometría 2:1 y coloca encima árboles de Wesnoth y campos de Unknown Horizons. La muralla, sus torres y el fortín se montan con las piezas de muralla de Unknown Horizons; a los bloques apilados se les quita la hierba del pie. En `iso/` los edificios de Unknown Horizons van a su tamaño original, recortados a su contenido; los de Wesnoth, escalados.
- Todo está convertido a WebP.

Los guiones que lo hacen están en `tools/tiles-wesnoth.py`, `tools/tiles-city.py` y `tools/tiles-iso.py`: con ellos y los dos repositorios de origen se regenera cada imagen.

## Si redistribuyes o modificas estas imágenes

Hazlo bajo la misma licencia que tienen (GPL-2.0-or-later las de Wesnoth, CC BY-SA 3.0 las de Unknown Horizons), mantén esta atribución e indica tus cambios.
El módulo funciona sin esta carpeta: en *Ajustes del módulo → Estilo del mapa* se puede elegir «Pixel art» o «Vectorial», que no la usan.
