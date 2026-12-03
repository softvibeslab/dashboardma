# T01: metodología versionada

Implementado después del gate de historia y CP2. Bundle de 27 recursos canónicos de la revisión `a0d4f9fdb50482527dd17140f8159e73330c2381`; hash `ca6468e0a1d76ed41df815f632ce83e9fe0ad6caba635d620f78b4a577e54eac`.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-ecosystem-methodology.test.js` | 6 fallos de aserción por falta del paquete metodológico fijado; sin errores de sintaxis/importación. [Salida](methodology-red.txt). |
| T01 | GREEN | Mismo comando | 6/6 aprobadas: metadatos, 24 apartados, 8 etapas, bytes alterados, manifiesto falsificado, symlinks/rutas y límites de aprobación/evidencia. [Salida](methodology-green.txt). |
| T01 | GREEN | `node scripts/build-v4-ecosystem-bundle.mjs --source /ruta/px-onboarding-mob-gen --check` | Los 27 recursos, manifiesto y pin coinciden exactamente con la revisión canónica. [Salida](methodology-reproducible.txt). |

Sintaxis del adaptador y del constructor aprobada. Las instrucciones por etapa ocupan entre 1212 y 2710 caracteres (máximo 2727 bytes); límite de 3500 caracteres verificado. Los recursos completos se conservan en el paquete y solo se envían fragmentos pertinentes al modelo.

Se añadió COPY del paquete y las excepciones acotadas necesarias en la allowlist Docker. La verificación de construcción de imagen pertenece al despliegue integrado. No se modificaron worker, SOUL, AGENTS ni configuración del perfil Hermes.

API disponible: `metadata`, `methodologyMetadata`, `stageInstructions`, `storySectionDefinitions`, `methodologyResource`, `loadMethodology`. No hay consultas de red en el cargador ni en el constructor; este último lee objetos Git del commit fijado.
