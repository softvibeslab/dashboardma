# Implementation Plan (CP3)

**Status:** draft
**Feature:** v4-azure-import-enriquecimiento-inicial
**Owner:** Estrella (PO)
**Date:** 2026-12-03
**Spec:** `cp2-spec.md`

> Salida de CP3. **La SPEC aún no está aprobada**: plan en borrador ejecutable. El código
> NO inicia hasta (a) historia LISTA, (b) aprobación de Estrella a CP1/CP2/ADR-011.
> Tests primero: cada tarea es un par `Txx-test` (RED) / `Txx-impl` (GREEN) con evidencia
> en `cp4-validation.md`.

## 0. Entregas

| Entrega | Contenido | REQ | Salida verificable |
|---|---|---|---|
| E1 Bóveda | vault-ingest, metadatos, cuotas, estados `not-read`, borrado lógico | 001–003, 020 | ESC-01 (parcial), ESC-02/10 verdes |
| E2 Disparo + Config | causa `azure-imported`, idempotencia, flag, preset, topes, CRUD + allowlist, UI configuración | 004–009, 012, 017 | ESC-05/06/07/11 verdes |
| E3 Consumo | usage por run, agregación, API admin, UI indicadores | 010–012 | ESC-12 verde |
| E4 Brief + análisis | brief 4 KB en captura, skills-analysis + worker (ADR-011), ajuste gap-analysis | 013–016 | ESC-03/04 verdes; paridad firma↔skill |
| E5 Spike OneDrive | informe + decisión Q-13 | 019 | decision-log actualizado |
| E6 Artefacto | proyección HTML/PDF tras SSO | 018 | ESC-08 verde |

## 1. Tasks By Team (pares TDD)

| # | Capa | Tarea | Depende de | Est. |
|---|---|---|---|---|
| T01 | backend | `vault_stores_originals_with_hash_and_metadata` → módulo bóveda (layout, meta.json, cuota, borrado lógico) | — | M |
| T02 | backend | `vault_ingest_extracts_supported_formats_and_marks_not_read_reasons` → job de ingesta + integración extractor + fuentes | T01 | M |
| T03 | backend | `import_with_flag_on_queues_initial_enrichment_idempotent` → causa `azure-imported`, clientRequestId sintético, no-redisparo en retoma | T02 | M |
| T04 | backend | `import_succeeds_when_hermes_down_job_failed_with_manual_retry` → aislamiento de fallos + reintento manual | T03 | S |
| T05 | backend | `enrich_config_crud_versioned_with_audit` → entidad de configuración + API | — | M |
| T06 | backend | `admin_endpoints_403_outside_allowlist` → middleware `V4_ADMIN_ALLOWLIST` (tid+oid) | T05 | S |
| T07 | frontend | UI configuración (presets, flag, topes) visible solo allowlist | T05, T06 | M |
| T08 | backend | `runs_record_tokens_duration_stage_origin` → usage en broker/worker + persistencia en jobs | T03 | M |
| T09 | backend | `usage_api_aggregates_per_import_and_daily_caps` → agregación + pausa por tope diario con alerta | T08 | M |
| T10 | frontend | UI indicadores (fila por import + collapse + agregados, paginado 200) | T09 | M |
| T11 | backend | `brief_regenerates_on_apply_confirm_refresh_and_stays_under_4kb` → brief + inclusión en captura con hash en manifiesto | T03 | M |
| T12 | IA | Skills `skills-analysis/*` + `signature_to_skill_parity` + worker dedicado (ADR-011) | T02 | L |
| T13 | IA | Ajuste `v4-gap-analysis` (brief + fuentes `not-read`) sin exceder 16 KB | T11 | S |
| T14 | backend | `refresh_reanalyzes_without_overwriting_confirmed_answers` | T03 | S |
| T15 | qa | Suite ESC-01..12 integrada + `story_section_definitions_match_harness_template_sections` | T01–T14 | M |
| T16 | backend/frontend | E6: proyección HTML del artefacto + ruta SSO (`ESC-08`) | T11 | M |
| T17 | backend | E5: spike OneDrive (timebox 8 h) + informe Q-13 | — | S |
| T18 | infra | Ruta de bóveda en VPS, permisos, cuotas, inclusión en backups; variables `V4_ADMIN_ALLOWLIST`, `V4_AUTO_ENRICH_ON_IMPORT` | antes de E1 en staging | S |
| T19 | docs | Manual "Importar con enriquecimiento inicial", runbook (flag, topes, drenado, reintento), technical-reference | E1–E4 | S |
| T20 | qa/PO | Staging smoke con DS-01 (calibrar Q-02/Q-07) y UAT ESC-09 con Estrella | E1–E4 | M |

## 2. Dependencias externas

- Identidades `tid+oid` de Rogelio Garcia y Mauricio Solano desde People (T06/T18).
- Perfil Hermes operativo en staging con presupuesto autorizado para los smokes (T20).

## 3. Gates

- **Inicio de T01:** historia LISTA + CP1/CP2/ADR-011 aprobados por Estrella.
- **Fin de cada entrega:** evidencia RED→GREEN en `cp4-validation.md`; despliegue solo con
  jobs drenados.
- **Cierre (CP5):** TRUST 5 con evidencia ejecutada; UAT ESC-09 firmada por Estrella;
  indicadores C7 reportando datos reales.
