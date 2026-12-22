# Changelog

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
