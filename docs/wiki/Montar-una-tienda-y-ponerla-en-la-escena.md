# Montar una tienda y ponerla en la escena


![Tienda vista por un jugador, con carrito y trueque](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tienda-jugador.webp)

1. **Crea la tienda.** En *Panel → Tiendas* pulsa **Nueva** o elige una plantilla (herrería, botica, taberna con servicios, mercado negro, templo) y pulsa **Desde plantilla**.
2. **Llena el inventario.** Arrastra objetos a la ficha desde el directorio, desde compendios o desde una **carpeta** o **tabla** entera.
3. **Ajusta cada artículo** en la pestaña *Inventario*: precio, existencias (`-1` = infinitas), rareza y días de **encargo** si no está en stock. Con las casillas puedes cambiar precios en lote (por ejemplo, −10 %), ocultar o borrar.
4. **Configura la tienda** en la pestaña *Ajustes*:
   - **General:** tendero, multiplicador de precios, a qué porcentaje compra a los jugadores, fondos de la tienda y moneda. La moneda puede ser el dinero del sistema o un [recurso personalizado](Definir-recursos-y-usarlos.md), como «Puntos de gremio».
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

![Tienda vista por el GM: inventario editable](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tienda-gm.webp)


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
