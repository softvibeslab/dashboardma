# CP2 — Contrato del visor de adjuntos
**Status:** approved
**Aprobación:** «hazlo y publicalo» — solicitante/PO, conversación Codex 2026-11-27. Transcribe el contrato v1 presentado antes de esa respuesta; no amplía el alcance.
**Historia:** [Historia aprobada](../../stories/2026-11-27-onboarding-v4-attachment-viewer.md).
## Contrato
GET `/api/cases/:caseId/sources/:sourceId/items/:workItemId/attachments/:attachmentIndex?mode=preview|download` bajo el basePath V4. Autenticación actual, fuente por ID exacto y autorización vigente del catálogo antes de recuperar datos. URL resuelta en servidor exclusivamente desde vínculo AttachedFile del snapshot raíz/hijo; sin URLs arbitrarias del navegador. Credenciales solo en servidor, destino Azure validado, query reconstruida y redirects rechazados.
Bytes en éxito; tipo verificado, nombre saneado, private/no-store y nosniff. Preview de texto UTF-8 limitado a 1 MiB y 500.000 caracteres; PDF/PNG/JPEG/WebP y descargas a 20 MiB; timeout 30 s. Otros formatos: descarga, no preview. HTML/SVG no ejecutables. PDF en contexto aislado y respaldo abrir/descargar si falta soporte nativo; sin Range requerido. Sin persistencia binaria ni mutaciones funcionales. Se distingue original consultado ahora de texto extraído del snapshot.
Errores: 401 sesión, acceso/no encontrado según V4, 404/410 original no disponible cuando sea verificable, 413 límite, 415 sin preview, 502 fuente fallida, 503 sin integración. No inventar si Azure no distingue falta de acceso y borrado.
Abrir origen en Azure abre el work item exacto raíz/hijo mediante enlace humano validado. No inventar adjuntos por nombres en comentarios. Ver/descargar nunca cambia la cobertura IA.
## Requisitos no funcionales y Seguridad
NFR-001: mismos permisos vigentes y credenciales solo en servidor; contenido no ejecutable y MIME verificado.
NFR-002: límites efectivos, cancelación y timeout de la historia aprobada; sin descarga anticipada al abrir Contexto.
NFR-003: lector utilizable a 390 px, cierre por teclado y foco restaurado; fuentes y borradores preservados.
## Criterios de aceptacion y pruebas
AC-01/AC-02: tarjetas, procedencia y texto literal — `test/v4-attachment-cards.test.js`.
AC-03/AC-04/AC-05/AC-06: bytes, formatos, permisos, proveedor y límites — `test/v4-attachments-http.test.js` y `test/v4-attachments.test.js`.
AC-07/AC-08: conservación de fuentes/borradores y navegación accesible — pruebas anteriores y `test/v4-attachment-viewer-browser.test.js`.
Requisitos REQ-001…REQ-006 del CP1; criterios, escenarios y datos completos en historia aprobada. ADR-006 documenta la lectura a demanda ya aprobada.
## Repo Paths
Backend `src/onboarding-v4/attachments.js`, `server.js`; frontend `public/onboarding-v4/context.js`, `attachment-viewer.js`, `app.js`, `styles.css`/CSS específico; pruebas `test/v4-attachment*.test.js`; manual `docs/onboarding-v4/wiki/user-guide.md`.
