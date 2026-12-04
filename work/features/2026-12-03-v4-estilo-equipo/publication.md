# Publicación: tema Equipo en Onboarding V4

**Fecha:** 2026-12-03 (10:39–10:41 UTC)
**URL:** https://iamobilityappsinc.com/dashboard/onboarding-v4/
**Release:** `V4_RELEASE=4a0e751888a2925e1e6bf02e12a90822f1baf7c9`
(rama `feat/v4-estilo-equipo-20261203`, base `a7869eb` = release anterior; delta solo
`public/onboarding-v4/` + expediente y plan). Imagen
`dashboardma-onboarding-v4:4a0e751…`; extractor sin cambios (`ee15c662…`).

## Cómo se publicó

Mismo layout de releases del servidor:
`/root/.config/dashboardma-onboarding-v4/releases/4a0e751…/` con `source/` (git archive
del commit) y `private/` (`v4.deploy.env` copiado del release `a7869eb` con solo
`V4_RELEASE` actualizado; `keep-existing-extractor.override.yml` idéntico). Compose
proyecto `dashboardma-v4` con los 6 manifiestos de `deploy/` + el override privado:
`config --quiet` OK → `build onboarding-v4` → `--check-config` (SSO, Azure, broker
documental y 11 identidades OK) → respaldo de datos → `up -d --no-deps onboarding-v4`.

- Respaldo de datos previo: `/root/.config/dashboardma-onboarding-v4/backups/estilo-equipo-20261203T103914Z/data.tar.gz` (33 entradas).
- Registro: `releases/4a0e751…/private/estilo-equipo-deployment.json`.

## Comprobaciones

- `node scripts/v4-deployed-smoke.mjs --origin https://iamobilityappsinc.com`: **7/7 OK**
  (config SSO, HTML, JS/CSS, 401 JSON en `access`/`cases`).
- `styles.css` publicado contiene el bloque «Tema Equipo» y `#1d4ed8`; el HTML sirve el
  logo inline (`data:image/png`).
- Vecinos intactos: `/dashboard/` 302, `/dashboard/enrich/sfa/` 302, V3 200, health 200.
- Captura del live: sidebar azul marino `#162e50` con logo MobilityApps blanco, botón SSO
  azul `#1d4ed8`, tarjeta de login estilo Equipo.
- Contenedor `healthy`; volumen de datos conservado (cambio solo de presentación).

## Rollback

```sh
# en el servidor
REL=/root/.config/dashboardma-onboarding-v4/releases/a7869eb97304f82c08c32c61886e96d1221a5d82
cd $REL/source && docker compose -p dashboardma-v4 --env-file $REL/private/v4.deploy.env \
  -f deploy/onboarding-v4.compose.yml -f deploy/onboarding-v4-preview.override.yml \
  -f deploy/onboarding-v4-inherit.override.yml -f deploy/onboarding-v4-hermes.override.yml \
  -f deploy/onboarding-v4-context.override.yml -f deploy/onboarding-v4-people-directory.override.yml \
  -f $REL/private/keep-existing-extractor.override.yml up -d --no-deps onboarding-v4
```

La imagen `a7869eb…` sigue en el host; el volumen no cambió de esquema.

## Pendiente

Que una persona con sesión corporativa recorra lista, detalle, preguntas, contexto y chat
y confirme el look (el documento de entrega quedó intencionalmente sin cambios).
