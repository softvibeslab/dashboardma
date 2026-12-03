# ADR-011: Análisis documental por formato con worker dedicado

**Status:** proposed (confirmación del solicitante 2026-12-03; falta aceptación del PO en CP2)
**Date:** 2026-12-03
**Feature:** v4-azure-import-enriquecimiento-inicial
**Decision owners:** Arquitectura + Estrella (PO)

## Contexto

El enriquecimiento inicial necesita analizar documentos de la bóveda (PDF funcional, hoja
de cálculo, imagen) con instrucciones distintas por formato ("skills dinámicas"). El perfil
Hermes del chat V4 concatena sus 8 SKILL.md en el system prompt con tope de 12 KB por skill
y 16 KB totales; cualquier cambio altera `profileRevision` y el contrato del chat. Cargar
skills por formato dentro de ese perfil no cabe ni es estable.

## Decisión

Un **worker de análisis documental dedicado**, separado del perfil de chat:

1. Reutiliza el patrón broker/worker existente (`scripts/onboarding-v4-hermes-broker.py` /
   `-worker.py`): sandbox bwrap sin red, herramientas solo lectura, presupuestos propios.
2. Cada job de análisis recibe UN documento extraído de la bóveda + contexto compacto del
   caso, y carga UNA skill según el **formato validado por firma** (nunca por extensión):
   `doc-pdf-funcional`, `doc-hoja-calculo`, `doc-imagen`, `doc-texto` (lista inicial).
3. Las skills de formato viven versionadas en
   `integrations/hermes/onboarding-v4/skills-analysis/<nombre>/SKILL.md`, con su propio
   tope por skill; al cargarse una por job no compiten por los 16 KB del chat.
4. La salida es una **propuesta estructurada citable** (mismo contrato de propuestas:
   supported/hypothesis/unknown + sourceRefs) que alimenta las etapas del Ecosistema 360;
   nada se aplica sin selección humana y recibo.
5. El perfil del chat y sus 8 skills **no cambian**; su `profileRevision` queda estable.

## Alternativas consideradas

- **A. Perfil único con instrucciones por formato embebidas:** revienta el tope de 16 KB o
  degrada todas las skills; cada ajuste de formato cambia `profileRevision` del chat.
  Rechazada.
- **B. Selección dinámica de skills dentro del worker de chat:** rompe el supuesto de
  prompt estable por revisión que validan broker y contrato; mezcla incumbencias
  (conversación vs análisis batch). Rechazada.
- **C. Servicio externo de análisis (fuera de Hermes):** nueva superficie de credenciales y
  egreso de documentos del cliente; contradice el aislamiento actual. Rechazada.

## Consecuencias

- (+) Formatos nuevos = agregar una skill versionada + mapeo de firma; sin tocar el chat.
- (+) Presupuesto y tope de inferencia del análisis se miden aparte (alimenta C7/Q-02).
- (+) El sandbox sin red del patrón existente cubre el requisito de no egreso (NFR-03).
- (−) Un segundo perfil/worker que operar (systemd, despliegue, drenado de jobs): se
  documenta en el runbook (REQ de documentación, sección 20 de la historia).
- (−) Dos rutas de inferencia que conciliar en los indicadores: C7 etiqueta cada run con su
  origen (`chat`, `ecosystem`, `doc-analysis`).

## Verificación

- Prueba de paridad: formato validado ↔ skill cargada (BR-12).
- ESC-01/ESC-10: PDF legible analizado y citado; formato no soportado → `not-read`.
- Presupuesto: ningún job de análisis excede los topes del preset vigente (REQ-012).
