# Validación (CP4)

**Status:** en curso (desarrollo por entregas E1→E6)
**Feature:** v4-azure-import-enriquecimiento-inicial
**Plan:** `cp3-implementation-plan.md`
**Excepción Ready:** D-07 del decision-log (arranque autorizado por el solicitante; CP5 no cierra sin Estrella)

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T01/T02-test (E1 bóveda + ingesta) | RED | `node --test test/v4-vault-ingest.test.js` (con esqueleto sin comportamiento en `src/onboarding-v4/vault-ingest.js`) | `tests 4 / pass 0 / fail 4` — los 4 casos fallan por aserciones (`AssertionError`), no por sintaxis: sin procedencia, sin original, sin resumen de ingesta, sin control de acceso |
| T01/T02-impl | GREEN | `node --test test/v4-vault-ingest.test.js` | `tests 4 / pass 4 / fail 0` — original inmutable con huella descargable, `origin` con `attachmentUrl`/`sourceRef`/workItem, fuente nueva en la selección, extracción `ready` tras drain, idempotencia por adjunto (`skipped-existing`), fallo de descarga con `errorCode:'attachment-limit'` sin detener el resto, 403 sin editor y 409 `source-required` sin fuente Azure |
| Regresión V4 tras E1 | GREEN | `npm run test:v4` | `tests 484 / pass 484 / fail 0` (2026-12-03) |
| T03/T04/T05/T06-test (E2 disparo + config) | RED | `node --test test/v4-enrich-config.test.js test/v4-auto-enrich.test.js` (con esqueletos vacíos en `enrich-config.js` y `auto-enrich.js`) | `8 tests / pass 0 / fail 8` — todos por aserción (`ERR_ASSERTION`): 404 en `/api/admin/enrich-config` (esperado 200/403), configuración vacía, sin corridas automáticas, causa `azure-imported` sin dedupe |
| T03/T04/T05/T06-impl | GREEN | `node --test test/v4-enrich-config.test.js test/v4-auto-enrich.test.js` | `8 / 8 pass` — flag ON encola el job inicial con las etapas del preset (`job.cause='azure-imported'`), idempotente por snapshot (`skipped: already-enriched`); Hermes caído → corrida `failed: profile-unavailable`, bóveda lista, import usable y reintento manual completo OK; topes por import/día pausan con motivo visible; modo `diagnose-only` agenda la causa nueva sin job; `QuestionService.schedule` acepta y deduplica `azure-imported`; CRUD versionado con historial+actor, 409 por revisión obsoleta, 400 por preset inválido; 403 fuera de allowlist y 401 sin sesión; por HTTP: retoma (`link-existing`) NO re-dispara y `azure-refresh` re-ingesta sin corrida nueva |
| Regresión V4 tras E2 | GREEN | `npm run test:v4` | `tests 492 / pass 492 / fail 0` (2026-12-03) |

> Nota RED: el primer intento falló con `ERR_MODULE_NOT_FOUND`; se creó el esqueleto vacío
> para que el RED fallara por la razón esperada (regla TDD #1) antes de implementar.
> Durante GREEN se detectó y corrigió una carrera real: las extracciones en segundo plano
> commitean revisiones del caso; la ingesta reintenta con revisión fresca (máx. 5).

## Decisiones de implementación registradas

- La bóveda (C1) reutiliza `ContextFileService`: original inmutable `data/onboarding-v4/context-files/<caso>/<archivo>/<versión>/original` (0600/0700), hash sha256, extracción sin red vía socket y fragmentos citables `FILE-…`. El snapshot Azure no se modifica (su `sourceHash` es evidencia); la procedencia vive en `origin` del archivo y el resumen por adjunto en `state.vaultIngests` (tope 20). Esto satisface BR-09 sin un almacén paralelo; la ruta `data/onboarding-v4/vault/` del CP2 §2.1 queda implementada como `context-files/` existente — anotado para la aprobación de la SPEC (Q-12 confirmó la recomendación; misma garantía, un solo almacén).
- Formatos comunes = lista del extractor (`txt md sql csv json pdf png jpg jpeg webp docx xlsx`); otros → `skipped-unsupported` visible (AC-14).
- `upload()` acepta `origin` opcional; llamadores existentes no cambian.
- E2: el `clientRequestId` sintético es un UUID determinista derivado de `sha256('auto-enrich:'+sourceSnapshotId)` (la SPEC decía `'auto-' + id`, que no cumple el formato UUID exigido por el contrato del ecosistema; misma idempotencia natural). El flag maestro vive en la entidad `enrich-config.json` (apagado por defecto); no se agregó `V4_AUTO_ENRICH_ON_IMPORT` como env duplicado — `V4_ADMIN_ALLOWLIST` sí es runtime (acepta `tid:oid` de SSO o id local). La API usa `GET/PUT`; el chequeo de origen anti-CSRF se extendió a `PUT`. El "Reintentar" humano tras un fallo es el botón normal de enriquecer (no hay endpoint nuevo). — Decisiones pendientes de visto bueno del PO al aprobar la SPEC.
- **Excepción TDD (T07):** la pestaña de configuración (`public/onboarding-v4/admin.html|js`) es interfaz estática sobre la API ya probada; validación manual: página servida con `__V4_BASE__` resuelto, carga restringida por `/api/access.permissions.admin` y guardado vía `PUT` con revisión. Prueba de navegador pendiente de agregarse con las de E3 (UI de indicadores).

## Pendientes de validación

- E2–E6 (tablas RED→GREEN se agregan por entrega).
- ESC-09 UAT con Estrella y smoke de staging (T20) tras E4.
