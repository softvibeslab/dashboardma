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

## Criterios de aceptacion

AC-01..AC-13 de la historia (§11), todos `Aceptado` por el PO. Trazabilidad AC → prueba en `cp4-validation.md`.

## Requisitos no funcionales

| NFR | Verificación |
|---|---|
| NFR-01 Token nunca en claro fuera del cifrado | `noTokens` en respuestas, conexiones, HTML y todos los archivos del volumen (`v4-azure-token-save`, `-browser`) |
| NFR-02 `noindex`, `no-referrer`, `no-store`, CSP `'self'` | `v4-azure-token-links` (2) |
| NFR-03 Azure caído o lento (20 s) no cambia lo vigente ni cuenta como intento | `timeoutMs=20000`; `v4-azure-token-save` (2), D-02 |
| NFR-04 Teclado y 390 px sin desborde | `v4-azure-token-browser` |

## Seguridad

- Código de link de 256 bits; en disco solo `sha256`. Respuesta 404 idéntica para inexistente, usado, vencido, revocado o bloqueado.
- 5 intentos fallidos bloquean el link; límite de 30 solicitudes/min por IP; un envío a la vez por link (409).
- POST con `Origin` del sitio; rutas admin solo con allowlist.
- AES-256-GCM, IV aleatorio, AAD = organización, subllave HMAC de `V4_SECRETS_KEY`; archivos 600, directorio 700, escritura atómica.
- Archivos dañados o llave distinta: la función se apaga o marca `unreadable` y V4 sigue con el token heredado (TRUST 5 F1).
- Auditoría por link: organización, resultado, número de proyectos, fecha y hash HMAC de la IP. Sin tokens.
