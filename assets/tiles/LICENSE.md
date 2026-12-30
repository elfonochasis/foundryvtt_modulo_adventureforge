# Arte pintado del mapa y las ciudades

Las imágenes de esta carpeta no son obra del autor del módulo. Son composiciones hechas con arte libre de dos juegos,
y **conservan la licencia de su origen**, distinta de la del resto del módulo.

| Ficheros | Origen | Autores | Licencia |
|---|---|---|---|
| `*-0.webp` … `*-2.webp` (losetas de terreno), `castle.webp`, `pano-back.webp`, `pano-wall.webp`, `pano-front.webp`, `ground/*` y, en `bld/`: `temple`, `lighthouse`, `mausoleum`, `well`, `mine`, `tent`, `obelisk`, `portal`, `stall`, `ruin`, `keep` | [The Battle for Wesnoth](https://github.com/wesnoth/wesnoth) (`data/core/images`, commit 7eb4409) | The Battle for Wesnoth Project y sus artistas | [GPL-2.0-or-later](COPYING-GPL-2.0.txt) |
| El resto de `bld/*` y `hall-*.webp` | [Unknown Horizons](https://github.com/unknown-horizons/unknown-horizons) (`content/gfx/buildings`, commit 199332c) | The Unknown Horizons Team | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |

## Cambios respecto al original

- Wesnoth dibuja para hexágonos de lado plano. Los suelos se han girado 90° y ajustado a hexágonos de punta, con el borde difuminado; encima se han pegado, sin girar, árboles, montañas y casas, con una sombra corta.
- Los edificios se han recortado a su contenido y encajado en un lienzo cuadrado. De Unknown Horizons se usa la vista a 45° en reposo.
- La vista panorámica proyecta en perspectiva texturas de suelo de Wesnoth (hierba, tierra, empedrado) y coloca encima sus árboles; la cordillera del fondo está dibujada por el guion, con una textura de roca de Wesnoth.
- Todo está convertido a WebP.

Los guiones que lo hacen están en `tools/tiles-wesnoth.py`, `tools/tiles-city.py` y `tools/tiles-pano.py`: con ellos y los dos repositorios de origen se regenera cada imagen.

## Si redistribuyes o modificas estas imágenes

Hazlo bajo la misma licencia que tienen (GPL-2.0-or-later las de Wesnoth, CC BY-SA 3.0 las de Unknown Horizons), mantén esta atribución e indica tus cambios.
El módulo funciona sin esta carpeta: en *Ajustes del módulo → Estilo del mapa* se puede elegir «Pixel art» o «Vectorial», que no la usan.
