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

## Evidencia RED → GREEN — extensión «paridad con plantilla enrich/sfa» (cp2-paridad-plantilla.md)

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T03-test (plantilla + análisis por secciones + CSP) | RED | `node --test test/v4-discovery-report.test.js` | `fail 4/8` por aserción: `redactar` quedó `skipped` (el perfil pide secciones JSON que el servicio aún no manda), `ERR_MODULE_NOT_FOUND src/onboarding-v4/discovery-data.js`, «CSP permite el script de la plantilla» ausente, DATA embebido ausente en la página |
| T03-impl | GREEN | ídem | `8/8 pass` — página publicada con `id="tabs"`, DATA embebido con resumen de Hermes, AC/ESC/DS/NFR/riesgos/épicas/roles/integraciones «Propuesto IA», WBS con horas, fases y pares TDD, fuentes con el ticket; **sin Hermes publica igual** con la base del caso, resumen pendiente y `wbs=[]` (nada inventado); CSP con `script-src 'unsafe-inline'`; inyección segura (un solo `</script>` aunque los datos lo traigan) |
| T04-test (navegador real) | GREEN | `node --test test/v4-discovery-page-browser.test.js` | `1/1 pass` — Chrome headless por CDP: 7 pestañas como enrich/sfa, resumen ejecutivo visible, cada pestaña renderiza contenido al activarse (ESC-01 en Calidad, WBS en Tareas, «Especificación Funcional» en Documento), **cero excepciones de script** |
| Regresión V4 | GREEN | `npm run test:v4` | `tests 538 / pass 538 / fail 0` (2026-12-03) · `npm run check:v4` OK (con `discovery-report.js` y `discovery-data.js` agregados al gate) |

- Fork de la plantilla: `work/features/2026-12-03-v4-reporte-descubrimiento/fork-template.py`
  (ediciones con aserción desde `work/features/2026-12-01-sfa-rutas-2026/dashboard/template.html`
  → `src/onboarding-v4/discovery-report-template.html`).

## Bug de producción 2026-12-04: análisis cortado por presupuesto de salida del worker

**Reproducción (caso real 795af1bf, regeneración 04:53Z):** las 3 secciones de análisis
terminaron `provider-incomplete` con 0 tokens de salida (~50 s c/u, ledger origen
`discovery-report`); la página se publicó con la base del caso y «Análisis Hermes: no
disponible». **Causa:** el worker Hermes corta la salida en `max_output_tokens: 2000`
(`scripts/onboarding-v4-hermes-worker.py:75`, validado también en el broker línea 111) y cada
sección pedía un JSON mucho mayor. **Arreglo:** el análisis se pide en **8 secciones
compactas** (resumen/negocio/preguntas/criterios/escenarios/datos/fases/wbs) con topes de
lista e instrucción de caber en 1800 tokens; el servicio las fusiona por grupo
(funcional/calidad/plan) sin cambiar el composer ni la plantilla.

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T05-test (contrato de 8 secciones compactas; el fake rechaza secciones desconocidas y exige sección ≤7000 chars y prompt ≤2600) | RED | `node --test test/v4-discovery-report.test.js` | `fail 1/8`: el servicio aún mandaba 3 secciones grandes (`funcional`) → `redactar skipped draft-failed`, resumen de Hermes ausente del DATA |
| T05-impl | GREEN | ídem + browser | `8/8 pass` servicio + `1/1` navegador (9/9) — 8 prompts acotados, fusión por grupo, mismas aserciones de contenido |
| Regresión V4 | GREEN | `npm run test:v4` | 5 timeouts SOLO en `v4-chat-browser` bajo carga paralela (patrón flaky documentado); aislada `7/7 pass`. Resto en verde (2026-12-04) |

## Decisiones registradas

- **Decisión A del plan (aprobada con «si arranca»):** el link `dashboard/enrich/<id>/` lo sirve V4
  tras la MISMA sesión corporativa; router nuevo del proxy SOLO para ids numéricos — `enrich/sfa` y
  cualquier ruta no numérica siguen en su servicio actual (probado con 404 explícito para `sfa` en V4).
- El reporte se compone de la **propuesta** («Propuesto IA») sin tocar el funcional: publicar no
  aprueba. Hermes aporta solo el resumen ejecutivo (1 inferencia, origen `discovery-report` en el
  ledger); sin Hermes el reporte sale con el resumen marcado pendiente.
- Publicación atómica (tmp+rename) en `data/onboarding-v4/published-reports/<id>/index.html`
  (0600/0700): dentro del volumen V4 ⇒ respaldos y reversión existentes lo cubren.
