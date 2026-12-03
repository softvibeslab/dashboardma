# CP1 — necesidades del equipo

**Status:** approved
**Feature:** onboarding-v4-team
**Owner:** responsable del producto solicitante
**Date:** 2026-11-26
**Intake:** [CP0](cp0-intake.md)

## Problema

El equipo no tiene una forma común de saber qué funcionalidad está acordada con Negocio, qué dudas impiden avanzar y qué versión deben tomar las áreas técnicas. Los documentos mezclan audiencias y los comentarios no siempre dejan clara la decisión vigente.

## Usuarios y necesidades

| Área | Necesidad | Prioridad |
|---|---|---|
| PM/BA | Coordinar funcionalidades, responsables y pendientes sin reconstruir documentación | Must |
| Negocio interno | Entender, comentar y aceptar una funcionalidad concreta | Must |
| Arquitectura/Desarrollo | Recibir una versión funcional identificable y estable para preparar su trabajo | Must |
| QA | Revisar criterios y escenarios desde el análisis | Must |

## Visión

Un mismo expediente conecta fuentes, definición funcional, preguntas, comentarios, decisiones y preparación técnica. Cada persona encuentra su siguiente acción; todos revisan la misma versión.

## Necesidades y trazabilidad

| ID | Necesidad | Fuente | Verificación propuesta |
|---|---|---|---|
| NEED-001 | Gestionar varias funcionalidades y el trabajo propio sin reemplazar otra | Solicitud V4 equipo; límite V3 en migration.md | Crear dos expedientes, navegar y conservar ambos |
| NEED-002 | Leer un documento funcional comprensible | Reunión 4:49–11:25 y 34:18–38:25 | UAT de ficha funcional sin reconstrucción manual |
| NEED-003 | Resolver preguntas con responsable y visibilidad de bloqueos | Reunión 52:34–55:34 | Pregunta bloqueante abierta impide aceptar |
| NEED-004 | Revisar comentarios y cambios sobre secciones concretas | Reunión 41:02–42:23 | Comentario anclado, resolución e historial por expediente |
| NEED-005 | Aceptar un alcance antes de preparar la parte técnica | Reunión 1:01:28–1:02:53 | Aceptación vigente del responsable requerido |
| NEED-006 | Mantener la procedencia y límites de fuentes e IA | Pregunta sobre links 41:02; límites del código local | Texto extraído y metadatos se distinguen |
| NEED-007 | Permitir QA temprano sin afirmar pruebas ejecutadas | Reunión 44:52; modelo V2 existente | Casos planificados vinculados a criterios |

Los requisitos, escenarios y datos que hacen comprobables estas necesidades están en la [historia](../../stories/2026-11-26-onboarding-v4-team.md) y la [SPEC aprobada](cp2-spec.md).

## Necesidades no funcionales

Persistencia tras recarga y reinicio; detección de ediciones concurrentes; teclado y estados de carga/vacío/error; permisos efectivos en servidor; decisiones asociadas a versiones; no modificar datos de V3 al trabajar en V4. No se prometen disponibilidad empresarial ni rendimiento sin medición.

## Riesgos y tratamiento propuesto

| Riesgo | Tratamiento |
|---|---|
| Usar un formato distinto del consolidado esperado | Etiquetar y aprobar explícitamente la estructura provisional |
| Confundir filtros por área con permisos | Separar presentación de autorización y comprobar ambos en pruebas |
| Dar por aprobados cambios posteriores | Validar versión/contenido de aceptación y mantener decisiones históricas |
| Heredar el único borrador global | Almacén V4 por expediente según ADR aceptado |
| Anunciar conexiones no configuradas | Mostrar estado real del adaptador y límites de lectura |
| Ampliar el primer incremento a todo el ciclo PM | Diferir calculadoras, cronograma y publicación hasta acordar reglas |

## Aprobación humana

Pendiente sobre esta versión del paquete. Elaborar estos borradores no significa avanzar formalmente checkpoints ni aprobar por cuenta del responsable del producto.

Aprobación del paquete v1: «si» — usuario solicitante, responsable del producto, conversación del proyecto, 2026-11-26. Ver evidencia de historia y CP2.
