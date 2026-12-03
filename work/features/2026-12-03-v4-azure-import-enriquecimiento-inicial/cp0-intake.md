# Intake (CP0)

**Status:** draft
**Feature:** v4-azure-import-enriquecimiento-inicial
**Product:** Onboarding V4 (dashboard MobilityApps)
**Owner:** Estrella (PO, designada 2026-12-03); solicitante: Rogelio Garcia
**Date:** 2026-12-03
**Historia:** `work/stories/2026-12-03-v4-azure-import-enriquecimiento-inicial.md` (Readiness: EN REVISION — debe estar LISTA antes de desarrollo)

> Salida de CP0 del ciclo feature-lifecycle. No autoriza implementacion.

## 1. Entrada

Origen de la solicitud: chat del solicitante (2026-12-03), a partir del análisis del
pipeline que produjo el reporte `/dashboard/enrich/sfa/` (caso piloto SFA, documentos de
`dashboardma/Alvaro/`).

Resumen en una frase:

Al importar un requerimiento desde Azure DevOps en Onboarding V4, descargar sus adjuntos a
una bóveda por requerimiento en el VPS, generar automáticamente el expediente enriquecido
(subconjunto de etapas configurable) con análisis Hermes por formato, registrar el consumo
de tokens por importación, y dar a Hermes un brief del caso para guiar al usuario a
completar lo que falta.

## 2. Contexto

- El caso piloto SFA demostró el valor del expediente de 24 secciones, pero se produjo a
  mano (sesión de agente + build.py + publicación manual).
- V4 ya tiene: snapshot Azure (solo lectura), pipeline Ecosistema 360 de 8 etapas que
  genera el artefacto "Historia enriquecida" de 24 secciones, diagnóstico con preguntas por
  área, propuestas con revisión humana + recibo, chat Hermes con 8 skills y guía
  determinista.
- Huecos: el import no dispara nada; los adjuntos PDF/DOCX de Azure no se extraen
  (`metadata-only`); no hay brief persistente del caso para el chat; no existe contabilidad
  de tokens por importación.
- Decisiones ya tomadas por el solicitante (expediente, sección 17): subconjunto de etapas
  configurable con dashboard CRUD (allowlist: Rogelio Garcia y Mauricio Solano), tracking
  de consumo con detalle por importación, bóveda por requerimiento en el VPS con análisis
  por formato, spike OneDrive sobre el CP0 de SharePoint-context, topes iniciales 8
  runs/import y 100 runs/día, bóveda en `data/onboarding-v4/vault/` con cuota 100 MB/caso,
  worker de análisis documental dedicado (ADR en CP2).

## 3. Fuentes

| Fuente | Tipo | Referencia |
|---|---|---|
| Expediente de la historia (v4) | historia | `work/stories/2026-12-03-v4-azure-import-enriquecimiento-inicial.md` |
| Patrón dorado SFA | ejemplo | `work/stories/2026-12-01-sfa-rutas-2026.md` + `work/features/2026-12-01-sfa-rutas-2026/` |
| Código V4 | repo | `src/onboarding-v4/` (server, integrations, ecosystem-service, question-service, context-extractor), `scripts/onboarding-v4-hermes-*.py`, `integrations/hermes/onboarding-v4/skills/` |
| CP0 SharePoint/Graph | feature relacionada | `work/features/2026-12-01-onboarding-v4-sharepoint-context/cp0-intake.md` |
| Docs V4 | wiki | `docs/onboarding-v4/wiki/arquitectura.md`, `technical-reference.md`, `hermes-chat-operations.md`, `ecosystem.md` |

## 4. Preguntas Abiertas

| ID (historia) | Pregunta | Bloquea |
|---|---|---|
| Q-06 | Tamaño y formato del brief del caso dentro de los presupuestos del perfil | Si (se resuelve en CP2) |
| Q-10 | Consolidación del código `src/onboarding-v4/` en una base versionada antes de CP3 | Si |
| Q-04 | Propuesta global vs por etapa en la UI | No |
| Q-05 | ¿C5 (HTML/PDF por caso) entra o va después? | No |
| Q-13 | Spike OneDrive: integración aquí o en la feature SharePoint | No |
| Q-15 | Formatos extra (`pptx`, `doc` legado) | No |

El detalle completo (respuestas y recomendaciones aceptadas) vive en la sección 17 del
expediente.

## 5. No-Goals

- Aplicar propuestas de IA sin revisión humana y recibo.
- Implementación completa de OneDrive/SharePoint (solo spike + decisión).
- OCR adicional, `pptx`/`doc` legado (salvo decisión Q-15 posterior).
- Cambios del lado Azure DevOps (sigue solo lectura con PAT).
- Migración de casos históricos a la bóveda.
- Publicaciones manuales tipo `/dashboard/enrich/sfa/`.

## 6. Capas Afectadas (preliminar)

| Capa | Afectada | Cambio |
|---|---|---|
| Backend (Node, V4) | Si | Bóveda + ingesta, disparo `azure-imported`, config CRUD + allowlist, métricas de consumo, brief del caso |
| Integración IA (broker/worker Hermes) | Si | Registro de tokens por run; worker de análisis documental con skill por formato (ADR) |
| Frontend (dashboard V4) | Si | Vista de configuración (CRUD), sección de indicadores, estados del job post-import |
| Infra (VPS) | Si | Ruta de bóveda, cuotas, permisos, backups |
| Datos | Si | Entidades nuevas: configuración versionada, métricas por run/importación, metadatos de bóveda |
| Azure DevOps | No | Sin cambios (solo lectura) |

Multi-capa con contratos internos nuevos y datos sensibles → **Contrato CP0–CP5 con SPEC
(CP2) y ADR** (confirma la evaluación DoR: muy por encima de 2 días; estimación ≈ 211 h,
sección 24 del expediente).

## 7. Responsables Preliminares

| Rol | Persona |
|---|---|
| Solicitante | Rogelio Garcia |
| Administradores de configuración (allowlist) | Rogelio Garcia, Mauricio Solano |
| PO (aprueba historia y CP1/CP2) | Estrella (identidad por confirmar en People) |
| Backend lead / Arquitectura (ADR Q-14) | pendiente |
| Frontend, QA, Infra | pendiente |

## 8. Tamano Estimado

XL — ≈ 211 h con contingencia (rango 117–264 h), 6–7 semanas, 6 entregas E1–E6
(sección 24 del expediente). Requiere SPEC (CP2) y ADR del análisis por formato.

## Gate CP0 -> CP1

- [x] Historia citada (`work/stories/2026-12-03-v4-azure-import-enriquecimiento-inicial.md`) — aún EN REVISION; debe quedar LISTA antes de CP3
- [x] Carril confirmado: Contrato CP0–CP5
- [x] PO nombrada: Estrella (falta su aprobación de CP0)
- [ ] Q-10 (base de código consolidada) con plan acordado
- **Siguiente checkpoint:** CP1 (SRS) + ADR Q-14 en borrador
- **Riesgos principales:** base de código V4 sin consolidar (Q-10); superficie nueva de datos sensibles (bóveda); costo de inferencia sin tope calibrado hasta tener datos de C7
