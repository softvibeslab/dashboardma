# CP2 · Contrato

| REQ | Descripción | AC |
|---|---|---|
| REQ-01 | Lectura del reporte por política del caso (org por defecto / restringido) | AC-01..05, AC-10, AC-11 |
| REQ-02 | Página y API de gestión para admins y coordinadores, con historial y control de concurrencia | AC-06..08, AC-12 |
| REQ-03 | Links externos desde el panel, sin saltar la política | AC-09 |
| REQ-04 | Configuración privada de la organización con fallo seguro | BR-02 |

## Configuración privada (runtime)

| Variable | Valor | Si falta |
|---|---|---|
| `V4_ORG_TENANT_ID` | UUID del tenant corporativo | nadie es «organización» |
| `V4_ORG_EMAIL_DOMAINS` | lista separada por comas, sin `@` | nadie es «organización» |

## Datos

`<dataDir>/report-access/policies.json` (600, dir 700), schema `onboarding.v4.report-access.v1`:
`{schema, policies:{<caseId>:{mode:'org'|'restricted', actorIds:[id V4], revision, updatedAt, updatedBy:{id,name}}}, history:[{id, caseId, at, actor:{id,name}, before:{mode,actorIds}, after:{mode,actorIds}}]}`. Sin correos.

## Lectura del reporte publicado (`/dashboard/enrich/{n}/`, `/dashboard/enrich/cases/{caseId}/[versions/{reportId}/]`)

- Sin sesión → 302 al login (sin cambio).
- Ve: admin V4 o coordinador; si `restricted`, identidades V4 de la lista; si `org`, cualquier identidad V4 o lector de la organización.
- Si no → 403 HTML «No tienes acceso a este reporte…», sin contenido del reporte. Caso eliminado → 410 (sin cambio).

## API (solo admin V4 o coordinador; si no, 403)

| Método y ruta | Respuesta |
|---|---|
| `GET /api/report-access` | `{reports:[{caseId,title,azureId,version,publishedAt,url,policy:{mode,count,revision},activeShares}]}` |
| `GET /api/report-access/{caseId}` | `{caseId,title,url,policy,people:[{id,name}],history:[...] (últimos 50),shares}` |
| `POST /api/report-access/{caseId}` | body exacto `{mode,actorIds,expectedRevision}` → `{policy}`; 409 `access-conflict` con `currentRevision` si la revisión no coincide; 400 si hay ids desconocidos o repetidos |
| `GET/POST /api/report-access/{caseId}/shares` | lista y creación de links (ADR-013; mismo cuerpo `{clientRequestId,days}`) |
| `POST /api/report-access/{caseId}/shares/{shareId}/revoke` | `{clientRequestId}` |

`GET /api/access` agrega `permissions.canManageReports`. Ninguna respuesta contiene correos.

## Links para externos

`DiscoveryShares` acepta `canShare(actor)`; comparten la lista privada `sharers` y, además, admins V4 y coordinadores (Q-05). Para ellos la lectura de la versión exacta no exige relación con el caso.

## UI

Página `GET /accesos-reportes` (+ `report-access.js`), enlace «Accesos a reportes» en la navegación solo con `canManageReports`. Wireframe aprobado en la historia (sección 9).
