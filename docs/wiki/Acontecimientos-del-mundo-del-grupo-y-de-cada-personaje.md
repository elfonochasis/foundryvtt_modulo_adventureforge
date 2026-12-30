# Acontecimientos del mundo, del grupo y de cada personaje


![Editor de acontecimientos](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/events-editor.webp)

Con el *Mundo vivo* activo, cada periodo de reino pueden ocurrir acontecimientos en cuatro ámbitos:

- **Mundo** (27 de ejemplo): cosechas buenas y malas, sequías, inviernos crueles, terremotos, peste, peregrinaciones, auges comerciales, dragones, un rey de los bandidos, accidentes arcanos, refugiados, incendios, fiebre del oro, huelgas, cometas, riadas, langostas, eclipses, vetas de hierro, piratas, milagros, meteoritos, incendios forestales, grandes ferias, muertos que se levantan y augurios de las aves.
- **Reino** (14): bodas reales, magnicidios, crisis sucesorias, torneos, protestas por los impuestos, embajadas, nacimiento de un heredero, traiciones, hambrunas, reformas de leyes, coronaciones, escaramuzas fronterizas, cuarentenas y edades doradas.
- **Grupo** (28), donde esté el grupo: buhoneros, emboscadas, viajeros perdidos, campamentos abandonados, fiestas, carteles de se busca, santuarios, lobos, recaudadores, tormentas, juglares, invitaciones de la corte, escoltas de caravana, ruinas, duelos, aldeas enfermas, niños perdidos, corros de hadas, puentes rotos, peregrinos, posadas encantadas, el trol del puente, desertores, setas, contrabandistas, ermitaños, estampidas y torneos.
- **Personaje** (27), a cada uno por separado: deudas, herencias, admiradores, rivales, fiebres, golpes de suerte, pesadillas, apuestas, maestros, carteristas, buena fama, noticias de casa, chantajes, viejos amigos, malos presagios, precio por su cabeza, libros raros, viejas heridas, regalos, sueños reveladores, aprendices, viejos amores, ofensas de honor, mapas escondidos, agotamiento, profecías y mecenas.

Cuando una versión nueva trae acontecimientos de ejemplo, se añaden solos a tu lista. Los que hayas borrado no vuelven.

Los acontecimientos con **opciones** llegan al chat con botones. El jugador implicado (o el director) elige; si la opción tiene **prueba**, se tira en su cliente con la tirada del sistema o una fórmula, y se aplican los efectos de éxito o de fallo.

**Todo es editable** en *Panel → Mundo vivo → Editor de acontecimientos*:
- ámbito, activo o no, peso, probabilidad, espera en días entre repeticiones y máximo de veces;
- condiciones: lugar (asentamiento, tierras salvajes, agua), terrenos, tiempo, estaciones, estabilidad mínima y máxima, nivel del personaje y si debe estar dentro de un reino;
- texto con marcadores `{actor}`, `{place}`, `{realm}` y `{party}`, y quién lo ve;
- efectos inmediatos y opciones con efectos de éxito y de fallo. Hay 18 tipos de efecto: dinero, experiencia, daño, lesión, objeto, reputación, recurso, carta, rumor, misión, estabilidad, malestar del reino, población, amenaza, reloj, mercado, tiempo y texto. Los valores admiten fórmulas de dados (`2d6*5`, `-1d10`);
- probar un acontecimiento ahora, duplicarlo, crear los tuyos, importarlos y exportarlos en JSON, y reponer los de ejemplo sin tocar los tuyos.

La frecuencia se ajusta por ámbito (intentos del mundo por periodo, probabilidad del grupo y probabilidad personal) y se multiplica por el ritmo del mundo. Cada ámbito se puede apagar por separado. Los acontecimientos se incluyen en *Compartir configuración* y en la exportación completa.


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
