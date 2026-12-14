# Historia Enriquecida: Responsables relevantes y predeterminados

**Readiness:** EN REVISION
**ID:** report-area-defaults
**Solicitante:** PO, conversación Codex
**Product Owner (aprueba):** PO solicitante
**Enriquecido por:** Codex
**Fecha:** 2026-12-04
**Version:** v1

## 1. Resumen Ejecutivo

Mostrar sólo áreas que tienen trabajo en la tabla de responsables y resolver una persona predeterminada si aún no se eligió una. Hoy aparecen áreas 0/0 y selectores vacíos. Hacerlo manualmente en cada reporte no resuelve el comportamiento solicitado.

## 2. Historia

Como usuario del reporte, quiero ver los responsables de las áreas que tienen tareas o subtareas y contar con el líder/respaldo predeterminado, para identificar a quién corresponde el trabajo.

Éxito observable: ningún área 0/0 en esa tabla; persona coherente entre selector, tareas y KPI.

## 3. Insumos Recibidos

| Insumo | Existe | Referencia | Accion |
|---|---|---|---|
| Solicitud | Si | Conversación y reporte enlazado por el PO | Usar |
| Reglas de áreas/default | Si | Petición del PO | Precisar fuente de líder |
| Diseño | Propuesto | Feature, design/wireframe-area-owners.html | Revisar |
| Criterios/escenarios/datos | Propuestos | Secciones 11–14 | Aprobar |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Producto | repo workspace | Si | Base de057760; assignment-boards.js y discovery-report-template.html | Dueños compartidos y tabla actual |
| Contrato vigente | documento | Si | Historia 2026-12-03-asignacion-responsables-compartida, BR-04 | Líder definido por reporte |
| Equipo | repo y lectura remota acotada | Si | TeamDirectory y directorio vigente | No hay liderazgo global; respaldo solicitado identificable |
| Reporte indicado | UI | Si | Chrome, pestaña Tareas | Nueve áreas; tres con trabajo |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente | Riesgo |
|---|---|---|---|
| Hecho | La tabla muestra áreas 0/0 | Código/UI | — |
| Hecho | No existe líder global en el modelo de Equipo | Modelo/directorio | — |
| Hecho | BR-04 llama líder al responsable asignado al área en el reporte | Contrato aprobado | — |
| Supuesto | El nuevo pedido conserva BR-04 | Propuesta | Q-01 debe confirmarse |

## 5. Alcance

Incluye filtro de tabla, default compartido para áreas con trabajo, conservación de decisiones manuales y presentación en reportes existentes/futuros. No incluye elegir líderes organizacionales nuevos, repetir análisis ni modificar tareas guardadas.

## 6. Usuarios, Roles Y Permisos

Los lectores conservan lectura. Sólo los asignadores existentes pueden cambiar responsables. No se amplía acceso ni se modifica el directorio.

## 7. Flujos

1. Abrir Tareas; identificar áreas del WBS completo.
2. Mostrar sólo áreas con padre u hoja.
3. Conservar una decisión previa; si nunca hubo elección, resolver el respaldo válido configurado.
4. Mantener edición manual y propagación existentes.

Alternos: sin trabajo → estado vacío; sin API → estado de error existente; desasignación manual → sigue sin responsable.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Área visible si existe tarea padre o subtarea | Proporcionado | 1/0 y 0/1 visibles; 0/0 oculta |
| BR-02 | Conservar dueño existente | Propuesto IA, significado de default | Persona A prevalece |
| BR-03 | Sin elección previa, respaldo solicitado por el PO | Proporcionado | Persona de respaldo configurada |
| BR-04 | Clear explícito y preguntas manuales conservan su semántica | Contrato vigente | No reaplicar default sobre una eliminación |

## 9. Diseno

**Estado del diseno:** Borrador
**Fuente del diseno:** `../features/2026-12-04-v4-report-area-defaults/design/wireframe-area-owners.html`

Wireframe visual de escritorio/móvil y diagrama propuestos. Conserva columnas/selectores existentes. Datos simulados; requiere aprobación del PO.

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Tablero de asignaciones | lectura | Owner efectivo por default en servidor | Backend |
| Configuración privada | lectura | Actor de respaldo estable, sin hardcode | Operación |
| Manifiesto | generación | Representar también tareas padre | Backend |
| Tabla | presentación | Filtrar sólo áreas con trabajo | Frontend |
| Reporte histórico | presentación HTTP | Compatibilidad del panel vivo, hash fuente intacto | Backend/Frontend |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Proporcionado | Sólo áreas con padre u hoja | positivo | Pendiente | — |
| AC-02 | Propuesto IA | Un dueño existente prevalece | regresion | Pendiente | — |
| AC-03 | Proporcionado | Sin elección previa, usar respaldo válido | positivo | Pendiente | — |
| AC-04 | Propuesto IA | Usuarios/selector/WBS/KPI concuerdan | positivo | Pendiente | — |
| AC-05 | Propuesto IA | Clear y pregunta manual se conservan | regresion | Pendiente | — |
| AC-06 | Propuesto IA | Área sólo con preguntas permanece en manifiesto, no en tabla | borde | Pendiente | — |
| AC-07 | Propuesto IA | Sin trabajo, sección vacía clara | borde | Pendiente | — |
| AC-08 | Propuesto IA | Reporte previo obtiene presentación nueva sin alterar snapshot | regresion | Pendiente | — |
| AC-09 | Propuesto IA | Permisos, idempotencia y versión cliente conservados | regresion | Pendiente | — |
| AC-10 | Propuesto IA | Configuración no crea ni inventa identidades | negativo | Pendiente | — |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-06, AC-07 | borde | WBS mixto | Abrir tabla; repetir sin WBS | Sólo áreas con trabajo; vacío correcto | DS-01 | e2e/UAT | Propuesto IA | Pendiente |
| ESC-02 | AC-02, AC-03, AC-04, AC-10 | positivo | Tablero sin/ con dueño | Consultar con dos lectores | Mismo default válido; manual prevalece | DS-02 | integration/e2e | Propuesto IA | Pendiente |
| ESC-03 | AC-05, AC-09 | regresion | Clear y pregunta manual | Consultar/cambiar/reintentar | Decisiones y controles vigentes preservados | DS-02 | integration | Propuesto IA | Pendiente |
| ESC-04 | AC-08, AC-09 | regresion | HTML fuente guardado | Servir interno/cliente | Sólo presentación interna adaptada; hash fuente intacto | DS-03 | integration/e2e/UAT | Propuesto IA | Pendiente |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Área vacía, sólo padre, sólo hoja, mixta y sólo preguntas | Simulado IA | 5 áreas | AC-01, AC-06, AC-07 | Pendiente | — |
| DS-02 | Persona A, respaldo B, actor inexistente y decisiones manuales | Simulado IA | 3 identidades sintéticas | AC-02..05, AC-09..10 | Pendiente | — |
| DS-03 | HTML previo y copia cliente del mismo DATA sintético | Simulado IA | 2 artefactos | AC-08..09 | Pendiente | — |

No se usan personas reales ni datos del reporte del usuario como fixtures.

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01, AC-06, AC-07 | ESC-01 | DS-01 | cubierto propuesto |
| AC-02, AC-03, AC-04, AC-10 | ESC-02 | DS-02 | cubierto propuesto |
| AC-05 | ESC-03 | DS-02 | cubierto propuesto |
| AC-08 | ESC-04 | DS-03 | cubierto propuesto |
| AC-09 | ESC-03, ESC-04 | DS-02, DS-03 | cubierto propuesto |

## 15. Requisitos No Funcionales

No ampliar CSP ni permisos. Mantener integridad del artefacto fuente y edición accesible por teclado. Ausencia de nombres/IDs reales en código y fixtures.

## 16. Seguridad, Privacidad Y Casos Borde

La configuración del respaldo es privada. El servidor resuelve identidad y permisos. Cubrir ausencia de default/directorio, owner fuera del área, preguntas sin tareas, vacíos, concurrencia e idempotencia.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta | Recomendacion IA | Impacto | Bloquea | Para quien | Respuesta | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Alcance | ¿Líder mantiene la definición por reporte de BR-04 o se pide liderazgo global? | Mantener BR-04 para este ajuste | Cambia modelo y alcance | Si | PO | Pendiente, consulta enviada | Abierta |

## 18. Dependencias Y Riesgos

Directorio vigente y respaldo válido; plantilla histórica guardada exige adaptación de presentación, no sobrescritura del HTML sellado. Decisión técnica documentada antes de implementar.

## 19. Estrategia De Pruebas TDD

Los ESC se convierten en pares test/impl de CP3. Registrar RED por razón esperada y GREEN sin modificar expectativas; ejecutar la suite completa en serie por sensibilidad conocida a concurrencia de navegadores.

## 20. Documentacion A Producir

- Contrato, diseño, ADR de compatibilidad de presentación, evidencia de pruebas y publicación.

## 21. Carril Recomendado

Contrato CP0-CP5: frontend + backend y regla compartida de responsables. Estimación S para la opción recomendada; liderazgo global requiere redefinir alcance. Siguiente paso: resolver Q-01 y aprobar historia/diseño/CP2.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Pendiente
**Aprobado por (nombre y rol):** Pendiente
**Fecha de aprobacion:** Pendiente
**Evidencia de aprobacion (cita y canal):** Pendiente; la solicitud original no ratifica esta propuesta todavía.
**Version aprobada:** Ninguna

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-04 | Propuesta | Petición de áreas relevantes y default |

## 24. Estimacion Para Cotizacion

No solicitada; esta historia no es una cotización.
