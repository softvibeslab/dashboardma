# SRS (CP1)

**Status:** ratificado
**Ratificación:** Ratificado por el PO el 2026-12-02 en la sesión de Claude Code: «sigue», en respuesta directa a «Para empezar el código (CP4) necesito que ratifiques CP1 y CP2, incluido el ADR-010».
**Feature:** onboarding-v4-descubrimiento-azure
**Date:** 2026-12-02
**Historia:** `work/stories/2026-12-02-onboarding-v4-descubrimiento-antes-de-azure.md` (LISTA, v2)

## Problem

Los requerimientos que llegan por fuera de Azure (documentos de un cliente) se analizan
fuera de V4. Si después se importa el ticket, nace un segundo expediente sin el trabajo
previo. No hay forma de validar el análisis con una vista o un PDF, ni de aprobarlo y pasarlo
a Azure conservando el mismo expediente.

## Needs

- NEED-001: Identificar y filtrar los expedientes que aún no tienen ticket Azure
  («Descubrimiento»).
- NEED-002: Enriquecer un expediente sin ticket igual que uno importado (hoy ya funciona; se
  protege con regresión).
- NEED-003: Validar el análisis con una vista Reporte y un PDF por audiencia (Ejecutivos,
  Comercial, Técnico), solo con datos del expediente.
- NEED-004: Aprobar el análisis dentro de V4 dejando quién, cuándo y la cita textual.
- NEED-005: Una vez aprobado, abrir el formulario de Azure precargado sin que V4 escriba en
  Azure.
- NEED-006: Vincular el ticket creado al mismo expediente, sin duplicados, sin perder el
  historial y sin anular la aprobación.
- NEED-007: Continuar el flujo normal de V4 (guía, «Actualizar fuente de Azure», «Traer de
  Azure») después de vincular.

## Non-Functional Needs

- Ninguna escritura en Azure (NFR-02 de la historia).
- Reporte y PDF solo tras SSO y con los permisos actuales (NFR-05).
- Auditoría de la vinculación y de la cita (NFR-03).
- Vincular es idempotente y seguro ante concurrencia (NFR-06).
- Accesibilidad por teclado (NFR-04) y carga del Reporte en menos de 2 s (NFR-01).

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Agregar la fuente Azure cambia el hash del funcional y anula la aceptación | high | ADR-010: la fuente vinculada desde Descubrimiento no entra al hash de aprobación |
| Un ticket se vincula a dos expedientes | high | Unicidad por `root.id` + proyecto + organización dentro del store serializado (NFR-06) |
| La URL precargada es demasiado larga | med | Recortar la necesidad; conservar siempre título y enlace al expediente |
| El PDF se ve distinto según el navegador | low | Estilos de impresión probados en Chrome y Edge |

## Traceability

NEED-001→AC-01; NEED-002→AC-02; NEED-003→AC-03/04/05; NEED-004→AC-06;
NEED-005→AC-07/08/16; NEED-006→AC-09/10/11/13/14; NEED-007→AC-12/15.

## Human Approval

- [x] Ratificado: ver encabezado.

## Gate CP1 -> CP2

- [x] Problema escrito sin solución.
- [x] Necesidades funcionales y no funcionales listadas.
- [x] Riesgos visibles.
- [x] Matriz de trazabilidad.
- [x] Aprobación humana registrada.
