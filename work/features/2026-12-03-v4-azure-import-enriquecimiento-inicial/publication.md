# Publicación — Enriquecimiento inicial al importar de Azure (E1–E6)

**Fecha:** 2026-12-03 (12:18–12:21 UTC)
**Autorización:** solicitante, «ya despliega en produccion» (sesión Claude Code, 2026-12-03). CP5 sigue
pendiente de las aprobaciones de Estrella (D-07); el **flag maestro nace apagado**, por lo que publicar
no cambia el comportamiento de ningún import hasta encenderlo en `/admin`.
**Release V4:** `01bb57945ad44b924721302be1eb18974718dfb2` (rama `release/v4-enriquecimiento-20261203`).
Merge de `feat/v4-azure-import-enriquecimiento-inicial` (E1–E6, `7d70c4a`) con la producción vigente
`feat/v4-assignment-boards-20261203` (`b5ba23c`: tema Equipo + tableros de asignación).
**Base reemplazada:** `b5ba23c7ce439599f2de8d4e9126557343363e0c` (confirmada corriendo en el host antes
de preparar). Extractor sin cambios (`ee15c66`).

## Resolución del merge (registrada en el commit del merge)

- De producción: CSS/index del tema Equipo, `assignment-boards.js` + rutas + prueba, check de boards en
  `package.json`, `displayName` (renombrar visible) en `context-files/state/graph`.
- De esta rama: servicios E1–E6, wiring de `server.js` (allowlist admin, origen anti-CSRF en PUT, rutas
  `/api/admin/*`, disparo en import/refresh, artefacto HTML), scripts Hermes con presupuesto de
  finalización, documentación vigente. `check:v4` ampliado con los módulos nuevos.
- Verificación local del merge: `npm run check:v4` OK y `npm run test:v4` **527/527** (suma las 24 de
  boards a las 503 previas).

## Ejecución

1. Artefacto `git archive` sha256 `c9244a34244acac65e2de9a6ba5dad0be293268d1c060561ee3bb0c786abf8ec`,
   verificado en el host (OK) y extraído a `releases/01bb5794…/source`; `private/` copiado del release
   `b5ba23c` con solo `V4_RELEASE` actualizado.
2. **Allowlist de administración:** se agregó `V4_ADMIN_ALLOWLIST` al runtime privado del host con las
   identidades `tid:oid` de Rogelio García y Mauricio Solano, extraídas del archivo de roles en el
   propio host sin imprimir valores (script efímero por SSH).
3. `compose config --quiet` OK → `build` OK → `--check-config`: `runtimeValid`, SSO, Azure y broker
   documental OK, 13 identidades.
4. Respaldo del volumen de datos (39 entradas):
   `/root/.config/dashboardma-onboarding-v4/backups/enriquecimiento-inicial-20261203T121806Z/data.tar.gz`.
5. `up -d --no-deps onboarding-v4` → **healthy** con la imagen `01bb5794…`. Extractor, Equipo, V3 y V2
   no se reiniciaron.

## Comprobaciones públicas

- `node scripts/v4-deployed-smoke.mjs --origin https://iamobilityappsinc.com`: 8 ok / 0 fallas.
- Rutas nuevas sin sesión → 401 JSON: `/api/admin/enrich-config`, `/api/admin/usage`,
  `/api/cases/:id/ecosystem/artifacts/html`; página `/admin` servida (200, estática; sus APIs exigen
  sesión + allowlist). Boards conservados: `/api/assignment-boards/sfa-rutas-2026` → 401 sin sesión.
- Vecinos intactos: V3 200, `/dashboard/enrich/sfa/` 302 (SSO).

## Estado funcional tras publicar

- Flag maestro **apagado** (`enrich-config.json` nace con el default). Nada corre al importar hasta que
  Rogelio o Mauricio lo enciendan en `/dashboard/onboarding-v4/admin` y elijan preset/topes.
- Pendientes que no bloquean el servicio: UAT ESC-09 con Estrella, smoke de staging T20 (umbral Q-07),
  worker dedicado de análisis documental (ADR-011/T18), decisión Q-13 (OneDrive).

## Rollback

```sh
# en el host
REL=/root/.config/dashboardma-onboarding-v4/releases/b5ba23c7ce439599f2de8d4e9126557343363e0c
cd $REL/source && $(cat $REL/private/compose-cmd.txt) up -d --no-deps onboarding-v4
```
Conservar el volumen (`down -v` prohibido). El respaldo de datos previo al cambio está en
`backups/enriquecimiento-inicial-20261203T121806Z/`. La entidad `enrich-config.json` y el ledger son
aditivos; volver a `b5ba23c` simplemente los ignora.
