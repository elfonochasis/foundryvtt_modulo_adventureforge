# Adventure Forge · Forja de Aventuras — v2.4

Módulo para **Foundry VTT v13 y v14**, agnóstico al sistema y modular. Incluye misiones, tiendas, contenedores, botín, tablas, facciones, relaciones, rumores, banco, fabricación, viajes, comercio entre jugadores y logros. Trae adaptadores para **D&D 5e, Pathfinder 2e, La Marca del Este, Vieja Escuela e Hitos**, y funciona con cualquier otro sistema mediante el adaptador genérico.

## Instalación

1. Descomprime `adventure-forge.zip` en `Data/modules/` (debe quedar `Data/modules/adventure-forge/module.json`).
2. Activa el módulo. Si vienes de la 1.x, la migración se hace sola al entrar como GM: las misiones pasan a páginas de diario y las tiendas y cofres reciben los campos nuevos.
3. Abre **Configurar ajustes → Adventure Forge → Configurar** y elige qué partes quieres usar.

## Cómo se abre

| Dónde | Qué |
|---|---|
| Controles de token (izquierda) | 📖 Diario · 🔨 Panel (GM) · 🔎 Buscador rápido · 📅 Calendario · 🔍 Buscar ocultos · 🤝 Comerciar |
| Directorio de diarios | Botones *Diario de aventuras* y *Forja de Aventuras* |
| Atajos | `Mayús+K` buscador rápido · `Mayús+J` diario · `Mayús+H` panel (GM) · `Mayús+C` calendario · `Mayús+B` buscar |
| Chat | `/af` buscador · `/af fecha` · `/af recurso Madera +5 grupo` · `/af ayuda` |
| HUD del token (GM) | Abrir/cerrar, cerrar con llave, llenar con botín, repartir, convertir en botín |
| Menú contextual de actores | Convertir en tienda, contenedor o tablón; duplicar; volver a la hoja del sistema |

---

## 1. Modular y personalizable

### Funciones activables
Cada parte se puede activar o desactivar desde **Configurar** (hace falta recargar). Lo desactivado no carga botones, pestañas ni hooks:
misiones · rastreador · marcadores · tablones · tiendas · economía · contenedores · botín · regiones · tablas · facciones · relaciones · monederos · banco · comercio · fabricación · rumores · viajes · entre aventuras · logros · HUD de token.

### Adaptadores de sistema
El adaptador decide cómo se leen el dinero, los precios, las cantidades, los PG, la XP y las tiradas. Se elige solo según el sistema, o a mano en *Ajustes → Adaptador de sistema*.

| Sistema | Dinero | Precio | Tiradas nativas |
|---|---|---|---|
| **dnd5e** | `system.currency.{pp,gp,ep,sp,cp}`, con cambio | `system.price` + denominación | `rollSkill`, `rollAbilityCheck`, `rollSavingThrow`, `rollToolCheck` con `target` |
| **pf2e** | Monedas como objetos (`inventory.addCoins/removeCoins`) | `system.price.value` / `per` | `Statistic#roll({ dc })` y grados de éxito |
| **La Marca del Este** | `system.money` en cobre según la variante (`spendCopper`) | `system.cost` (oro) | `CONFIG.MARCA.engine.rollAbility/rollSave/rollSkill`, resultado en `flags["marca-del-este"].outcome` |
| **Vieja Escuela** | `system.dinero.valor`; en ambientaciones de «nivel adquisitivo» usa el monedero del módulo | `system.precio` (texto: «10 mo», «1.000 Ryō») | `tirarPrueba` del motor con la CD del módulo |
| **Hitos** | `system.dinero` | `system.precioNum` o el texto de `system.price` | `game.hitos.Dice.rollCheck/rollStat` con `difficulty` |
| **Genérico** | Rutas configurables (`etiqueta:valor:ruta`) | Ruta configurable o detección automática | Fórmulas `1d20 + @…` |

**Formato de las pruebas.** En cada tienda, cofre, receta o rumor eliges la prueba en un desplegable:
- **Por defecto:** la de *Configurar → Pruebas por defecto* o, si no hay, la del adaptador.
- **Éxito automático** o, en cerraduras y salvaciones, **Ninguna**.
- **Tirada nativa**, por ejemplo:
  - `sys:skill:per` y `sys:tool:thief` (dnd5e)
  - `sys:skill:thievery` y `sys:perception:perception` (pf2e)
  - `sys:ability:des` y `sys:save:aliento` (Marca)
  - `sys:attr:car` y `sys:skill:alerta` (Vieja Escuela)
  - `sys:skill:interaccion` y `sys:stat:aguante` (Hitos)
- **Fórmula libre**, como `1d20 + @abilities.dex.mod`.

En la Marca del Este las tiradas son bajo característica o salvaciones con su propio objetivo, así que el sistema decide la dificultad. La interfaz lo avisa.

Por defecto, cada adaptador usa estas pruebas:

| | Regatear | Cerradura | Detectar | Salvación |
|---|---|---|---|---|
| dnd5e | Persuasión | Herram. de ladrón | Investigación | Salv. DES |
| pf2e | Diplomacia | Latrocinio | Percepción | Reflejos |
| Marca | CAR | DES | SAB | TS aliento |
| Vieja Escuela | CAR | DES | Alerta / SAB | DES |
| Hitos | Interacción | Subterfugio | Percepción | REF |

#### Escribir un adaptador propio
```js
Hooks.on("adventure-forge.registerAdapters", ({ register, GenericAdapter }) => {
  class MiSistemaAdapter extends GenericAdapter {
    static id = "mi-sistema";
    static label = "Mi sistema";
    static systems = ["mi-sistema"];
    nativeMoney(actor) { return "oro" in (actor.system ?? {}); }
    _nativeFunds(actor) { return actor.system.oro; }
    async _nativeAdjust(actor, delta) { return actor.update({ "system.oro": actor.system.oro + delta }); }
    getPrice(item) { return item.system?.coste ?? 0; }
    checkOptions() { return [{ value: "sys:skill:labia", label: "Labia", group: "Habilidades" }]; }
    async _rollSystem(actor, type, key, { dc }) {
      const r = await actor.tirarHabilidad(key, { dificultad: dc });
      return r ? { total: r.total, success: r.exito } : null;
    }
  }
  register(MiSistemaAdapter);
});
```

### Hooks públicos
Los hooks `pre…` se pueden cancelar devolviendo `false` y su `ctx` se puede modificar.

| Hook | Contexto |
|---|---|
| `adventure-forge.preBuy` / `buy` | `{ shop, actor, user, lines, offered, gross, credit, total }` |
| `adventure-forge.preSell` / `sell` | `{ shop, actor, item, qty, unit, total }` |
| `adventure-forge.haggle` | `{ shop, actor, success, mod }` |
| `adventure-forge.calculatePrice` | `{ shop, entry, actor, selling, base, multipliers[] }`: añade `{ id, value }` |
| `adventure-forge.preOpenContainer` / `openContainer` | `{ container, actor, user }` |
| `adventure-forge.preTake` / `take` | `{ container, actor, entries, all }` |
| `adventure-forge.trapTriggered` | `{ container \| region, actor }` |
| `adventure-forge.questStatusChanged` | `{ quest, from, to }` |
| `adventure-forge.questCompleted` · `objectiveCompleted` | `{ quest, objective? }` |
| `adventure-forge.preCraft` / `craft` | `{ recipe, actor, success }` |
| `adventure-forge.downtime` · `travel` · `tradeCompleted` · `lootGenerated` · `rumorRevealed` · `achievementAwarded` | — |
| `adventure-forge.ready` | la API |

Ejemplo de descuento para los enanos en una herrería:
```js
Hooks.on("adventure-forge.calculatePrice", ctx => {
  if (!ctx.selling && ctx.shopData.tags.includes("metal") && ctx.actor?.system?.details?.race === "Enano")
    ctx.multipliers.push({ id: "enanos", value: 0.9 });
});
```

### Temas, plantillas y campos propios
- **Tema visual** (por usuario): automático, pergamino, ciencia ficción, minimalista u oscuro. Todo usa variables CSS (`--af-accent`, `--af-soft`…).
- **Sustituir plantillas**: en *Ajustes → Sustituir plantillas* pon un JSON como `{"shop-sheet": "worlds/mi-mundo/tienda.hbs"}`.
- **Campos propios** (*Panel → Campos propios*): texto, número, casilla o lista, para misiones, tiendas o contenedores. Puedes marcar si los ven los jugadores.

### Importar, exportar y plantillas
- *Panel → Datos*: exportar **todo** (misiones, actores de la Forja, colecciones y ajustes) o sólo el **perfil** de ajustes; importar; repetir la migración.
- *Panel → Tiendas/Contenedores → Desde plantilla*:
  - Tiendas: herrería, botica, taberna (con servicios), mercado negro y templo.
  - Contenedores: cofre, cofre cerrado, cofre con trampa, suministros, alijo del grupo, escondite oculto y mímico.

---

## 2. Funciones de juego

### Misiones
- Cada misión es una **página de diario** (subtipo `adventure-forge.quest`). Eso da **permisos por misión** y permite exportarlas a compendios.
- Estados, categoría, nivel, ubicación, quién la encarga y diario vinculado. Descripción y notas del GM con editor enriquecido.
- **Objetivos con contador** (3/10). **Disparadores automáticos** que los avanzan:
  - conseguir un objeto (por nombre);
  - derrotar a un enemigo (combatiente marcado como derrotado);
  - entrar en una región (comportamiento de región);
  - manual o por API.
- **Cadenas**: la misión pasa de oculta a disponible cuando se completan sus requisitos.
- **Ramas**: varios desenlaces, cada uno con sus recompensas y misiones que desbloquea. Al completar la misión, el GM elige uno.
- **Plazos** en días de juego. La misión falla sola al vencer.
- **Recompensas**: objetos (todos o **uno a elegir**), dinero, XP y **reputación** con facciones.
- **Asignación** a personajes concretos: sólo sus jugadores la ven.
- **Marcadores** «!» y «?» sobre quien la encarga. **Rastreador** flotante con contadores y plazos. Avisos con sonido.
- **Tablón de anuncios** en la escena, donde los jugadores aceptan misiones.

### Tiendas y economía
- Carrito, **trueque** (pagas con objetos tuyos), **servicios** (posada, curación…) y **encargos** que se entregan tras N días de juego.
- Precio final = precio base × multiplicador de la tienda × regateo × **reputación con la facción** × **eventos de economía** × hook. Los enemigos hostiles pueden quedar sin servicio.
- **Horario** según la hora del mundo y **reabastecimiento automático** cada N días desde una tabla.
- **Historial con deshacer**, **edición en lote** (% de precio, ocultar, borrar), reordenar arrastrando, **vista de jugador** para el GM, rareza con colores y descripción al pasar el ratón.
- Rumores a la venta en el mostrador.

### Contenedores y botín
- Varias cerraduras, llave o herramienta obligatoria, trampas con salvación del propio sistema, **mímicos** y capacidad por número de objetos o peso.
- **Ocultos**: el token se coloca oculto y aparece cuando alguien supera *Buscar* cerca.
- **Cadáveres saqueables** al terminar el combate (preguntar o automático): se crea un contenedor con el inventario saqueable y el dinero del enemigo.
- **Alijo del grupo** y **reparto**: equitativo por valor, al azar o **necesidad/codicia** con tarjetas de chat.
- **Comportamientos de región**: *Trampa*, *Abrir tienda/contenedor* y *Objetivo de misión*.

### Tablas
- Constructor visual con arrastrar y soltar, importación con filtros (tipo, nombre, precio) y pesos por precio o por **rareza**.
- Cantidad por resultado (`1d4`), resultados de dinero (`2d6*10`) y **condiciones** (`@level >= 5`).
- **Simulador** de 1000 tiradas y **presupuesto de botín** (sigue tirando hasta alcanzar un valor, con sugerencia según el nivel del grupo).

### Mundo vivo (v2.1)
Cuatro gestores agnósticos de sistema que avanzan solos con el reloj del mundo o con **Panel → Resolver días** entre sesiones. Al terminar, el GM recibe un susurro «Mientras tanto…» con todo lo que ha cambiado.

- **Simulación económica** (*Panel → Mercados*)
  - **Inflación**: tasa por periodo que sube un índice de precios global, con historial.
  - **Regiones** con **oferta y demanda** por categoría de mercancía (por tipo de objeto o palabras del nombre). El multiplicador es `(demanda/oferta)^elasticidad`, con mínimo y máximo.
  - Las tiendas se asignan a una región (selector en la tienda o por etiquetas). **Comprar baja la oferta y vender la sube**.
  - **Rutas comerciales** entre regiones cada N días, con volumen y **riesgo de pérdida**. En modo *Auto* la mercancía fluye de la región barata a la cara.
  - Recuperación diaria hacia el equilibrio y volatilidad aleatoria. Gráficas de tendencia, y vista pública opcional en el diario de los jugadores.
- **Relojes de facción** (*Panel → Relojes*)
  - Relojes por segmentos vinculados a facciones. Se avanzan con un clic o solos cada N días, con cantidad fija o tirada (con umbral opcional).
  - **Enlaces**: al avanzar o completarse, un reloj avanza, retrocede o reinicia otros relojes (en cadena).
  - **Al completarse**: mensaje en el chat, cambio de estado de una misión, reputación con una facción o ejecutar una macro. Pueden repetirse.
- **Árboles genealógicos y redes de influencia** (*Panel → Redes* o botón **Redes** en la ficha del actor)
  - Editor visual: arrastra actores al lienzo, mueve personas, zoom con la rueda y doble clic para abrir la ficha.
  - Lazos tipados: progenitor, cónyuge, hermanos, aliados, rivales, vasallaje, mecenazgo, pertenencia y personalizados, con fuerza y etiqueta.
  - **Vinculados a actores**: nombre e imagen se actualizan solos. Ordenación automática como árbol genealógico o por fuerzas. Cálculo de **influencia** en redes políticas. Personas y lazos ocultables a los jugadores.
- **Construcción y dominios** (*Panel → Construcción*)
  - **Planos** con coste en dinero, recursos (objetos que se consumen del inventario), días de obra y nivel máximo.
  - Por periodo: **mantenimiento** (si no se paga queda inactivo), **ingresos**, **producción** de objetos en un almacén, **reputación**, avance de un **reloj** y **oferta** en el mercado de su región.
  - **Mejoras** por niveles (coste y beneficios escalan). Los jugadores pueden construir los planos marcados como disponibles desde su diario.

### Calendarios personalizados (v2.2)
*Panel → Calendario*, botón **Calendario** en los controles de escena, o pulsando la fecha del indicador flotante.

- **Gestor de calendarios**: crea uno en blanco, desde una plantilla (gregoriano, fantasía con festival intercalar y dos lunas, lunar de 13 meses) o **copiando el calendario actual de Foundry o del sistema** (dnd5e, pf2e…). Se exportan e importan en JSON.
- **Todo configurable**:
  - Meses con días propios y días en años bisiestos.
  - **Meses intercalares**, cuyos días quedan fuera de la semana.
  - Semana con días de descanso.
  - Regla de bisiestos, año inicial y era.
  - Horas por día, minutos por hora y segundos por minuto.
  - Estaciones por rango de meses y **lunas** con ciclo (admite decimales) y desfase.
  - Formato de fecha con etiquetas como `{W}`, `{D}`, `{M}`, `{Y}`, `{E}` o `{S}`.
- **Vista mensual** para todos:
  - Navegación por meses y años, con el día de hoy marcado.
  - Fases lunares en los cambios de cuarto.
  - **Eventos** únicos o anuales, visibles u ocultos para los jugadores.
  - Plazos de misiones y fin de obras que se añaden solos.
  - El GM puede **ir a una fecha** con un clic o fijar la fecha exacta.
- **Indicador flotante** con fecha, hora, estación y lunas. Se puede arrastrar, y el GM tiene botones +1 h y +1 día. Cada usuario puede ocultarlo en los ajustes.
- **Integración**:
  - El calendario activo define la duración del día y de la hora para todo el módulo: simulación, bancos, encargos, plazos y horarios de tiendas.
  - Da formato a las fechas del registro de actividad, del diario y del resumen «Mientras tanto».
  - Con el ajuste **«Usar el calendario propio en Foundry»**, sustituye al calendario del núcleo (`CONFIG.time.worldCalendarConfig`) para que Foundry y los sistemas lo usen también.

### Recursos personalizados (v2.3)
*Panel → Recursos* para definirlos y ajustarlos; los jugadores los ven en la pestaña **Recursos** de su diario.

- **Ámbitos**: cada recurso puede ser **de cada personaje** (se guarda en el actor), **del grupo**, **de cada facción** o **del mundo**.
- **Configuración**:
  - Unidad, color, valor inicial, mínimo y máximo. Si no pones mínimo, se permiten deudas.
  - Decimales y visibilidad para los jugadores.
  - Opción de que los jugadores ajusten los suyos, útil para maná, cordura o inspiración.
- **Generación automática**: una fórmula cada N días (`2`, `1d4`, `-1` para consumo) que se aplica a todos sus dueños al pasar el tiempo o con *Resolver días*.
- **Dónde se usan**:
  - **Recetas**: consumen y/o producen recursos (por ejemplo, convertir madera en suministros).
  - **Actividades entre aventuras**: tienen un coste y dan recursos si salen bien.
  - **Construcción**: coste en recursos que escala con el nivel, mantenimiento en recursos por periodo (si no se paga, el edificio queda inactivo) y producción de recursos por periodo (admite tiradas).
  - **Recompensas de misión**: los recursos de personaje se dan a cada receptor; los del grupo, el mundo o una facción, una sola vez.
- **Quién paga**: los recursos de personaje los paga quien actúa (o el propietario del edificio); los del grupo, el mundo o la facción salen de esa reserva. El cobro es atómico: si falta algo, no se cobra nada.
- **Historial** de cambios con su motivo y avisos al agotarse o llenarse.

### Comodidades (v2.4)
- **Buscador rápido** (`Mayús+K`, `/af` o botón en los controles): misiones, tiendas, contenedores, facciones, relojes, redes, edificios, recursos, recetas y acciones frecuentes en una sola caja, sin distinguir tildes y manejable con el teclado.
- **Panel del GM**:
  - Nueva pestaña **Inicio**: fecha, misiones con plazo más cercano, relojes a punto de completarse, obras, encargos y recursos bajo mínimos.
  - Menú agrupado (Escenario, Historia, Economía, Sistema) y **plegable** a solo iconos, con navegación por flechas.
  - Recuerda la última pestaña de cada usuario.
  - **Duplicar** cualquier elemento de las colecciones.
- **Recursos**:
  - **Paquetes predefinidos**: supervivencia, reino y heroico.
  - **Deshacer** desde el historial.
  - **Fijar** recursos en la barra flotante junto a la fecha. La barra también aparece sin calendario.
- **Tiendas que cobran en un recurso** (puntos de gremio, suministros, favores…) con tasa de conversión. El carrito avisa si no te llega antes de pagar.
- **Comandos de chat** `/af` para anunciar la fecha o ajustar recursos escribiendo.
- **Refresco más suave**: varias actualizaciones seguidas producen un único re-render, y si estás escribiendo en un campo la ventana espera a que termines.

### Extras
- **Banco**: depósitos, retiradas, préstamos e intereses cada N días de juego.
- **Comercio entre jugadores**: ventana compartida, ambos confirman y el GM ejecuta el intercambio.
- **Fabricación**: recetas con ingredientes, herramientas, tirada, horas y recetas conocidas por personaje.
- **Rumores**: veraces, a medias o falsos; se venden, se averiguan o son públicos.
- **Viajes**: días según ritmo y terreno, raciones consumidas, encuentros por terreno y avance del reloj.
- **Entre aventuras**: actividades con tirada, dinero ganado o perdido y tabla opcional.
- **Relaciones con PNJ**, **facciones** y **logros** con aviso y sonido.
- **Resumen de sesión**: registro de actividad y creación de un diario con todo lo que pasó desde *Empezar sesión*.

---

## API (`game.modules.get("adventure-forge").api`)
```js
const af = game.modules.get("adventure-forge").api;
af.openHub(); af.openQuestLog();
const tienda = await af.createFromPreset("shop", "blacksmith");
await af.placeToken(tienda);
await af.generateLoot({ tableUuid: "RollTable.xxxx", budget: 300, destination: "new" });
const q = await af.quests.create({ title: "Ratas en la bodega", status: "available" });
await af.quests.checkTriggers("custom", "hablar con el alcalde");
await af.awardAchievement(achievementId, actor.id);
af.adapter().getFunds(actor);
await af.simulation.resolve(30);              // simula 30 días entre sesiones
await af.clocks.advance(clockId, 2);
af.networks.openFor(actor);
await af.buildings.build({ blueprintId, payerUuid: actor.uuid, ownerId: actor.id });
af.resources.add("Madera", "party", 10);      // también: un actor, "world" o { faction: id }
af.resources.get("Maná", actor);
af.calendar.open();                           // vista mensual
af.calendar.format();                         // «Miércoles, 9 de diciembre de 2026»
af.calendar.now();                            // { year, month, day, weekday, hour, minute… }
const s = af.calendar.toSeconds({ year: 1492, month: 5, day: 1 });
```

## Notas y límites
- **Hace falta un GM conectado**: las acciones de los jugadores (comprar, abrir, coger…) las valida y ejecuta el GM. Las **tiradas** se hacen en el cliente del jugador para usar los diálogos nativos de cada sistema, y el GM confía en el resultado.
- **Actores de la Forja**: por defecto usan un tipo del sistema (`loot`, `npc`, `pnj`…), con permiso Limitado para los jugadores. El modo **«subtipo propio»** es experimental: algunos sistemas no admiten actores de tipos ajenos.
- **Privacidad**: Foundry envía todos los datos del mundo a todos los clientes. Las notas del GM y las misiones asignadas a otros no se muestran en la interfaz, pero no son secretas para alguien que inspeccione la consola.
- **Pruebas**: el código se ha comprobado (sintaxis, carga de módulos, plantillas, traducciones y cálculos de moneda de los cinco adaptadores), pero **no dentro de Foundry**. Conviene probarlo en un mundo de pruebas antes de usarlo en partida.

## Instalación desde Foundry

En **Configuración → Módulos complementarios → Instalar módulo**, pega esta URL de manifest:

```
https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/releases/latest/download/module.json
```

## Soporte y otros sistemas

¿Has encontrado un problema o tienes una sugerencia? Dentro de Foundry, en **Configurar ajustes → Adventure Forge · Forja de Aventuras → Soporte y otros sistemas** o con los botones de la sección **Soporte y comunidad** de la pestaña de ajustes, puedes:

- **Abrir una incidencia** en [GitHub](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/issues) con las versiones ya rellenadas.
- **Escribir un correo** a [elfonochasis@gmail.com](mailto:elfonochasis@gmail.com) si no tienes cuenta de GitHub.
- **Descubrir el resto de sistemas y módulos** del autor en el [recopilatorio](https://github.com/elfonochasis/recopilatorio_foundryvtt).

## Publicación

Cada commit en `main` publica una release nueva con la acción `.github/workflows/release.yml`:
- La versión sale de `module.json`. Si ya existe una release con ese número, se sube el último (2.0.0 → 2.0.1 → 2.0.2…). Para un salto mayor, cambia `version` en `module.json`.
- La release incluye `module.json` (con la versión y el enlace de descarga correctos) y `module.zip`.
- Añade `[skip release]` al mensaje del commit para no publicar.
