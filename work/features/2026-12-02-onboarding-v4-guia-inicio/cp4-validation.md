# Validation (CP4)

**Status:** técnico completo para F1 y F2. Pendientes humanos: acta UAT del PO y ratificación de CP1/CP2.
**Feature:** onboarding-v4-guia-inicio
**Date:** 2026-12-02

## Evidencia TDD (RED → GREEN)

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| T01 reglas (prioridad, parser, «importar», límite) | RED | `node --test test/v4-guide-unit.test.js` | `ERR_MODULE_NOT_FOUND … src/onboarding-v4/guide.js` |
| T01 | GREEN | idem | 4/4 ✔ (luego 5/5 con la paridad del cliente) |
| T02–T05 (estado, lookup, idempotencia, límite) | RED | `node --test test/v4-guide-http.test.js` | `404 Ruta no disponible` en `/api/guide/state` y `/api/guide/azure/lookup` |
| T02–T05 | GREEN (1er intento) | idem | 2 fallos analizados: (a) el caso 12 tenía una respuesta heredada (`legacy-answer`) que V4 acepta, y la regla la contaba como pendiente → **se corrigió la implementación** (pendiente = `pending-answer`/`draft`/`reconfirmation`); (b) la expectativa de la búsqueda «sintética» decía 3 resultados, pero DS-03 de la historia define 2 → **se corrigió la expectativa de la prueba** (regla TDD 4: la expectativa estaba mal; queda registrado aquí) |
| T02–T05 | GREEN | idem | 4/4 ✔ |
| T06 interfaz (panel, Ir, Ocultar, asistente, «importar», ambigüedad, existente, link ajeno, no editor, 390px) | RED | `node --test test/v4-guide-browser.test.js` | `Browser wait: guide opens with 3 suggestions` (no existía el panel) |
| T06 | GREEN (1er intento) | idem | `Browser wait: azure assistant`. El fixture deja a dev con el pendiente «Configura tus áreas», así que no está «sin pendientes»; la guía actuó según BR-01 (ofrece «Traer de Azure» sin abrir el asistente solo). Se ajustó la prueba para pulsar «Traer de Azure», sin cambiar el producto |
| T06 | GREEN | idem | ✔ (2,1 s). Capturas en `evidence/uat/` |
| Suites | GREEN | `npm run check:v4`, `npm run test:people`, `node --test --test-concurrency=1 test/v4*.test.js` | OK · 27/27 · **373/373** (`evidence/suite-v4-sequential.txt`) |
| NFR-02 rendimiento | medido | `node /tmp/guide-perf.mjs` (200 expedientes sintéticos) | p50 **33 ms**; primera llamada 136 ms (< 500 ms). `evidence/perf-guide-state.json` |
| T07 UAT ESC-12 | pendiente | manual | `Excepcion TDD: validación manual` (acta del PO) |

## Decisiones registradas

1. «legacy-answer» no cuenta como pendiente: es consistente con los bloqueos de V4, que la aceptan.
2. La organización y el proyecto de Azure se toman de `onboarding-v3/azure-links.js` (se exporta `azureScope`, de forma aditiva). No se duplica la configuración.
3. En móvil se oculta la etiqueta «Espacio interno compartido» de la barra superior para que quepa «Mi siguiente paso» sin desbordar; el aviso de modo sigue visible.
4. El modal «Nuevo requerimiento» se extrajo a `showNewCase()` para reutilizarlo desde la guía, sin cambio de comportamiento.

## Gate CP4

- [x] Pares T01–T06 con RED → GREEN.
- [x] Suites completas en verde; NFR-02 medido.
- [ ] Acta UAT del PO (ESC-12).
- [ ] TRUST 5 antes del cierre.
