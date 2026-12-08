# CP2 — Contrato aprobado de guía posterior al enrich

**Status:** approved — APROBADO
**Feature:** enrich-agent-handoff · **Product:** dashboardma · **Owner:** Product · **Date:** 2026-12-08
**Historia:** ../../stories/2026-12-08-enrich-agent-handoff.md
**Aprobación:** Rogelio García, solicitante/PO, conversación Codex 2026-12-08: «sigue  con todo no hay condicion», tras aprobar el diseño y contrato. Habilita su implementación y validación; no sustituye evidencia de release.

## 1. Problema, usuarios y objetivo

El resultado publicado no conduce al participante por las decisiones operativas del expediente. La guía debe permitir llegar a su siguiente acción válida sin duplicar generación, perder borradores o conceder permisos. Roles y límites: historia §6.

## 2. Alcance y requisitos funcionales

| ID | Contrato | AC / prueba prevista |
|---|---|---|
| REQ-01 | Converger finalización automática y manual. Antes de presentar, consultar la versión por API existente y exigir `published`, `current=true`, identidad vigente y caso activo coincidente. Una apertura automática por actor/caso/reportId/sesión; reapertura explícita permitida. | AC-01 / `opens_current_report_handoff_once` |
| REQ-02 | Mostrar fuentes/propuesta y acceso a incorporación existente. Después de incorporación explícita, recargar vista y ordenar pendientes desde `stageProgress`/permisos. No persistir preguntas ni aceptar criterios al navegar. | AC-02 / `handoff_uses_operational_state` |
| REQ-03 | Posponer/reabrir; no cubrir diálogo abierto ni interrumpir edición. Conservar borradores y descartar respuestas de actor/caso anterior. | AC-03, AC-07 / `preserves_deferred_guide_and_drafts`, `ignores_previous_case_response` |
| REQ-04 | «Guíame con Hermes» reutiliza `chat.guide`: prepara orientación sobre pendiente vigente, no envía; si hay borrador, conservarlo y mostrar sugerencia separada. | AC-04 / `guides_without_sending` |
| REQ-05 | Reportes internos nuevos incorporan tarjeta «Continuar con guía» con UUID conocido y versión. Históricos no se reescriben; el caso usa su versión vigente. Copias externas excluyen metadata/CTA interna. | AC-05, AC-06 / `links_new_report_to_same_case`, `preserves_report_access_boundaries` |
| REQ-06 | Estado obsoleto/error/permiso insuficiente presenta orientación limitada o reconsulta; nunca éxito vigente. Las acciones de asignación, revisión y entrega siguen sujetas a gates existentes del backend. | AC-06/07/08 / `rejects_stale_or_uncertain_report`, `respects_gates_keyboard_mobile` |

## 3. Datos y navegación propuestos

- No se crea endpoint. Lecturas: `GET /api/cases/:caseId/discovery-reports/:reportId`, listado de versiones, vista del caso y permisos existentes; prefijo `/dashboard/onboarding-v4`.
- `report.current` proviene del backend y sus hashes de funcional/contexto. Ante `false` o indeterminado, no activar guía de éxito; ofrecer consultar versión vigente. Revalidar al reabrir y antes de orientar una acción.
- Metadata nueva de plantilla interna: `handoff={caseId,reportId,caseUrl}`. URL propuesta: `/dashboard/onboarding-v4/?guideReport={reportId}#case/{caseId}/context`; validar UUID y correspondencia por backend antes de usarla. Es una ampliación de navegación aprobada en Q-01, implementada y publicada; evidencia en CP4.
- Estado UI propuesto: `sessionStorage`, clave lógica actor/caso/reportId y valor `shown|deferred`; sin fuentes, mensajes, nombres ni contenido del expediente. Si no está disponible, memoria de pestaña; no hay sincronización entre dispositivos.
- Incorporación/decisiones reutilizan contratos existentes, revisión esperada, selección/hash y confirmación humana. Mostrar una guía no produce escrituras de negocio ni llamadas de inferencia.

## 4. No funcionales, seguridad y riesgos

NFR-01: teclado, foco visible/restaurado y 390 px sin overflow. NFR-02: cero aperturas duplicadas por sondeo y cero respuestas cruzadas entre casos/actores. NFR-03: no ampliar autorizaciones ni exponer metadata interna en copias externas.

Lectura de reporte no implica acceso al caso. Un lector sin acceso operativo conserva su reporte y recibe orientación informativa; no se solicitan ni muestran recursos privados del expediente tras una denegación. No se cambia autenticación. Revisión focal de seguridad en CP4 sobre CTA/metadata y sanitización existente; si exige cambiar el modelo de permisos, detener y ampliar contrato/ADR antes de implementar.

Riesgos: base de código desactualizada, resultado obsoleto y edición de reportes sellados. Mitigación: usar base verificada, comprobar `current` y emitir nuevas versiones sin alterar archivos/hash anteriores.

## 5. RACI y capas

Accountable: Product. Responsible: frontend/backend. Consulted: QA y responsable de permisos para revisión de regresión. Informed: equipo de demo. Capas: `frontend` (HTML/CSS/JavaScript) y `backend` (Node ESM; datos/plantilla del reporte).

## 6. Criterios de aceptacion, diseño y gates

[Prototipo/flujo](design/demo.html), [notas](design/README.md). AC-01…AC-08, ESC-01…ESC-08 y DS-01…DS-08 se definen en historia §11–14; aceptados por el PO; ejecución documentada en CP4. [Plan RED/GREEN y Repo Paths](cp3-implementation-plan.md).

- [x] PO aprueba Q-01, historia, diseño y este contrato con cita/canal.
- [x] `verify-story` confirma LISTA después de aprobación auténtica.
- [x] Antes de código, pruebas RED y tareas por capa; GREEN, TRUST 5 y gates del perfil documentados en CP4.
- [ ] Regeneración de un reporte productivo/publicación solo con autorización correspondiente; ninguna se realizó en este paquete de preparación.
