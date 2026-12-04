# Intake (CP0)

**Status:** draft
**Feature:** onboarding-v4-mis-areas
**Product:** dashboardma — onboarding V4
**Owner:** responsable del producto
**Date:** 2026-12-01
**Historia:** `work/stories/2026-12-01-onboarding-v4-mis-areas.md` (LISTA v4; v2 aprobada el 2026-12-01 y v4 con «Configurar áreas»)

> Salida de CP0. No autoriza implementacion.

## 1. Entrada

Origen de la solicitud: conversacion (responsable del producto, 2026-12-01).

Resumen en una frase:

Al primer login en V4 la persona elige sus áreas y la principal; después puede editarlas
desde una opción bajo su nombre; y el agente del chat puede proponer el cambio de área de
la propia persona, aplicado con la confirmación humana existente.

## 2. Contexto

- Las áreas ya existen: People es el escritor canónico (`person.areas`, solo coordinator) y
  V4 lee la proyección `onboarding.v4.team-directory.v1` montada en solo lectura (ADR-005).
- El actor V4 se resuelve por `tid+oid` del SSO; persona↔actor se mapea con bindings privados.
- No existe flujo de primera sesión, ni menú en el bloque de identidad del sidebar, ni
  ninguna operación del agente sobre personas/áreas (sus propuestas hoy solo tocan campos
  funcionales del expediente y siempre las aplica un humano).
- La feature publicada hoy (filtro de responsables por área) ya consume membresías en los
  selectores de V4: esta historia la alimenta con autoservicio.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| Expediente de la historia | doc | `work/stories/2026-12-01-onboarding-v4-mis-areas.md` | no |
| Código V4/People | repo | `src/onboarding-v4/`, `src/people/`, `public/onboarding-v4/`, `public/equipo/` | no |
| Contrato Equipo→V4 + ADR-005 | doc | `work/features/2026-11-27-people-simple-v4/` | no |
| Perfil del agente | repo | `integrations/hermes/onboarding-v4/`, `scripts/onboarding-v4-hermes-worker.py` | no |

## 4. Preguntas Abiertas

- [ ] Q-01 — ¿Dónde vive la marca de onboarding (completado/pospuesto)? (bloquea; rec.: en la persona de People)
- [ ] Q-03 — Actor sin binding: ¿mensaje al coordinator, sin alta automática? (bloquea)
- [ ] Q-04 — Agente solo cambia áreas propias, nunca de terceros (bloquea; supuesto a aprobar)
- [ ] Q-02, Q-05 (logout en el menú), Q-06 (llamada directa a People vs proxy), Q-07 (chat solo por expediente) — no bloqueantes.

## 5. No-Goals

- Cambiar áreas de terceros desde V4 o el agente; altas de personas; crear/archivar áreas
  desde V4; roles/permisos/grants; chat global fuera de expediente; sincronización Azure.

## 6. Capas Afectadas (preliminar)

- [x] backend (People: acción self; V4: contrato de chat; worker/perfil Hermes)
- [x] frontend (V4: modal de bienvenida, menú de identidad, editor "Mis áreas")
- [ ] android
- [ ] maui
- [x] data (campo de onboarding en la persona; sin cambio de esquema de la proyección)
- [ ] infra (sin cambio de montajes)

## 7. Responsables Preliminares

- Accountable propuesto: responsable del producto.
- Areas a consultar: coordinator (bindings), seguridad (acción self + agente).

## 8. Tamano Estimado

Mayor a 2 dias (M, multi-capa) — CP1/CP2 obligatorios.

## Gate CP0 -> CP1

- [x] Contexto y fuentes ubicados.
- [x] No-goals escritos.
- [x] Accountable preliminar definido.
- [x] Preguntas abiertas registradas.
