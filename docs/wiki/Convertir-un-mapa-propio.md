# Convertir un mapa propio


![Convertir un mapa](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/map-import.webp)

1. *Panel → Reinos → Convertir un mapa propio* (o `game.modules.get("adventure-forge").api.mapImport.open()`).
2. Arrastra una imagen, súbela desde tu equipo o elígela en el servidor.
3. Di **qué es**: mundo o continente, región, reino o comarca, o plano de ciudad. Cada tipo propone un ancho de cuadrícula y una escala (kilómetros por hexágono y hexágonos por día) que puedes cambiar.
4. El módulo agrupa los colores de la imagen y adivina el terreno de cada uno (mar, llanura, bosque, montaña, playa, glaciar…). Revisa la lista: cambia el terreno de un color o márcalo como *Ignorar* (leyendas, rosas de los vientos, marcos). Recorta los bordes si el mapa tiene marco.
5. La vista previa muestra los hexágonos resultantes. Elige si quieres el agua sólo en la costa, todo el mar o nada, y cuántos reinos repartir automáticamente.
6. **Convertir en territorios**: se crean los territorios (y los reinos con su capital) a la derecha de lo que ya tengas. Convertir otra vez la misma imagen con el mismo nombre la sustituye.

Para un **plano de ciudad**, abre la ciudad en el mapa y pulsa *Distribución → Importar plano*. Cada color se convierte en calle, plaza, agua, muralla, jardín, casilla bloqueada o casilla edificable (hasta 24 × 24 casillas).

Funciona mejor con mapas de colores planos. Con mapas pintados o con relieve, sube el número de colores y revisa la asignación.


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
