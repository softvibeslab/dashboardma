# FTD: «Ir» de la guía muestra «Cannot read properties of null (reading 'case')»

**Status:** done
**Lane:** FTD
**Author:** Claude (Claude Code)
**Branch:** feat/v4-guia-inicio-20261202
**Date:** 2026-12-02
**Ticket:** Reporte del PO en conversación (URL `#case/e497aca0…/functional`)
**Historia (opcional):** `work/stories/2026-12-02-onboarding-v4-guia-inicio.md` (AC-03)

## Claridad

- **Solicitud:** «me sale este error Cannot read properties of null (reading 'case')».
- **Entendimiento:**
  - Los botones «Ir» de la guía llevan el atributo `data-tab`.
  - El manejador global de `app.js:214` intercepta todo `[data-tab]` como cambio de pestaña del expediente abierto.
  - Desde la bandeja no hay expediente abierto (`state.view` es `null`): de ahí la excepción, mostrada como aviso de error.
  - La guía abre el expediente de todos modos.
- **Hecho cuando:** pulsar «Ir» desde la bandeja y desde un expediente abre el destino sin ningún aviso de error, y la prueba de navegador lo verifica.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la causa está identificada en el código | — | Respondida |

## Intencion

Que «Ir» funcione limpio, como define AC-03.

## Alcance

- Incluye: renombrar el atributo de la guía a `data-guide-tab` y agregar en la prueba de navegador la aserción de que no aparece ningún aviso de error.
- No incluye: cambios en `app.js`, contratos ni backend.
- Capa: frontend.

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato.
- [x] Sin esquema.
- [x] Sin auth ni datos sensibles.
- [x] Sin dependencias.
- [x] Sin ADR.
- [x] Menos de 2 días.

## Checklist (tests primero)

- [x] T01-test: `test/v4-guide-browser.test.js` comprueba que, tras «Ir» desde la bandeja, no hay aviso de error. Hecho cuando FALLA mostrando el error.
- [x] T01-impl: usar `data-guide-tab` en `guide.js`. Hecho cuando PASA.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-guide-browser.test.js` | `AssertionError: no error notice after «Ir» from the queue` (reproduce el reporte) |
| T01 | GREEN | idem | ✔ (Ir desde la bandeja y desde un expediente, sin avisos de error). Suite V4 secuencial 373/373; `check:v4` OK; 0 colisiones de atributos `data-(action|open|scope|tab|remove)` en `guide.js` y `my-areas.js` |

## TRUST 5 (alcance FTD)

- [x] Tested: RED → GREEN y suite completa.
- [x] Readable: un atributo propio de la guía, sin lógica nueva.
- [x] Unified: mismo prefijo `data-guide-*` que el resto de la guía.
- [x] Secured: sin cambios de superficie.
- [x] Trackable: commit con referencia a este FTD.

## Siguiente

Publicar como hotfix solo de la web V4.

## Validación del PO

- 2026-12-04: el PO probó «Ir» de la guía en producción (`8ffcffd`) dentro del recorrido de la guía y respondió «acta OK» — conversación con el agente (Claude Code), 2026-12-04. El error ya no aparece.
