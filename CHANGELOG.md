# Changelog

## 2.5.0
### Interfaz
- **Tiendas:**
  - En ventanas anchas el carrito pasa a una columna lateral y se ven muchos más artículos.
  - El stock se muestra como una píldora con icono, y las columnas de stock y precio están alineadas.
  - En listas estrechas los botones de cada fila quedan solo con icono.
- **Vista del GM:** las etiquetas de columna (precio, existencias, rareza, encargo) aparecen solo en la primera fila, y ya no se muestra la barra de comprador vacía.
- **Rareza:** paleta más sobria y legible en tema claro y oscuro.
- **Contenedores:** botones de acción a lo ancho y aviso de «cerrado» más compacto.
- **Diario:** fecha en una sola línea; las pestañas pasan a solo icono únicamente en ventanas estrechas.
- **Panel del GM:**
  - Menú lateral más compacto.
  - Los relojes muestran un resumen (facción, ritmo, enlaces) y guardan sus ajustes en un desplegable «Configurar».
  - Las barras de progreso de las obras vuelven a verse.
  - Las barras de recursos usan el color de cada recurso.
- **Buscador rápido:** resalta la parte que coincide con lo escrito.
- **Gestor de calendarios:** etiquetas de formato en fichas y columna «Días» con su nombre.
- **Red de personajes:** los lazos se leen mejor en el panel lateral.
- **Barra flotante:** siempre en una sola línea y con lunas más visibles.
- **General:** los desplegables recuerdan si estaban abiertos entre refrescos, y las casillas dentro de filas de formulario ya no se apilan sobre su texto.

### Documentación
- README reescrito con inicio rápido, 10 guías paso a paso, funcionalidades en detalle, referencia, preguntas frecuentes y 18 capturas.
- Capturas en la ficha del paquete de Foundry (`media` en `module.json`).

## 2.4.0
### Correcciones
- **Comercio entre jugadores**:
  - El GM ya no ejecuta un intercambio con datos enviados por un solo jugador. Ahora los dos tienen que aceptar exactamente la misma oferta; antes, una sesión manipulada podía llevarse objetos del otro personaje.
  - El intercambio no se ejecutaba si el invitado era el último en confirmar.
  - Cada jugador sincroniza solo su lado, así que dos cambios simultáneos ya no se pisan.
- **Tiendas**:
  - Una línea de carrito repetida podía saltarse el control de existencias, y un objeto ofrecido dos veces en trueque contaba doble.
  - El carrito se ajusta solo cuando cambian las existencias o desaparece un artículo.
  - Los encargos para un personaje que ya no existe se conservan y se avisa al GM, en lugar de perderse.
- **Copia de seguridad**: ahora incluye relojes, redes, planos, edificios, calendarios, recursos, mercados y encargos (antes se perdían al exportar).
- **Reparto de botín**: ya no falla si un artículo desaparece durante el reparto.
- **Calendario**: la vista mensual conserva el scroll al refrescarse.

### Novedades
- Buscador rápido (`Mayús+K` o `/af`), atajo `Mayús+C` para el calendario y comandos de chat `/af`.
- Pestaña Inicio en el panel, menú agrupado y plegable, última pestaña recordada, y duplicar elementos de las colecciones.
- Recursos: paquetes predefinidos, deshacer desde el historial y recursos fijados en la barra flotante.
- Tiendas con moneda en un recurso personalizado y aviso de saldo insuficiente en el carrito.
- Re-render agrupado que no quita el foco mientras se escribe.

## 2.3.0
- Recursos personalizados por personaje, grupo, facción o mundo, usados en recetas, actividades, construcción y recompensas.

## 2.2.0
- Calendarios personalizados con vista mensual, eventos, lunas, estaciones e indicador flotante.

## 2.1.0
- Simulación económica, relojes de facción, redes y árboles genealógicos, y construcción de edificios.

## 2.0.0
- Arquitectura modular, adaptadores de sistema (dnd5e, pf2e, La Marca del Este, Vieja Escuela, Hitos) y publicación automática.
