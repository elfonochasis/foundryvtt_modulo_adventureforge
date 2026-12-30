# Referencia: ajustes

Todos los ajustes del módulo que aparecen en **Configuración → Ajustes del módulo → Adventure Forge**, tal como están en el código. Los que no salen aquí son internos (listas guardadas, estado de la partida).

| Ajuste | Qué hace | Tipo | Por defecto |
|---|---|---|---|
| **Adaptador de sistema** <br>`adapter` | Cómo lee el módulo dinero, precios, PG y tiradas. «Automático» elige según el sistema. | texto | `auto` |
| **Gestión del dinero** <br>`currencyMode` | Sistema: usa el dinero de la hoja (adaptador). Monedero: el módulo guarda el dinero. Ninguno: no se cobra ni se paga. Opciones: «Dinero de la hoja (adaptador)», «Monedero propio del módulo», «Sin seguimiento de dinero». | texto | `system` |
| **Símbolo de la moneda** <br>`currencyLabel` | Vacío = el del sistema. Se muestra junto a los precios. | texto | `—` |
| **Denominaciones (adaptador genérico)** <br>`currencyDenominations` | etiqueta:valor:ruta separados por comas. Ej.: gp:1:system.currency.gp, sp:0.1:system.currency.sp | texto | `—` |
| **Ruta del precio (genérico)** <br>`pricePath` | Vacío = detección automática. | texto | `—` |
| **Ruta de la cantidad (genérico)** <br>`quantityPath` | Ej.: system.quantity | texto | `system.quantity` |
| **Ruta del peso (genérico)** <br>`weightPath` | Ej.: system.weight | texto | `—` |
| **Ruta de los PG (genérico)** <br>`hpPath` | Para aplicar el daño de las trampas. | texto | `—` |
| **Ruta de la experiencia (genérico)** <br>`xpPath` | Para sumar la XP de las misiones. | texto | `—` |
| **Ruta del nivel (genérico)** <br>`levelPath` | Para el presupuesto de botín y las condiciones de las tablas. | texto | `—` |
| **Tipos no saqueables (genérico)** <br>`unlootableTypes` | Tipos de objeto que no pasan al botín de los cadáveres, separados por comas. | texto | `—` |
| **Tipo de actor de la Forja** <br>`actorMode` | Del sistema: usa un tipo del sistema (lo más compatible). Propio: usa un subtipo del módulo (experimental; algunos sistemas no lo admiten). Opciones: «Tipo del sistema», «Subtipo propio del módulo». | texto | `system` |
| **Tipo de actor del sistema** <br>`actorType` | Vacío = automático (loot, npc, pnj…). | texto | `—` |
| **Mostrar la CD en el chat** <br>`showDC` | Muestra a todos la dificultad de las pruebas con fórmula. | sí/no | `false` |
| **Distancia de interacción** <br>`interactionDistance` | Distancia máxima entre el token del jugador y la tienda o el contenedor. 0 = sin límite. | número | `0` |
| **Radio de búsqueda** <br>`searchRadius` | Distancia (unidades de la escena) a la que «Buscar» revela contenedores ocultos. | número | `10` |
| **Registro de transacciones** <br>`chatLog` | Dónde se anuncian compras, ventas y botín. Opciones: «Chat público», «Susurro al GM», «Aviso en pantalla al GM», «Desactivado». | texto | `public` |
| **Sonidos** <br>`sounds` | Sonido al completar objetivos, logros y encargos. | sí/no | `true` |
| **Botín de los caídos** <br>`lootCorpses` | Al terminar un combate, convertir a los enemigos derrotados en contenedores saqueables. Opciones: «No», «Preguntar», «Automático». | texto | `ask` |
| **Token original del enemigo** <br>`corpseOriginal` | Qué hacer con el token del enemigo al convertirlo en botín. Opciones: «Ocultarlo», «Borrarlo», «Dejarlo». | texto | `hide` |
| **Borrar el botín vacío** <br>`corpseDelete` | Los cadáveres saqueados desaparecen cuando se vacían. | sí/no | `true` |
| **Presupuesto por nivel** <br>`budgetPerLevel` | Valor de botín sugerido por nivel medio y por personaje. | número | `50` |
| **Interés de las cuentas (%)** <br>`bankInterest` | Por periodo. | número | `1` |
| **Periodo de intereses (días)** <br>`bankPeriodDays` | Días de juego entre cobros de intereses. | número | `30` |
| **Fabricar avanza el tiempo** <br>`craftAdvancesTime` | Las horas de la receta avanzan el reloj del mundo. | sí/no | `false` |
| **Unidad de distancia de viaje** <br>`distanceUnit` | km, millas, leguas… | texto | `km` |
| **Sustituir plantillas** <br>`templateOverrides` | JSON con nombre → ruta, p. ej. {"shop-sheet": "worlds/mundo/mi-tienda.hbs"} | texto | `{}` |
| **Usar el calendario propio en Foundry** <br>`calendarSyncCore` | El calendario activo del módulo sustituye al calendario del núcleo de Foundry (y de los sistemas que lo usen). Requiere recargar. | sí/no | `false` |
| **Barra flotante** <br>`calendarWidget` | Muestra una barra arrastrable con la fecha, la hora, la estación, las lunas y los recursos fijados. | sí/no | `true` |
| **Periodo de los edificios (días)** <br>`buildingPeriodDays` | Cada cuántos días de juego producen, cobran y pagan mantenimiento los edificios. | número | `7` |
| **Periodo de los territorios (días)** <br>`realmPeriodDays` | Cada cuántos días producen los territorios y cambian su estabilidad y población. | número | `7` |
| **Periodo de los ejércitos (días)** <br>`armyPeriodDays` | Cada cuántos días pagan los ejércitos su mantenimiento. | número | `7` |
| **Anexión por influencia** <br>`influenceAnnex` | Un territorio libre se une al reino con influencia dominante igual o mayor durante tres periodos. 0 desactiva la expansión cultural. | número | `50` |
| **Niebla de guerra en el mapa** <br>`fogOfWar` | Los jugadores sólo ven los territorios avistados o explorados. | sí/no | `false` |
| **Hexágonos por día** <br>`partyHexesPerDay` | Hexágonos de terreno llano que recorre el grupo en un día a ritmo normal. | número | `2` |
| **Kilómetros por hexágono** <br>`hexKm` | Distancia que representa cada casilla del mapa del reino (0 = sin indicar). Los mapas del mundo la ajustan al cargarlos. | número | `0` |
| **Detalle del mapa** <br>`mapDetail` | Automático: al alejar la vista se ocultan la decoración y los nombres pequeños para que el mapa vaya fluido. Opciones: «Automático», «Siempre máximo», «Siempre ligero». | texto | `auto` |
| **Estilo del mapa** <br>`mapStyle` | Losetas pintadas al estilo de los Heroes clásicos, pixel art o el dibujo vectorial anterior. Opciones: «Pintado (losetas)», «Pixel art», «Vectorial clásico». | texto | `painted` |
| **Nombres de regiones y mares** <br>`mapRegionLabels` | Rótulos grandes de los mapas del mundo. | sí/no | `true` |
| **Mar costero al cargar mapas** <br>`mapSeaRing` | Crea casillas de mar junto a la costa para navegar. | sí/no | `true` |
| **Vista de las ciudades** <br>`cityStyle` | Cuadrícula con calles y plazas; distritos hexagonales con adyacencias (como Civilization); ranuras de edificios con niveles (como Total War); o vista de ciudad (como Heroes of Might and Magic: isométrica con el mapa pintado, panorámica con los demás estilos). Opciones: «Cuadrícula», «Distritos hexagonales», «Ranuras de edificios», «Vista de ciudad». | texto | `grid` |
| **Días de previsión** <br>`forecastDays` | Días que se prevén por defecto en el informe del turno. | número | `7` |
| **Ritmo del mundo** <br>`livingPreset` | Cuánto se mueve el mundo solo: tranquilo, normal, animado o caótico. | texto | `normal` |
| **Ajuste fino** <br>`livingIntensity` | Multiplica el ritmo del mundo (0 lo detiene). De 0 a 3. | número | `1` |
| **Reinos sin dueño** <br>`livingDefaultControl` | Quién lleva los reinos que no tienen un control asignado ni gobernante de un jugador. | texto | `ai` |
| **La IA puede atacar reinos de jugadores** <br>`livingAttackPlayers` | Si está apagado, la IA sólo ataca a otros reinos de la IA. | sí/no | `false` |
| **Batallas automáticas** <br>`livingBattleScope` | Qué batallas se resuelven solas. Opciones: «Sólo entre la IA y contra amenazas», «Todas». | texto | `ai` |
| **Publicar batallas automáticas en el chat** <br>`livingBattleChat` | Muestra el resultado de cada batalla resuelta sola. | sí/no | `true` |
| **Máximo de amenazas** <br>`livingMaxThreats` | Los sucesos no crean amenazas nuevas por encima de este número. | número | `12` |
| **Nivel para recompensa** <br>`livingBountyLevel` | Nivel de amenaza a partir del cual se publica una misión de recompensa. | número | `2` |
| **Recompensa por nivel** <br>`livingBountyGold` | Monedas de la recompensa por cada nivel de la amenaza. | número | `50` |
| **Rumores por turno** <br>`livingRumorsPerTurn` | Cuántos rumores nuevos salen de lo que pasa en cada turno. | número | `3` |
| **Crónica visible para los jugadores** <br>`livingChroniclePublic` | Los jugadores pueden leer la crónica del mundo. | sí/no | `false` |
| **Intentos del mundo por periodo** <br>`eventsWorldPerPeriod` | Cuántos acontecimientos del mundo o de los reinos se intentan cada periodo. | número | `1` |
| **Probabilidad del grupo** <br>`eventsPartyChance` | Probabilidad (%) de que al grupo le pase algo cada periodo. | número | `40` |
| **Probabilidad personal** <br>`eventsCharacterChance` | Probabilidad (%) de que a cada personaje le pase algo cada periodo. | número | `15` |
| **Hexágonos por franja** <br>`marchesRingSize` | Cada cuántos hexágonos desde la base sube un nivel el peligro. | número | `3` |
| **Encuentros por franja (%)** <br>`marchesRingStep` | Cuánto sube la probabilidad de encuentro en cada franja. | número | `10` |
| **Azar fijado para la previsión** <br>`simSeedLock` | La simulación usa el mismo azar que la previsión, así que al resolver esos días ocurre lo previsto. | sí/no | `true` |
| **Avisos en pantalla** <br>`banners` | Tarjetas temáticas cuando pasa algo importante. Opciones: «Para todos», «Sólo el director», «Apagados». | texto | `all` |
| **Duración de los avisos (s)** <br>`bannerDuration` | 0 = hasta que se cierren. | número | `7` |
| **Avisos a la vez** <br>`bannerMax` | Máximo de tarjetas en pantalla. | número | `4` |
| **Sonido de los avisos** <br>`bannerSound` |  | sí/no | `false` |
| **Archivo de sonido de los avisos** <br>`bannerSoundFile` |  | texto | `sounds/notify.wav` |
| **Tipos de aviso** <br>`bannerKinds` | Separados por comas; vacío = todos: war, realm, build, quest, festival, family, threat, economy, mail, discovery, achievement, time, disaster. | texto | `—` |
| **Probabilidad de encuentro (%)** <br>`encounterChance` | Por hexágono recorrido, antes de aplicar el clima, el ritmo y las amenazas. | número | `25` |
| **Los viajes avanzan el reloj** <br>`travelAdvancesTime` | Al viajar con el grupo, el tiempo del mundo avanza los días del viaje. | sí/no | `true` |
| **Probabilidad de suceso de reino (%)** <br>`realmEventChance` | Por reino y turno. | número | `25` |
| **Escala de CD** <br>`dcScale` | Multiplica las CD de oficios, recolección y despiece (pensadas para d20). Por ejemplo, 5 para sistemas d100. | número | `1` |
| **Ajuste de CD** <br>`dcOffset` | Suma este valor a esas CD tras escalarlas. | número | `0` |
| **Ruta del tipo de criatura** <br>`creatureTypePath` | Ruta en los datos del actor con su tipo (por ejemplo system.details.type.value). Vacío: se prueban las rutas habituales. | texto | `—` |
| **Tipos de objeto con desgaste** <br>`durabilityTypes` | Tipos de objeto del sistema, separados por comas. | texto | `weapon` |
| **Durabilidad base** <br>`durabilityBase` | Puntos de durabilidad de un objeto normal antes de calidad, material y magia. | número | `3` |
| **Coste de reparación (%)** <br>`repairPct` | Porcentaje del precio por cada grado de daño. | número | `10` |
| **Tirada para adiestrar** <br>`companionCheck` | Tirada por defecto para adiestrar compañeros (habilidad, característica o fórmula). Cada compañero puede tener la suya. | texto | `—` |
| **Días por adiestramiento** <br>`companionTrainDays` | Días de juego que pasan en cada sesión de adiestramiento. | número | `7` |
| **Coste de adiestramiento** <br>`companionTrainCost` | Dinero por nivel del compañero en cada sesión. 0 = gratis. | número | `0` |
| **Coste base de las mejoras** <br>`upgradeBaseCost` | Precio del primer rango; cada rango posterior cuesta el doble. | número | `500` |
| **Tipos de arma mejorables** <br>`upgradeWeaponTypes` | Tipos de objeto del sistema, separados por comas. | texto | `weapon` |
| **Tipos de armadura mejorables** <br>`upgradeArmorTypes` | Tipos de objeto del sistema, separados por comas. Los escudos se reconocen por el nombre o el tipo. | texto | `armor` |
| **Los jugadores compran mejoras** <br>`upgradesPlayers` | Si se desactiva, solo el GM puede aplicar mejoras. | sí/no | `true` |
| **Probabilidad de herir al héroe (%)** <br>`heroInjuryChance` | Probabilidad de que el actor al mando salga herido cuando su ejército pierde. | número | `25` |
| **Umbrales de títulos** <br>`titleThresholds` | Territorios necesarios para cada título, separados por comas: señorío, baronía, condado, ducado, reino, imperio. | texto | `1` |
| **Tributo por defecto (%)** <br>`defaultTribute` | Parte de la producción que un vasallo entrega a su señor. | número | `10` |
| **Probabilidad de catástrofe (%)** <br>`catastropheChance` | Por reino y turno. | número | `3` |
| **Minutos por tramo de exploración** <br>`exploreTurnMinutes` | Lo que dura cada tramo del reloj de exploración. | número | `10` |
| **Comprobación cada N tramos** <br>`exploreCheckEvery` | Cada cuántos tramos se comprueba si hay un encuentro. | número | `3` |
| **Probabilidad de encuentro (%)** <br>`exploreCheckChance` | En cada comprobación; el clima la modifica. | número | `17` |
| **Apuesta máxima en la taberna** <br>`tavernMaxBet` | En la moneda principal del sistema. | número | `50` |
| **Tirada de pulso** <br>`tavernContestCheck` | Habilidad, característica o fórmula. Vacío: la tirada por defecto. | texto | `—` |
| **Tirada de aguante (bebida)** <br>`tavernEnduranceCheck` | Habilidad, característica o fórmula. Vacío: la salvación por defecto. | texto | `—` |
| **Tirada de faroles** <br>`tavernBluffCheck` | Habilidad, característica o fórmula. Vacío: la de regatear. | texto | `—` |
| **Tirada de actuación** <br>`tavernPerformCheck` | Habilidad, característica o fórmula. | texto | `—` |
| **Probabilidad de botín maldito (%)** <br>`curseChance` | Para cada objeto mágico del botín generado. | número | `10` |
| **Los esquemas se gastan** <br>`schematicConsumed` | Al aprender un esquema, el objeto desaparece (salvo con biblioteca). | sí/no | `true` |
| **Probabilidad de desgaste por clima (%)** <br>`climateWearChance` | Por viaje que pase por terreno húmedo. | número | `25` |
| **Probabilidad de sucesos familiares al mes (%)** <br>`familyEventChance` | Por pariente y mes de juego. | número | `15` |
| **Coste base del correo** <br>`mailBaseCost` | En la moneda del sistema; se multiplica por mensajero y distancia. | número | `1` |
| **Distancia por defecto del correo (hexágonos)** <br>`mailDefaultHexes` | Cuando no se conoce el territorio del destinatario. | número | `5` |
| **Multiplicador de caducidad** <br>`spoilDays` | 1 = normal; 2 = los perecederos duran el doble. | número | `1` |
| **Vida de un rumor (días)** <br>`rumorLifetime` | 0 = no caducan. | número | `60` |
| **Impuesto de las fincas (%)** <br>`estateTax` | Se descuenta de la cosecha anual. | número | `20` |
| **Multiplicador de cosechas** <br>`estateYieldMult` | 1 = normal. | número | `1` |
| **Multiplicador de minas** <br>`mineYieldMult` | 1 = normal. | número | `1` |
| **Multiplicador del precio del terreno** <br>`landPriceMult` | 1 = normal. | número | `1` |
| **Coste diario de ganarse a la gente** <br>`influenceDayCost` | En la moneda del sistema. | número | `10` |
| **Coste de comprar un punto de influencia** <br>`influenceBuyCost` | En la moneda del sistema. | número | `50` |
| **Probabilidad de desgaste al reparar (%)** <br>`repairWearChance` | Por reparación. | número | `25` |
| **Abrir el informe del turno** <br>`turnReportAuto` | Al resolver días, abre el informe con lo ocurrido (solo GM). | sí/no | `true` |
| **Botón «Mi aventura»** <br>`playerHubButton` | Muestra el botón en los controles de escena. | sí/no | `true` |
| **Resumen «Mientras tanto»** <br>`meanwhileSummary` | Al pasar días de juego, susurra al GM lo que ha cambiado en mercados, relojes y edificios. | sí/no | `true` |
| **Tema visual** <br>`theme` | Aspecto de las ventanas, tarjetas de chat y rastreador de la Forja en este navegador. «Heroes» recuerda a los 4X clásicos; «Foundry» usa el aspecto del programa. Opciones: «Heroes (4X clásico)», «Foundry (sin tema propio)», «Pergamino», «Ciencia ficción», «Minimalista», «Oscuro». | texto | `heroes` |
| **Mostrar rastreador de misiones** <br>`showTracker` | Panel flotante con las misiones que sigues. | sí/no | `true` |
| **Coste de construir (×)** <br>`buildCostMult` | Multiplica el dinero de las obras. | número | `1` |
| **Tiempo de obra (×)** <br>`buildTimeMult` | Multiplica los días de construcción. | número | `1` |
| **Ingresos de edificios (×)** <br>`buildIncomeMult` |  | número | `1` |
| **Producción de los territorios (×)** <br>`realmYieldMult` |  | número | `1` |
| **Crecimiento de la población (×)** <br>`popGrowthMult` |  | número | `1` |
| **Avance de las amenazas (×)** <br>`threatGrowthMult` |  | número | `1` |
| **Probabilidad de perderse (×)** <br>`lostChanceMult` |  | número | `1` |

120 ajustes visibles.

---
[Inicio de la wiki](Home.md) · Página generada a partir del código con `tools/build-wiki.py`.
