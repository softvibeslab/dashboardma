# Publicación — Reporte de descubrimiento publicado

> **Actualización 2026-12-03 (release `8ffcffd960c99df0c9e02837c17f1fa8b46452b8`):** extensión
> «paridad con la plantilla enrich/sfa» (`cp2-paridad-plantilla.md`) desplegada con la misma
> receta: sha256 verificado (`0a124c70…bb0d7c4`), build, check-config OK, respaldo
> `/root/backups/v4-data-pre-8ffcffd…tar.gz` (980K), `up -d` → healthy, smoke 7/7 OK y
> `/dashboard/enrich/3567/` enrutando a V4 (302 a login con returnTo). El reporte publicado
> ahora es el dashboard interactivo de 7 pestañas; regenerar el 3567 desde la pestaña
> «Reporte ↗» para sustituir la versión anterior. Reversión: `V4_RELEASE=ca8b6d5…` + `up -d`.

**Fecha:** 2026-12-03 · **Release:** `ca8b6d51f86fd762f04836e844c7cfe0c4b16537`
**Rama:** `feat/v4-discovery-report-20261203` (commits `2f49282` FTD contexto, `176ed06` feature,
`ca8b6d5` router proxy + redirect) · **Origen:** https://iamobilityappsinc.com

## Qué se publicó

- Servicio de reporte de descubrimiento (`discovery-report.js`): recolectar → redactar (Hermes,
  resumen ejecutivo) → renderizar → publicar en `data/onboarding-v4/published-reports/<id>/`.
- Link estático `https://iamobilityappsinc.com/dashboard/enrich/<id de Azure>/` servido por V4
  tras la MISMA sesión corporativa (anónimo → login con `returnTo`); sin barra final → 301.
- Router traefik v3 (`PathRegexp`, prioridad 12001) SOLO para ids numéricos; `enrich/sfa` intacto
  en su servicio actual (verificado en producción).
- UI: panel en la pestaña «Reporte ↗» con botón «Generar y publicar reporte», progreso por etapa
  y popup con el link al terminar. Toggle `discoveryReport.auto` en /admin (default apagado).
- FTD de calidad previo: captura de etapa a 26000 bytes + Azure HTML→texto plano
  (`2026-12-03-ftd-contexto-etapa-completo`).

## Receta ejecutada (host `dashboardma-vps`)

1. `git archive` del HEAD `ca8b6d5` → sha256 verificado en el host
   (`feb3d802…ce40572`).
2. Release en `/root/.config/dashboardma-onboarding-v4/releases/<SHA>/source` + `private/`
   copiado del release `01bb5794` con `V4_RELEASE` actualizado y `compose-cmd.txt` reapuntado.
3. `compose config --quiet` OK (router nuevo visible en la salida) → `build` →
   `node src/onboarding-v4/server.js --inherit-v3 --check-config` OK.
4. Respaldo del volumen `dashboardma-onboarding-v4-data` →
   `/root/backups/v4-data-pre-<SHA>.tar.gz` (974K).
5. `up -d --no-deps onboarding-v4` → `healthy` con la imagen nueva.

## Verificación en producción

| Check | Resultado |
|---|---|
| `scripts/v4-deployed-smoke.mjs` | 7/7 OK |
| `GET /dashboard/enrich/3567/` anónimo | 302 → login con `returnTo=%2Fdashboard%2Fenrich%2F3567%2F` (lo sirve V4) |
| `GET /dashboard/enrich/3567` sin barra | 301 → `/dashboard/enrich/3567/` |
| `GET /dashboard/enrich/sfa/` | sigue en control-tower (sin cambio) |

## Reversión

`V4_RELEASE=01bb5794…` en el `v4.deploy.env` del release previo + `up -d --no-deps onboarding-v4`;
datos: restaurar `/root/backups/v4-data-pre-<SHA>.tar.gz` en el volumen.

## Pendiente

- UAT del solicitante: generar el reporte de su caso (ticket 3567) desde la pestaña «Reporte ↗» y
  validar el popup y el link publicado.
