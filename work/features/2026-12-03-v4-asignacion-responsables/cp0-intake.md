# Intake (CP0)

**Status:** draft
**Feature:** v4-asignacion-responsables
**Product:** dashboardma — Onboarding V4 + reporte SFA
**Owner:** responsable del producto
**Date:** 2026-12-03
**Historia:** `work/stories/2026-12-03-asignacion-responsables-compartida.md` (LISTA, v4: v3 + DS-05 validado por el PO)

## 1. Entrada

Al revisar el reporte SFA (`/dashboard/enrich/sfa/`), el PO pidió asignar responsables:

- en #bloqueantes, por pregunta;
- en #tareas, solo por área, de modo que todas las tareas y subtareas del área queden con la
  persona elegida.

Pidió guardarlo en el servidor para reutilizarlo después en V4, con las áreas y las personas
de Equipo.

Decisiones del PO (2026-12-03):

- Se crea el área UX/UI, con Iván Román.
- Asignan seis personas: Mauricio, Luis Alejandro Herrera, Carolina, Estrella, Rogelio y
  Álvaro.
- Cada pregunta toma al líder de su área, con edición manual.
- Álvaro e Iván se dan de alta en V4 sin roles de edición.

## 2. Contexto

- V4 ya lee el directorio de equipo que publica Equipo (`team-directory.json`), con las
  áreas y las membresías por actor. Revisión 3 en producción, que ya incluye el área UX/UI.
- La sesión `ma_ct_session` tiene `Path=/dashboard`. La firma el login y la validan Equipo y
  V4 con `getSession`, así que el reporte estático puede llamar a la API de V4 con la misma
  sesión. Esto resuelve Q-04 por lectura de código y se confirma con un request real en CP4.
- V4 resuelve al actor por `tid` + `oid` contra su archivo privado de identidades. Una
  identidad sin roles es válida para la API.
- El patrón `mutate` de V4 (revisión esperada, recibo por `clientRequestId`, auditoría) se
  reutiliza.
- El reporte SFA es un HTML estático generado por `build.py` y publicado por copia en el
  dashboard principal.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| Historia | doc | `work/stories/2026-12-03-asignacion-responsables-compartida.md` | no |
| Código V4 | repo | `src/onboarding-v4/server.js`, `store.js`, `team-directory.js` | no |
| Código Equipo | repo | `src/people/*`, `docs/people/equipo.md` | no |
| Reporte SFA | doc | `work/features/2026-12-01-sfa-rutas-2026/dashboard/` | sí (cliente anonimizado, tras SSO) |
| Identidades de Entra ID de Álvaro e Iván | servicio | CLI de Azure del PO (solo lectura) | sí (no se versionan) |

## 4. Preguntas Abiertas

- Ninguna bloqueante. En la historia, Q-01, Q-02, Q-03, Q-08 y Q-09 están respondidas, y
  Q-04 está resuelta por código y pendiente de confirmar con un request real.
- Q-05 (el markdown deja de ser la fuente de personas) se aplica con la recomendación.
- Diferidas: Q-06 (excepciones por subtarea) y Q-07 (UI dentro de V4).

## 5. No-Goals

- Asignar una subtarea a alguien distinto del líder de su área.
- Pantallas dentro de V4.
- Notificaciones.
- Horas, validación de subtareas o fechas.
- Escribir en Equipo, en el directorio o en Azure.

## 6. Capas Afectadas

- [x] backend V4: recurso `assignment-boards` (lectura y acciones), almacén y manifiesto.
- [x] frontend (reporte SFA estático): selectores, filtro y KPI conectados a la API.
- [x] operación: alta de identidades (V4 y Equipo) e instalación del manifiesto y de la lista
  de asignadores.

## 7. Responsables Preliminares

- Accountable: responsable del producto.
- Implementación: agente con el harness.
- QA: `npm run test:v4` más una prueba de navegador del reporte.
- UAT: ESC-14 con el PO.

## 8. Tamano Estimado

M (3–4 días). Supera 2 días y crea un contrato: CP1, CP2 y ADR obligatorios.

## Gate CP0 -> CP1

- [x] Contexto y fuentes ubicados.
- [x] No-goals escritos.
- [x] Accountable definido.
- [x] Preguntas abiertas registradas (ninguna bloqueante).

**Siguiente checkpoint:** CP1.
**Riesgos principales:**

- Alta de identidades en producción (configuración privada y reinicio de V4).
- Coherencia entre el manifiesto y el reporte.
- Sesión compartida entre el dashboard principal y V4.
