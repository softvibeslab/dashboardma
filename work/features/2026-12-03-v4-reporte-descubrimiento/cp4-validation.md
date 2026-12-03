# Validación (CP4) — Reporte de descubrimiento publicado

**Status:** técnico completo (servicio + HTTP + link + toggle + UI); pendiente publicación y UAT del
solicitante con su caso real.
**Rama:** `feat/v4-discovery-report-20261203` (incluye el FTD
`2026-12-03-ftd-contexto-etapa-completo`, prerequisito de calidad).

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T01-test (servicio, etapas, link, Hermes caído, permisos, servido tras sesión, flujo HTTP) | RED | `node --test test/v4-discovery-report.test.js` (con esqueleto vacío en `discovery-report.js`) | `5 tests / fail 5` por aserción: sin reporte, 404 en `/dashboard/enrich/3675/`, sin etapas |
| T01-impl | GREEN | ídem | `5 / 5 pass` — etapas visibles `recolectar→redactar→renderizar→publicar` todas `completed`; HTML autocontenido con «Resumen ejecutivo» (redactado por Hermes con cita), contenido del ecosistema marcado «Propuesto IA», preguntas abiertas y fuentes/cobertura; idempotente por `clientRequestId`; **Hermes caído → publica igual** con `redactar: skipped (profile-unavailable)` y resumen pendiente; 403 sin editor, 409 sin fuente Azure; `/dashboard/enrich/<id>/` servido tras sesión (401 anónimo, 404 id desconocido, 404 traversal, **404 `sfa`** — no captura el reporte estático existente); flujo HTTP completo con progreso 202→published |
| T02-test (auto + toggle) | RED→GREEN | ídem (tests agregados) | `7 / 7 pass` — `discoveryReport.auto` default **apagado**, retrocompatible (cliente viejo sin el campo no lo apaga); tras un job `azure-imported` completado publica UNA vez (UUID determinista por job; el rehook es replay) |
| Regresión V4 | GREEN | `npm run test:v4` | corrida 1: `531/536` (5 timeouts solo en `v4-chat-browser` bajo carga; aislada 7/7) · corrida 2: **`tests 536 / pass 536 / fail 0`** (2026-12-03). `npm run check:v4` OK |
| UI (panel Reporte, popup con link, polling) | — | — | **Excepción TDD:** interfaz estática sobre APIs probadas; validación manual pendiente en el UAT del solicitante (botón «Generar y publicar reporte», progreso con nombres de etapa, popup con el link al terminar) |

## Decisiones registradas

- **Decisión A del plan (aprobada con «si arranca»):** el link `dashboard/enrich/<id>/` lo sirve V4
  tras la MISMA sesión corporativa; router nuevo del proxy SOLO para ids numéricos — `enrich/sfa` y
  cualquier ruta no numérica siguen en su servicio actual (probado con 404 explícito para `sfa` en V4).
- El reporte se compone de la **propuesta** («Propuesto IA») sin tocar el funcional: publicar no
  aprueba. Hermes aporta solo el resumen ejecutivo (1 inferencia, origen `discovery-report` en el
  ledger); sin Hermes el reporte sale con el resumen marcado pendiente.
- Publicación atómica (tmp+rename) en `data/onboarding-v4/published-reports/<id>/index.html`
  (0600/0700): dentro del volumen V4 ⇒ respaldos y reversión existentes lo cubren.
