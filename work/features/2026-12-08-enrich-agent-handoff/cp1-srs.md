# CP1 — Requisitos del recorrido posterior al enrich

**Estado:** APROBADO · **Historia:** ../../stories/2026-12-08-enrich-agent-handoff.md

Objetivo propuesto: al publicarse una versión vigente, orientar al participante al siguiente paso válido del mismo expediente, conservando sus borradores y las decisiones humanas.

| Necesidad | Comportamiento propuesto | Traza |
|---|---|---|
| Saber que terminó y qué produjo | Confirmar publicación/vigencia y mostrar guía una vez por actor/caso/versión/sesión | AC-01 |
| Convertir análisis en trabajo | Revisar fuentes/propuesta; incorporar selección mediante controles existentes; luego consultar pendientes reales | AC-02 |
| Continuar cuando convenga | Posponer/reabrir sin sobrescribir borradores ni cubrir otro diálogo | AC-03 |
| Pedir ayuda contextual | Preparar pregunta a Hermes sin envío automático | AC-04 |
| Pasar del reporte al expediente | Enlace del reporte nuevo al UUID y versión; históricos intactos | AC-05 |
| Conservar límites de acceso | Orientación informativa para lectores; copia externa sin guía interna | AC-06 |
| Evitar acciones sobre estado incorrecto | Revalidar vigencia; ignorar respuestas de otro caso/actor; error recuperable de lectura | AC-07 |
| Llegar a revisión/entrega con evidencia | Respetar permisos/gates y acceso con teclado/móvil | AC-08 |

Orden del recorrido: resultado → revisar fuentes/propuesta → incorporar selección → preguntas y responsables → criterios/escenarios → aprobador/revisión → entrega cuando corresponda. Se omiten pasos ya satisfechos según el servidor; no se fabrican obligaciones o aprobaciones.

Dependencias: proyección de versiones `current`, permisos V4, `stageProgress`, revisión de propuestas y chat existentes. `analysis-progress=done` no demuestra por sí solo vigencia. Los conteos del reporte no sustituyen los del expediente.

Restricciones: identidad/caso/versión por sesión; ninguna migración de estado funcional; cero envíos al chat o escrituras de negocio por abrir la guía. Los enlaces internos no se agregan a copias externas. Demo y pruebas con DEMO-01, sin datos productivos.

Diseño [aprobado](design/demo.html); pruebas/datos en secciones 11–14 de la historia. Aprobación del PO registrada en historia §22; Q-01 respondida.
