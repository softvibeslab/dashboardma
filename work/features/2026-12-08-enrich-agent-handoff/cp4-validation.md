# CP4 — Validación de la guía posterior al enrich

**Estado:** implementación publicada y validada, incluida comprobación corporativa de solo lectura.
**Fecha:** 2026-12-08, America/Cancun.
**Base:** `de05776`, misma implementación productiva que `fbce530`. Checkout aislado `.runtime/v4-enrich-handoff`, rama `feat/v4-enrich-agent-handoff-20261208`. Los cambios ajenos de la raíz se conservan.

## Contrato y preparación

El PO aprobó historia, diseño y CP2 con «sigue  con todo no hay condicion», conversación Codex del 8 de diciembre, después de aclarar su aprobación anterior. `verify-story` confirmó LISTA antes del primer cambio productivo. El prototipo previo permanece como diseño; no sustituye estas pruebas.

## Evidencia RED → GREEN

| Par | Fase | Comando | Salida observada / evidencia |
|---|---|---|---|
| T01/T03 | RED | `node --test test/v4-enrich-handoff-browser.test.js` | Falla `publication opens the contextual handoff`; [integration-red.log](evidence/integration-red.log). |
| T02/T03/T06 | RED | `node --test test/v4-enrich-handoff-unit.test.js test/v4-enrich-handoff-controller.test.js` | 4 assertions esperadas fallan con exports válidos; [ui-red.log](evidence/ui-red.log). |
| T02/T03/T06 | GREEN | Mismo comando de UI | 6/6 PASS; [ui-green.log](evidence/ui-green.log). Chrome comprueba vigencia, actor/caso, borradores, foco, 390 px y callbacks sin mutaciones. |
| T05 | RED | `node --test test/v4-enrich-handoff-report.test.js` | 6 assertions fallan por metadata/CTA ausente; [report-red.log](evidence/report-red.log). |
| T05 | GREEN | Mismo comando de reporte | 6/6 PASS; [report-green.log](evidence/report-green.log). HTML/hash histórico idéntico, copia externa sin metadata y lector sin permisos operativos. |
| T03 | RED | Pruebas dirigidas del controlador | Carreras de cierre, diálogo y versiones fuera de orden, y foco al refrescar: [ui-race-red.log](evidence/ui-race-red.log), [ui-dialog-red.log](evidence/ui-dialog-red.log), [ui-order-red.log](evidence/ui-order-red.log), [ui-focus-red.log](evidence/ui-focus-red.log). |
| T03 | GREEN | Pruebas del controlador | [ui-green.log](evidence/ui-green.log) contiene las mismas expectativas satisfechas; respuestas sustituidas descartadas y foco/scroll conservados. |
| T02 | RED | Selección de propuesta vigente | [ui-proposal-selection-red.log](evidence/ui-proposal-selection-red.log): propuesta antigua no debe esconder una documental actual incorporable. |
| T02 | GREEN | Mismo selector y controlador | [ui-proposal-selection-green.log](evidence/ui-proposal-selection-green.log): 6/6 PASS. Selector compartido entre guía y navegación. |
| T01 | RED | Prueba de integración ampliada con reintento | [integration-retry-red.log](evidence/integration-retry-red.log): publicación desde progreso no abre guía. Corregido: reinicio del observador y reutilización del diálogo; el evento close atrasado ya no invalida su token. |

Las primeras ejecuciones del arnés de integración requirieron corregir navegación Chrome (cambio de hash no recarga la aplicación), esperar el indicador asíncrono y cerrar Chrome antes de borrar su perfil temporal. No se cambiaron expectativas funcionales. El RED válido conservado falla por la guía ausente. Al versionar, los logs sólo normalizan espacios finales y líneas vacías al final; se conservan resultados, assertions y comandos.

| T01/T04 | GREEN | `node --test test/v4-enrich-handoff-browser.test.js` | 1/1 PASS, 9.8 s; [integration-green.log](evidence/integration-green.log). Publicación automática/manual/reintento, deep link, cerrar/reabrir, teclado, borrador intacto y cero POST al orientar con Hermes. |

## Regresión, navegador y revisión independiente

- Regresión focal de reportes: 22/22 PASS, [report-regression.log](evidence/report-regression.log).
- `npm run check:v4`: PASS, salida 0; [check-v4.log](evidence/check-v4.log). Ejecutado sobre la implementación final.
- Capturas del producto sintético: [escritorio 1440 px](evidence/screenshots/handoff-desktop.png), [móvil 390 px](evidence/screenshots/handoff-mobile.png). Inspeccionadas; sin desbordamiento horizontal. La captura se actualiza al ejecutar integración.
- Dos revisiones independientes encontraron carreras de respuestas/revisión, pérdida de foco y selección de propuesta antigua; incorporadas a pruebas de regresión. Revisión del observador detectó reintento desde progreso; corregido y probado en Chrome (incluye respuesta POST y reporte efectivamente publicado).
- Suite completa de V4: **694/694 PASS**, 0 fallos/omitidas, 140.7 s; [full-v4-tests.log](evidence/full-v4-tests.log). Comando equivalente al perfil: `node --test --test-concurrency=1 test/v4*.test.js`; ejecución serial para aislar las instancias Chrome.
- Gobierno estricto y perfil: PASS; [governance-gate.log](evidence/governance-gate.log). Historia LISTA: [story-gate.log](evidence/story-gate.log). Nombre CP3 ajustado al patrón requerido por el verificador.
- `git diff --check`: PASS. Las seis capturas de features anteriores regeneradas por sus tests se restauraron a la base; se conservan únicamente las capturas de esta feature.

## TRUST 5

| Dimensión | Evidencia y criterio |
|---|---|
| Tested | 13 pruebas nuevas y 694/694 de la suite completa. RED/GREEN y revisión visual ejecutados. |
| Readable | Copia en español; módulos y selector explícitos; propuesta, incorporación y aprobación distinguidas. |
| Unified | Usa GET, permisos, `stageProgress`, revisión de propuesta y `chat.guide` existentes; sin dependencia nueva. |
| Secured | UUID/caso/versión y `current` del servidor; mismo actor/caso; sin POST por mostrar guía; HTML sellado intacto y copia externa sin acceso interno. Fixtures sintéticos. |
| Trackable | Historia LISTA, aprobación citable, CP0–CP5, logs RED/GREEN, checkout aislado y receta de publicación. |

## Release

[Publicación confirmada](evidence/deployment-result.json) del commit `9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5`, el 8 de diciembre de 2026 a las 03:50 America/Cancun (08:50 UTC). `prepare` y `cutover` terminaron correctamente: respaldo verificado de 54 archivos, datos/configuración preservados, jobs y Hermes sin ejecuciones activas al corte, extractor/People/V3/V2 intactos, misma política egress y cinco servicios healthy. El rechazo SSH previo quedó superado y se conserva como antecedente.

Smoke público **7/7 PASS**; cinco assets servidos por HTTP coinciden por SHA-256 con el commit revisado. [UAT corporativa de solo lectura](evidence/production-uat-readonly.md): apertura automática del reporte vigente existente, cuatro pasos, pendientes operativos, ayuda de Hermes preparada sin envío y cierre del chat con retorno del foco. La reapertura adicional en producción fue interrumpida por un cambio de pestaña del usuario; permanece cubierta por la integración local. No se regeneraron expedientes productivos para validar.

Excepcion TDD: documentación, guion, capturas y runner operativo de preparación. El código productivo se verifica con las pruebas indicadas. El paquete central no se modificó: no corresponde regenerar adaptadores ni publicar el marco.
