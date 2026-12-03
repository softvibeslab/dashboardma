# FTD: prueba de plantilla de entrega estable ante recargas

**Status:** done (solo pruebas; no requiere publicación)
**Lane:** FTD
**Author:** RogerDevAndroid
**Branch:** `fix/v4-renombrar-visible-20261202`
**Date:** 2026-12-02
**Ticket:** riesgo de TRUST 5 en `work/features/2026-12-02-onboarding-v4-editar-eliminar/cp4-validation.md`
**Historia (opcional):** N/A

## Claridad

- **Solicitud:** el PO pidió seguir con los pendientes de cierre; entre ellos, dar dueño y solución a la prueba intermitente `test/v4-delivery-template-browser.test.js` (se ofreció corregirla con un FTD).
- **Entendimiento:** solo cambia el arnés de pruebas: `wait()` debe reintentar cuando Chrome responde que el destino navegó o que el contexto de ejecución se destruyó durante una recarga. No cambia código de producto ni expectativas de la prueba.
- **Hecho cuando:** existe un helper de espera tolerante a navegación con prueba propia (RED → GREEN), la prueba de entrega lo usa y la suite V4 pasa.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la solicitud es clara | Corrección del arnés, sin cambio de producto | Respondida |

## Intencion

Que la suite V4 deje de fallar al azar (falló 2 de 3 corridas completas en TRUST 5) por una carrera entre `Page.reload`/`Page.navigate` y `Runtime.evaluate`, para que un rojo vuelva a significar un problema real.

## Alcance

- Incluye: `test-support/cdp-wait.js` (espera que reintenta errores de navegación de CDP), su prueba `test/v4-cdp-wait.test.js`, y su uso en `test/v4-delivery-template-browser.test.js`.
- No incluye: código de producto; otras pruebas de navegador (se pueden migrar después si muestran el mismo síntoma).
- Capa: pruebas de la web V4.

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato.
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorización, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas.
- [x] Sin decisión que amerite ADR.
- [x] Menos de 2 días.

## Checklist (tests primero)

- [x] T01-test: una evaluación que lanza «Inspected target navigated or closed» y luego devuelve `true` se reintenta; un error de otro tipo se propaga — hecho cuando `node --test test/v4-cdp-wait.test.js` FALLA porque el helper no existe o no reintenta.
- [x] T01-impl: `test-support/cdp-wait.js` y uso en la prueba de entrega — hecho cuando la prueba PASA y la suite V4 sigue verde.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-cdp-wait.test.js` | ✖ `test-support/cdp-wait.js must export waitFor` (el helper no existía) |
| T01 | GREEN | `node --test test/v4-cdp-wait.test.js` | ✔ 1/1 (reintenta 2 errores de navegación; propaga `ReferenceError`; mensaje con texto de la página) |
| T01 | GREEN | `node --test test/v4-delivery-template-browser.test.js` ×3 | ✔ 3/3 usando `waitFor` |
| Suite | GREEN | `npm run check:v4`; `node --test --test-concurrency=1 test/v4*.test.js` ×2 | exit 0 · **390/390** y **390/390** (`evidence/suite-v4-run1.txt`, `run2.txt`) |

Excepcion TDD: N/A

## TRUST 5 (alcance FTD)

- [x] Tested: evidencia RED -> GREEN arriba y suite completa en verde.
- [x] Readable: nombres claros, sin codigo muerto.
- [x] Unified: sigue los patrones de la capa.
- [x] Secured: sin secretos ni datos reales; inputs validados si aplica.
- [x] Trackable: commit con referencia a este documento o al ticket.

## Siguiente

Hecho. Si otra prueba de navegador muestra «Inspected target navigated or closed», migrar su `wait()` a `test-support/cdp-wait.js`.
