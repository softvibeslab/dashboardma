# Implementation Plan (CP3)

**Status:** draft
**Feature:** sfa-rutas-2026
**Owner:** Product Owner del proyecto (pendiente de nombrar)
**Date:** 2026-12-01
**Spec:** `cp2-spec.md`

> Salida de CP3. **La SPEC aún no está aprobada**: este plan queda en borrador ejecutable y
> el código NO inicia hasta (a) historia `work/stories/2026-12-01-sfa-rutas-2026.md` LISTA,
> (b) aprobación humana de CP1 y CP2, (c) respuesta a Q-01, Q-03, Q-05, Q-06, Q-13, Q-15.
> Plan a nivel de programa: la Fase 0 y la Fase 1 bajan a pares TDD; F2–F4 se detallan en el
> refinamiento de su fase.

## 0. Fases Del Programa

| Fase | Contenido | REQ cubiertos | Salida |
|---|---|---|---|
| F0 Fundaciones | Monorepo/repos, CI, esquema base, registro de dispositivos, auth/roles, descarga operativa, BackOffice base (usuarios/roles/dispositivos), contrato e interfaz JDE de lectura, threat model | REQ-001..005 (parcial), 027, 029 (lectura) | Login real end-to-end en piloto técnico |
| F1 Preventa | Itinerario/expedición, clientes, orden de venta, motor de precios/impuestos (casos dorados JDE), sustitutos, sugeridos, voucher, cotización, envío a JDE, retenidos, modo offline completo | REQ-006..018, 028, 029 | Piloto de preventa en 1 ruta |
| F2 Reparto y devoluciones | Entrega preventa, parciales + bonif. proporcional, hoja de alisto, devoluciones en ruta y fuera de ruta (WMS), impresiones | REQ-019..021, 030 | Piloto de reparto |
| F3 Cobranza y liquidación | Cobro vencidas, multimoneda, depósitos, CEDI/solvencia, cierre de día, liquidación | REQ-022, 023, 025, 026 | Ciclo de valores completo |
| F4 Venta directa, supervisión y BI | Venta directa, encuestas, inventario cliente, supervisión, estadísticas, ETL OBIEE | REQ-024, 031..033 | Paridad funcional total |
| Fase 6 (transversal) | Desglose de tareas/subtareas por área, validación por líder de área + PO, asignación de persona por área y planeación con horas (manuales por ahora) — detalle en `cp3-fase6-wbs-asignacion.md` | todas | Backlog ejecutable validado, asignado y planeado por fase |

## 1. Tasks By Team

| Layer | Task | Owner | Depends On | Estimate |
|---|---|---|---|---|
| infra | F0-INF1: repos (`sfa-mobile-android`, `sfa-backoffice`), CI con `test_cmd` por capa, ambientes dev/QA | DevOps | — | M |
| data | F0-DAT1: esquema base BackOffice (usuarios, roles, dispositivos, catálogos, staging JDE, eventos) | Data | — | M |
| backend | F0-BE1: servicios externos v1 (login, registro de dispositivo, descarga operativa) con TLS y cifrado de mensaje | Backend | F0-DAT1 | L |
| backend | F0-BE2: capa de interoperabilidad JDE v1 (lectura de catálogos, listas, itinerarios) tras contrato Q-05 | Backend | Q-05, F0-DAT1 | L |
| frontend | F0-FE1: BackOffice base (usuarios, roles, dispositivos, parámetros) | Frontend | F0-BE1 | M |
| android | F0-AN1: app base (login, BD local cifrada, descarga operativa, shell por rol) | Android | F0-BE1 | L |
| security | F0-SEC1: threat model (`design/threat-model.md`) + revisión de F0 | Seguridad | F0-BE1 | S |
| android | F1-AN1: expedición/itinerario (asistente y sin asistente, eventos GPS) | Android | F0-AN1 | L |
| android | F1-AN2: clientes (alta/edición/coordenadas/llamada) | Android | F0-AN1 | M |
| android | F1-AN3: orden de venta (captura, sugeridos, voucher, cotización, cola offline) | Android | F1-AN1 | XL |
| backend | F1-BE1: motor de precios/descuentos/promos/impuestos (paridad JDE, casos dorados) — librería compartible con cálculo móvil | Backend | Q-13, F0-BE2 | XL |
| backend | F1-BE2: servicios de pedido (disponibilidad, sustitutos, recepción, envío a JDE, retenidos) | Backend | F1-BE1 | L |
| frontend | F1-FE1: BackOffice de pedidos retenidos, catálogos de preventa y consultas | Frontend | F1-BE2 | M |
| qa | F1-QA1: suite de casos dorados JDE + suite offline=online en CI | QA | F1-BE1 | M |
| — | F2–F4: se descomponen en el refinamiento de cada fase (mismo formato) | — | F1 | — |

## 1b. Test-First Pairs (TDD)

Pares de F0/F1 derivados de los AC de la spec (comando = `verification.test_cmd` del perfil
del producto SFA una vez creado; placeholder `npm run test` / `./gradlew test` por capa).
Cada par exige fila RED y fila GREEN en `cp4-validation.md`.

| ID | AC / REQ | Tarea | Hecha cuando |
|---|---|---|---|
| T01-test | AC-01 / REQ-001 | Escribir `device_registry_rejects_unregistered_device` | test FALLA: el endpoint aún acepta dispositivos no registrados |
| T01-impl | AC-01 | Implementar gate de dispositivos en servicios externos | test PASA; suite verde |
| T02-test | AC-02 / REQ-002,004 | Escribir `login_downloads_operational_data_and_filters_menu_by_role` | FALLA: no existe generación de datos operativos por rol |
| T02-impl | AC-02 | Implementar login + generación/descarga de datos operativos | PASA; suite verde |
| T03-test | AC-05 / REQ-017 | Escribir `tax_engine_applies_isc_after_discount_and_vat_after_isc` con DS-02 (total esperado 1,213.25) | FALLA: motor de impuestos inexistente |
| T03-impl | AC-05 | Implementar motor de impuestos (ISC %/fijo tras descuento, IVA tras ISC, exentos/exonerados) | PASA; suite verde |
| T04-test | AC-04 / REQ-006,017 | Escribir `pricing_engine_offline_equals_online_totals` | FALLA: no hay cálculo local |
| T04-impl | AC-04 | Implementar cálculo local con datos operativos compartiendo la librería del motor | PASA; suite verde |
| T05-test | AC-03 / REQ-013,017 | Escribir `order_line_resolves_price_discount_promo_online` | FALLA: servicio de disponibilidad/precio no existe |
| T05-impl | AC-03 | Implementar servicio de disponibilidad/precio/promos | PASA; suite verde |
| T06-test | AC-06 / REQ-014 | Escribir `order_keeps_line_and_logs_lost_sale_when_no_stock` | FALLA: la línea se cancela o no se registra venta perdida |
| T06-impl | AC-06 | Implementar advertencia + registro de venta perdida | PASA; suite verde |
| T07-test | AC-07 / REQ-015 | Escribir `backoffice_substitutes_article_and_recalculates` | FALLA: sin lógica de sustitutos |
| T07-impl | AC-07 | Implementar sustitución con recálculo y advertencia | PASA; suite verde |
| T08-test | AC-08 / REQ-011 | Escribir `new_customer_duplicate_id_rejected_and_no_order_no_jde` | FALLA: alta sin validación de duplicados ni regla de traslado |
| T08-impl | AC-08 | Implementar validación de identificación + regla "sin pedido no viaja a JDE" | PASA; suite verde |
| T09-test | AC-14 / REQ-009 | Escribir `skipped_stop_requires_no_attention_reason` | FALLA: la parada cierra sin motivo |
| T09-impl | AC-14 | Implementar motivo obligatorio de no atención/salto | PASA; suite verde |
| T10-test | AC-16 / REQ-028 | Escribir `backoffice_reprocesses_retained_order_into_jde` (JDE doble/stub) | FALLA: no existe cola de retenidos |
| T10-impl | AC-16 | Implementar retención y reproceso de pedidos | PASA; suite verde |
| T11..Tnn | AC-09..AC-13, AC-15 | Pares de F2/F3/F4 (entrega parcial, cobranza, depósitos, venta directa, CEDI, cierre) | Se generan en el CP3 de su fase con este mismo formato |

## 2. Contracts

| Contract | Producer | Consumer | Version | Status |
|---|---|---|---|---|
| API servicios externos móvil (login, descarga, pedidos, recibos, eventos…) | backend | android | v1 | draft (OpenAPI a producir en F0) |
| Contrato de interoperabilidad JDE (órdenes, clientes, catálogos, solvencia) | equipo ERP + backend | backend | v1 | draft — **bloqueado por Q-05** |
| Contrato WMS (devoluciones, órdenes de retiro) | equipo WMS + backend | backend | v1 | draft — **bloqueado por Q-06** |
| Modelo de datos de indicadores para ETL OBIEE | data | equipo BI | v1 | draft (F4) |
| Formato de voucher/factura/recibo impresos | backend | android | v1 | draft — **bloqueado por Q-03/Q-04** |

## 3. Repo Paths (spec <-> codigo)

El código del SFA NO vive en `dashboardma` (este repo solo aloja el harness y los
artefactos). Propuesta de repos a crear en F0 (nombres finales a confirmar por el PO):

| Layer | Repo | Path(s) | Runtime |
|---|---|---|---|
| android | `sfa-mobile-android` (nuevo) | `app/`, `core/pricing/`, `core/sync/`, `features/<modulo>/` | Kotlin / Android |
| backend | `sfa-backoffice` (nuevo) | `services/external/`, `services/domain/`, `services/interop/` | a decidir en F0 (ADR-001) |
| frontend | `sfa-backoffice` | `web/` | a decidir en F0 (ADR-001) |
| data | `sfa-backoffice` | `db/migrations/`, `etl/obiee/` | SQL + herramienta ETL (ADR-002) |
| infra | `sfa-backoffice` | `deploy/`, `ci/` | según hosting del Distribuidor (Q-07) |

ADRs a producir en F0: ADR-001 stack del BackOffice, ADR-002 estrategia ETL/BI, ADR-003
protocolo de sincronización offline e idempotencia, ADR-004 distribución del motor de
cálculo (librería compartida vs doble implementación verificada por casos dorados).

## 4. Branch Strategy

- Base branch: `main` (por repo nuevo)
- Feature branch: `feature/f0-<tarea>`, `feature/f1-<tarea>` …
- Merge policy: squash con PR + CI verde (suite de la capa + casos dorados)
- Release target: tags por fase (`v0.x` F0 piloto técnico, `v1.0` cierre F4)

## 5. Expected Evidence

| Gate | Evidence | Where |
|---|---|---|
| TDD por par | Filas RED y GREEN con comando y salida observada | `cp4-validation.md` (tabla de evidencia) |
| Paridad JDE | Reporte de la suite de casos dorados (0 diferencias) | `evidence/golden-cases/` |
| Offline=online | Reporte de la suite comparativa | `evidence/offline-parity/` |
| Seguridad | Threat model + revisión (dispositivos, TLS, authz servidor, BD cifrada) | `design/threat-model.md`, `evidence/security/` |
| UAT por rol | Actas ESC-17 por fase firmadas por PO | `evidence/uat/` |
| TRUST 5 | Checklist ejecutado por fase antes de cerrar | `cp5-closure.md` |

## 6. Gates (from LAYER_PROFILE)

- [ ] Perfil del producto SFA creado con `active_layers: [android, backend, frontend, data, infra]` y `verification.*` por capa (prerrequisito)
- [ ] build + test + lint verdes por capa en CI
- [ ] Suite de casos dorados JDE verde (desde F1)
- [ ] Revisión de seguridad (threat model F0; revisión por fase)
- [ ] verify-story LISTA + verify-governance --strict por fase
- [ ] trust5

## 7. Observability

- Logs: servicios externos e interop con correlación por `request_id` y código de empleado
  (sin datos personales de clientes ni montos en claro en logs de acceso).
- Metrics: pedidos recibidos/retenidos/reprocesados, latencia de descarga operativa, colas
  offline pendientes por dispositivo, diferencias de cálculo detectadas (meta: 0).
- Alerts: pedidos retenidos > umbral → administrador; fallo de interfaz JDE/WMS → TI;
  dispositivos con cola offline > 24 h → supervisor.

## 8. Rollback Plan

- Por fase y por ruta piloto: si el piloto falla, la ruta regresa al SFA actual (que sigue
  operativo durante toda la transición — estrategia Q-09); los datos capturados en el nuevo
  sistema ya están en JDE (fuente de verdad), por lo que no hay migración inversa.
- Por despliegue: BackOffice con releases versionados y reversibles; app distribuida con
  versión anterior disponible para reinstalación; migraciones de BD con script de reversa.

## Gate CP3 -> CP4

- [x] Tareas por capa con owner y dependencias (F0/F1; F2–F4 en su refinamiento).
- [x] Cada criterio de aceptacion tiene su par test -> implementacion (T01–T10; resto por fase).
- [ ] Contratos acordados y versionados (**bloqueado**: Q-03, Q-05, Q-06).
- [x] Branch y release target definidos.
- [x] Evidencia esperada declarada por gate.
- [x] Rollback descrito.
- [ ] Autorización para codificar (**bloqueado**: historia LISTA + aprobación CP1/CP2).
