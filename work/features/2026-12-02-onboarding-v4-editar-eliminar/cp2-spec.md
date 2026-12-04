# Spec (CP2)

**Status:** ratificado
**Ratificación:** Ratificado por el PO el 2026-12-02 en la sesión de Claude Code (respuesta a la pregunta de cierre): «Ratifico y agrega los NFR (Recomendado)».
**Feature:** onboarding-v4-editar-eliminar
**Date:** 2026-12-02

Criterios aceptados: historia, secciones 11–14.

## Requirements

- REQ-001: `POST /api/cases/{id}/context/files/{fileId}/rename` y `/context/urls/{urlId}/rename` `{expectedRevision, clientRequestId, name}`. Solo editor. Cambia el nombre de la entidad sin tocar versiones, hashes ni selección.
- REQ-002: `POST /api/cases/{id}/context/urls/{urlId}/replace` `{expectedRevision, clientRequestId, url}` → actualiza el URL de la entidad para lecturas nuevas y crea una captura nueva que sustituye a la anterior en la selección; las capturas previas conservan su URL.
- REQ-003: `POST /api/cases/{id}/context/(files|urls)/{id}/delete` `{expectedRevision, clientRequestId}` → marca `deletedAt` y `deletedBy`; quita sus sourceIds de la selección; cancela sus trabajos pendientes; la proyección ya no lo lista; los trabajos tardíos no publican; registra auditoría. Idempotente.
- REQ-004: La proyección expone las fuentes retiradas solo como referencia histórica (`retired:true`) para que las citas muestren «fuente eliminada»; no son seleccionables.
- REQ-005: `POST /api/cases/{id}/delete` `{expectedRevision, clientRequestId, confirmTitle}` → solo `createdBy`. Mueve el expediente a un almacén interno de eliminados (borrado lógico). Desaparece de listados, la guía y la detección de «ya importado». `GET /api/cases/{id}` responde 410 `case-deleted`.
- REQ-006: El listado incluye `canDelete` por fila (`createdBy === actor`).
- REQ-007: Editar título e iniciativa desde la lista usa `POST /api/cases/{id}/functional` (sin cambio de contrato).

## Non-Functional Requirements

| ID | Requisito | Verificación |
|---|---|---|
| NFR-01 | Menús «⋯», formularios y confirmaciones sin desborde horizontal a 390 px | `test/v4-edit-delete-browser.test.js` (`scrollWidth === 390`) |
| NFR-02 | Renombrar, cambiar enlace, eliminar fuente y eliminar requerimiento son idempotentes por `clientRequestId` y rechazan revisión obsoleta (409) | `test/v4-context-edit-delete-http.test.js`, `test/v4-case-delete-http.test.js` |
| NFR-03 | Renombrar no cambia versiones, `contentHash` ni la selección del contexto | `test/v4-context-edit-delete-http.test.js` (AC-02) |

## Security

- Editor para archivos (como hoy); `createdBy` para eliminar requerimientos, validado en el servidor; Origin en POST.

## Acceptance Criteria → Test

| AC | Test |
|---|---|
| AC-01..AC-06 | `context_sources_rename_replace_delete` (HTTP) + `edit_delete_browser_flow` |
| AC-07 | `edit_delete_browser_flow` |
| AC-08..AC-10 | `case_delete_only_by_creator_and_hidden_everywhere` (HTTP) + navegador |
| AC-11 | UAT ESC-09 |
