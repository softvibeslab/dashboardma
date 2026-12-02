# Decision Log

| Date | Decision | Owner | Evidence | Follow Up |
|---|---|---|---|---|
| 2026-12-02 | Opción A: «Pasar a Azure» con formulario precargado + vincular ID; V4 no escribe en Azure. La opción B (crear por API) queda fuera | responsable del producto (PO) | Conversación con el agente; historia §5 | Iniciativa futura si se requiere la opción B (PAT de escritura, ADR, revisión de seguridad) |
| 2026-12-02 | Q-01: vincular desde Descubrimiento conserva la aceptación, sin nueva versión funcional ni reconciliación; `azure-refresh` posterior sigue la regla actual | responsable del producto (PO) | Historia v2 §17 y §22 | ADR en CP2 |
| 2026-12-02 | Q-02: la aprobación es la aceptación funcional existente + cita obligatoria en expedientes en Descubrimiento | responsable del producto (PO) | Historia v2 §17 | Reflejar en CP2 (REQ y AC-06) |
| 2026-12-02 | Q-04: el PDF se genera con la impresión del navegador (estilos de impresión), sin dependencias nuevas | responsable del producto (PO) | Historia v2 §17 | CP2/CP3 |
| 2026-12-02 | Q-03: selector Epic/Feature/User Story con Epic por defecto | responsable del producto (PO) | Historia v2 §17 | CP2 |
| 2026-12-02 | ADR-010 (proposed): acción `source-link-discovery`; la fuente vinculada desde Descubrimiento no entra a `functionalHash`, por lo que la aceptación sigue vigente. Hallazgo: el hash ya incluía las fuentes, así que no bastaba con evitar la nueva versión | agente (propuesta); PO (ratifica en CP2) | `adr-010-discovery-azure-link.md` | Ratificación con CP2 |
| 2026-12-02 | El Reporte se compone en el cliente desde `GET /api/cases/{id}` y `/ecosystem/artifacts`; no se crea `GET /report` (la historia lo marcaba como «nombre propuesto»). Un contrato menos y sin cambio de requisito | agente; PO (ratifica en CP2) | `cp2-spec.md` REQ-006 | — |
| 2026-12-02 | CP1, CP2 y ADR-010 ratificados; inicia CP4 | responsable del producto (PO) | «sigue» en respuesta a la solicitud de ratificación | CP4 |
| 2026-12-02 | Filtro «Sin Azure» en el servidor (`GET /api/cases?discovery=1`, aditivo) en lugar del cliente: el listado se pagina de 20 en 20 | agente (CP4) | `cp4-validation.md` FND-004 | — |
| 2026-12-02 | `/azure-link` busca primero el ticket (la búsqueda real de Azure ya se limita al proyecto) y compara el proyecto antes de leer; ID de otro proyecto → 400 `work-item-foreign` o `work-item-not-found` | agente (CP4) | `cp4-validation.md` FND-003 | — |
| 2026-12-02 | `sourceDigest` también excluye la fuente `discovery-link` (coherente con ADR-010 §2) | agente (CP4) | FND-001; ADR-010 actualizado | — |
