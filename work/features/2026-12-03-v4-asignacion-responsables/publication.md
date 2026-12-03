# Publicación: tableros de asignación en Onboarding V4 y reporte SFA

**Fecha:** 2026-12-03 (11:14–11:20 UTC)
**Autorización:** PO, «si a todo» (sesión de Claude Code, 2026-12-03); decision-log D-06.
**Release V4:** `b5ba23c7ce439599f2de8d4e9126557343363e0c` (rama `feat/v4-assignment-boards-20261203`).
Fusiona la producción vigente `4a0e751` (tema Equipo, publicado por otra sesión a las 10:39 UTC) en
`ad0c047`. Imagen `dashboardma-onboarding-v4:b5ba23c…`; extractor sin cambios.

## Pasos

1. **Identidades (configuración privada, fuera de Git).** Alta de Álvaro Becerra (asignador) e Iván
   Román, sin roles, en el archivo de identidades de V4 (el mismo que Equipo lee como identidades) y
   su vínculo en el archivo de vínculos de Equipo. Object IDs de Entra obtenidos con la CLI de Azure
   del PO y pasados por stdin; no se imprimieron. Escritura en el mismo archivo (inodo y permisos
   iguales): 11 → 13 identidades y vínculos. Respaldo:
   `/root/.config/dashboardma-onboarding-v4/backups/asignacion-identidades-20261203T111437Z/`.
2. **Release.** `releases/b5ba23c…/source` (git archive) y `private/` (`v4.deploy.env` de `4a0e751`
   con solo `V4_RELEASE` cambiado; override del extractor idéntico). `compose config` OK → `build`
   OK → `--check-config`: `runtimeValid`, SSO, Azure y broker documental OK, **13 identidades**.
3. **Tablero.** En el volumen de datos, `assignment-boards/manifests/sfa-rutas-2026.json`
   (156 ítems, sha256 `c9756cff7d15…`, igual al generado por `build.py`) y
   `assignment-boards/access/sfa-rutas-2026.json` (6 asignadores: los 5 con identidad previa y
   Álvaro). Dueño 1000:1000, directorios 700, archivos 600.
4. **Cambio.** Respaldo de datos
   `/root/.config/dashboardma-onboarding-v4/backups/asignacion-responsables-20261203T111551Z/data.tar.gz`
   (38 entradas) → `up -d --no-deps onboarding-v4` → `healthy`. Extractor y Equipo con el mismo id de
   contenedor (no se reiniciaron). Registro: `releases/b5ba23c…/private/asignacion-deployment.json`.
5. **Reporte.** `index.html` y PDF en el checkout del host y en el contenedor del dashboard; ver
   `work/features/2026-12-01-sfa-rutas-2026/dashboard/publication.md` (4).

## Comprobaciones

- `node scripts/v4-deployed-smoke.mjs --origin https://iamobilityappsinc.com`: sin fallas.
- `GET` y `POST` del tablero sin sesión: 401 JSON `authentication`.
- Vecinos: `/dashboard/` 302, `/dashboard/enrich/sfa/` 302, `/dashboard/equipo/` 200, V4 200.

## Pendiente

- **Comprobación con sesión real (Q-04)** y **UAT ESC-14** con DS-05: la hace una persona con login
  corporativo (el agente no tiene sesión SSO).
- Iván Román en el área UX/UI de Equipo (lo hace un coordinador en `/dashboard/equipo`). Con su
  vínculo ya creado, al guardarlo Equipo lo publica a V4 y aparece en el selector de UX/UI.

## Rollback

```sh
# V4 (en el servidor)
REL=/root/.config/dashboardma-onboarding-v4/releases/4a0e751888a2925e1e6bf02e12a90822f1baf7c9
cd $REL/source && docker compose -p dashboardma-v4 --env-file $REL/private/v4.deploy.env \
  -f deploy/onboarding-v4.compose.yml -f deploy/onboarding-v4-preview.override.yml \
  -f deploy/onboarding-v4-inherit.override.yml -f deploy/onboarding-v4-hermes.override.yml \
  -f deploy/onboarding-v4-context.override.yml -f deploy/onboarding-v4-people-directory.override.yml \
  -f $REL/private/keep-existing-extractor.override.yml up -d --no-deps onboarding-v4
```

- La versión anterior ignora `assignment-boards/`; no hace falta borrarlo.
- Identidades: copiar los dos archivos del respaldo `asignacion-identidades-…` sobre los originales
  (en el mismo archivo, para conservar el inodo) y reiniciar V4.
- Reporte: copiar los archivos de `/root/.config/sfa-report-backups/20261203-asignacion/`.
