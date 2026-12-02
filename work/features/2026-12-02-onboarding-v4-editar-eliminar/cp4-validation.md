# Validation (CP4)

**Status:** técnico completo (T01–T03). Pendientes humanos: acta UAT del PO (T04 / ESC-09), ratificación de CP1/CP2 y TRUST 5.
**Feature:** onboarding-v4-editar-eliminar
**Historia:** `work/stories/2026-12-02-onboarding-v4-editar-eliminar.md` (LISTA)
**Date:** 2026-12-02

## Evidencia TDD (RED → GREEN)

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| T01 borrado lógico de requerimientos (solo quien lo creó, 410, guía, reimportar Azure) | RED | `node --test test/v4-case-delete-http.test.js` | `✖ case_delete_only_by_creator_and_hidden_everywhere` · `AssertionError: Expected values to be strictly equal` (no existía `canDelete` ni la ruta `/delete`) |
| T01 | GREEN | idem | `✔ case_delete_only_by_creator_and_hidden_everywhere` |
| T02 renombrar, cambiar enlace, retiro lógico de fuentes | RED | `node --test test/v4-context-edit-delete-http.test.js` | `404 not-found «Acción no disponible.»` en `/context/files/:id/rename` (ruta inexistente) |
| T02 | GREEN (intentos) | idem | (a) `500 server-error`: la respuesta exigía `fileId`/`urlId` → **se corrigió la implementación** (los resultados devuelven esas claves). (b) Ajustes de la prueba, no de la expectativa: `example.invalid` es rechazado por la política de enlaces públicos → se usa `example.org`; subir no agrega solo al contexto (comportamiento vigente) → la prueba selecciona explícitamente; el id del enlace nuevo está en `r.body.url.id`; `409` por la revisión que avanza durante la extracción → reintento con revisión fresca, igual que la interfaz |
| T02 | GREEN | idem | `ℹ pass 1 ℹ fail 0` (estable en 3 corridas) |
| T03 interfaz — render (menú «⋯», nombre visible, ocultar retiradas, «fuente eliminada», «⋯» en la cola) | RED | `node --test test/v4-edit-delete-ui.test.js` | primero `SyntaxError: … does not provide an export named 'refLabel'`; tras exportar, RED funcional: `✖ renderQueue offers a ⋯ actions button per row` |
| T03 render | GREEN | idem | `ℹ pass 3 ℹ fail 0` |
| T03 interfaz — navegador real (ESC-01, 02, 03, 06, 07, 08, link directo, 390 px) | RED | `node --test test/v4-edit-delete-browser.test.js` | La prueba se escribió con la interfaz ya construida (excepción parcial declarada: el RED funcional de T03 es el de render). Fallos del arnés, no del producto: `Browser wait: logged in ba` (navegar solo por hash no recarga) y `Browser wait: two sources with ⋯` (la app solo lee el hash al arrancar) → se abre el expediente desde la lista, como una persona |
| T03 navegador | hallazgo | idem | `Browser wait: file removed from list` con «La versión cambió; actualiza el contexto antes de guardar.»: tras «Cambiar enlace», la lectura del enlace nuevo avanza la revisión y el primer «Eliminar de V4» llega con revisión vieja. Es el comportamiento vigente de **todas** las escrituras de contexto (recarga y pide repetir). No se cambió: ver decisión pendiente D-01. La prueba repite la confirmación como lo haría la persona |
| T03 navegador | GREEN | idem | `✔ edit/delete browser flow … (2780 ms)`. Capturas en `evidence/uat/` |
| Suites | GREEN | `npm run check:v4`, `node --test --test-concurrency=1 test/v4*.test.js` | exit 0 · **379/379** (`evidence/suite-v4-sequential.txt`) |
| T04 UAT ESC-09 | pendiente | manual | `Excepcion TDD: validación manual` (acta del PO en escritorio y 390 px) |

## Decisiones registradas

1. Renombrar usa `displayName`: `entity.name` alimenta `manifest.hash` del catálogo; así no cambia ninguna huella, versión ni selección (AC-02).
2. Cambiar enlace crea una entidad nueva y retira la anterior: la huella de las capturas históricas depende de `originalUrl` y no debe alterarse (AC-03).
3. Las fuentes retiradas se conservan en los registros (no seleccionables) para que grafos, propuestas y citas sigan resolviendo; las citas muestran «fuente eliminada» (AC-05).
4. El requerimiento eliminado se mueve a `cases-deleted/` (recuperable por operación); el link directo responde 410 y la interfaz vuelve a la lista con el aviso (AC-08).

## Decisiones pendientes (para el PO)

- **D-01 — Repetir la acción tras «La versión cambió».** Qué: si una lectura en segundo plano termina justo antes de Renombrar/Eliminar, la primera confirmación devuelve 409 y hay que pulsar otra vez. Por qué: es el patrón vigente de todas las escrituras de contexto (seleccionar, adjuntar), no algo nuevo de esta historia. Recomendación: dejarlo así en esta entrega y, si molesta en la UAT, abrir un FTD para que la interfaz reintente una vez con la revisión fresca.

## Gate CP4

- [x] Pares T01–T03 con RED → GREEN (excepción parcial de T03 navegador declarada arriba).
- [x] Suite V4 completa en verde en secuencia; `check:v4` OK.
- [ ] Acta UAT del PO (ESC-09).
- [ ] TRUST 5 antes del cierre.
