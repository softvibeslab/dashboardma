# Publicación · hotfix «Ir» de la guía

**Estado:** publicada y verificada.
**Fecha:** 2026-12-02 11:31 UTC.
**Release:** `5e6deb6ccc287e18e260f7f89bf90a6af32dab11`. Fix `97dbdd6` sobre la base `3966606`; solo la web V4.
**FTD:** [ftd.md](ftd.md)

## Qué cambió

`public/onboarding-v4/guide.js`: los botones «Ir» usan `data-guide-tab` en vez de `data-tab`. Así ya no dispara el manejador global de pestañas, que fallaba con «Cannot read properties of null (reading 'case')» desde la bandeja. Son 2 líneas; no cambian backend, contratos ni datos.

## Procedimiento y verificación

- Receta web-only `deploy/hotfix-deploy.py` (la de chat-visibility, con base `3966606`).
  - `prepare` correcto: imagen y preflight.
  - `cutover`: drenaje en 0, respaldo verificado por hash, web recreada en estado healthy, egress reaplicado.
  - People, V2, V3 y extractor sin cambios. Recibo: [evidence/deployment.json](evidence/deployment.json).
- El cutover siguió en el servidor después de que se interrumpiera la sesión local y terminó con éxito. Se confirmó por su recibo.
- Respaldo: `/root/.config/dashboardma-onboarding-v4/backups/guide-ir-fix-20261202T113013.779687Z`.
- Verificación posterior (2026-12-04): producción corre `8ffcffd`, que incluye `97dbdd6`. El `guide.js` servido contiene `data-guide-tab` y ninguna aparición del atributo anterior.
- Pruebas: `v4-guide-browser` con «Ir» desde la bandeja y desde un expediente, sin avisos de error. Suite V4 completa: 373/373.
