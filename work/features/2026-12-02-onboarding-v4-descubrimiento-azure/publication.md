# Publicación — Descubrimiento antes de Azure

**Fecha:** 2026-12-02 (cutover 15:24–15:28 UTC)
**Pedido del PO:** «haz commit y publica» (sesión de Claude Code, 2026-12-02).
**Revisión publicada:** `550891b2899d36019b11ff94e730377bf2dad4c7` = feature `9460530` + receta (`deploy/web-deploy.py`, derivada de D-02).
**Base reemplazada:** `7ec1dfa98f7070f246c2a4deafd242ee241d6f9c` (confirmada en el servidor antes de preparar).

## Verificación previa

- `npm run check:v4` OK · `npm run test:v4` 478/478 · `check:people` OK · `test:people` 27/27.
- Receta: pruebas offline 15/15. Archivos de extractor y egress sin cambios respecto de `7ec1dfa`.
- Metodología del bundle sin cambios (`a0d4f9f…`, 27 recursos).

## Ejecución

1. Artefacto `git archive` SHA-256 `aedd638f74c89bfe73846e956fe1a036de313b67bc456ddad753840eeda26b69`, verificado en el servidor (HASH-OK).
2. PREPARE-OK sin cambios en producción: preflight SSO, Azure y documental; 11 identidades; extractor `ee15c66` y servicios protegidos intactos.
3. CUTOVER-OK:
   - compuerta de escritura activa entre 15:24:47 y 15:28:11 (POST 503, GET 200);
   - espera de trabajos activos: 109 s, todo en cero;
   - respaldo `backups/descubrimiento-azure-20261202T152447.092242Z`;
   - web sana con `550891b`, egress reaplicado y compuerta retirada.
4. People, V3, V2 y el extractor no se reiniciaron.

## Comprobaciones públicas

- `npm run smoke:v4` 7/7 (`evidence/smoke-public.json`).
- Responden 200: `discovery.js`, `report.js` y `report-print.css`. El `app.js` público contiene la vinculación.
- Registro completo: `evidence/deployment.json`, sin secretos.

## Reversión

La receta recrea solo la imagen web `7ec1dfa` con su política de egress. Los casos ya
vinculados conservan su fuente `discovery-link`. En la versión anterior esa fuente cuenta
en el hash, así que su aceptación queda sin vigencia (no se pierden datos; se reaprueba).

## Pendiente

- UAT del PO con el piloto SFA Rutas 2026 (T08 / ESC-17).
- Cierre CP5 (`cp5-closure.md`, `risk-register.md`).
