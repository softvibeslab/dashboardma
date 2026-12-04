# Intake (CP0)

**Status:** ready-for-cp1
**Feature:** `guest-access-external-people`
**Product:** dashboardma (Dashboard MobilityApps)
**Owner:** Product (Rogelio García, PO)
**Date:** 2026-12-04
**Historia:** `work/stories/2026-12-01-personas-foraneas-acceso-invitado.md` (LISTA — aprobada v2 el 2026-12-04)

> Salida de CP0 del ciclo `../core/feature-lifecycle.md`. No autoriza implementacion.

## 1. Entrada

Origen de la solicitud: conversacion (chat de Coordinación, 2026-12-01)

Resumen en una frase:

Coordinación necesita dar de alta personas foráneas (sin cuenta Azure) en `/dashboard/equipo/#personas`, asignarles áreas y generarles un link dinámico con token para que, en modo invitado, vean y respondan como borrador únicamente las preguntas que tienen asignadas en la etapa de enriquecimiento del onboarding V4.

## 2. Contexto

- El People store rechaza hoy cualquier identidad que no venga de la copia de Azure (`src/people/store.js`); habrá un tipo nuevo de persona `kind: external`.
- La proyección People→V4 (`team-directory.json`, `src/people/v4-directory.js`) solo publica membresías con binding a identidad Azure (tid/oid); se extenderá a un directorio v2 con actores externos `guest:{uuid}` (decisión del PO, requiere ADR en CP2).
- Todo el dashboard exige SSO Microsoft (`src/auth.js`); el modo invitado será una superficie nueva fuera del SSO con sesión propia (cookie HttpOnly) canjeada desde el token del link.
- Decisiones ya tomadas por el PO (historia, sección 17): el invitado ve y responde **como borrador** (confirma el equipo interno); ve **solo sus preguntas + contexto mínimo citado**; link de **7 días** renovable (el nuevo revoca el anterior), **multiuso** durante su vigencia; **sin envío de correos** (el coordinador comparte el link); el invitado ve nombres pero **nunca correos internos**.
- El alcance funcional, los 11 AC, 11 escenarios y 5 sets de datos ya están aceptados por el PO en la historia; CP1/CP2 parten de ahí, no se renegocian aquí.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| Historia enriquecida aprobada v2 | doc | `work/stories/2026-12-01-personas-foraneas-acceso-invitado.md` | no |
| Código actual de Personas y V4 | repo | `src/people/`, `src/onboarding-v4/`, `src/auth.js`, `public/equipo/` (rama `feature/onboarding-v4-team`, commit `1480139`) | no |
| Captura del expediente "Buscador" (V4, etapa Contexto) | doc | aportada por el solicitante en el chat (2026-12-01) | no |
| Plantillas del cliente (requerimientos y estimación PERT) | doc | `docs/estrella/` (3 PDF) | no |

## 4. Preguntas Abiertas

- [ ] Ninguna que bloquee CP1: Q-01..Q-07 de la historia están respondidas y Q-08 (etapas posteriores al enriquecimiento) quedó diferida explícitamente.

## 5. No-Goals

- Envío automático de correos o notificaciones al invitado.
- Escritura hacia Azure AD o Azure DevOps; los externos jamás se sincronizan a Azure.
- Aprobación/confirmación funcional por invitados (reservada al equipo interno).
- Acceso de invitados a etapas posteriores al enriquecimiento (Funcional, Revisión, Entrega) — diferido (Q-08).
- Chat con Hermes para invitados.

## 6. Capas Afectadas (preliminar)

- [x] backend
- [x] frontend
- [ ] android
- [ ] maui
- [ ] data
- [ ] infra

## 7. Responsables Preliminares

- Accountable propuesto: Product (PO: Rogelio García)
- Areas a consultar: Backend (People store, directorio V4, auth de invitado), Frontend (UI Equipo y vista de invitado), Seguridad (revisión de la superficie de token en CP4)

## 8. Tamano Estimado

mayor a 2 dias (estimación gruesa L: ≈ 5-8 días con IA y harness) — CP1/CP2 son obligatorios.

## Gate CP0 -> CP1

- [x] Contexto y fuentes ubicados.
- [x] No-goals escritos.
- [x] Accountable preliminar definido.
- [x] Preguntas abiertas registradas (pueden seguir abiertas, no ignoradas).
