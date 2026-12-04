# Intake (CP0)

**Status:** in-review (pendiente de aprobación del PO)
**Feature:** equipo-proyectos-y-desactivacion
**Product:** dashboardma
**Owner:** Product (owner_accountable del perfil)
**Date:** 2026-12-04
**Historia:** `work/stories/2026-12-04-equipo-proyectos-y-desactivacion.md` (LISTA, verificada con `verify-story` el 2026-12-04)

> Salida de CP0 del ciclo feature-lifecycle. No autoriza implementacion.

## 1. Entrada

Origen de la solicitud: conversacion (chat Claude Code, 2026-12-04, Coordinación/Rogelio) con tabla de 25 asignaciones persona→proyecto.

Resumen en una frase:

En `/dashboard/equipo/` agregar la pestaña Proyectos (tabla #, Usuario, Correo, Proyectos con edición), mostrar proyectos en el grid de Personas y permitir desactivar/reactivar personas (baja lógica) con exclusión de la proyección a V4.

## 2. Contexto

- La vista Equipo gestiona hoy Personas (áreas) y Áreas; identidades de solo lectura desde el snapshot Azure (ADR-005: identidades solo de Azure).
- El snapshot ya trae `users[].projects` plano; el solicitante requiere granularidad proyecto·apps editable (p. ej. `Ajover · CustomerApp, SalesApp`).
- No existe baja lógica: toda identidad del snapshot aparece siempre y, con binding y áreas, se publica a V4 y recibe preguntas.
- El PO respondió 4 puntos (proyectos diferentes en fila 19; desactivar en lugar de eliminar; aplica a ambas vistas; pestaña "Proyectos") y aprobó la historia v1 con cita textual.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| Historia enriquecida HU-equipo-proyectos-01 | doc | `work/stories/2026-12-04-equipo-proyectos-y-desactivacion.md` | no |
| Tabla real de 25 asignaciones | datos operativos | `data/people-projects-seed.json` (privado, fuera de git) | si (correos corporativos) |
| Código del módulo People | repo | `src/people/`, `public/equipo/`, `public/people/`, `test/people*.test.js` | no |
| Proyección V4 | repo | `src/people/v4-directory.js`, `src/onboarding-v4/team-directory.js` | no |
| Wireframes y diagramas | doc | `design/wireframes.md`, `design/flujo.md` | no |

## 4. Preguntas Abiertas

- [x] Q-01..Q-04 respondidas por el solicitante (chat 2026-12-04); Q-05..Q-08 validadas con la aprobación v1 (ver historia, sección 17). Ninguna bloquea CP1.

## 5. No-Goals

- Publicar proyectos a V4 o cambiar el esquema `team-directory`.
- Eliminación física de personas; escritura hacia Azure AD/DevOps.
- Revocación de cuentas, sesiones o roles de acceso al dashboard.
- Catálogo CRUD de proyectos (texto libre con autocompletado en esta iteración).
- Cambios en personas externas.

## 6. Capas Afectadas (preliminar)

- [x] backend
- [x] frontend
- [ ] android
- [ ] maui
- [ ] data
- [ ] infra

## 7. Responsables Preliminares

- Accountable propuesto: Product (owner_accountable)
- Areas a consultar: Coordinación (solicitante), QA, Operación (seed en despliegue)

## 8. Tamano Estimado

mayor a 2 dias (~26 h PERT con contingencia; ver historia sección 24) — CP1/CP2 obligatorios.

## Gate CP0 -> CP1

- [x] Contexto y fuentes ubicados.
- [x] No-goals escritos.
- [x] Accountable preliminar definido.
- [x] Preguntas abiertas registradas (todas respondidas o validadas con la aprobación v1).
