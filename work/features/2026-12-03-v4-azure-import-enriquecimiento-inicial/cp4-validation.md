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

> Nota RED: el primer intento falló con `ERR_MODULE_NOT_FOUND`; se creó el esqueleto vacío
> para que el RED fallara por la razón esperada (regla TDD #1) antes de implementar.
> Durante GREEN se detectó y corrigió una carrera real: las extracciones en segundo plano
> commitean revisiones del caso; la ingesta reintenta con revisión fresca (máx. 5).

## Decisiones de implementación registradas

- La bóveda (C1) reutiliza `ContextFileService`: original inmutable `data/onboarding-v4/context-files/<caso>/<archivo>/<versión>/original` (0600/0700), hash sha256, extracción sin red vía socket y fragmentos citables `FILE-…`. El snapshot Azure no se modifica (su `sourceHash` es evidencia); la procedencia vive en `origin` del archivo y el resumen por adjunto en `state.vaultIngests` (tope 20). Esto satisface BR-09 sin un almacén paralelo; la ruta `data/onboarding-v4/vault/` del CP2 §2.1 queda implementada como `context-files/` existente — anotado para la aprobación de la SPEC (Q-12 confirmó la recomendación; misma garantía, un solo almacén).
- Formatos comunes = lista del extractor (`txt md sql csv json pdf png jpg jpeg webp docx xlsx`); otros → `skipped-unsupported` visible (AC-14).
- `upload()` acepta `origin` opcional; llamadores existentes no cambian.

## Pendientes de validación

- E2–E6 (tablas RED→GREEN se agregan por entrega).
- ESC-09 UAT con Estrella y smoke de staging (T20) tras E4.
