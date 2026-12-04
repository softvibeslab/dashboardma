# Historia: Ecosistema360 y avance guiado en Onboarding V4

**Readiness:** LISTA
**ID:** HU-V4-E360
**Solicitante:** Product Owner
**Product Owner (aprueba):** Usuario solicitante
**Enriquecido por:** Codex
**Fecha:** 2026-12-02
**Version:** v1

## 1. Resumen Ejecutivo

Integrar Ecosistema360 en Hermes V4 para enriquecer el expediente completo y guiar su avance. El contrato documental actual cubre solo parte del funcional; los CP no existen por requerimiento. La alternativa manual no cubre la generación y guía solicitadas.

## 2. Historia

Como responsable del requerimiento quiero enriquecer con fuentes verificables y conocer los pendientes por etapa para completar el acuerdo y el relevo. Éxito: ocho AC observables cubiertos y sin regresión de contratos existentes.

## 3. Insumos Recibidos

Solicitud y planes aprobados en conversación Codex del 2026-12-02. Captura PDF usada solo para estructura; pruebas sintéticas.

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | repo workspace | Si | base f0809c2 | UI, chat, fuentes y contratos |
| px-onboarding-mob-gen | repo workspace/remoto | Si | a0d4f9fdb50482527dd17140f8159e73330c2381 | Metodología, plantillas y gates |

## 4. Hechos Y Supuestos

Hechos: ocho skills locales del perfil y propuestas parciales vigentes; catálogo y revisión humanos existentes. Supuesto de implementación: mantener límites por invocación y dividir el trabajo en etapas; decisión del plan aprobado.

## 5. Alcance

Incluye enriquecimiento por etapas, detalle24secciones, artefactos CP, revisión/evidencias, progreso determinista, ruta bloqueante, navegación y guía. No ejecuta despliegues ni pruebas de los productos del usuario automáticamente; registra evidencias reales mediante responsables. Mantiene fuentes originales.

## 6. Usuarios, Roles Y Permisos

Editores generan/incorporan y preparan documentos. Coordinadores asignan con el directorio existente. Revisores independientes deciden y registran validación. Cada ruta autentica y respeta el ámbito del caso; el modelo no aprueba ni asigna personas.

## 7. Flujos

Contexto seleccionado → job durable → propuesta por secciones → selección humana → preguntas y decisiones → CP y entrega. Error/interrupción: conservar resultados y reanudar explícitamente. Fuente cambiada: marcar pendiente de actualización, no sobrescribir.

## 8. Reglas De Negocio

BR-01 porcentajes por requisitos cumplidos/aplicables. BR-02 No aplica con razón. BR-03 propuestas no son decisiones ni pruebas. BR-04 recibos idempotentes y revisiones. BR-05 ruta de bloqueo con dependencias, sin duración inventada.

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** Wireframes y diagrama en las dos respuestas del plan aprobadas con «hazlo»; refinamiento visual equivalente en design/wireframe.html, review-wireframe.html y flow.md. Estados de carga, vacío, error, éxito y móvil incluidos.

## 10. Datos, Contratos E Integraciones

Datos JSON aditivos por caso: ecosystem para trabajos/propuestas/detalle y ecosystemCheckpoints para revisiones/evidencia. GET/POST autenticados bajo /ecosystem. Migración perezosa sin reescribir expedientes existentes. Contrato detallado en cp2-spec.

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Plan aprobado | Dado el bundle del ecosistema, cuando se ejecuta Hermes, entonces registra commit, hashes e instrucciones de la etapa y rechaza recursos alterados. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |
| AC-02 | Plan aprobado | Dadas fuentes autorizadas, cuando se genera la historia, entonces existen propuestas de todos los campos funcionales, detalle del ecosistema y preguntas con fuentes o faltantes explícitos. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |
| AC-03 | Plan aprobado | Dada una interrupción, cuando se reanuda explícitamente, entonces conserva etapas terminadas, no duplica aplicaciones y limita intentos. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |
| AC-04 | Plan aprobado | Dada una selección vigente, cuando la persona incorpora, entonces guarda solo los cambios seleccionados con recibo, conserva borradores ajenos y rechaza una fuente cambiada. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |
| AC-05 | Plan aprobado | Dado un expediente, cuando se consultan CP0–CP5, entonces presenta artefactos, pendientes y decisiones versionadas; CP4 exige evidencia y CP5 cierre humano. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |
| AC-06 | Plan aprobado | Dados requisitos aplicables, cuando se consulta cada etapa, entonces muestra cumplidos/total, porcentaje, bloqueantes, próximos pasos y ruta dependiente, sin completar por generar texto. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |
| AC-07 | Plan aprobado | Dado un pendiente, cuando la persona lo selecciona, entonces abre la sección o pregunta correcta y Hermes explica qué falta; tras aplicar muestra los cambios guardados. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |
| AC-08 | Plan aprobado | Dado el producto existente, cuando se publica, entonces conserva archivos compactos, asignación por área, lectura Azure/URLs, chat, datos y aceptación independiente. | positivo/negativo/borde | Aceptado | «hazlo», conversación Codex |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | positivo/negativo/borde | Fixture sintético listo | Ejecutar metodología versionada; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |
| ESC-02 | AC-02 | positivo/negativo/borde | Fixture sintético listo | Ejecutar enriquecimiento completo; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |
| ESC-03 | AC-03 | positivo/negativo/borde | Fixture sintético listo | Ejecutar ejecución recuperable; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |
| ESC-04 | AC-04 | positivo/negativo/borde | Fixture sintético listo | Ejecutar aplicación humana; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |
| ESC-05 | AC-05 | positivo/negativo/borde | Fixture sintético listo | Ejecutar checkpoints trazables; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |
| ESC-06 | AC-06 | positivo/negativo/borde | Fixture sintético listo | Ejecutar avance determinista; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |
| ESC-07 | AC-07 | positivo/negativo/borde | Fixture sintético listo | Ejecutar guía y navegación; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |
| ESC-08 | AC-08 | positivo/negativo/borde | Fixture sintético listo | Ejecutar regresión y publicación; repetir con condición inválida | Cumple AC y rechaza entrada inválida sin mutación | DS-01 | unit/integration/e2e/UAT manual | Derivado del plan aprobado | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Requerimiento sintético con Azure, 14adjuntos, archivo y URL capturada; editor/revisor/QA distintos; versiones A/B | Simulado IA | Variantes vacía, parcial y completa | AC-01 a AC-08 | Si | Datos de prueba sin valores reales, conforme al plan autorizado |

### DS-01 - Variantes
Fuentes completas/parciales/pendientes; pregunta pendiente/confirmada; 1/3 requisitos =33%; 3/3=100%; cambio de versión invalida solo dependencias afectadas; ninguna evidencia generada cuenta como prueba ejecutada.

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01 | cubierto |
| AC-02 | ESC-02 | DS-01 | cubierto |
| AC-03 | ESC-03 | DS-01 | cubierto |
| AC-04 | ESC-04 | DS-01 | cubierto |
| AC-05 | ESC-05 | DS-01 | cubierto |
| AC-06 | ESC-06 | DS-01 | cubierto |
| AC-07 | ESC-07 | DS-01 | cubierto |
| AC-08 | ESC-08 | DS-01 | cubierto |

## 15. Requisitos No Funcionales

NFR-01 respetar40KB por inferencia. NFR-02 reanudación explícita e idempotencia. NFR-03 teclado y móvil390px sin desborde. NFR-04 historial, hashes y evidencia recuperables.

## 16. Seguridad, Privacidad Y Casos Borde

SSO/origen/permisos y acceso al expediente existentes. No exponer capturas en case público. Errores acotados sin secretos. HTML literal. Evidencia humana diferenciada de sugerencias, no scripts arbitrarios ni herramientas productivas del modelo.

## 17. Puntos Abiertos

Sin preguntas bloqueantes abiertas: el usuario aprobó el plan funcional, porcentajes, wireframes y gates con «hazlo». Decisiones rutinarias de implementación registradas en ADR.

## 18. Dependencias Y Riesgos

Dependencias: Hermes nativo disponible, directorio existente, extractor y fuentes. Riesgos: contexto extenso, resultados parciales, cambios concurrentes. Mitigación: etapas, versiones, selección humana y regresión.

## 19. Estrategia De Pruebas TDD

Cada ESC se implementa primero como prueba roja significativa y luego se lleva a verde; evidencia en cp4-validation y evidence/.

## 20. Documentacion A Producir

Manual de usuario y administración, contrato, wireframes, diagrama y runbook de publicación/reversión.

## 21. Carril Recomendado

Carril: Contrato CP0–CP5. Frontend/backend, contratos y almacenamiento aditivo. Siguiente: gate historia, SPEC y tareas por capa.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Usuario solicitante, Product Owner del producto
**Fecha de aprobacion:** 2026-12-02
**Evidencia de aprobacion (cita y canal):** «hazlo» — conversación Codex, después del plan completo y su ampliación de porcentajes/ruta crítica. La cita autoriza ese alcance y su implementación; esta historia formaliza el mismo plan.
**Version aprobada:** v1, plan de las dos respuestas anteriores.

## 23. Revisiones

v1 · 2026-12-02 · Formalización del plan aprobado antes de código.

## 24. Estimacion Para Cotizacion

No aplica: no se solicitó cotización. No se inventan horas ni precios.

