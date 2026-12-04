# CP4 · Evidencia observada

**Estado:** base verificada; implementación pendiente de CP2

## Base E0

| Verificación | Comando | Resultado observado | Evidencia |
|---|---|---|---|
| Sintaxis | `npm run check:v4` | exit 0 | `evidence/baseline-check.txt` |
| Regresión actual | `npm run test:v4` | 536 tests, 536 pass, 0 fail, 0 skipped; 24.10 s | `evidence/baseline-tests.txt` |
| Publicación existente (solo lectura) | `node scripts/v4-deployed-smoke.mjs` | 7/7; SSO, HTML/assets públicos, APIs privadas rechazan anónimo | `evidence/public-smoke.json` |

Estas corridas corresponden a la base `aaa9605`, sin cambios productivos. No representan
una prueba de las nuevas funciones, una ejecución corporativa de Hermes ni UAT de SFA.

## TDD de cambios

Pendiente: no se han escrito ni ejecutado cambios productivos. Las filas RED/GREEN se
registrarán al ejecutar los pares CP3 después del gate de historia/contrato.

Excepcion TDD: esta entrega de preparación modifica documentación y diseños; la base existente
se valida con su suite. No se declara esta excepción para el desarrollo productivo posterior.

## TRUST 5

- Tested: base 536/536; implementación nueva y UAT pendientes.
- Readable: contratos por dominio y guía de revisión; documentación en español.
- Unified: base de release vigente, servicios existentes y rama aislada.
- Secured: datos sintéticos en diseños; no se crearon sesiones, permisos ni envíos externos.
- Trackable: solicitud, decisiones, contratos, rutas y evidencias en esta carpeta.

**Veredicto:** no cerrar implementación. CP2 y dependencias abiertas deben resolverse.

## Revisión de diseño y gates de preparación

- Wireframes HTML y diagramas SVG parseados; enlaces locales revisados. Vistas desktop y móvil
  de preguntas/render de reportes verificadas en Chrome aislado con viewport exacto vía CDP.
  Ver `design/questions-layout-evidence.json` y capturas PNG en `design/`.
- `verify-story.sh`: NO LISTA (aprobación CP2, criterios/escenarios/datos y dependencias
  pendientes); resultado esperado y registrado, no excepción silenciosa.
- `verify-governance.sh . --feature ... --strict`: INCOMPLETO. Además del gate de historia,
  detecta que el harness no está instalado en dashboardma (situación ya documentada en la
  base publicada). No se instala ni modifica el marco como efecto colateral de esta iniciativa.
- `git diff --check`: sin errores en cambios versionados; HTML/SVG nuevos validados por parser.
- Las capturas históricas que reescribió la suite se restauraron a HEAD; sus copias actuales
  viven en `evidence/baseline-screenshots/` de esta iniciativa.
