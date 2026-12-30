# Personalización y sistemas


## Tema visual: Heroes o Foundry
Las ventanas, las tarjetas de chat y el rastreador usan por defecto el tema **Heroes**, inspirado en Heroes of Might and Magic III y en los Civilization de esa época:
- **Ventanas:** marco de madera con biseles y tachones dorados, fondo de cuero granate y títulos en oro.
- **Botones y menú lateral:** tablillas biseladas. La pestaña activa y la opción elegida se ven hundidas y en granate.
- **Paneles:** cuadros hundidos con cabecera de madera.
- **Chat:** cada suceso llega como un cuadro de mensaje enmarcado.

Para volver al aspecto de Foundry, cambia *Ajustes del módulo → Tema visual* a **Foundry**. Es un ajuste de cada navegador: cada jugador elige el suyo, y hace falta recargar. Los temas Pergamino, Ciencia ficción, Minimalista y Oscuro siguen disponibles.

![Tema Heroes: panel del GM y tarjeta de chat](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tema-heroes.webp)

![Tema Heroes: vista de ciudad](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tema-heroes-ciudad.webp)

![Tema Heroes: configurador guiado](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tema-heroes-asistente.webp)

![Tema Heroes: reinos](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tema-heroes-reinos.webp)

![Tema Heroes: Mi aventura](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/tema-heroes-jugador.webp)

## Funciones activables
En **Configurar** puedes activar o desactivar cada parte. Hace falta recargar. Lo desactivado no carga ni botones, ni pestañas, ni hooks:

misiones · rastreador · marcadores · tablones · tiendas · economía · contenedores · botín · regiones · tablas · facciones · relaciones · monederos · banco · comercio · fabricación · rumores · viajes · entre aventuras · logros · HUD de token · mercados · relojes · redes · construcción · calendario · recursos.

## Adaptadores de sistema
El adaptador decide cómo se leen el dinero, los precios, las cantidades, los PG, la XP y las tiradas. Se elige solo según el sistema, o a mano en *Ajustes → Adaptador de sistema*.

| Sistema | Dinero | Precio | Tiradas nativas |
|---|---|---|---|
| **dnd5e** | `system.currency.{pp,gp,ep,sp,cp}`, con cambio | `system.price` + denominación | `rollSkill`, `rollAbilityCheck`, `rollSavingThrow`, `rollToolCheck` con `target` |
| **pf1** | `system.currency.{pp,gp,sp,cp}`, con cambio (la moneda sin peso no se toca) | `system.price` (oro) | `rollSkill`, `rollAbilityTest`, `rollSavingThrow` sin diálogo |
| **pf2e** | Monedas como objetos (`inventory.addCoins/removeCoins`) | `system.price.value` / `per` | `Statistic#roll({ dc })` y grados de éxito |
| **La Marca del Este** | `system.money` en cobre según la variante (`spendCopper`) | `system.cost` (oro) | `CONFIG.MARCA.engine.rollAbility/rollSave/rollSkill` (habilidades sólo en Estelar; el crítico cuenta como éxito) |
| **Vieja Escuela** | `system.dinero.valor`; en ambientaciones de «nivel adquisitivo» usa el monedero del módulo | `system.precio` («10 mo», «1.000 Ryō») | `tirarPrueba` del motor con la CD del módulo |
| **Hitos** | `system.dinero` | `system.precioNum` o el texto de `system.price` | `game.hitos.Dice.rollCheck/rollStat` con `difficulty` |
| **Genérico** | Rutas configurables (`etiqueta:valor:ruta`) | Ruta configurable o detección automática | Fórmulas `1d20 + @…` |

Con el adaptador genérico, si dejas vacías las rutas de vida, experiencia y nivel, el módulo prueba las habituales (`system.attributes.hp.value`, `system.hp.value`, `system.health.value`, `system.details.xp.value`, `system.level`…) y usa la primera que exista en el personaje.

**Comprueba la integración** en *Panel → Datos → Integración con el sistema*: muestra, con el token elegido o el primer personaje del grupo, si el dinero sale de la hoja o del monedero del módulo, qué rutas de vida y experiencia ha encontrado, el nivel y cuántas pruebas nativas hay. Lo que falta sale marcado y el botón lleva a los ajustes.

![Integración con el sistema](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/system-integration.webp)

**Pruebas.** En cada tienda, cofre, receta o rumor eliges la prueba en un desplegable:
- **Por defecto:** la de *Configurar → Pruebas por defecto* o la del adaptador.
- **Éxito automático** o, en cerraduras y salvaciones, **Ninguna**.
- **Tirada nativa**, por ejemplo:
  - `sys:skill:per` (dnd5e)
  - `sys:skill:thievery` (pf2e)
  - `sys:skill:dev` (pf1)
  - `sys:ability:des` (Marca)
  - `sys:attr:car` (Vieja Escuela)
  - `sys:skill:interaccion` (Hitos)
- **Fórmula libre**, como `1d20 + @abilities.dex.mod`.

Pruebas por defecto de cada adaptador:

| | Regatear | Cerradura | Detectar | Salvación |
|---|---|---|---|---|
| dnd5e | Persuasión | Herram. de ladrón | Investigación | Salv. DES |
| pf1 | Diplomacia | Inutilizar mecanismo | Percepción | Reflejos |
| pf2e | Diplomacia | Latrocinio | Percepción | Reflejos |
| Marca | CAR | DES | SAB | TS aliento |
| Vieja Escuela | CAR | DES | Alerta / SAB | DES |
| Hitos | Interacción | Subterfugio | Percepción | REF |

### Escribir un adaptador propio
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

## Biblioteca de iconos

El módulo trae **185 iconos** con aspecto de ficha de juego, organizados en `modules/adventure-forge/assets/icons/`: `units`, `buildings`, `threats`, `resources`, `banners`, `pois` (lugares de interés), `weather`, `roles` (cargos) y `presets`. Son los iconos por defecto de unidades, amenazas, recursos, edificios de ejemplo, reinos, facciones, logros, misiones, tiendas y cofres. Al pulsar una imagen en el panel, el selector se abre directamente en esa biblioteca. *Panel → Datos → Modernizar iconos* cambia los iconos genéricos de Foundry que usaban versiones anteriores por los nuevos (sólo los que coinciden con los antiguos valores por defecto).

## Temas, plantillas y campos propios
- **Tema visual** (cada usuario elige el suyo): automático, pergamino, ciencia ficción, minimalista u oscuro. Todo usa variables CSS (`--af-accent`, `--af-soft`…).
- **Sustituir plantillas:** en *Ajustes → Sustituir plantillas*, un JSON como `{"shop-sheet": "worlds/mi-mundo/tienda.hbs"}`.
- **Campos propios** (*Panel → Campos propios*): texto, número, casilla o lista, para misiones, tiendas o contenedores. Se puede elegir si los ven los jugadores.

---


---
[Inicio de la wiki](Home.md)
