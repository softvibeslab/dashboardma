# Intake (CP0)

**Status:** draft
**Feature:** onboarding-v4-descubrimiento-azure
**Product:** dashboardma — onboarding V4
**Owner:** responsable del producto
**Date:** 2026-12-02
**Historia:** `work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md` (LISTA, v2)

## 1. Entrada

Conversación con el PO (2026-12-02). Al revisar el requerimiento SFA Rutas 2026, pidió una
funcionalidad para requerimientos que primero se analizan, se visualizan y se validan, y que
solo una vez aprobados pasan a Azure para obtener un ID y seguir enriqueciéndose en V4.
Eligió la opción A (enlace precargado + vincular ID, sin escribir en Azure) y aprobó la
historia: «apruebo descubrimiento antes de Azure con lo recomendado».

Resumen:
- Expediente en «Descubrimiento» (sin Azure).
- Vista Reporte y PDF por audiencia.
- Aceptación funcional con cita obligatoria.
- «Pasar a Azure»: crear con el formulario precargado y vincular el ID al mismo expediente.
- Después sigue el flujo normal.

## 2. Contexto

- Ya existe y se reutiliza:
  - «＋ Nuevo requerimiento» crea un expediente sin Azure.
  - El contexto acepta PDF, DOCX, XLSX y URL.
  - El análisis y el enriquecimiento de Ecosistema no exigen ticket.
- El vínculo Azure es una fuente `kind: azure` en `sourceSnapshots`. «Traer de Azure»
  detecta duplicados por esa fuente.
- Hoy, un `source-import` no inicial crea una nueva versión funcional y pide reconciliación,
  y eso invalida la aceptación. Q-01 lo cambia solo para la vinculación desde Descubrimiento
  (ADR en CP2).
- La lectura Azure de producción usa la política `project` con `agileNestCorp` y es de solo
  lectura.
- El piloto SFA Rutas 2026 (`work/features/2026-12-01-sfa-rutas-2026/dashboard/`) es la
  referencia del reporte y del PDF.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| Historia | doc | `work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md` | no |
| Código V4 | repo | `src/onboarding-v4/model.js`, `server.js`, `context-*.js`, `ecosystem-routes.js`, `guide.js`; `public/onboarding-v4/*` | no |
| Piloto | doc | `work/features/2026-12-01-sfa-rutas-2026/dashboard/` | sí (requerimiento de cliente, anonimizado; tras SSO) |
| Configuración Azure de producción | servicio | Contenedor `dashboardma-onboarding-v4` (solo el modo de política) | sí (no se copian valores) |

## 4. Preguntas Abiertas

- Ninguna bloqueante: Q-01, Q-02 y Q-04 quedaron respondidas con la recomendación, y Q-03,
  Q-05, Q-06 y Q-09 validadas.
- Diferidas: Q-07 (escribir de vuelta en Azure) y Q-08 (estado «descartado en
  descubrimiento»).

## 5. No-Goals

- Crear el ticket por API o escribir en Azure (opción B).
- Enlaces públicos fuera del SSO.
- Cotización o cifras generadas por IA en el PDF.
- Cambios a Ecosistema, a archivos o a SharePoint.

## 6. Capas Afectadas

- [x] backend V4: vista `discovery`, `azure-link`, cita en la aceptación, datos del reporte y
  regla de versión al vincular.
- [x] frontend V4: etiqueta y filtro, pestaña Reporte, PDF con estilos de impresión, cita en
  la aceptación y panel «Pasar a Azure».

## 7. Responsables Preliminares

- Accountable: responsable del producto.
- Implementación: agente con el harness (backend y frontend V4); QA con la suite
  `npm run test:v4` y UAT del piloto SFA.

## 8. Tamano Estimado

M (~4–6 días). Supera 2 días: CP1 y CP2 son obligatorios, con ADR de Q-01 en CP2.

## Gate CP0 -> CP1

- [x] Contexto y fuentes ubicados.
- [x] No-goals escritos.
- [x] Accountable definido (responsable del producto).
- [x] Preguntas abiertas registradas (ninguna bloqueante; Q-07 y Q-08 diferidas).

**Siguiente checkpoint:** CP1 (SRS).
**Riesgos principales:** cambio de la regla de versión funcional al vincular (ADR), longitud
de la URL precargada y diferencias de impresión entre navegadores.
