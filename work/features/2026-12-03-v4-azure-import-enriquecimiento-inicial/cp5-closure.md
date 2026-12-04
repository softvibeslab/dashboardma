# Cierre (CP5) — Enriquecimiento inicial al importar de Azure

**Fecha:** 2026-12-03
**Aprobación:** solicitante (Rogelio Garcia), D-08 del decision-log: «ya cierra la iniciativa yo la
apruebo» (sesión Claude Code, 2026-12-03). Asume la aprobación de esta iniciativa; la designación de
Estrella (D-05) queda superada para esta historia.
**Historia:** `work/stories/2026-12-03-v4-azure-import-enriquecimiento-inicial.md` — v5, **LISTA**.
**Release publicado:** `01bb57945ad44b924721302be1eb18974718dfb2`
(`release/v4-enriquecimiento-20261203`; ver `publication.md`).

## Qué se entregó

| Entrega | Resultado |
|---|---|
| E1 Bóveda | Adjuntos Azure → original inmutable con procedencia `origin`, extracción y fuente citable; fallos/formatos no soportados visibles |
| E2 Disparo + configuración | Enriquecimiento automático al importar (flag maestro, preset de etapas, topes, idempotencia por snapshot); CRUD versionado en `/admin` con allowlist (`V4_ADMIN_ALLOWLIST`) |
| E3 Indicadores | Ledger JSONL de tokens por inferencia/origen; reporte por importación con detalle colapsable, agregados y alerta de tope diario |
| E4 Brief + skills por formato | Brief ≤ 4 KB como fuente del catálogo que guía a Hermes; 4 skills de análisis por formato (ADR-011); contrato listo, worker dedicado pendiente (T18) |
| E5 Spike OneDrive | `e5-informe-onedrive.md`; recomendación A (conector único en la iniciativa SharePoint-context) — decisión Q-13 abierta, no bloquea |
| E6 Artefacto HTML | `GET …/ecosystem/artifacts/html`: expediente autocontenido imprimible, escapado, sin requests externos |
| T19 Docs | `docs/onboarding-v4/enriquecimiento-inicial.md` (manual + administración + runbook); referencia técnica y README enlazados |

## Evidencia de cierre

- **TDD:** RED→GREEN por entrega en `cp4-validation.md`; excepciones declaradas (T15 caracterización,
  T07/T10 UI estática, T17 documentación). Suite final del merge publicado: **527/527**.
- **TRUST 5:** corrida registrada en `cp4-validation.md` (gates técnicos PASA; el bloqueo de cierre que
  dejó era la aprobación del PO, resuelta por D-08).
- **Publicación:** `publication.md` — build en el host, `--check-config` OK, respaldo previo,
  contenedor healthy, smoke público 8/8, vecinos intactos.
- **UAT (ESC-09) con caso real:** caso `795af1bf-df0e-4e12-bc24-d325a42092c9` (ticket Azure 3567),
  importado por el solicitante el 2026-12-03 con el flag encendido: bóveda con
  `3567 Badge_circulo_Darnel.pdf` ingerido, corrida automática `completed`, job `d0bba7a6` con 8/8
  etapas completadas citando comentarios del ticket y el PDF de la bóveda, brief v2, 9 inferencias en
  el ledger (41 807 in / 14 384 out tokens estimados, 224 s). La propuesta espera aceptación humana en
  el panel del Ecosistema — por diseño, nada se aplica sin selección.

## Deuda y seguimiento (no bloquea)

| Punto | Dueño / destino |
|---|---|
| Worker dedicado de análisis documental (deploy bwrap/systemd, origen `doc-analysis`) | T18 — iniciativa propia (ADR-011 ya aprobado con esta) |
| Q-13 OneDrive | Decisión del solicitante sobre la recomendación A (`e5-informe-onedrive.md`) |
| Umbral NFR-01 (Q-07) | Se fija con operación real; indicadores de `/admin` dan la línea base |
| Retención/rotación de `usage-ledger.jsonl` | Definir cuando el volumen lo amerite (runbook) |
| Q-04 (propuesta global vs por etapa) y Q-15 (pptx/doc) | Abiertas para una iteración futura |
| Commits E5/E6 con asunto en español (regla: inglés) | Aceptado como está; no se reescribe historia publicada |

## Reversión

Receta en `publication.md` (volver a `b5ba23c` con su release conservado en el host; respaldo
`backups/enriquecimiento-inicial-20261203T121806Z/`).
