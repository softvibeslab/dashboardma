# Decision Log — v4-azure-import-enriquecimiento-inicial

| # | Fecha | Decisión | Quién | Evidencia |
|---|---|---|---|---|
| D-01 | 2026-12-03 | Subconjunto de etapas configurable con dashboard CRUD; allowlist Rogelio Garcia + Mauricio Solano | Solicitante (Rogelio Garcia) | Chat 2026-12-03; historia §17 Q-01/Q-11 |
| D-02 | 2026-12-03 | Tracking de tokens por importación con detalle colapsable + indicadores de mejora | Solicitante | Chat 2026-12-03; historia Q-02 (C7) |
| D-03 | 2026-12-03 | Bóveda por requerimiento en el VPS; análisis Hermes con skills por formato; formatos comunes; evaluar soporte extra; explorar OneDrive | Solicitante | Chat 2026-12-03; historia Q-03 (C1/C4/C8) |
| D-04 | 2026-12-03 | Recomendaciones IA confirmadas («si documenta todo»): topes 8 runs/import y 100 runs/día; bóveda `data/onboarding-v4/vault/` 100 MB/caso sin llaves dedicadas en fase 1; worker de análisis dedicado (ADR-011) | Solicitante | Chat 2026-12-03; historia Q-02/Q-12/Q-14 |
| D-05 | 2026-12-03 | PO de la iniciativa: **Estrella** (identidad corporativa por confirmar en People) | Solicitante | Chat 2026-12-03 («el PO es estrella») |
| D-06 | 2026-12-03 | **Q-10 consolidación ejecutada:** la base V4 que vivía sin versionar en el árbol de trabajo se consolidó en `feat/v4-azure-import-enriquecimiento-inicial` (commit `80758e2`, 290 archivos) y encima se aplicó la feature publicada descubrimiento-Azure con `git cherry-pick -x` de `9460530`, `550891b` y `0c2ae4f` (sin conflictos; `cp4-validation.md` local coincidía con la versión publicada). Excluidos a propósito: `Alvaro/` (documentos del cliente), `meet/`, artefactos `work/` de otras features. Evidencia: `npm run test:v4` → **480/480 pass** sobre la base consolidada | Solicitante («consolida») + agente | Commits en la rama; salida de tests 2026-12-03 |

## Pendientes de decisión

| Pregunta | Estado |
|---|---|
| Q-04 (propuesta global vs por etapa), Q-15 (pptx/doc) | Abiertas, no bloquean E1–E4 |
| Q-05 (E6 ahora o después) | Resuelta por D-07 («ya arranca con todo»): E6 entregada el 2026-12-03 (commit `bf1ca37`) |
| Q-13 (OneDrive dónde) | **Informe E5 listo** (`e5-informe-onedrive.md`): recomendación A — resolverlo en la iniciativa `2026-12-01-onboarding-v4-sharepoint-context` (mismo conector Graph delegado para SharePoint y OneDrive, destino = bóveda de esta feature); decide Estrella |
| Q-06 | Propuesta de resolución en CP2 §2.5 (brief ≤ 4 KB); la cierra Estrella al aprobar CP2 |
| Q-07 (umbral NFR-01) | Se fija con el smoke de staging (T20) |
| Aprobaciones de Estrella: CP0, CP1, CP2 + ADR-011, historia LISTA | Pendientes — bloquean el inicio de código (T01) |

| D-07 | 2026-12-03 | **Excepcion Ready:** el solicitante autoriza iniciar la implementación («ya arranca con todo») con la historia aún EN REVISION y las aprobaciones del PO pendientes. El desarrollo procede por entregas E1→E6 con TDD; CP5 NO se cierra sin la aprobación de Estrella (historia LISTA, CP1/CP2/ADR-011 y acta UAT ESC-09) | Solicitante (Rogelio Garcia) | Chat 2026-12-03 |

| D-08 | 2026-12-03 | **Aprobación y cierre:** el solicitante aprueba historia (v5, LISTA), CP1/CP2/ADR-011 y el cierre CP5, asumiendo la aprobación de esta iniciativa (supersede la designación de Estrella de D-05 para esta historia). UAT ESC-09 evidenciado con el caso real de producción `795af1bf` (ticket Azure 3567): bóveda con el adjunto PDF ingerido, corrida automática `completed`, job 8/8 etapas, brief v2, 9 inferencias en el ledger (41 807 in / 14 384 out tokens, 224 s). La propuesta queda pendiente de aceptación humana en la UI — comportamiento por diseño, no un defecto | Solicitante (Rogelio Garcia): «ya cierra la iniciativa yo la apruebo» | Sesión Claude Code 2026-12-03; `publication.md`; estado del caso en el VPS |
