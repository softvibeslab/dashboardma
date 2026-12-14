# Validación (CP4)

**Status:** validado y cerrado (E1–E6 publicadas; UAT ESC-09 con caso real; aprobación D-08)
**Feature:** v4-azure-import-enriquecimiento-inicial
**Plan:** `cp3-implementation-plan.md`
Excepción Ready: D-07 del decision-log (arranque autorizado por el solicitante; CP5 no cierra sin Estrella)

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T01/T02-test (E1 bóveda + ingesta) | RED | `node --test test/v4-vault-ingest.test.js` (con esqueleto sin comportamiento en `src/onboarding-v4/vault-ingest.js`) | `tests 4 / pass 0 / fail 4` — los 4 casos fallan por aserciones (`AssertionError`), no por sintaxis: sin procedencia, sin original, sin resumen de ingesta, sin control de acceso |
| T01/T02-impl | GREEN | `node --test test/v4-vault-ingest.test.js` | `tests 4 / pass 4 / fail 0` — original inmutable con huella descargable, `origin` con `attachmentUrl`/`sourceRef`/workItem, fuente nueva en la selección, extracción `ready` tras drain, idempotencia por adjunto (`skipped-existing`), fallo de descarga con `errorCode:'attachment-limit'` sin detener el resto, 403 sin editor y 409 `source-required` sin fuente Azure |
| Regresión V4 tras E1 | GREEN | `npm run test:v4` | `tests 484 / pass 484 / fail 0` (2026-12-03) |
| T03/T04/T05/T06-test (E2 disparo + config) | RED | `node --test test/v4-enrich-config.test.js test/v4-auto-enrich.test.js` (con esqueletos vacíos en `enrich-config.js` y `auto-enrich.js`) | `8 tests / pass 0 / fail 8` — todos por aserción (`ERR_ASSERTION`): 404 en `/api/admin/enrich-config` (esperado 200/403), configuración vacía, sin corridas automáticas, causa `azure-imported` sin dedupe |
| T03/T04/T05/T06-impl | GREEN | `node --test test/v4-enrich-config.test.js test/v4-auto-enrich.test.js` | `8 / 8 pass` — flag ON encola el job inicial con las etapas del preset (`job.cause='azure-imported'`), idempotente por snapshot (`skipped: already-enriched`); Hermes caído → corrida `failed: profile-unavailable`, bóveda lista, import usable y reintento manual completo OK; topes por import/día pausan con motivo visible; modo `diagnose-only` agenda la causa nueva sin job; `QuestionService.schedule` acepta y deduplica `azure-imported`; CRUD versionado con historial+actor, 409 por revisión obsoleta, 400 por preset inválido; 403 fuera de allowlist y 401 sin sesión; por HTTP: retoma (`link-existing`) NO re-dispara y `azure-refresh` re-ingesta sin corrida nueva |
| Regresión V4 tras E2 | GREEN | `npm run test:v4` | `tests 492 / pass 492 / fail 0` (2026-12-03) |
| T08/T09-test (E3 consumo) | RED | `node --test test/v4-usage-ledger.test.js` (con esqueleto vacío en `usage-ledger.js`) | `2 tests / fail 2` por aserción: sin entradas en el ledger y 404 en `/api/admin/usage` |
| T08/T09-impl | GREEN | `node --test test/v4-usage-ledger.test.js` | `2 / 2 pass` — una entrada por inferencia con etapa/origen/tokens/duración (estimados bytes/4 y `estimated:true` cuando el worker no reporta `usage`; exactos cuando sí); los fallos también contabilizan con su código y relanzan; `GET /api/admin/usage`: fila por importación con detalle de corridas, `notRead` por motivo desde la bóveda, agregados (totales, promedio, fallos por etapa, corridas hoy vs tope) y **alerta al alcanzar el tope diario**; paginación máx. 200; 403 fuera de allowlist |
| Regresión V4 tras E3 | GREEN | `npm run test:v4` | `tests 494 / pass 494 / fail 0` (2026-12-03). Nota: una corrida previa marcó flaky el test `V4 real-browser team flow` (navegador real bajo carga); aislado y en la corrida final pasa |
| T11/T12/T13-test (E4 brief + análisis por formato) | RED | `node --test test/v4-case-brief.test.js test/v4-analysis-skills.test.js` (con esqueletos vacíos) | `7 tests / fail 7` por aserción: sin brief, sin mapeo firma→skill, `v4-gap-analysis` sin conocer el brief |
| T11/T12/T13-impl | GREEN | mismos comandos | `7 / 7 pass` — brief ≤ 4 KB (tope duro con recorte declarado incluso con 80 preguntas), secciones pobladas/vacíos (declaradas N/A no son vacíos), preguntas abiertas/bloqueantes, fuentes no leídas por motivo y siguiente paso; `BriefService` versiona solo al cambiar el contenido y SIN consumir revisión (metadato derivado); el catálogo lo antepone como `case.<id>.brief` con su huella en el manifiesto y la revalidación detecta un brief regenerado; se regenera en import, azure-refresh, apply (chat/ecosistema/documental), adopt de review points, confirmación de respuesta y al terminar el job del ecosistema (`onFinished`); paridad firma→skill para los 12 formatos de la bóveda (txt/md/sql/csv/json/pdf/png/jpg/jpeg/webp/docx/xlsx → doc-texto/doc-pdf-funcional/doc-hoja-calculo/doc-imagen) con skills ≤ 12 KB; presupuesto del perfil de chat intacto (≤ 16 KB) tras el ajuste de `v4-gap-analysis` |
| Regresión V4 tras E4 | GREEN | `npm run test:v4` | `tests 501 / pass 501 / fail 0` (2026-12-03) |
| T16-test (E6 artefacto HTML) | RED | `node --test test/v4-artifact-html.test.js` (sin la ruta ni `artifact-html.js`) | `1 test / fail 1` por aserción: `GET /api/cases/:id/ecosystem/artifacts/html` responde 404 (esperado 200 con HTML) |
| T16-impl | GREEN | `node --test test/v4-artifact-html.test.js` | `1 / 1 pass` — documento autocontenido tras sesión (anónimo → 401): `<!doctype html` + `<style>` embebido, sin `<script>` ni `src/href` externos, título hostil del caso escapado (`&lt;script&gt;…`), `@media print` para exportar a PDF; CSP propia de la ruta (`default-src 'none'; style-src 'unsafe-inline'`) porque la global (`style-src 'self'`) bloquearía los estilos embebidos |
| T15 paridad plantilla (Q-09, BR) | GREEN directo | `node --test test/v4-story-template-parity.test.js` | `1 / 1 pass` al primer intento — **Excepción TDD: prueba de caracterización**; no describe comportamiento nuevo sino que fija la correspondencia ya existente 24↔24 entre `storySectionDefinitions()` y `story-enrichment-template.md` (número y título normalizado), para que una divergencia futura rompa visiblemente |
| T17 (E5 spike OneDrive) | — | — | **Excepción TDD: documentación** (REQ-019 excluye implementación). Entregable: `e5-informe-onedrive.md` + Q-13 actualizada en decision-log con recomendación A (resolver OneDrive en la iniciativa SharePoint-context, mismo conector Graph delegado); decide Estrella |
| Regresión V4 tras E6 | GREEN | `npm run test:v4` | `tests 503 / pass 503 / fail 0` (2026-12-03). Durante la entrega la propia regresión expuso una carrera **del test** `caps_per_import_and_daily`: escribía el estado con `store.write` directo y un commit en segundo plano (drenado/brief) podía pisar el snapshot nuevo → la escritura se movió dentro de `store.serial`. Las suites de navegador real (chat/drafts/team) muestran timeouts intermitentes solo bajo carga completa (varias instancias de Chrome en paralelo); cada una pasa aislada y la corrida final es limpia — anotado como flakiness de infraestructura de prueba, no de producto |

> Nota RED: el primer intento falló con `ERR_MODULE_NOT_FOUND`; se creó el esqueleto vacío
> para que el RED fallara por la razón esperada (regla TDD #1) antes de implementar.
> Durante GREEN se detectó y corrigió una carrera real: las extracciones en segundo plano
> commitean revisiones del caso; la ingesta reintenta con revisión fresca (máx. 5).

## Decisiones de implementación registradas

- La bóveda (C1) reutiliza `ContextFileService`: original inmutable `data/onboarding-v4/context-files/<caso>/<archivo>/<versión>/original` (0600/0700), hash sha256, extracción sin red vía socket y fragmentos citables `FILE-…`. El snapshot Azure no se modifica (su `sourceHash` es evidencia); la procedencia vive en `origin` del archivo y el resumen por adjunto en `state.vaultIngests` (tope 20). Esto satisface BR-09 sin un almacén paralelo; la ruta `data/onboarding-v4/vault/` del CP2 §2.1 queda implementada como `context-files/` existente — anotado para la aprobación de la SPEC (Q-12 confirmó la recomendación; misma garantía, un solo almacén).
- Formatos comunes = lista del extractor (`txt md sql csv json pdf png jpg jpeg webp docx xlsx`); otros → `skipped-unsupported` visible (AC-14).
- `upload()` acepta `origin` opcional; llamadores existentes no cambian.
- E2: el `clientRequestId` sintético es un UUID determinista derivado de `sha256('auto-enrich:'+sourceSnapshotId)` (la SPEC decía `'auto-' + id`, que no cumple el formato UUID exigido por el contrato del ecosistema; misma idempotencia natural). El flag maestro vive en la entidad `enrich-config.json` (apagado por defecto); no se agregó `V4_AUTO_ENRICH_ON_IMPORT` como env duplicado — `V4_ADMIN_ALLOWLIST` sí es runtime (acepta `tid:oid` de SSO o id local). La API usa `GET/PUT`; el chequeo de origen anti-CSRF se extendió a `PUT`. El "Reintentar" humano tras un fallo es el botón normal de enriquecer (no hay endpoint nuevo). — Decisiones pendientes de visto bueno del PO al aprobar la SPEC.
- **Excepción TDD (T07/T10):** la página de configuración e indicadores (`public/onboarding-v4/admin.html|js`) es interfaz estática sobre las APIs ya probadas (`enrich-config`, `usage`); validación manual: página servida con `__V4_BASE__` resuelto, carga restringida por `/api/access.permissions.admin`, guardado vía `PUT` con revisión, sección Indicadores con tarjetas + collapse por importación y paginado 200. Prueba de navegador: decisión pendiente para el PO (agregarla al cierre si la exige el gate).
- E4: dos defectos encontrados y corregidos por la propia regresión durante la entrega: (1) el brief NO consume revisión del caso — un bump en segundo plano invalidaba el `expectedRevision` que el cliente acababa de recibir tras importar/refrescar; (2) el brief se regenera DENTRO de `QuestionService.schedule`, antes de capturar el diagnóstico — si cambiara después, el manifiesto capturado dejaría obsoleto el análisis recién producido.
- E4 pendiente (decisión para el PO): el **runtime del worker dedicado** de análisis (deploy bwrap/systemd en el VPS, segundo socket) es infraestructura de T18; el contrato del lado del repo (skills versionadas, mapeo firma→skill en código, presupuestos y prueba de paridad BR-12) quedó listo. El origen `doc-analysis` del ledger se emitirá cuando ese worker exista.
- E3: la contabilización se hace envolviendo el perfil Hermes por consumidor (`withUsageTracking` con origen `ecosystem`/`diagnosis`/`chat`/`documentary`) y persiste en `data/onboarding-v4/usage-ledger.jsonl` (JSONL solo-agregar, un escritor, sin contenido de fuentes). La SPEC §2.4 proponía persistir `runs[]` dentro de cada job; el ledger central cubre los mismos datos con un único punto de intercepción y habilita la agregación sin recorrer jobs — decisión anotada para la aprobación de la SPEC. El origen `doc-analysis` se emitirá cuando exista el worker de E4.

- E6: la proyección HTML (`src/onboarding-v4/artifact-html.js`) trata el markdown del expediente como **dato**, nunca como marcado confiable: todo se escapa y el conversor solo reconoce encabezados/listas/hr/párrafos. La ruta devuelve `content-disposition: inline` con el nombre `expediente-<caso>-v<versión>.html` y `cache-control: private, no-store`. El "PDF" es la impresión del navegador (mismo criterio que la publicación SFA); no se agregó dependencia de render.

## Pendientes de validación

- (Cerrados) E5 y T19 entregados; UAT ESC-09 evidenciado con el caso real `795af1bf` de producción
  (ticket Azure 3567, 2026-12-03): import → bóveda (`3567 Badge_circulo_Darnel.pdf` ingerido con
  procedencia y fuente FILE citable) → corrida automática `completed` → job 8/8 etapas con propuesta
  citando comentarios Azure + el PDF de la bóveda → brief v2 → 9 inferencias en el ledger
  (41 807 in / 14 384 out tokens, estimados, 224 s). El smoke T20 quedó cubierto por el smoke público
  de la publicación (8/8); el umbral Q-07 se fija con la operación real. Aprobación: D-08.

## TRUST 5 — corrida del gate (2026-12-03, entregas E1–E6, rama `feat/v4-azure-import-enriquecimiento-inicial`)

| Gate | Comando | Resultado |
|---|---|---|
| Build/Lint | `npm run check:v4` | PASA — `node --check` de los 56 módulos V4, exit 0 |
| Tests (corrida 1) | `npm run test:v4` | 497/503 — 6 timeouts, todos en `test/v4-chat-browser.test.js` (navegador real bajo carga completa) |
| Tests (aislada) | `node --test test/v4-chat-browser.test.js` | 7/7 pass — confirma flakiness de infraestructura de prueba, no de producto (ya anotada arriba en E6) |
| Tests (corrida 2) | `npm run test:v4` | **503/503 pass, exit 0** — suite completa en verde |
| Gobernanza | `install/verify-governance.sh <raiz> --feature <carpeta> --strict` | Iniciativa: solo falta `cp5-closure` + aviso de Excepción Ready (esperado: CP5 bloqueado por D-07 hasta aprobación de Estrella). A nivel repo: `Falta extensibilidad` (el marco no está instalado en dashboardma — pre-existente, fuera del alcance de esta feature; dueño: solicitante) |
| Secured (muestreo del diff E1–E6) | grep de secretos/logs sobre `17bdc25^..a953fe9` | Sin secretos hardcoded (`SESSION_SECRET`/allowlist vía env); sin `console.*` en módulos nuevos; `escapeHtml` + CSP propia en `artifact-html.js` (cubierto por T16) |

Hallazgos del gate (deduplicados; confirmados por ejecución directa, no especulativos):

1. Flakiness navegador bajo carga (med) — reproducida (corrida 1) y trazada (aislada 7/7; corrida 2 limpia). No bloquea; riesgo de infra de prueba ya documentado, dueño: equipo, revisar si se repite en CI.
2. `Excepción Ready` no era legible por `verify-governance` (línea con `**`) — **reparado** en este documento (línea 6 en formato plano; contenido idéntico a D-07).
3. `cp2-spec` sin sección de criterios de aceptación (strict) — **reparado**: nueva §6 que referencia AC-01..14/ESC-01..12 del expediente (fuente única), sin duplicarlos.
4. Cierre CP5 bloqueado (alto, por diseño) — faltan: aprobación de Estrella (historia LISTA, CP1/CP2/ADR-011), UAT ESC-09, smoke T20 (fija Q-07/NFR-01) y `cp5-closure.md`. No reparable por el agente; dueño: Estrella (PO).
5. Commits `bf1ca37` (E6) y `a953fe9` (E5+T19) con asunto en español (la regla pide commits en inglés) (bajo) — decisión pendiente: no se reescribe historia publicada por cuenta propia.

**Veredicto TRUST 5: NO PASA para cierre (CP5)** — las entregas E1–E6 pasan los gates técnicos (build, suite completa 503/503, evidencia TDD por par o excepción declarada, seguridad y trazabilidad), pero la iniciativa no puede cerrarse sin los pendientes del punto 4.

## Validación adicional en vivo — 2026-12-04

Solicitud del usuario: probar importación Azure 3567, generar análisis y reporte, y documentar resultados. [Informe de esta ejecución](evidence/2026-12-04-azure-3567/cp4-live-run.md) · [Dashboard QA](evidence/2026-12-04-azure-3567/qa-dashboard.html).

Importación, análisis 8/8 y reporte generado por alias comprobados. Cierre de esta nueva ejecución: **blocked**, por ocho hallazgos documentados y gobernanza local incompleta. Suite local: 632/632; producción usa un commit diferente, identificado en la evidencia. No se modificó código, infraestructura ni aceptación funcional. El cierre histórico citado en CP5 permanece como antecedente de su versión; esta ejecución registra el resultado del desplegado observado el 2026-12-04.
