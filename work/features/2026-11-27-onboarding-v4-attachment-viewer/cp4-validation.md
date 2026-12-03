# CP4 — Validación del visor
**Estado:** validación local y publicación aprobadas; evidencia productiva en CP5.

## Evidencia TDD
| Tarea | Estado | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-attachments-http.test.js` | Ruta inexistente: 404 donde se requieren bytes autorizados; `evidence/backend-red.txt`. |
| T01 | GREEN | `node --test test/v4-attachments*.test.js` | 18/18 aprobadas; `evidence/backend-green.txt`. |
| T01-edge | RED | `node --test test/v4-attachments.test.js` | Nombre Unicode largo y cancelación/stream reproducidos; `evidence/backend-edge-red.txt`. |
| T01-edge | GREEN | `node --test test/v4-attachments*.test.js` | Nombre seguro, timeout/cancelación, revocación y streams pasan en las 18 pruebas. |
| T01-frame | RED | `node --test test/v4-attachments-http.test.js` | Error de adjunto no embebible en su propio visor por frame-ancestors none; `evidence/backend-frame-error-red.txt`. |
| T01-frame | GREEN | `node --test test/v4-attachments*.test.js` | Errores legibles dentro del iframe propio; permisos intactos. |
| T02 | RED | `node --test test/v4-attachment-cards.test.js` | Faltan acciones y origen del hijo; `evidence/frontend-red.txt`. |
| T02 | GREEN | `node --test test/v4-attachment-cards.test.js test/v4-ui-inheritance.test.js` | 13/13 aprobadas; `evidence/frontend-green.txt`. |
| T02-browser | RED | `node --test test/v4-attachment-viewer-browser.test.js` | Cierre diferido borra el diálogo reabierto; `evidence/frontend-browser-red.txt`. |
| T02-focus | RED | `node --test test/v4-attachment-viewer-browser.test.js` | Shift+Tab sale del diálogo; `evidence/frontend-focus-red.txt`. |
| T02-filename | RED | `node --test test/v4-attachment-cards.test.js` | Descarga debe usar el nombre seguro del servidor; `evidence/frontend-filename-red.txt`. |
| T02-browser | GREEN | `node --test test/v4-attachment-viewer-browser.test.js` | 1/1 recorrido Chromium aprobado: originales/extracción, PDF de una página, imagen, Office, errores, foco, móvil y borrador preservado; `evidence/frontend-browser-green.txt`. |

Readiness de historia: PASS antes del primer código, `evidence/story-ready.txt`. Regresión HTTP focalizada: 42/42, `evidence/backend-regression.txt`.

## Observación del navegador
Capturas sintéticas `evidence/screenshots/attachment-desktop.png`, `attachment-mobile.png`, `attachment-pdf.png`, revisadas visualmente por agente raíz: contenido legible y sin desborde. PDF renderiza «Synthetic attachment preview» en una página. El visor nativo está aislado en un target OOPIF de Chromium; `pdf-native-observation.json` registra initialLoadComplete, loadState success y una página, además de comprobar una sola consulta.

Ajustes del harness documentados: la importación Azure devuelve 200 (no necesariamente 201); la expectativa inicial de fixture era incorrecta. El texto PDF no pertenece al DOM/AX del padre: se cambió el mecanismo de observación al target nativo y la captura visual, manteniendo el requisito de contenido renderizado. Esos falsos negativos no se cuentan como RED del producto. Los RED de producto indicados arriba sí reprodujeron comportamiento faltante o defectuoso.

## TRUST 5
- Tested: 18 backend, 13 frontend/regresión y 1 recorrido navegador focalizados PASS; suite completa V4 **258/258 PASS**, cero fallos/omitidas; build y lint del perfil PASS. Ver `evidence/quality-gates.txt`.
- Readable: mensajes y manual en español; código e identificadores en inglés; matriz de formatos explícita.
- Unified: adaptador V4 separado; V2/V3 y sus contratos sin modificación; sin dependencias nuevas.
- Secured: grants antes/después de obtener bytes, fuente íntegra, vínculo exacto, allowlist y query canónica, límites de bytes/tiempo, tipo verificado, HTML descargable sin ejecución; tests negativos PASS.
- Trackable: historia y CP2 aprobados por «hazlo y publicalo»; ADR-006 y evidencia de cada fallo/corrección.

Revisión independiente del backend (18/18 ejecutadas) y del frontend/evidencia: sin hallazgos materiales pendientes. La publicación y comprobación con Azure real están documentadas en CP5; no confundir fixtures o la comprobación interna con una sesión Microsoft humana.

Gobierno estricto y anti-drift PASS: `evidence/governance.txt`. TRUST 5 **PASA**; publicación comprobada. Logs versionados normalizan únicamente espacios finales; salidas originales de pruebas focalizadas permanecen en el workspace principal.
