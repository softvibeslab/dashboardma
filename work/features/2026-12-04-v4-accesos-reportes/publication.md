# Publicación · 2026-12-04 · release 6f2e21c

**Autorización del PO:** «si confirmo esos dominios y pbilica todo» (sesión Claude Code, 2026-12-04), tras D-08 «agregalos asi».
**Commit:** `6f2e21c1e388f1a0c61d4c20e1746de02675a40d` (rama `feat/v4-accesos-reportes-20261204`; incluye `feat/v4-azure-multiorg-20261204` y la integración anterior 9c7c93a).
**Paquete:** `git archive`, SHA-256 `7e51a356a71b962d1fd7faea07cb95298aab62eaf0c56771dc71b9f8ca0cf531`, verificado en el servidor.

## V4

- Release nuevo con la configuración privada del anterior; `runtime.env` copiado al release y ampliado con `V4_ORG_TENANT_ID` (tomado del único tenant de las identidades V4, sin imprimirlo) y `V4_ORG_EMAIL_DOMAINS` (los dos dominios corporativos confirmados por el PO). Valores fuera de Git.
- Azure multi-organización: código desplegado, **inactivo** hasta que el PO guarde los tokens (runbook en `work/features/2026-12-04-v4-azure-multiorg/ftd.md`).
- `config --quiet` OK, build OK, `--check-config` OK, respaldo `/root/backups/v4-data-pre-6f2e21c….tar.gz`, `up -d` → healthy.
- Smoke `scripts/v4-deployed-smoke.mjs`: 7/7. `/accesos-reportes`, `report-access.js/.css` 200; `/api/report-access` sin sesión 401; `/dashboard/enrich/3567/` sin sesión 302 al login. Sin políticas guardadas: todos los reportes en «Toda la organización».

## People (contactos externos, D-11 de la feature anterior)

- Imagen `dashboardma-people:6f2e21c…`, configuración privada del release 3966606, respaldo `/root/backups/people-data-pre-6f2e21c….tar.gz`, `up -d` → healthy.
- `/dashboard/equipo/` 200 con «+ Persona externa»; API sin sesión 401. Directorio 28 personas, `people.json` revisión 36, 0 externos, directorio V4 v1 revisión 6 (sin cambios).

## Volver atrás

- V4: en el release `9c7c93a…` `up -d --no-deps onboarding-v4` con su `compose-cmd.txt`; datos en el respaldo.
- People: `docker compose -p dashboardma-people --env-file …/releases/3966606…/private/people.deploy.env -f deploy/people.compose.yml -f deploy/people-v4-directory.override.yml up -d` desde el source de 3966606.

## Pendiente

- UAT del PO (ESC-06) en producción: entrar con una cuenta de la organización sin alta en V4 y abrir un reporte; restringir uno desde «Accesos a reportes».
- Tokens de Azure para activar las dos organizaciones.
