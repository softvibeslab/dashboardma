# Historia: descubrimiento a equipo, preguntas y planeación

**Readiness:** LISTA
**ID:** HU-DISCOVERY-MVP
**Solicitante:** Roger, responsable de producto
**Product Owner (aprueba):** Roger
**Fecha:** 2026-12-08
**Version:** v1

## 1. Resumen Ejecutivo
Convertir el onboarding extenso en tres pasos operativos: preparar el equipo durante la generación, gestionar preguntas del reporte exacto y volver al dashboard para revisar la planeación con Hermes.

## 2. Historia
Como coordinador, quiero distribuir y resolver las preguntas del descubrimiento con mi equipo y colaboradores externos, para avanzar a una planeación con responsables y pendientes visibles.

## 3. Fuentes De Contexto
Modo de contexto: workspace. Perfil Node ESM + HTML/CSS/JavaScript; Hermes como fuente documental del agente está deshabilitado. Consultados model.js, discovery-report.js, discovery-data.js, question-service.js, question-workflow.js, question-guests.js, proposal-review.js y planning-ui.js en la base d9eddc4. Auditoría Git/VPS separada en la feature.

## 4. Alcance
Selección de participantes por área sin alterar el contenido; snapshot del reporte, adopción explícita, preguntas operativas, colaboración externa existente y retorno con Hermes. Mantener permisos y decisiones humanas. Sin envío automático, creación de personas externas, cambios de alcance del enlace personal ni generación de planeación aprobada.

## 5. Diseno
**Estado del diseno:** Aprobado
Diseño funcional y wireframe de tres pasos presentado en la respuesta anterior y aceptado con la instrucción posterior. Los SVG de la feature materializan ese diseño; no se atribuye una revisión individual de SVG al PO.

## 6. Criterios de aceptacion
| ID | Origen | Criterio | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Preparar áreas y responsables durante la generación sin cambiar los hashes del contenido analizado. | positivo/borde | Aceptado | Derivado de la guía de tres pasos autorizada; implementación delegada. |
| AC-02 | Propuesto IA | Al publicar, mostrar resumen y preguntas de la versión exacta del reporte, con procedencia y selección explícita. | positivo/borde | Aceptado | Derivado de la guía de tres pasos autorizada; implementación delegada. |
| AC-03 | Propuesto IA | Incorporar la selección una sola vez, reutilizar preguntas equivalentes y conservar respuestas existentes. | positivo/borde | Aceptado | Derivado de la guía de tres pasos autorizada; implementación delegada. |
| AC-04 | Propuesto IA | Recorrer preguntas una por una y responder o asignar con permisos y revisiones vigentes. | positivo/borde | Aceptado | Derivado de la guía de tres pasos autorizada; implementación delegada. |
| AC-05 | Propuesto IA | Invitar contactos externos y generar un enlace personal con su alcance visible, sin envío automático. | positivo/borde | Aceptado | Derivado de la guía de tres pasos autorizada; implementación delegada. |
| AC-06 | Propuesto IA | Volver al dashboard con pendientes y abrir Hermes para revisar planeación sin aprobar ni enviar automáticamente. | positivo/borde | Aceptado | Derivado de la guía de tres pasos autorizada; implementación delegada. |
| AC-07 | Propuesto IA | Conservar borradores ante errores/conflictos; ignorar callbacks de otro caso/actor y funcionar con teclado y a 390 px. | positivo/borde | Aceptado | Derivado de la guía de tres pasos autorizada; implementación delegada. |

## 7. Escenarios de prueba
| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | funcional/regresión | Caso sintético autorizado y reporte controlado | Ejecutar participation_preserves_running_report, incluyendo fallo y recuperación | Preparar áreas y responsables durante la generación sin cambiar los hashes del contenido analizado. | DS-01 | integración/navegador | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | funcional/regresión | Caso sintético autorizado y reporte controlado | Ejecutar published_snapshot_is_exact, incluyendo fallo y recuperación | Al publicar, mostrar resumen y preguntas de la versión exacta del reporte, con procedencia y selección explícita. | DS-01 | integración/navegador | Propuesto IA | Aceptado |
| ESC-03 | AC-03 | funcional/regresión | Caso sintético autorizado y reporte controlado | Ejecutar report_adoption_is_idempotent, incluyendo fallo y recuperación | Incorporar la selección una sola vez, reutilizar preguntas equivalentes y conservar respuestas existentes. | DS-01 | integración/navegador | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | funcional/regresión | Caso sintético autorizado y reporte controlado | Ejecutar wizard_assigns_and_answers, incluyendo fallo y recuperación | Recorrer preguntas una por una y responder o asignar con permisos y revisiones vigentes. | DS-01 | integración/navegador | Propuesto IA | Aceptado |
| ESC-05 | AC-05 | funcional/regresión | Caso sintético autorizado y reporte controlado | Ejecutar wizard_external_link_scope, incluyendo fallo y recuperación | Invitar contactos externos y generar un enlace personal con su alcance visible, sin envío automático. | DS-01 | integración/navegador | Propuesto IA | Aceptado |
| ESC-06 | AC-06 | funcional/regresión | Caso sintético autorizado y reporte controlado | Ejecutar wizard_returns_to_planning, incluyendo fallo y recuperación | Volver al dashboard con pendientes y abrir Hermes para revisar planeación sin aprobar ni enviar automáticamente. | DS-01 | integración/navegador | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | funcional/regresión | Caso sintético autorizado y reporte controlado | Ejecutar wizard_preserves_drafts_and_scope, incluyendo fallo y recuperación | Conservar borradores ante errores/conflictos; ignorar callbacks de otro caso/actor y funcionar con teclado y a 390 px. | DS-01 | integración/navegador | Propuesto IA | Aceptado |

## 8. Datos de prueba
| ID | Descripcion | Origen | Registros | Por que aplica | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Casos ficticios A/B, coordinador/editor/lector, áreas activas/inactivas, contacto externo ficticio, reporte publicado/en curso/obsoleto, preguntas duplicadas y respuesta previa | Simulado IA | fixtures deterministas | AC-01 a AC-07 | Si | Datos técnicos sintéticos bajo autorización de hacer lo necesario; no son datos del cliente ni validación empírica del PO. |

## 9. Puntos abiertos
Ningún punto bloqueante de producto: se adopta la propuesta presentada. Enlaces siguen siendo personales; asignar participantes no otorga accesos. La persistencia separada y los endpoints se documentan en CP2 antes del código.

## 10. Aprobacion Del Product Owner
**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Roger, responsable de producto
**Fecha de aprobacion:** 2026-12-08
**Evidencia de aprobacion (cita y canal):** «haz lo que necesites , igual checa el repositorio y los ultimos cambios en el vps» — conversación Codex, después de la guía y wireframe de Equipo → Preguntas → Planeación.
Alcance de la cita: autoriza construir la propuesta y resolver su implementación. No se afirma que el usuario haya leído los nombres de pruebas o payloads técnicos creados después.
