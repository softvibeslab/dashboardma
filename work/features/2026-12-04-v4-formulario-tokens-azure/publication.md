# Publicación · 2026-12-04 · release bcc3edb

**Autorización del PO:** «si» a «¿Publico el formulario ahora?» (sesión Claude Code, 2026-12-04), sobre la historia aprobada «apruebo la historia de tokens v1».
**Commit:** `bcc3edb4a7bb67f870d6a85c88f3074fffa02308` (rama `feat/v4-azure-token-form-20261204`, contiene el release anterior `6f2e21c`).
**Paquete:** `git archive`, SHA-256 `54eb3e9d2cb179891e6c97719c12c86c0029f3a5e759cbb10dc8fab65d233b45`, verificado en el servidor.

## V4

- Revisión previa (solo lectura): 1 caso activo con fuente Azure, `MobileappsAmerica/agileNestCorp`, cubierto por el token heredado → nadie pierde acceso al activar el registro.
- Release nuevo con la configuración privada de `6f2e21c`. `runtime.env` ampliado con `V4_SECRETS_KEY` (32 bytes aleatorios generados en el servidor con `openssl rand`, nunca impresos ni copiados fuera). **Las próximas releases deben copiar este `runtime.env`**: sin la misma llave los tokens guardados quedan `unreadable` y hay que volver a cargarlos con un link nuevo.
- `config --quiet` OK, build OK, `--check-config` OK (`runtimeValid`, `azureConfigured`), respaldo `/root/backups/v4-data-pre-bcc3edb….tar.gz`, `up -d` → healthy.
- Dentro del contenedor: llave configurada sí, token heredado presente sí, allowlist de admins 2.
- Smoke `scripts/v4-deployed-smoke.mjs`: ok. `/admin`, `/azure-token.js`, `/azure-token.css`, `/admin-azure.js` 200; `/api/admin/azure-credentials` sin sesión 401; link inexistente 404 «Este link ya no está disponible» con `no-store`, `no-referrer`, `noindex`; `/info` 404; POST sin `Origin` 403. Logs sin errores.
- Sin tokens guardados todavía: V4 sigue con el token heredado hasta el primer guardado (precedencia ADR-015).

## Volver atrás

- En el release `6f2e21c…`: `cd …/releases/6f2e21c…/source && $(cat ../private/compose-cmd.txt) up -d --no-deps onboarding-v4`. Los archivos `azure-credentials/` que se hayan creado los ignora la versión anterior; datos en el respaldo.

## Pendiente

- UAT del PO (ESC-06): crear link en `/admin`, que quien administra Azure pegue los dos tokens e importar un requerimiento de MobilityAppsInc.
