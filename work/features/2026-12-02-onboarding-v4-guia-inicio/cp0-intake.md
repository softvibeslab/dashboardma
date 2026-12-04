# Intake (CP0)

**Status:** draft
**Feature:** onboarding-v4-guia-inicio
**Product:** dashboardma — onboarding V4
**Owner:** responsable del producto
**Date:** 2026-12-02
**Historia:** `work/stories/2026-12-02-onboarding-v4-guia-inicio.md` (EN REVISION; debe estar LISTA antes de desarrollo)

> Salida de CP0. No autoriza implementacion.

## 1. Entrada

Origen de la solicitud: conversación con el responsable del producto (2026-12-02), con una
captura del modal «Traer un requerimiento de Azure». El plan se aprobó con «ok , con la
recomendacion».

Resumen en una frase:

Al iniciar sesión, un panel de guía dice a cada persona qué tiene pendiente y su siguiente
paso, y la ayuda a traer un requerimiento de Azure por número o link, importándolo con su
confirmación.

## 2. Contexto

- `caseView` ya calcula por actor qué preguntas responde, qué criterios revisa y si decide la
  versión funcional; el listado «mine» ya filtra por rol.
- La búsqueda y la importación de Azure existen. Exigen rol `editor`; la importación es
  idempotente y retoma el expediente existente.
- El chat de Hermes hoy solo existe dentro de un expediente. F1 y F2 no usan el modelo de IA;
  la conversación libre (F3) queda diferida.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| Expediente de la historia | doc | `work/stories/2026-12-02-onboarding-v4-guia-inicio.md` | no |
| Código V4 | repo | `src/onboarding-v4/server.js`, `model.js`, `integrations.js`, `public/onboarding-v4/` | no |
| Conector Azure (política) | repo | `src/onboarding-v2/azure-intake.js`, `src/onboarding-v3/azure-links.js` | no |

## 4. Preguntas Abiertas

- [ ] Q-01: ¿ofrecer «Crear requerimiento» además de Azure cuando no hay pendientes? (no bloquea; recomendación: sí)
- [ ] Q-02: formatos de link aceptados (no bloquea)
- Q-03 (F3 Hermes) y Q-04 (métricas): diferidas.

## 5. No-Goals

- Que el modelo de IA decida o ejecute acciones (F1/F2).
- Notificaciones externas.
- Escribir en Azure o ampliar su política.
- Cambios de permisos o roles.

## 6. Capas Afectadas (preliminar)

- [x] backend (V4: `/api/guide/state`, `/api/guide/azure/lookup`)
- [x] frontend (V4: panel de guía y asistente de Azure)
- [ ] android
- [ ] maui
- [ ] data
- [ ] infra

## 7. Responsables Preliminares

- Accountable propuesto: responsable del producto.
- Areas a consultar: coordinación (prioridades de pendientes).

## 8. Tamano Estimado

Mayor a 2 dias (F1 ~2 días + F2 ~2 días): CP1/CP2 obligatorios.

## Gate CP0 -> CP1

- [x] Contexto y fuentes ubicados.
- [x] No-goals escritos.
- [x] Accountable preliminar definido.
- [x] Preguntas abiertas registradas.
