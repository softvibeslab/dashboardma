# FTD: Scroll del progreso del análisis

**Status:** done
**Lane:** FTD
**Author:** Codex
**Branch:** fix/v4-analysis-scroll-20261204
**Date:** 2026-12-04
**Ticket:** Solicitud del usuario en Codex
**Historia (opcional):** N/A

## Claridad

- **Solicitud:** «agra scroll a este popup», con captura del popup Progreso del análisis.
- **Entendimiento:** Limitar la altura del popup al espacio visible y permitir recorrer su contenido dentro del modal, conservando el título y el cierre visibles.
- **Hecho cuando:** El contenido largo se desplaza hasta sus últimas acciones en escritorio y pantalla pequeña; título y cierre siguen visibles; el modal sin contenido largo conserva su altura natural.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la solicitud es clara | Ajuste visual autorizado en la conversación | Respondida |

## Intencion

Permitir consultar todas las etapas y acciones del análisis cuando el contenido supera la altura disponible.

## Alcance

- Incluye: CSS exclusivo del popup que contiene `[data-analysis-host]`.
- No incluye: otros hallazgos QA, cambios de análisis, contratos o datos.
- Capa: frontend (HTML/CSS/JavaScript).
- Base: release productiva bcc3edb4a7bb67f870d6a85c88f3074fffa02308, en worktree aislado.

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas.
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Checklist (tests primero)

Excepcion TDD: ajuste puramente visual de altura y overflow CSS; validación de layout en navegador con contenido sintético largo/corto y suite existente.

- [x] T01-verify: verificar altura limitada, desplazamiento hasta la última acción y cierre visible en escritorio y móvil.
- [x] T01-impl: aplicar scroll interno únicamente al popup del análisis.
- [x] T02-verify: ejecutar `npm run check:v4`, `npm run test:v4` y gate de gobernanza; suite completa verificada en serie tras timeouts en paralelo.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | Inspeccion | CSS y markup de la release base | El diálogo tiene max-height:90vh; su host de análisis carece de scroll interno. |
| T01 | Layout | `node work/features/2026-12-04-v4-analysis-progress-scroll/evidence/validate-layout.mjs` | PASS: 1440×900, 1366×500, 390×844, 320×568 y 390×300; contenido largo/corto, acciones finales visibles, cabecera/cierre visibles, sin overflow horizontal, scroll 120→120 tras repintado y otro modal sin cambios. |
| T01 | Revision visual | Capturas `long-end-390x300.png` y `long-top-1440x900.png` | Título/cierre visibles y acciones alcanzables; altura ajustada al viewport. |
| T02 | Check | `npm run check:v4` | PASS, exit 0; salida en `evidence/check-v4.log`. |
| T02 | Suite inicial | `npm run test:v4` | 680 PASS / 1 FAIL de 681; timeout del toast en preguntas, ajeno al modal. Salida conservada en `evidence/test-v4.log`. |
| T02 | Recheck | `node --test test/v4-questions-browser.test.js` | PASS 1/1 sin cambios al código ni a la prueba; salida en `evidence/questions-browser-recheck.log`. |
| T02 | Suite paralela repetida | `npm run test:v4` | 679 PASS / 2 FAIL de 681: timeouts en preguntas y generación. Salida en `evidence/test-v4-recheck.log`; sin cambios a código o expectativas. |
| T02 | Suite serial | `node --test --test-concurrency=1 test/v4*.test.js` | PASS 681/681, 0 fallos, 0 omitidos/cancelados; 117.535 s, exit 0. Los dos casos de navegador también pasan. Salida en `evidence/test-v4-serial.log`. |
| T02 | Gobernanza | `bash /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/install/verify-governance.sh . --feature work/features/2026-12-04-v4-analysis-progress-scroll --strict` | Exit 1: gobierno INCOMPLETO por ausencia previa de core/templates/install del harness en el producto. La validación FTD no informa errores. Salida en `evidence/governance.log`. |
| T02 | Gobernanza central | `bash install/verify-governance.sh /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen --feature /Users/rogergv/Documents/SoftvibesLab/dashboardma/.runtime/v4-analysis-scroll/work/features/2026-12-04-v4-analysis-progress-scroll --strict` | PASS, exit 0: metodología, adaptadores y FTD válidos usando el paquete central disponible en el workspace. Salida en `evidence/governance-central.log`. |

El proyecto utiliza el marco central del workspace; la primera invocación contra la raíz del producto no encuentra una instalación local del harness. La segunda invocación valida el marco existente y este FTD sin instalar ni modificar gobierno dentro del producto.

Limitación observada: la suite paralela presenta timeouts de navegador; la misma suite completa pasa en serie. Se conserva toda la evidencia y no se modificaron pruebas ni expectativas. Investigar la sensibilidad a concurrencia queda fuera del ajuste solicitado; no se atribuye una causa raíz sin diagnóstico adicional.

Evidencia reproducible: [script](evidence/validate-layout.mjs), [resultado de layout](evidence/layout-validation.log), [mediciones](evidence/layout-results.json). El script usa Chrome headless aislado, markup y renderer reales, datos sintéticos y el CSS del checkout; no se conecta a producción.

## Repo Paths

- `public/onboarding-v4/styles.css`: siete líneas agregadas para grid de cabecera/cuerpo, límite de altura con `dvh` y overflow del host persistente.
- `work/features/2026-12-04-v4-analysis-progress-scroll/`: alcance y evidencia.

## TRUST 5 (alcance FTD)

- [x] Tested: layout en cinco viewports, check y suite completa 681/681 en serie; excepción TDD declarada y timeouts paralelos registrados.
- [x] Readable: CSS con selectores explícitos.
- [x] Unified: reutiliza el modal y host existentes; otro modal comparado con el CSS base sin diferencias.
- [x] Secured: evidencia sintética, sin secretos ni datos reales nuevos.
- [x] Trackable: solicitud, rama, base y evidencia en esta feature.

## Siguiente

Publicación autorizada por el usuario: «ya publica» (conversación Codex, 2026-12-04). Crear release del cambio validado, preservar la configuración privada vigente y desplegar únicamente onboarding-v4. Comprobar health, smoke público, CSS servido y popup real; registrar resultado y rollback en `publication.md`.
