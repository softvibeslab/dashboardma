# CP0 — V4 orientada al equipo

**Status:** approved
**Feature:** onboarding-v4-team
**Product:** dashboardma
**Owner:** responsable del producto solicitante
**Date:** 2026-11-26
**Historia:** ../../stories/2026-11-26-onboarding-v4-team.md

## Entrada y autorización

Solicitud textual: «haz una version 4 enfocada a el equipo», recibida en la conversación del proyecto después del análisis de la reunión. Autoriza preparar la nueva versión. La historia y el contrato detallado se presentan en revisión; no se atribuye aprobación a decisiones aún no presentadas.

## Contexto

PM/BA deben reorganizar salidas mezcladas para revisarlas con Negocio. El cierre de la reunión pide especificación funcional primero, técnica después y tiempos posteriormente. V3 ofrece contexto, fuentes, revisión documental y preparación técnica, pero su modelo mantiene un expediente activo y no contiene una aceptación funcional independiente.

## Fuentes consultadas

| Fuente | Referencia | Aporte |
|---|---|---|
| Reunión transcrita | meet/meet1PM.md; 4:49–11:25, 41:02–42:23, 52:34–58:44 y 1:01:28–1:02:53 | Problemas, revisión funcional, control de cambios y secuencia acordada |
| Chrome / Stream | Contraste realizado en el análisis previo | El contenido disponible es una transcripción; no se verificaron pantallas compartidas |
| Código local | Rama feature/onboarding-v3-hermes-agent-bridge, commit 1480139040d42a939149abb60ba0c4e5f0c7e0c5 | Estado real de V3 y adaptadores reutilizables |
| Modelo heredado | src/onboarding-v2/model.js | Especificaciones, criterios, dependencias y decisiones por contenido |
| Continuidad V3 | src/onboarding-v3/continuity.js | Revisión de contexto, procedencia y preparación de SPEC |
| Migración V3 | docs/onboarding-v3/migration.md | Límites de intake, bandeja y dependencias |
| Puente de agente | docs/hermes-agent-bridge.md | Candidato no conectado al arranque; no se anuncia como funcionalidad operativa |

Solo se trasladan necesidades de trabajo. No se reproducen conversaciones personales, nombres de clientes, credenciales ni registros reales de operación.

## Puntos de decisión

- Aprobar o ajustar la estructura provisional y el flujo descritos en la historia y CP2.
- Confirmar el piloto interno y el responsable de aceptación funcional definido en CP2.
- La plantilla consolidada externa se mantiene como dependencia futura: el contrato propone un formato provisional explícito para que pueda decidirse sin esperar un archivo no disponible.

## Alcance y no objetivos

Incluye bandeja del equipo, expedientes separados, ficha funcional, preguntas, revisión y aceptación previa a preparación técnica. No incluye despliegue productivo, apertura a clientes externos, escritura Azure, migración automática, calculadoras de estimación ni ejecución de desarrollo por agentes.

## Capas y runtime observados

Frontend: HTML, CSS y módulos JavaScript nativos. Backend: Node.js, módulos ES y HTTP nativo. Persistencia actual: archivos JSON. No se encontró perfil local del producto ni una instalación .ecosystem360. Los comandos observados provienen de package.json; no se inventa un perfil aprobado.

## Responsables y tamaño

Accountable propuesto: responsable del producto solicitante. Consultados: PM/BA, Negocio interno, Arquitectura/Desarrollo y QA. Carril Contrato CP0–CP5 por cambio de varias capas, datos y decisiones de autorización. La duración no se cotiza en este intake.

## Estado del gate

Contexto y fuentes reunidos; decisiones documentadas. Este expediente no declara aprobaciones de CP1 ni CP2, ni permite iniciar código antes de la aceptación citable del contrato.

Aprobación del paquete v1: «si» — usuario solicitante, responsable del producto, conversación del proyecto, 2026-11-26. Ver evidencia de historia y CP2.
