# SRS (CP1)

**Status:** draft
**Feature:** v4-azure-import-enriquecimiento-inicial
**Owner:** Estrella (PO)
**Date:** 2026-12-03
**Intake:** `cp0-intake.md`
**Historia:** `work/stories/2026-12-03-v4-azure-import-enriquecimiento-inicial.md` (v4, EN REVISION)

> Software Requirements Specification. Salida de CP1. Requiere aprobacion humana (Estrella)
> antes de CP2.

## 1. Problem

Al importar un requerimiento desde Azure DevOps, el caso V4 arranca casi vacío (solo título
y necesidad), los adjuntos binarios del ticket no se leen y el enriquecimiento depende de un
clic manual. El agente Hermes no conoce lo generado entre runs. El resultado del piloto SFA
(expediente de 24 secciones producido a mano) demostró el valor; falta que V4 lo produzca
solo, con las fuentes del ticket, y que el agente guíe a completar lo que falta.

## 2. Users And Needs

| User / Area | Need | Priority |
|---|---|---|
| Coordinador que importa | Que el expediente inicial se genere solo, con las fuentes del ticket | must |
| Responsable funcional | Revisar e incorporar selectivamente propuestas con citas verificables | must |
| PO (Estrella) | Ver qué falta, decidir preguntas bloqueantes, aprobar readiness | must |
| Administradores (Rogelio Garcia, Mauricio Solano) | Configurar etapas automáticas y topes; ver consumo por importación | must |
| Hermes (agente) | Contexto persistente de lo generado para guiar sin re-descubrir | must |
| Infra | Operar bóveda y worker dentro de límites y backups conocidos | must |

## 3. Requirements

| REQ | Requisito | Componente | AC (historia) |
|---|---|---|---|
| REQ-001 | Al importar, descargar los adjuntos del work item (raíz e hijos) a la bóveda del requerimiento en el VPS: original inmutable + hash + procedencia + fecha + versión | C1 | AC-11 |
| REQ-002 | Validar formato por firma (lista común del extractor) y extraer contenido con el extractor sin red; fuente citable con cobertura real | C1 | AC-03 |
| REQ-003 | Adjunto ilegible, corrupto, sobre límite o de formato no soportado → original en bóveda y fuente `not-read` con motivo diferenciado; el pipeline continúa | C1 | AC-04, AC-14 |
| REQ-004 | Tras importar, encolar automáticamente el pipeline Ecosistema 360 con causa `azure-imported`, idempotente por importación; job visible con etapas | C2 | AC-01, AC-07 |
| REQ-005 | El subconjunto de etapas lo define la configuración vigente (preset); el import nunca falla por el enriquecimiento | C2, C6 | AC-01, AC-05 |
| REQ-006 | `azure-refresh` re-analiza sin duplicar preguntas ni sobrescribir respuestas confirmadas o responsables | C2 | AC-09 |
| REQ-007 | Flag global off → comportamiento actual intacto; botón manual disponible | C6 | AC-08 |
| REQ-008 | Configuración CRUD: presets de etapas, flag, modo "solo diagnóstico", topes de inferencia; versionada y auditada | C6 | AC-12 |
| REQ-009 | Acceso a la configuración e indicadores restringido en servidor a la allowlist (Rogelio Garcia, Mauricio Solano; `tid+oid` desde People); fuera de ella → 403 | C6 | AC-12 |
| REQ-010 | Registrar por cada run de IA disparado por importación: tokens entrada/salida, duración, etapa, resultado; sin registro el job no se considera completado | C7 | AC-13 |
| REQ-011 | Vista de indicadores: fila por importación (tokens totales) con detalle colapsable por etapa/run; agregados: costo medio por caso, fallos por etapa, `not-read` por motivo, saturación de cola, consumo diario vs tope | C7 | AC-13 |
| REQ-012 | Topes de inferencia: por importación (inicial 8 runs) y diario (inicial 100 runs); al exceder el diario, pausar el disparo automático con alerta visible; topes editables en C6 | C2, C6, C7 | AC-01, AC-05 |
| REQ-013 | Brief del caso: resumen versionado con hash (secciones pobladas, huecos, preguntas abiertas, manifiesto de fuentes) regenerado al aplicar propuestas/respuestas; incluido en la captura de contexto del chat dentro de los presupuestos | C3 | AC-06 |
| REQ-014 | El chat responde "qué falta" citando brief + diagnóstico vigente, sin inventar fuentes; preguntas bloqueantes solo se cierran con respuesta humana confirmada | C4 | AC-06 |
| REQ-015 | Análisis documental de la bóveda con skill seleccionada por formato validado, vía worker dedicado (ADR-011); el perfil de chat no cambia | C4 | AC-02 |
| REQ-016 | La propuesta inicial puebla las secciones que las fuentes permiten, todo `Propuesto IA` con citas; nada se aplica sin selección humana y recibo | C2, C4 | AC-02 |
| REQ-017 | Jobs fallidos quedan visibles con causa y reintento manual; sin reintentos automáticos | C2 | AC-05 |
| REQ-018 | Artefacto "Historia enriquecida" (md 24 secciones) accesible por caso; versión HTML/PDF tras SSO si se aprueba E6 | C5 | AC-10 |
| REQ-019 | Spike OneDrive (timebox): informe de viabilidad sobre el CP0 SharePoint-context; sin implementación | C8 | — |
| REQ-020 | Bóveda: ruta privada `data/onboarding-v4/vault/<caseId>/`, cuota 100 MB/caso, alerta global 10 GB, borrado lógico, dentro de backups del VPS | C1 | AC-11 |

## 4. Non-Functional

NFR-01..NFR-07 de la historia (tiempo ≤ umbral Q-07, costo acotado, aislamiento sin red,
presupuestos Hermes, trazabilidad con recibos, almacenamiento con cuotas, observabilidad
100 % de runs medidos).

## 5. Out Of Scope

No-goals del CP0: sin aplicar IA sin revisión, sin OneDrive implementado, sin OCR nuevo ni
`pptx`/`doc`, sin cambios en Azure DevOps, sin migración de casos históricos.

## 6. Acceptance

La historia (secciones 11–14) define AC-01..AC-14, ESC-01..ESC-12 y DS-01..DS-04; UAT
ESC-09 con la PO usando el ticket espejo del caso SFA.

## Gate CP1 -> CP2

- [ ] Aprobación de Estrella (PO) de este SRS
- [ ] ADR-011 (análisis documental por formato) aceptado
- [ ] Q-06 (formato/tamaño del brief) resuelta en CP2
- Riesgo abierto: ninguno nuevo; Q-10 cerrada el 2026-12-03 (base consolidada, ver decision-log)
