# Spec (CP2)

**Status:** draft
**Feature:** v4-azure-import-enriquecimiento-inicial
**Product:** Onboarding V4
**Owner:** Estrella (PO)
**Date:** 2026-12-03

> Basada en `cp1-srs.md`, el expediente
> `work/stories/2026-12-03-v4-azure-import-enriquecimiento-inicial.md` (v4) y ADR-011.
> El código NO inicia hasta: historia LISTA, aprobación humana de CP1 y CP2, y Q-06
> resuelta (sección 6.4 propone la respuesta).

## 1. Problem

Ver CP1 §1. Entregas E1–E6 (historia §21): bóveda, disparo automático + configuración,
consumo, brief + análisis por formato, spike OneDrive, artefacto HTML/PDF.

## 2. Diseño por componente

### 2.1 Bóveda por requerimiento (C1 — REQ-001..003, 020)

- Layout: `data/onboarding-v4/vault/<caseId>/<sourceId>/<version>/` con `original.<ext>` +
  `meta.json` (`{sha256, origin:{kind:'azure-attachment'|'onedrive'|'manual', ref}, size,
  fetchedAt, actor, format:{declared, validated}, status}`). Permisos del usuario del
  servicio; nunca bajo `public/`.
- Ingesta: job `vault-ingest` dentro del flujo de import (tras `store.write`), descarga
  cada adjunto del snapshot (raíz e hijos, límite actual de 20), valida firma con el
  validador del extractor, aplica cuota (100 MB/caso → excedente `not-read: size-quota`) y
  corre la extracción sin red. Registra en el caso `vaultEntries[]` y actualiza la
  cobertura de las fuentes `AZ-…:attachment-i`.
- Estados de fuente: `readable` | `not-read:{size-limit|size-quota|corrupt|unsupported-format|encrypted|error}`.
- Borrado lógico: marca `deleted` en meta; el archivo pasa a `vault-deleted/` (mismo patrón
  que `cases-deleted/`).

### 2.2 Disparo automático (C2 — REQ-004..007, 012, 017)

- En `POST /cases/import-azure`, tras persistir el caso: si `config.flag=on` y el tope
  diario no está excedido → `vault-ingest` y al terminar → `ecosystem.start` interno con
  `clientRequestId = 'auto-' + sourceSnapshot.id'` (idempotencia natural), `cause:
  'azure-imported'`, etapas del preset vigente. Caso retomado (`source.link-existing`) NO
  re-dispara.
- `question-service.schedule()` acepta la causa nueva `azure-imported`.
- Fallos: job `failed` con causa (`hermes-unavailable`, `budget-exceeded`, …) y botón
  "Reintentar" (humano). Nunca bloquea el import (el caso queda usable).

### 2.3 Configuración (C6 — REQ-008, 009)

- Entidad `data/onboarding-v4/enrich-config.json` (un escritor, escritura atómica):
  `{revision, presets:[{id, name, stages[], mode:'full'|'diagnose-only', active}],
  flag:{enabled}, caps:{perImportRuns:8, dailyRuns:100}, updatedBy, updatedAt, history[]}`.
- API: `GET/PUT /api/admin/enrich-config` + `GET /api/admin/usage` — middleware allowlist:
  sesión V4 cuyo `tid+oid` ∈ `V4_ADMIN_ALLOWLIST` (runtime env; identidades de Rogelio
  Garcia y Mauricio Solano resueltas desde People en el despliegue). Fuera → 403; la UI ni
  siquiera muestra la entrada.
- UI: pestaña "Configuración" (solo allowlist): CRUD de presets, flag, topes; cada cambio
  crea entrada en `history` con actor y diff.

### 2.4 Consumo (C7 — REQ-010..012)

- El broker/worker devuelve (o estima, si el transporte no lo reporta) `usage:{inputTokens,
  outputTokens}` por `/execute`; el servicio lo persiste en el job:
  `contextJobs[]/ecosystem.jobs[].runs[] += {stage, origin:'ecosystem'|'doc-analysis'|'chat',
  tokensIn, tokensOut, durationMs, result}`.
- Agregación por caso/importación en `GET /api/admin/usage`: filas `{caseId, importedAt,
  totalTokens, runs[]}` + agregados (media por caso, fallos por etapa, `not-read` por
  motivo, runs/día vs tope).
- UI: sección "Indicadores" del dashboard de configuración; fila por importación con
  collapse del detalle; tarjetas de agregados. Presupuesto de datos: paginado, sin cargar
  más de 200 importaciones por vista (NFR-07).

### 2.5 Brief del caso (C3 — REQ-013, 014) — resuelve Q-06

- `state.brief = {version, hash, generatedAt, sections:{populated[], gaps[]},
  questions:{open, blocking}, sources:{readable, notRead[]}, nextAction}` — serializado
  ≤ **4 KB** (tope duro; truncamiento declarado).
- Regeneración: al terminar el job inicial y en cada `enrichment-applied`,
  `answer-confirmed`, `review-points-adopted`, `azure-refresh`.
- Inclusión: `knowledge-catalog.capture` lo antepone como fragmento fijo (prioridad máxima)
  dentro del presupuesto existente (22 KB / 18 KB); el manifiesto registra su hash.

### 2.6 Análisis por formato (C4 — REQ-015, 016)

Según ADR-011: worker dedicado, skills en
`integrations/hermes/onboarding-v4/skills-analysis/` (`doc-texto`, `doc-pdf-funcional`,
`doc-hoja-calculo`, `doc-imagen`), mapeo firma→skill en configuración de código (no
editable por UI). Salida = propuesta citable estándar.

### 2.7 Artefacto (C5 — REQ-018) y spike OneDrive (C8 — REQ-019)

- E6: módulo servidor que proyecta el md de `ecosystemArtifacts` a HTML autocontenido
  (patrón `build.py`/`template.html` del SFA, sin requests externos) en
  `GET /cases/:id/ecosystem/artifacts/html`; PDF por impresión del navegador (como
  discovery `report.js`).
- E5: spike timeboxed (8 h) sobre el CP0 SharePoint-context; entregable: informe +
  decisión Q-13 en el decision-log.

## 3. Seguridad

- Allowlist en servidor (REQ-009); bóveda fuera de `public/` con permisos mínimos;
  extractor y workers sin red; sin tokens nuevos en el repo; auditoría en configuración,
  ingesta y descargas de originales. Datos del cliente no salen del VPS salvo al perfil
  Hermes autorizado.

## 4. Test Plan (resumen)

Pares TDD por REQ en CP3; escenarios ESC-01..12 de la historia; prueba de paridad
firma↔skill (BR-12) y paridad plantilla (Q-09); UAT ESC-09 con Estrella usando DS-01
(ticket espejo SFA con adjuntos ficticios).

## 5. Rollout

1. Staging con `flag=off` → smoke manual con DS-01 (medir runs/tokens reales → calibrar
   Q-02 y NFR-01/Q-07).
2. Producción con `flag=off`; activar preset "diagnose-only" 1 semana; luego preset
   completo. Drenar jobs antes de cada despliegue (runbook existente).
3. Rollback: `flag=off` restaura el comportamiento actual (REQ-007); la bóveda es aditiva.

## 6. Criterios de aceptacion

Los criterios de aceptación AC-01..AC-14 y los escenarios ESC-01..ESC-12 viven en el
expediente `work/stories/2026-12-03-v4-azure-import-enriquecimiento-inicial.md` (fuente
única; esta SPEC no los duplica). Estado PO: pendientes de aceptación por Estrella —
mismo gate que la aprobación de esta SPEC.

## Gate CP2 -> CP3

- [ ] Aprobación de Estrella (PO) de esta SPEC y del ADR-011
- [ ] Historia LISTA (`Readiness: LISTA` con cita de aprobación de Estrella)
- [ ] Umbral NFR-01 fijado tras el smoke de staging (Q-07)
