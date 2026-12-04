# CP2 · Especificación

**Feature:** `2026-12-04-v4-reporte-cliente-y-progreso` · **Historia:** HU-V4-2026-011 v2

## REQ-01 Tablero de responsables en el reporte publicado (AC-07, AC-08)

- En la etapa «publicar», `DiscoveryReportService` escribe
  `assignment-boards/manifests/azure-<id>.json` (`onboarding.v4.assignment-board-manifest.v1`):
  - **Ítems:** una entrada por pregunta (`question:<ID>`, área según `questionAreas`) y una por
    subtarea hoja del WBS (`task:<id>`, área de la fila).
  - **Áreas:** se usa el mapa de SFA (`PM→product`, `UX→808175d3-…`, `IN→devops`, `DA→data`,
    `BE→backend`, `FE→frontend`, `AN→mobile`, `QA→qa`, `SE→security`). Un área desconocida
    se asigna a PM.
  - **Personas:** el manifiesto no lleva ninguna.
  - **Escritura:** atómica, con permisos 600.
- El DATA publicado lleva
  `board: {id:'azure-<id>', api:'/dashboard/onboarding-v4/api/assignment-boards/azure-<id>'}`.
- La CSP de `/dashboard/enrich/<id>/` agrega `connect-src 'self'`.
- `AssignmentBoards` usa `access/_default.json` cuando el tablero no tiene archivo de acceso
  propio. El archivo vive solo en el servidor.

## REQ-02 Progreso del análisis (AC-01..AC-06)

- `GET /api/cases/{id}/analysis-progress` requiere sesión y acceso al caso. Responde
  `{progress}` con:
  - `status`: `none` | `disabled` | `paused` | `waiting` | `running` | `failed` | `enriched` | `done`;
  - `reason`, `azureId`;
  - `steps`: `import`, `vault`, `stages`, `report`, cada uno con `status`, `label`, `detail` y
    `items` (documentos o etapas);
  - `current` (texto del paso en curso), `url` y `canRetryReport`.
- El progreso se arma solo con estado guardado: `sourceSnapshots`, `autoEnrichRuns`,
  `contextFiles` con origen `azure-attachment`, `vaultIngests`, `ecosystem.jobs` y
  `discoveryReports`, más la configuración. Sin correos.
- UI:
  - **Al importar:** abre el popup y consulta cada 3 s hasta un estado final.
  - **Cerrar:** detiene la consulta.
  - **Indicador:** «Análisis: n de N» en la cabecera del caso mientras corre; lo reabre.
  - **Final:** «Abrir reporte» y «Copiar link».
  - **Reporte fallido:** «Reintentar» (POST `discovery-report`).
  - **Enriquecimiento fallido o en pausa:** «Ir al caso».

## REQ-03 Link externo (AC-09..AC-16, ADR-013)

- `GET /api/cases/{id}/discovery-shares` devuelve `{canShare, shares:[{id, createdAt, createdBy,
  createdByName, expiresAt, revokedAt, status, accessCount, lastAccessAt, reportId, azureId}]}`.
  Nunca incluye el token ni el hash.
- `POST /api/cases/{id}/discovery-shares` recibe `{clientRequestId, days}`:
  - **Éxito:** 201 con `{share, url}`. La `url` solo sale aquí.
  - **Reintento** con el mismo `clientRequestId`: 200 con `{share, url:null, replay:true}`.
  - **Errores:** 403 fuera de la lista, 409 sin reporte publicado, 400 con días fuera de 1..90.
- `POST /api/cases/{id}/discovery-shares/{shareId}/revoke` recibe `{clientRequestId}`: 200, y es
  idempotente.
- `GET /dashboard/onboarding-v4/compartido/{token}`, sin sesión:
  - **Válido:** 200 con la copia congelada.
  - **Vencido, revocado o de un caso borrado:** 410.
  - **Desconocido o con formato inválido:** 404.
  - **Exceso de solicitudes:** 429.
  - **Encabezados:** los de ADR-013.
- La copia del cliente (`clientDiscoveryData`):
  - `client:{expiresAt, createdAt}`;
  - sin preguntas, `questionAreas`, `rules`, `roles`, `risks`, `nfr` ni `integrations`;
  - WBS y planeación sin horas;
  - `board`, `next`, `v4Case`, `docVersions` y `links` en `null`;
  - sin `cps` ni `verify`;
  - `solicitante: 'MobilityApps'`, `po: 'Por confirmar'`;
  - fuentes reducidas al requerimiento y a los adjuntos;
  - textos internos (`regenNote`) en blanco.
- La plantilla, en modo cliente: muestra 5 pestañas; oculta el tablero, la columna Persona y las
  tarjetas internas del Resumen; añade la banda «Versión para el cliente · válida hasta …».
