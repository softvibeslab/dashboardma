# CP2 · Contrato

| REQ | Descripción | AC |
|---|---|---|
| REQ-01 | Links de carga: crear, listar, revocar (solo admins V4) | AC-01, AC-02 |
| REQ-02 | Página pública con instrucciones y estados de link | AC-03, AC-04, AC-08 |
| REQ-03 | Validación, cifrado y rotación de tokens | AC-05, AC-06, AC-07, AC-09 |
| REQ-04 | Activación en caliente, arranque sin red, lectores recalculados, legacy | AC-05, AC-10, AC-11, AC-12 |
| REQ-05 | Fallo seguro sin llave | AC-13 |

## API

- Admin (allowlist; sin llave → 503 `azure-credentials-disabled`):
  - `GET /api/admin/azure-credentials` → `{enabled, organizations:[{id,label,state,projects,validatedAt}], links:[{id,organizations,status,expiresAt,createdAt,createdByName,usedAt,failedAttempts}]}`; `state` ∈ `connected|legacy|missing|unreadable`.
  - `POST /api/admin/azure-credentials/links` `{organizations:[id], hours, clientRequestId}` → 201 `{link, url}` (url solo en la creación).
  - `POST /api/admin/azure-credentials/links/{id}/revoke` `{clientRequestId}` → 200 `{link}`.
- Público (`noindex`, `no-referrer`, `no-store`; límite por IP):
  - `GET {base}/azure-token/{código}` → HTML (200) o página «no disponible» (404).
  - `GET {base}/azure-token/{código}/info` → `{organizations:[{id,label,url}], expiresAt}` o 404 `link-unavailable`.
  - `POST {base}/azure-token/{código}` `{tokens:{<id>:<token>}}`, `Origin` del sitio → 200 `{results:[{id,label,status:'connected',projects:[…]}|{id,label,status:'error',code,message}], completed}`; 404 si el link no está disponible; 409 si hay otro envío en curso.

## Errores de validación (código → mensaje)

`token-rejected` (401/203 HTML), `no-project-permission` (403 en proyectos), `no-work-items-permission` (403 en tipos de work item), `missing-required-project` (MobileappsAmerica sin agileNestCorp), `no-projects`, `azure-unavailable` (red/timeout; no cuenta como intento fallido), `invalid-token-format`.

## Datos

`azure-credentials/credentials.json` y `azure-credentials/links.json` en el volumen (600, dir 700). Sin tokens en claro ni códigos en claro.
