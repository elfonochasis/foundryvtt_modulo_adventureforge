# Traducir

El texto de la interfaz del módulo está en [`lang/es.json`](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/blob/main/lang/es.json) y pasa por el sistema de idiomas de Foundry. Las tablas de los generadores siguen en el código.

1. Copia `lang/es.json` como `lang/xx.json`, con el código de tu idioma (`en`, `fr`, `de`…).
2. Traduce los textos. No toques las claves ni lo que va entre llaves, como `{nombre}`: es lo que el módulo rellena.
3. Añade el idioma a `languages` en `module.json`.
4. Mándalo como *pull request* o adjúntalo en una [incidencia](https://github.com/elfonochasis/foundryvtt_modulo_adventureforge/issues).

- Todas las claves empiezan por `AF.`; `lang/en.json` tiene la versión inglesa completa.
- Las formas con `.one` y `.other` son el singular y el plural.
- La ventana de soporte se traduce con el bloque `"elfonochasis-soporte"`, con las claves de `TEXTOS` en `scripts/soporte.js`.
- Los compendios se traducen aparte, con el módulo Babele.

Mientras no haya traducción, cualquier otro idioma muestra el texto en español.
