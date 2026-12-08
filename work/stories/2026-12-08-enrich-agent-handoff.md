# Historia Enriquecida: guía del agente después del enrich

**Readiness:** LISTA
**ID:** HU-2026-12-08-ENRICH-HANDOFF
**Solicitante:** responsable del producto
**Product Owner (aprueba):** Rogelio García, responsable del producto
**Enriquecido por:** Codex
**Fecha:** 2026-12-08
**Version:** v1

> Alcance, diseño, criterios, escenarios y datos aprobados por el solicitante/PO en conversación Codex del 2026-12-08. Se conserva la procedencia Propuesto IA / Simulado IA; la aprobación habilita implementar el contrato, no equivale a UAT ejecutada.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** mostrar una guía contextual al terminar de publicarse un enrich vigente y conducir al mismo expediente, a la revisión y a sus siguientes pasos.
- **Por que ahora:** preparar una demo para el 2026-12-09; el cierre actual ofrece abrir/copiar el reporte, pero no inicia un recorrido con el agente.
- **Costo de no hacerlo:** quien recibe el análisis debe descubrir cómo convertir propuestas en trabajo del equipo.
- **Alternativa mas barata considerada:** demo narrada con el enlace existente al expediente; sirve de respaldo mientras se aprueba e implementa la guía.

## 2. Historia

Como participante autorizado de un expediente, quiero que el agente me oriente cuando el enrich esté publicado, para revisar lo generado y completar los pendientes que me corresponden.
- **Problema actual:** publicar un análisis no incorpora sus propuestas ni resuelve asignaciones o aprobaciones.
- **Metrica de exito:** en ESC-01/02, llegar desde publicación a una acción válida del mismo expediente, sin duplicar generación ni perder borradores; meta propuesta: ambos escenarios pasan.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Conversación Codex, 2026-12-08 | Usar: guía al terminar el enrich y demo |
| Diseno | No | [Prototipo propuesto](../features/2026-12-08-enrich-agent-handoff/design/demo.html) | Construir y someter a revisión |
| Criterios de aceptacion | No | Sección 11 | Proponer, Propuesto IA |
| Escenarios de prueba | No | Sección 12 | Proponer, Propuesto IA |
| Datos de prueba | No | Sección 13 | Simular, Simulado IA |
| Reglas de negocio | Parcial | Contratos de guía, ecosistema y reportes existentes | Conservar; proponer activación contextual |
| Contratos o integraciones | Si | API y UI V4 consultadas | Reutilizar; no agregar servicios |

### Fuentes De Contexto

**Modo de contexto:** workspace; perfil local con Hermes deshabilitado como fuente de enriquecimiento de historias.

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | repo workspace | Si | Rama activa `feat/v4-azure-import-enriquecimiento-inicial`, `457e4e3`; `AGENTS.md`, perfil local | Gobernanza, idioma y verificaciones |
| dashboardma, worktree actualizado | repo workspace | Si | `.runtime/v4-analysis-scroll`, rama `fix/v4-analysis-scroll-20261204`, `de05776`; cambio `fbce530` | Progreso, versiones, publicación y enlace al expediente |
| dashboardma, contratos previos | documento | Si | `work/features/2026-12-02-onboarding-v4-ecosystem/cp2-spec.md`; guía de inicio; reporte cliente en worktree | Incorporación, permisos y gates ya existentes |
| px-onboarding-mob-gen | repo workspace | Si | `skills-neutral/enrich.md`, `templates/story-enrichment-template.md`, `install/verify-story.sh` | Plantilla completa y gate de historia |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | El reporte se marca publicado después de guardar el HTML; sus versiones tienen hash | `discovery-report.js`, worktree actualizado | - |
| Hecho | La vigencia compara funcional y dependencias de contexto; `done` por sí solo no la demuestra | `DiscoveryReportService.list`; `analysis-progress.js` | - |
| Hecho | Existen chat contextual, revisión de propuestas y próximos pasos calculados por servidor | `chat.js`, `ecosystem-ui.js`, `stage-progress.js` | - |
| Supuesto | Demo de 10 minutos para producto y desarrollo | Audiencia/duración no indicadas; Q-02 | Ajustar guion |
| Supuesto | Persistencia del recorrido solo durante sesión del navegador | MVP propuesto, incluido en Q-01 | Otro dispositivo podrá volver a mostrarlo |

## 5. Alcance

**Incluye:** guía contextual tras publicación manual/automática vigente; revisar fuentes y propuesta, incorporar selección explícita, orientar preguntas/criterios/escenarios/responsables/revisión/entrega; posponer/reabrir; enlace de guía en reportes nuevos.
**No incluye:** nuevas reglas de aceptación, grants o servicios; aprobación automática; envío automático al chat; sincronización entre dispositivos; modificar históricos; transformar propuestas del reporte en preguntas operativas sin incorporación explícita.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Participante V4 | Ver guía y acciones permitidas por la proyección vigente | Ejecutar acciones que su rol no permite |
| Lector de reporte sin acceso V4 | Leer resultado y explicación del siguiente paso | Acceder al contexto interno o realizar operaciones V4 |
| Visitante externo | Leer copia congelada autorizada | Ver guía interna, personas o contexto operativo |
| PO / revisor | Decidir por los controles vigentes y sus gates | Aprobar por el mero hecho de generar/publicar |

## 7. Flujos

**Flujo principal:** 1. Publicación confirmada. 2. Validar versión vigente y acceso del actor. 3. Presentar guía del caso activo. 4. Revisar fuentes/propuesta e incorporar selección con controles existentes. 5. Reconsultar pendientes operativos. 6. Preparar revisión y entrega solo cuando sus gates lo permitan.
**Alternos:** reporte anterior → informar y ofrecer versión vigente; fallo/red → conservar estado y consulta manual; otro caso activo → no abrir encima; posponer → reabrir; solo lector → orientación informativa; copia externa → conservar presentación congelada.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Activar solo con `published` y `current=true` confirmado por backend para ese reporte/caso | Propuesto IA sobre contratos existentes | Un `done` de una versión anterior no activa |
| BR-02 | Una presentación automática por actor/caso/versión en la sesión; reabrir es explícito | Propuesto IA, Q-01 | Dos sondeos no crean dos paneles |
| BR-03 | Generado, incorporado, respondido y aprobado son estados distintos | Contrato ecosistema | Dos preguntas propuestas no equivalen a dos preguntas operativas |
| BR-04 | Las acciones y pendientes salen de permisos/progreso vigentes del servidor | Contrato ecosistema | Entrega sigue bloqueada sin aceptación |
| BR-05 | Hermes prepara texto; enviarlo e incorporar siguen requiriendo acción humana | Contrato ecosistema | Un borrador existente se conserva |
| BR-06 | Cada reporte histórico conserva su hash; nuevas interfaces se publican en una versión nueva | Contrato de versiones | La versión anterior conserva su enlace existente |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** [demo.html](../features/2026-12-08-enrich-agent-handoff/design/demo.html) y [notas de diseño](../features/2026-12-08-enrich-agent-handoff/design/README.md). Prototipo sintético, no funcionalidad publicada.

| Pantalla / componente | Existe en el diseno | Estados cubiertos | Observaciones |
|---|---|---|---|
| Guía posterior a publicación | Propuesto | Inicio, revisión, siguientes pasos, posponer | Mensaje del agente, versión, acción principal y reabrir |
| Tarjeta en reporte nuevo | Propuesto | Acceso operativo / lector | Enlace al mismo UUID, sin volver a importar |
| Escritorio y móvil | Propuesto | Panel y navegación | Validar teclado, foco y 390 px en CP4 |

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| `/cases/:id/discovery-reports` y detalle de versión | Lectura existente | Consultar publicación/vigencia, sin endpoint nuevo | Backend / frontend |
| `view.stageProgress`, permisos y propuestas | Lectura existente | Ordenar guía contextual sin inventar pendientes | Frontend |
| Plantilla/datos de reporte interno nuevo | Cambio propuesto | Referencia a caso/versión y tarjeta de guía; copia externa la excluye | Backend |
| Estado de sesión | Nuevo, propuesto | Solo identificadores y estado abierto/pospuesto, sin texto del caso | Frontend |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un caso activo y reporte vigente, cuando termina la publicación manual o automática, entonces aparece una sola guía vinculada al actor/caso/versión. | positivo | Aceptado | - |
| AC-02 | Propuesto IA | Dada una propuesta, cuando se inicia la guía, entonces ofrece revisar fuentes e incorporar selección mediante el flujo existente; después recarga pendientes reales, sin convertir conteos del reporte en estado operativo. | positivo | Aceptado | - |
| AC-03 | Propuesto IA | Dada una guía abierta, cuando se pospone, reabre o sondea repetidamente, entonces conserva borradores y evita nuevas aperturas automáticas para esa versión en la sesión. | borde | Aceptado | - |
| AC-04 | Propuesto IA | Dado un próximo pendiente, cuando se pulsa Guíame con Hermes, entonces prepara orientación sin enviar ni sobrescribir un mensaje existente. | positivo | Aceptado | - |
| AC-05 | Propuesto IA | Dado un reporte nuevo, cuando se continúa con guía, entonces se abre el UUID correcto y se valida su versión; los históricos conservan contenido/hash y el enlace previo. | regresion | Aceptado | - |
| AC-06 | Propuesto IA | Dado un lector sin acceso V4 o visitante externo, cuando abre el reporte, entonces no obtiene acciones ni contexto interno por esta guía y conserva su acceso previo. | negativo | Aceptado | - |
| AC-07 | Propuesto IA | Dado un resultado obsoleto, fallido, sin red o de otro caso, cuando llega la consulta, entonces no presenta éxito vigente ni abre una guía ajena, y permite consultar de nuevo sin repetir escrituras. | negativo | Aceptado | - |
| AC-08 | Propuesto IA | Dados gates pendientes y navegación por teclado o móvil, cuando se recorre la guía, entonces las acciones respetan permisos/gates, el foco es recuperable y no hay desbordamiento a 390 px. | borde | Aceptado | - |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-02 | positivo | Editor, publicación automática en curso | 1. Publicar. 2. Abrir guía. 3. Revisar/incorporar selección. | Una guía; pendientes se recargan tras incorporación | DS-01 | integration / UAT manual | Propuesto IA | Aceptado |
| ESC-02 | AC-01, AC-05 | regresion | Generación manual de nueva versión | 1. Publicar. 2. Abrir reporte. 3. Continuar con guía. | Mismo caso/versión; histórico intacto | DS-02 | e2e / UAT manual | Propuesto IA | Aceptado |
| ESC-03 | AC-03 | borde | Borrador y guía abierta | 1. Posponer. 2. Sondear dos veces. 3. Reabrir. | Borrador intacto; solo reapertura solicitada | DS-03 | e2e | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | positivo | Pendiente válido, compositor vacío/ocupado | 1. Pulsar Guíame en ambas variantes. | Cero mensajes enviados; texto previo intacto | DS-04 | e2e | Propuesto IA | Aceptado |
| ESC-05 | AC-06 | negativo | Lector corporativo y copia externa | 1. Abrir ambos. 2. Intentar acceso operativo. | Sin permisos nuevos ni contexto interno | DS-05 | integration / e2e | Propuesto IA | Aceptado |
| ESC-06 | AC-07 | negativo | Versión anterior, fallo o red ausente | 1. Consultar cada variante. 2. Reintentar lectura. | No anuncia finalización vigente ni repite generación | DS-06 | integration | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | borde | Consulta de DEMO-01 pendiente | 1. Cambiar a DEMO-02. 2. Resolver consulta anterior. | No abre guía del caso anterior | DS-07 | e2e | Propuesto IA | Aceptado |
| ESC-08 | AC-08 | borde | Aprobador pendiente y gates incompletos | 1. Recorrer con teclado. 2. Repetir a 390 px. 3. Intentar entrega. | Foco visible, sin overflow; entrega bloqueada por gate vigente | DS-08 | e2e / UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | DEMO-01, actor editor, R1 published/current; 2 preguntas propuestas, 0 incorporadas; seleccionar 1 | Simulado IA | 1 | BR-01/03, AC-01/02: después hay 1 incorporada, no 2 | Si | - |
| DS-02 | DEMO-01, R1 histórica con hash H1; R2 publicada vigente con hash H2 | Simulado IA | 2 | BR-06, AC-05: H1 permanece igual | Si | - |
| DS-03 | DEMO-01/R2 pospuesta, borrador «Confirmar condición DEMO» | Simulado IA | 1 | BR-02, AC-03: dos sondeos, cero reaperturas automáticas | Si | - |
| DS-04 | Compositor vacío y compositor «Consulta DEMO pendiente» | Simulado IA | 2 | BR-05, AC-04: cero envíos y cero sobrescrituras | Si | - |
| DS-05 | Actor lector sin acceso al caso; visitante de copia externa | Simulado IA | 2 | AC-06: cero grants nuevos | Si | - |
| DS-06 | R1 published/current=false; R2 failed; consulta con error de red | Simulado IA | 3 | AC-07: cero guías de éxito vigente | Si | - |
| DS-07 | DEMO-01 consulta pendiente; DEMO-02 activo al resolverla | Simulado IA | 2 | AC-07: ninguna guía cruzada | Si | - |
| DS-08 | DEMO-01, 3 criterios sin revisión, aprobador sin asignar, vista 390×844 | Simulado IA | 1 | BR-04, AC-08: entrega no habilitada | Si | - |

### Detalle comun de los sets

UUID sintéticos: DEMO-01=`00000000-0000-4000-8000-000000000001`, DEMO-02=`00000000-0000-4000-8000-000000000002`, R1=`10000000-0000-4000-8000-000000000001`, R2=`10000000-0000-4000-8000-000000000002`; actores `demo-editor` y `demo-reader`. H1/H2 se calculan sobre el HTML mínimo de las versiones sintéticas R1/R2. Los resultados esperados son 1 de 2 preguntas incorporadas en DS-01 y cero escrituras nuevas en las consultas de DS-03/04/06/07; no se usan IDs ni hashes productivos.

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 / AC-02 | ESC-01, ESC-02 | DS-01, DS-02 | cubierto, propuesto |
| AC-03 / AC-04 | ESC-03, ESC-04 | DS-03, DS-04 | cubierto, propuesto |
| AC-05 / AC-06 | ESC-02, ESC-05 | DS-02, DS-05 | cubierto, propuesto |
| AC-07 / AC-08 | ESC-06, ESC-07, ESC-08 | DS-06, DS-07, DS-08 | cubierto, propuesto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Accesibilidad | Teclado completo, foco visible/restaurado y ancho 390 px sin scroll horizontal |
| NFR-02 | Consistencia | Cero aperturas duplicadas por sondeo; cancelar respuesta UI al cambiar actor/caso |
| NFR-03 | Privacidad | Cero contenido del caso en estado de sesión; misma autorización servidor |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** contexto interno existente; esta historia y demo usan solo datos sintéticos.
- **Permisos y abuso:** reutilizar denegación del backend; leer reporte no concede acceso operativo.
- **Casos borde:** múltiples versiones, contexto cambiado, sesión expirada, otra pestaña/caso, diálogo abierto y borrador en edición.
- **Mensajes:** «Esta versión requiere revisión»; «No pudimos confirmar el estado. Vuelve a consultar»; no afirmar éxito ante incertidumbre.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Alcance y diseño | ¿Aprobar el recorrido, activación por versión vigente, ubicación en V4/tarjeta en reporte nuevo y persistencia por sesión, junto con AC/escenarios/datos? | Adoptar el MVP mostrado; conservar incorporación, permisos y gates existentes | Cambia navegación, contrato y pruebas | Si | PO | Aprobado: «sigue  con todo no hay condicion», conversación Codex 2026-12-08 | Respondida |
| Q-02 | Supuesto | Demo | Audiencia producto/desarrollo y duración 10 minutos | Usar ese guion hasta recibir preferencia | Ajuste de presentación, sin cambio funcional | No | Solicitante | Sin respuesta; supuesto explícito | Abierta |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Rama raíz distinta de base de publicación | Implementar sobre base verificada; comparar con `de05776` y publicación `fbce530` | Desarrollo |
| Riesgo | Confundir propuesta publicada con estado incorporado/aprobado | Leer proyección operativa y separar etiquetas | Producto / QA |
| Riesgo | Cambiar reporte histórico o exponer guía a copia externa | Nueva versión y prueba de hash/sanitización | Backend / QA |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 / ESC-02 | `opens_current_report_handoff_once` / `links_new_report_to_same_case` | integration / e2e | DS-01, DS-02 |
| ESC-03 / ESC-04 | `preserves_deferred_guide_and_drafts` / `guides_without_sending` | e2e | DS-03, DS-04 |
| ESC-05 / ESC-06 | `preserves_report_access_boundaries` / `rejects_stale_or_uncertain_report` | integration | DS-05, DS-06 |
| ESC-07 / ESC-08 | `ignores_previous_case_response` / `respects_gates_keyboard_mobile` | e2e | DS-07, DS-08 |

## 20. Documentacion A Producir

- [ ] Guion de demo, wireframes/flujo, contrato, instrucciones para reabrir guía y evidencia CP4.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5. **Razon:** nueva navegación y cambios frontend/backend del reporte.
- **Estimacion gruesa:** pendiente de Q-01 y validación de base; no es promesa de publicación para la demo.
- **Siguiente paso:** aprobación citable de historia y CP2, gate `verify-story`, después CP3.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Rogelio García, solicitante y responsable del producto
**Fecha de aprobacion:** 2026-12-08
**Evidencia de aprobacion (cita y canal):** «te doy la aprobacion pero» seguido, tras aclaración, de «sigue  con todo no hay condicion» — conversación Codex, 2026-12-08; respuesta a la solicitud de aprobar diseño y CP2.
**Version aprobada:** v1 (diseño, CP2, AC-01…08, ESC-01…08, DS-01…08 y Q-01).

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-08 | Expediente y propuesta de recorrido | Solicitud de análisis y preparación de demo |
| v1 aprobada | 2026-12-08 | Aprobación explícita sin condiciones; historia LISTA | Cita de sección 22 |

## 24. Estimacion Para Cotizacion

**Modo de estimacion:** con IA y harness; no se solicitó cotización. No aplica cálculo PERT en este borrador; pendiente si se solicita estimación tras Q-01.

### Inventario de cambios (base de la estimacion)

| Componente | Cambio concreto | Evidencia |
|---|---|---|
| Frontend | Convergencia de publicación/progreso/historial y guía contextual | [CP3](../features/2026-12-08-enrich-agent-handoff/cp3-implementation-plan.md) |
| Backend de reporte | Metadata y enlace de guía en versiones nuevas; exclusión externa | Sección 10 y CP2 |
| QA / documentación | Ocho escenarios, demo y evidencias | Secciones 12/19/20 |

- **Version de la historia estimada:** v1; **Readiness al estimar:** EN REVISION; **Puntos abiertos bloqueantes:** 1 (Q-01).
- **Total PERT, contingencia, total/rango, duración/equipo y validez:** no estimados; no se presenta cotización.
- **Supuestos/exclusiones:** secciones 4/5; **Re-estimar si:** Q-01 cambia alcance o se solicita persistencia entre dispositivos.
