# Validation (CP4)

**Status:** técnico completo y publicado (`550891b`, 2026-12-02; ver `publication.md`). Pendiente: acta UAT del PO con el piloto SFA (T08 / ESC-17).
**Feature:** onboarding-v4-descubrimiento-azure
**Historia:** `work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md` (LISTA, v2)
**Date:** 2026-12-02
**Base:** `466fb29` (= producción `7ec1dfa` + documentación) · rama `feat/v4-descubrimiento-azure-20261202`

## 1. Test Results

| Suite | Type | Result | Coverage / Notes |
|---|---|---|---|
| `test/v4-discovery-azure-http.test.js` | integration (HTTP) | pass 13/13 | T01–T05: `discovery`, cita, vincular, idempotencia, aceptación vigente, rechazos, concurrencia, «Traer de Azure» |
| `test/v4-discovery-browser.test.js` | e2e (Chrome headless) | pass 1/1 | T06–T07: etiqueta y filtro, panel, URL precargada, vincular, guía, Reporte, PDF por audiencia, cita en la interfaz, permisos, 390 px, NFR-01 |
| `npm run test:v4` | suite completa | **pass 478/478** | `evidence/green-browser.txt` |
| `npm run check:v4` | sintaxis | OK | incluye `discovery.js` y `report.js` |
| T08 UAT ESC-17 | manual | pendiente | Excepción TDD: validación manual del PO con el piloto SFA tras publicar |

### Evidencia TDD (RED -> GREEN)

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01–T05 | RED | `node --test test/v4-discovery-azure-http.test.js` | `ℹ tests 13 · pass 0 · fail 13`: `discovery` undefined; aceptar sin cita → 200; `/azure-link` → 404; el hash cambiaba al agregar la fuente (`evidence/red-http.txt`) |
| T01–T05 | GREEN (intentos) | idem | (a) Ajuste de la prueba al sobre de error existente `{error:{code}}`, sin cambiar expectativas. (b) Hallazgo: «Actualizar fuente» fallaba tras vincular (`invalid-input`) porque `importSnapshot` reutilizaba la fuente con `origin` → **se corrigió la implementación**. (c) Ticket de otro proyecto → 500: el lector V3 lanza 502 sin código → **se corrigió la implementación** buscando primero el ticket (la búsqueda real ya filtra por proyecto) |
| T01–T05 | GREEN | idem | `ℹ tests 13 · pass 13 · fail 0` (`evidence/green-http.txt`) |
| BR-08 en pruebas existentes | GREEN | `node --test test/v4-model.test.js test/v4-question-domain.test.js` | 6 fallas esperadas por el requisito aprobado (aceptar casos sin Azure exige cita) → las aceptaciones de esas pruebas incluyen cita; `33/33` |
| T06–T07 | RED | `node --test test/v4-discovery-browser.test.js` | `AssertionError: discovery case shows badge` (interfaz inexistente). Antes, dos fallos del arnés: navegar solo por hash no recarga (se fuerza recarga) (`evidence/red-browser.txt`) |
| T06–T07 | GREEN | idem | `ℹ tests 1 · pass 1 · fail 0`; capturas `evidence/discovery-*.png` |
| Regresión UI unitaria | GREEN (intentos) | `npm run test:v4` | 13 fallas: `ReferenceError: location is not defined` al renderizar en Node → **se corrigió la implementación** (`globalThis.location?.origin`) |
| Suite completa | GREEN | `npm run test:v4` | **478/478** |

## 2. Findings

| ID | Severity | Description | Status |
|---|---|---|---|
| FND-001 | med | `sourceDigest` (marca de reconciliación al guardar) también contaba todas las fuentes: tras vincular, guardar la ficha sin cambios habría creado una versión nueva | fixed: usa las mismas referencias de aprobación que `functionalHash` (ADR-010 §2) |
| FND-002 | med | Reutilizar la fuente vigente en `azure-refresh` arrastraba `origin` y la acción la rechazaba | fixed: `importSnapshot` descarta la marca al reutilizar |
| FND-003 | low | Ticket de otro proyecto respondía 500 | fixed: búsqueda previa acotada al proyecto + comparación defensiva |
| FND-004 | low | El filtro «Sin Azure» en el cliente fallaría con la paginación de 20 | fixed: parámetro aditivo `discovery=1` en `GET /api/cases` (decision-log) |

## 3. Security Review

- [x] Sin secretos hardcoded (la URL de Azure es la del proyecto ya público en el código).
- [x] Inputs validados: `workItemId` entero positivo, campos exactos, rol editor, aceptación vigente, proyecto, unicidad, idempotencia.
- [x] Logs sin datos privados: la auditoría guarda actor, fecha e ID del ticket.
- [x] Sin escritura en Azure: solo `search`/`read` del lector existente (la prueba lo verifica con el doble).

## 4. TRUST 5

Ejecutado el 2026-12-02 sobre los cambios staged (`/trust5`, revisión aislada): **PASA**.
`check:v4` OK, `test:v4` 478/478, `verify-governance --feature --strict` OK (con la raíz del marco), `verify-story` LISTA.

- [x] Tested
- [x] Readable
- [x] Unified
- [x] Secured
- [x] Trackable (pendiente solo el commit)

Observaciones (ninguna bloquea):
1. baja — 403 de la política de importación se mostraba como «otro proyecto» → **corregido**: `work-item-not-allowed` con mensaje propio.
2. baja — `risk-register.md` y `cp5-closure.md` siguen en plantilla → se completan en el cierre CP5.
3. nit — validación defensiva de `sourceRefs` en `source-link-discovery` → **corregido**.
4. nit — organización y proyecto de Azure repetidos en el cliente (`discovery.js`), igual que en otros módulos del front → aceptado.

## 5. Waivers

Ninguno.

## 6. Advance Decision

- Decision: advance — publicar (PO: «haz commit y publica», 2026-12-02). Cierre CP5 tras la UAT.

## Gate CP4 -> CP5

- [x] Resultados de pruebas registrados, con evidencia TDD RED -> GREEN.
- [x] Hallazgos clasificados por severidad.
- [x] Seguridad revisada.
- [x] TRUST 5 completo o waiver aprobado.
- [x] Decision de avance tomada por accountable.
