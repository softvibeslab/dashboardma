# Publicación — onboarding-v4-editar-eliminar

**Pedido:** «publica» (usuario, 2026-12-02).
**Revisión publicada:** `a7bd6d027288ac5663be7ea516c8ad0c9c5c34a3` (rama `release/v4-editar-eliminar-20261202`).
**Alcance:** solo la web V4. Extractor (`ee15c66`), People, Hermes, V2 y V3 sin cambios.

## Base de producción

Al momento de publicar, producción corría `f0809c2` (orden de secciones de contexto), desplegada por otra sesión encima de la base de esta feature (`5e6deb6`): `5ca67de`, `719ad23`, `804309c`, `61467d0`, `f0809c2`. Para no revertir esos cambios, la feature (`c66331e`) se fusionó sobre `f0809c2` (merge `5674955`, sin conflictos) y la receta se agregó en `a7bd6d0`.

## Verificación previa (rama fusionada)

- `npm run check:v4` → exit 0; `npm run test:people` → 27/27.
- `node --test --test-concurrency=1 test/v4*.test.js` → 386/387: 1 fallo intermitente de navegador en `v4-delivery-template-browser.test.js` («Inspected target navigated or closed»), ajeno a esta feature; repetida sola 3/3 ✔ (`evidence/suite-v4-release-merged.txt`).

## Despliegue (`deploy/web-deploy.py`)

1. `git archive` → SHA-256 `683a76e2684798230e9ab87c6055aad81f07c663ad318f84bc126fbbf4661d45`, verificado en el servidor (HASH-OK).
2. `prepare`: imagen construida, preflight válido (SSO, Azure, documental), producción sin cambios → PREPARE-OK.
3. `cutover`: drenaje, respaldo verificado `backups/editar-eliminar-20261202T122719.062985Z`, datos preservados, egress reaplicado, contenedor sano → CUTOVER-OK (`evidence/deployment.json`).

## Verificación pública

- `node scripts/v4-deployed-smoke.mjs --origin https://iamobilityappsinc.com` → ok 8/8 (`evidence/smoke-public.json`).
- Hash de `app.js`, `context-files-ui.js`, `context-ui-utils.js` y `context.js` servidos = locales.

## Reversión

La receta recrea la imagen web anterior (`f0809c2`) con su política de egress; el volumen no se restaura automáticamente (respaldo disponible arriba).
