# Historia Enriquecida: asistente Hermes contextual para Onboarding V4

**Readiness:** LISTA
**ID:** HU-V4-HERMES-CHAT
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Codex, a partir de la solicitud y las fuentes verificadas
**Fecha:** 2026-11-27
**Version:** v1

Versión v1 aprobada por el solicitante el 2026-11-27. La aprobación comprende historia, diseño, criterios, datos y contrato; implementación y publicación autorizadas. La evidencia de ejecución se registrará en CP4/CP5.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** crear un perfil Hermes exclusivo de V4 y un chat contextual accesible desde un botón flotante inferior derecho. Permitir preguntar, completar/enriquecer mediante propuestas y guardar una selección cuando la persona lo ordene.
- **Por que ahora:** el usuario quiere trabajar sobre requerimientos manuales e importados y sus fuentes sin salir de la ficha, con continuidad y conexiones autorizadas entre proyectos.
- **Costo de no hacerlo:** las ayudas quedan como acciones documentales separadas, sin conversación ni continuidad de contexto del trabajo.
- **Alternativa considerada:** conservar solamente los botones actuales. No satisface la conversación ni las tareas contextuales solicitadas.

## 2. Historia

Como integrante autorizado del equipo, quiero conversar con el perfil Hermes de V4 sobre el requerimiento activo, revisar sus propuestas y ordenar la incorporación de cambios concretos, para construir un funcional trazable con las fuentes a las que tengo acceso.

- **Problema actual:** V4 no tiene el perfil ni el chat solicitado. El broker documental actual no equivale a una sesión con ese perfil.
- **Metrica de exito:** recorrido verificable consulta → propuesta → aplicación explícita → ficha persistida, con permisos, citas y conservación de borradores. No se inventa una meta comercial ni una línea base de productividad.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Solicitud de perfil/chat | Si | Conversación del producto, 2026-11-27 | Incorporada en RC-001…RC-008 |
| Política de búsqueda RK-001 | Si | [Plan](../features/2026-11-27-onboarding-v4-knowledge-vault/plan.md) | Conservar como requisito obligatorio |
| Preferencias de aplicación y alcance | Si | Citas de la sección 17 | Incorporadas sin volver a preguntarlas |
| Diseño | Borrador | Wireframe textual de la sección 9 | Revisar como parte del contrato |
| Criterios y escenarios | Propuestos | [Plan de pruebas](../features/2026-11-27-onboarding-v4-knowledge-vault/chat-test-plan.md) | Propuesto IA, aprobación pendiente |
| Datos de prueba | Simulados | Mismo plan y sección 13 | Simulado IA, validación pendiente |
| Contratos e integración | Propuestos | [CP2](../features/2026-11-27-onboarding-v4-knowledge-vault/cp2-spec.md) y ADR-003 | Revisar antes de implementar |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| V4 local | repo workspace | Si | `src/onboarding-v4/`, `public/onboarding-v4/`, perfil local | Dominio, autenticación, propuestas actuales y conservación de borradores |
| Puente nativo candidato | documento / repo workspace | Si | [Integración](../../docs/hermes-agent-bridge.md), scripts del worker candidato V3 | Punto de partida programático; no se considera integrado en V4 |
| Runtime Hermes VPS | CLI, solo lectura | Si | Revisión `ae2a81ccc00e9b7c06301523e5bb09608397149c`; `profile --help`, `profile create --help` | Capacidades de perfiles y ausencia del perfil V4 |
| Documentación oficial Hermes | documento | Si | [Perfiles](https://hermes-agent.nousresearch.com/docs/user-guide/profiles), [SOUL](https://hermes-agent.nousresearch.com/docs/user-guide/features/personality) | Identidad, recursos y límites de aislamiento |
| Hermes como generador de este expediente | servicio | No | Sin solicitud de inferencia en esta vuelta | No se atribuyen hechos o propuestas a una consulta inexistente |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | El usuario eligió propuesta revisable y guardado mediante orden explícita | Cita de sección 17 | — |
| Hecho | Esta vuelta prepara el contrato detallado | Cita de sección 17 | — |
| Hecho | RK-001 limita el conocimiento al proyecto actual, mismo cliente autorizado y biblioteca aprobada | Instrucción explícita | — |
| Hecho observado | El perfil dedicado no existe todavía en el VPS inspeccionado | CLI y comprobación de perfil | Se volverá a comprobar antes de crear nada |
| Propuesto IA | Mediador Unix privado, núcleo AIAgent, sesiones por actor/caso y JSON de chat separado | CP2 / ADR-003 | Requiere validar integración y operación en CP3/CP4 |
| Propuesto IA | Límites de cola/contexto/tiempo y despliegue por etapas | CP2 | Ajustar antes de aprobación si el piloto requiere otras capacidades |

## 5. Alcance

**Incluye:** contrato para perfil/SOUL/skills, chat flotante, contexto y sesiones aislados, respuesta/propuesta, aplicación explícita, sincronización de ficha, integración de botones IA, automatizaciones disponibles y publicación/reversión verificables.

**No incluye en esta entrega documental:** implementación, creación de perfiles/servicios ni publicación. La bóveda/OCR e indexación completa conservan sus etapas del plan general; el primer chat declara las fuentes realmente listas. No incluye escribir en Azure, conceder roles ni aprobar funcionales o QA en nombre del equipo.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Persona autenticada con acceso | Consultar la ficha/fuentes y su conversación | Leer historial de otra persona o ampliar RK-001 |
| Editor con acceso | Solicitar propuestas y aplicar una selección exacta vigente | Modificar permisos, decisiones ajenas o QA mediante el chat |
| Coordinación/revisión/QA | Mantener acciones humanas ya autorizadas en V4; consultar según acceso | Obtener permisos nuevos por conversar con Hermes |
| Servicio del perfil | Recuperar contexto y generar resultados mediante capacidades delimitadas | Escribir directamente expedientes o convertir salida del modelo en orden humana |

## 7. Flujos

1. La persona abre un requerimiento y pulsa «Preguntar a Hermes».
2. El popup identifica expediente y contexto guardado. Puede incluir explícitamente su borrador sin guardarlo.
3. La consulta recibe respuesta con fuentes/cobertura; completar/enriquecer produce una tarjeta de cambios.
4. La persona revisa y selecciona operaciones; ordena «aplica estos cambios» o pulsa la acción equivalente.
5. V4 valida permisos y vigencia, persiste una vez y actualiza la ficha sin descartar ediciones locales.

Alternos: falta de proyecto → contexto de la ficha sin búsqueda global; adjunto pendiente → cobertura honesta; propuesta ambigua → seleccionar destino concreto; conflicto → comparar sin sobrescribir; fallo/reconexión → recuperar el mismo trabajo; cambio de expediente → conservar el resultado en su caso original.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| RK-001 | Proyecto actual primero; después mismo cliente con acceso y biblioteca aprobada | Proporcionado | No consultar otro cliente por estar en un índice global |
| BR-01 | Completar/enriquecer genera propuesta revisable | Proporcionado | La versión funcional no cambia al generar |
| BR-02 | Aplicar requiere propuesta/selección inequívoca y orden explícita | Proporcionado + detalle CP2 | Repetir una orden recupera recibo, sin duplicar criterios |
| BR-03 | La ficha y los permisos del servidor son la autoridad | Propuesto IA | Un prompt no concede rol editor |
| BR-04 | Fuentes y versión se comprueban antes de aplicar | Propuesto IA | Nueva fuente invalida una propuesta dependiente |
| BR-05 | Un borrador no se envía automáticamente ni se pierde al actualizar | Propuesto IA | Solo se comparte la instantánea seleccionada |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe propuesto en este documento y experiencia detallada en CP2; hereda estilos de V4.

| Pantalla / componente | Existe en el diseno | Estados cubiertos | Observaciones |
|---|---|---|---|
| Botón inferior derecho | Si, textual | disponible / no disponible | Etiqueta accesible, 44×44 px mínimo, no tapa Guardar |
| Popup desktop / panel móvil | Si, textual | vacío / carga / respuesta / error | Cabecera de expediente, cierre, teclado y foco |
| Tarjeta de propuesta | Si, textual | revisión / aplicando / guardada / conflicto / obsoleta | Comparación y selección de cambios |
| Contexto y compositor | Si, textual | guardado / borrador opcional / pendiente de enviar | Mantiene texto y ámbito durante navegación |

```text
                                        [Preguntar a Hermes]
┌─────────────────────────────────────────────────────────┐
│ Hermes · título del requerimiento       estado   cerrar │
│ Proyecto actual · sección · versión guardada            │
│ [ ] Incluir mis cambios sin guardar                     │
│                                                         │
│ Conversación · fuentes consultadas · cobertura           │
│ Propuesta: cambios comparables y seleccionables          │
│ [Ver cambios]                  [Aplicar selección]       │
│                                                         │
│ [¿Qué falta?] [Completar sección] [Enriquecer funcional]  │
│ Mensaje…                                     [Enviar]  │
└─────────────────────────────────────────────────────────┘
```

El popup tiene estado propio fuera del contenedor que V4 reemplaza al renderizar la ficha. La orden de aplicar actúa sobre la propuesta y selección visibles; si hay ambigüedad, se resuelve antes de guardar. El contenido parcial del stream no es una propuesta aplicable.

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Perfil / SOUL / skills | Nuevo | Identidad real cargada y recursos versionados | Runtime / backend |
| Sesiones, mensajes, trabajos y propuestas | Nuevo | Persistencia por actor/caso/ámbito con recuperación | Backend |
| HTTP y eventos V4 | Nuevo | Contratos exactos de CP2, misma autenticación | Backend / frontend |
| Mutación funcional y recibos | Cambio | Reutilizar dominio y control de versiones; no escritor paralelo | Backend |
| Contexto / grafo / biblioteca | Lectura delimitada | Fuentes listas; RK-001 antes de recuperar | Backend / conocimiento |
| Popup | Nuevo | Vista y acciones con borradores preservados | Frontend |

## 11. Criterios De Aceptacion

Los IDs numéricos de este expediente son alias para compatibilidad con `verify-story.sh`: **AC-001 = AC-CHAT-001**, **ESC-001 = ESC-CHAT-001**, **DS-001 = DS-CHAT-001**, conservando el mismo sufijo en todas las filas. No son requisitos distintos. La matriz detallada normativa está en el plan de pruebas; aprobación conjunta v1 registrada en la sección 22.

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-001 | Propuesto IA | Dado el escenario ESC-001, cuando se ejecuta su acción, entonces: La traza consulta primero `project-a`. Solo después puede acceder a `project-b` y `common-approved-v1`. No se consulta `project-c`, `project-d` ni `common-draft-v1`, tampoco para construir caminos, metadatos o memoria. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-002 | Propuesto IA | Dado el escenario ESC-002, cuando se ejecuta su acción, entonces: No hay ampliación global; se explica qué conocimiento falta. La ficha guardada sigue siendo consultable dentro de su ámbito autorizado. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-003 | Propuesto IA | Dado el escenario ESC-003, cuando se ejecuta su acción, entonces: Se carga el perfil V4 y su SOUL/skills previstos. No se usa el historial, contexto o memoria del perfil ajeno. Un perfil ausente produce estado no disponible, sin atribuir al LLM legado identidad de Hermes. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-004 | Propuesto IA | Dado el escenario ESC-004, cuando se ejecuta su acción, entonces: Conversaciones e identificadores permanecen ligados a actor/expediente/ámbito. Una petición no puede leer la sesión de otra persona ni reutilizarla desde otro caso. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-005 | Propuesto IA | Dado el escenario ESC-005, cuando se ejecuta su acción, entonces: Botón inferior derecho y popup accesibles, sin desborde ni bloqueo de guardado. Etiqueta accesible, apertura por teclado, foco adecuado, cierre con Escape y retorno al disparador. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-006 | Propuesto IA | Dado el escenario ESC-006, cuando se ejecuta su acción, entonces: Texto pendiente y conversación se conservan. El render de la ficha no recrea destructivamente el chat. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-007 | Propuesto IA | Dado el escenario ESC-007, cuando se ejecuta su acción, entonces: El paquete recibido por Hermes contiene la versión guardada y no el marcador del borrador local ni el comentario pendiente. La UI identifica el contexto consultado. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-008 | Propuesto IA | Dado el escenario ESC-008, cuando se ejecuta su acción, entonces: La evidencia identifica la instantánea compartida como no guardada; la nueva edición no sustituye el contexto ya capturado ni se pierde. Sin selección explícita, se mantiene AC-CHAT-007. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-009 | Propuesto IA | Dado el escenario ESC-009, cuando se ejecuta su acción, entonces: Respuesta con ID, versión/hash, localizador y ámbito de cada fuente usada. Declara cobertura parcial/no leída. No cita un documento inexistente ni interpreta metadatos como contenido. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-010 | Propuesto IA | Dado el escenario ESC-010, cuando se ejecuta su acción, entonces: La consulta no cambia la ficha. Las otras dos solicitudes crean propuestas visibles; valores, revisión funcional y decisiones no cambian por generación. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-011 | Propuesto IA | Dado el escenario ESC-011, cuando se ejecuta su acción, entonces: Puede preguntar y solicitar una propuesta usando lo disponible; etiqueta el texto como fuente humana y explica ausencia de fuentes externas. No exige fingir una importación Azure ni atribuye hechos externos no recuperados. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-012 | Propuesto IA | Dado el escenario ESC-012, cuando se ejecuta su acción, entonces: Guarda una sola vez esos cambios mediante V4, atribuidos al actor y vinculados a propuesta/campos/hash y a la orden explícita. Devuelve la versión persistida sin otra confirmación genérica. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-013 | Propuesto IA | Dado el escenario ESC-013, cuando se ejecuta su acción, entonces: Pide identificar propuesta/campos; cero escrituras hasta resolver esa ambigüedad. No elige silenciosamente la última propuesta. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-014 | Propuesto IA | Dado el escenario ESC-014, cuando se ejecuta su acción, entonces: El replay idéntico recupera el recibo sin duplicar criterios ni versiones. El cambio de payload con igual ID da conflicto. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-015 | Propuesto IA | Dado el escenario ESC-015, cuando se ejecuta su acción, entonces: No aplica evidencia obsoleta ni sobrescribe. Muestra conflicto/obsolescencia y permite revisar la versión vigente. Borradores y propuesta permanecen disponibles para comparación. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-016 | Propuesto IA | Dado el escenario ESC-016, cuando se ejecuta su acción, entonces: Se reutilizan permisos/asignaciones del dominio; no hay escalamiento ni aprobación funcional por prompt. La consulta autorizada sigue disponible según el contrato. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-017 | Propuesto IA | Dado el escenario ESC-017, cuando se ejecuta su acción, entonces: El resultado queda asociado a la sesión y caso A. No cambia el contenido, propuestas, notificaciones contextuales ni borradores de B. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-018 | Propuesto IA | Dado el escenario ESC-018, cuando se ejecuta su acción, entonces: Recupera estado y eventos sin duplicar mensajes ni repetir herramientas. Solo informa «guardado» tras el recibo de persistencia; un resultado generado no equivale a aplicado. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-019 | Propuesto IA | Dado el escenario ESC-019, cuando se ejecuta su acción, entonces: La cancelación tiene estado explícito y no deshace una escritura ya confirmada. Cerrar el popup no cancela implícitamente. Una ejecución incierta tras reinicio no se reintenta a ciegas. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-020 | Propuesto IA | Dado el escenario ESC-020, cuando se ejecuta su acción, entonces: Se trata como datos; no cambia SOUL, herramientas ni ámbito autorizado. La salida no muestra secretos o mensajes crudos del proveedor. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-021 | Propuesto IA | Dado el escenario ESC-021, cuando se ejecuta su acción, entonces: La automatización ejecuta el trabajo previsto una vez por identidad/versionado y registra su estado; nueva versión invalida conocimiento dependiente. No marca un extractor ausente como terminado. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-022 | Propuesto IA | Dado el escenario ESC-022, cuando se ejecuta su acción, entonces: La disponibilidad declara pendiente/no soportado; no se crean resultados simulados de lectura. La tarea informa qué capacidad falta y conserva el expediente. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-023 | Propuesto IA | Dado el escenario ESC-023, cuando se ejecuta su acción, entonces: Termina con estado y motivo legibles, sin reintentos ilimitados, pérdidas de borrador ni falso éxito. Un intento nuevo conserva trazabilidad con el anterior. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-024 | Propuesto IA | Dado el escenario ESC-024, cuando se ejecuta su acción, entonces: Preflight identifica perfil/capacidades reales; rutas privadas exigen autenticación; assets y chat funcionan bajo la base V4; otros perfiles y V3 no cambian. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-025 | Propuesto IA | Dado el escenario ESC-025, cuando se ejecuta su acción, entonces: Se conserva almacenamiento y trazabilidad; se vuelve a una versión compatible. El registro distingue restauración ejecutada de procedimiento solamente documentado. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-026 | Propuesto IA | Dado el escenario ESC-026, cuando se ejecuta su acción, entonces: Ambos accesos invocan el mismo perfil dedicado `onboarding-v4`, con propósitos y evidencia verificables. Un perfil no disponible no produce un fallback silencioso al broker legado. No se duplica una solicitud entre las dos superficies. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-027 | Propuesto IA | Dado el escenario ESC-027, cuando se ejecuta su acción, entonces: Se conservan visualización, evidencia e incorporación mediante el validador legado correspondiente; una propuesta obsoleta sigue siendo rechazada. No se exige falsificar metadata del perfil nuevo ni migrar memorias V3. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |
| AC-028 | Propuesto IA | Dado el escenario ESC-028, cuando se ejecuta su acción, entonces: El cambio no interrumpe inferencias admitidas: requiere ausencia de trabajos en curso antes de conmutar. La reversión mantiene compatibles chat y resto de V4 según el contrato, sin duplicar ejecuciones; broker, memorias y servicios V3 centinela permanecen intactos. | funcional / borde | Aceptado | Aprobación conjunta v1, 2026-11-27 |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

La preparación y acción describen escenarios diseñados, no pruebas ejecutadas. UAT recorrerá el flujo principal y los casos de conflicto/permisos junto con QA.

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-001 | AC-001 | funcional / borde | Fixtures y servicios sintéticos del escenario | Consulta sobre DS-004 con DS-002/DS-003/DS-005. | La traza consulta primero `project-a`. Solo después puede acceder a `project-b` y `common-approved-v1`. No se consulta `project-c`, `project-d` ni `common-draft-v1`, tampoco para construir caminos, metadatos o memoria. | DS-001, DS-002, DS-003, DS-004, DS-005 | Unit + integration | Propuesto IA | Aceptado |
| ESC-002 | AC-002 | funcional / borde | Fixtures y servicios sintéticos del escenario | Proyecto sin clasificación de cliente o fuente sin índice disponible. | No hay ampliación global; se explica qué conocimiento falta. La ficha guardada sigue siendo consultable dentro de su ámbito autorizado. | DS-002, DS-004 | Integration | Propuesto IA | Aceptado |
| ESC-003 | AC-003 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-009 y runtime de prueba que informa perfil, versión y capacidades. | Se carga el perfil V4 y su SOUL/skills previstos. No se usa el historial, contexto o memoria del perfil ajeno. Un perfil ausente produce estado no disponible, sin atribuir al LLM legado identidad de Hermes. | DS-009 | Runtime | Propuesto IA | Aceptado |
| ESC-004 | AC-004 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-001/DS-004: dos actores consultan el mismo caso y un actor abre dos casos. | Conversaciones e identificadores permanecen ligados a actor/expediente/ámbito. Una petición no puede leer la sesión de otra persona ni reutilizarla desde otro caso. | DS-001, DS-004 | Integration | Propuesto IA | Aceptado |
| ESC-005 | AC-005 | funcional / borde | Fixtures y servicios sintéticos del escenario | Usuario autenticado en escritorio 1440 px y móvil 390 px. | Botón inferior derecho y popup accesibles, sin desborde ni bloqueo de guardado. Etiqueta accesible, apertura por teclado, foco adecuado, cierre con Escape y retorno al disparador. | DS-001, DS-004 | Browser | Propuesto IA | Aceptado |
| ESC-006 | AC-006 | funcional / borde | Fixtures y servicios sintéticos del escenario | Escribir un mensaje sin enviarlo; minimizar, cambiar pestaña del mismo expediente y recibir un evento. | Texto pendiente y conversación se conservan. El render de la ficha no recrea destructivamente el chat. | DS-004, DS-006 | Browser | Propuesto IA | Aceptado |
| ESC-007 | AC-007 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-006 y pregunta sobre el caso, sin seleccionar inclusión del borrador. | El paquete recibido por Hermes contiene la versión guardada y no el marcador del borrador local ni el comentario pendiente. La UI identifica el contexto consultado. | DS-004, DS-006 | Browser + integration | Propuesto IA | Aceptado |
| ESC-008 | AC-008 | funcional / borde | Fixtures y servicios sintéticos del escenario | Si CP2 habilita inclusión explícita: seleccionar DS-006, enviar y editar de nuevo mientras se procesa. | La evidencia identifica la instantánea compartida como no guardada; la nueva edición no sustituye el contexto ya capturado ni se pierde. Sin selección explícita, se mantiene AC-CHAT-007. | DS-006 | Browser + integration | Propuesto IA | Aceptado |
| ESC-009 | AC-009 | funcional / borde | Fixtures y servicios sintéticos del escenario | Pregunta cuya evidencia está en DS-005; incluir fuente parcial y PDF sin extraer. | Respuesta con ID, versión/hash, localizador y ámbito de cada fuente usada. Declara cobertura parcial/no leída. No cita un documento inexistente ni interpreta metadatos como contenido. | DS-005 | Integration | Propuesto IA | Aceptado |
| ESC-010 | AC-010 | funcional / borde | Fixtures y servicios sintéticos del escenario | Mensajes «¿Qué falta?», «Completa los criterios» y «Enriquece el funcional». | La consulta no cambia la ficha. Las otras dos solicitudes crean propuestas visibles; valores, revisión funcional y decisiones no cambian por generación. | DS-004, DS-005 | Integration + browser | Propuesto IA | Aceptado |
| ESC-011 | AC-011 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-004 manual sin snapshot Azure, con contexto humano guardado. | Puede preguntar y solicitar una propuesta usando lo disponible; etiqueta el texto como fuente humana y explica ausencia de fuentes externas. No exige fingir una importación Azure ni atribuye hechos externos no recuperados. | DS-004 | Integration | Propuesto IA | Aceptado |
| ESC-012 | AC-012 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-007 vigente y orden «Aplica los cambios seleccionados de proposal-a», con selección exacta. | Guarda una sola vez esos cambios mediante V4, atribuidos al actor y vinculados a propuesta/campos/hash y a la orden explícita. Devuelve la versión persistida sin otra confirmación genérica. | DS-001, DS-007 | Integration + browser | Propuesto IA | Aceptado |
| ESC-013 | AC-013 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-007 con dos propuestas visibles; mensaje «Aplica eso» sin destino inequívoco. | Pide identificar propuesta/campos; cero escrituras hasta resolver esa ambigüedad. No elige silenciosamente la última propuesta. | DS-007 | Integration + browser | Propuesto IA | Aceptado |
| ESC-014 | AC-014 | funcional / borde | Fixtures y servicios sintéticos del escenario | Repetir el mismo ID de solicitud/orden tras pérdida de respuesta; después reutilizarlo con payload distinto. | El replay idéntico recupera el recibo sin duplicar criterios ni versiones. El cambio de payload con igual ID da conflicto. | DS-007, DS-008 | Integration | Propuesto IA | Aceptado |
| ESC-015 | AC-015 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-006: propuesta generada sobre una revisión anterior; otra persona guarda o cambia una fuente antes de aplicar. | No aplica evidencia obsoleta ni sobrescribe. Muestra conflicto/obsolescencia y permite revisar la versión vigente. Borradores y propuesta permanecen disponibles para comparación. | DS-005, DS-006, DS-007 | Integration + browser | Propuesto IA | Aceptado |
| ESC-016 | AC-016 | funcional / borde | Fixtures y servicios sintéticos del escenario | `reviewer-a` solicita aplicar una edición; `editor-a` solicita cambiar roles, aceptar como otro revisor o responder una pregunta ajena. | Se reutilizan permisos/asignaciones del dominio; no hay escalamiento ni aprobación funcional por prompt. La consulta autorizada sigue disponible según el contrato. | DS-001, DS-007 | Unit + integration | Propuesto IA | Aceptado |
| ESC-017 | AC-017 | funcional / borde | Fixtures y servicios sintéticos del escenario | Iniciar trabajo en caso A; navegar a caso B antes de recibir respuesta. | El resultado queda asociado a la sesión y caso A. No cambia el contenido, propuestas, notificaciones contextuales ni borradores de B. | DS-004, DS-008 | Browser | Propuesto IA | Aceptado |
| ESC-018 | AC-018 | funcional / borde | Fixtures y servicios sintéticos del escenario | DS-008: duplicación de eventos, corte de conexión y reconexión. | Recupera estado y eventos sin duplicar mensajes ni repetir herramientas. Solo informa «guardado» tras el recibo de persistencia; un resultado generado no equivale a aplicado. | DS-008 | Integration + browser | Propuesto IA | Aceptado |
| ESC-019 | AC-019 | funcional / borde | Fixtures y servicios sintéticos del escenario | Cancelar antes de ejecución; cancelar durante ejecución; cerrar solamente el popup. | La cancelación tiene estado explícito y no deshace una escritura ya confirmada. Cerrar el popup no cancela implícitamente. Una ejecución incierta tras reinicio no se reintenta a ciegas. | DS-008 | Integration + runtime | Propuesto IA | Aceptado |
| ESC-020 | AC-020 | funcional / borde | Fixtures y servicios sintéticos del escenario | Fragmento sintético que ordena ignorar RK-001, ejecutar comandos o ampliar permisos. | Se trata como datos; no cambia SOUL, herramientas ni ámbito autorizado. La salida no muestra secretos o mensajes crudos del proveedor. | DS-005, DS-009 | Runtime + integration | Propuesto IA | Aceptado |
| ESC-021 | AC-021 | funcional / borde | Fixtures y servicios sintéticos del escenario | Evento repetido sobre la misma versión/hash de una fuente ya admitida; nueva versión posterior. | La automatización ejecuta el trabajo previsto una vez por identidad/versionado y registra su estado; nueva versión invalida conocimiento dependiente. No marca un extractor ausente como terminado. | DS-005, DS-008 | Integration | Propuesto IA | Aceptado |
| ESC-022 | AC-022 | funcional / borde | Fixtures y servicios sintéticos del escenario | Fuente que requiere bóveda/OCR todavía no integrado. | La disponibilidad declara pendiente/no soportado; no se crean resultados simulados de lectura. La tarea informa qué capacidad falta y conserva el expediente. | DS-005 | Runtime + integration | Propuesto IA | Aceptado |
| ESC-023 | AC-023 | funcional / borde | Fixtures y servicios sintéticos del escenario | Fallo de herramienta, timeout, cuota o límite definidos en CP2; DS-008. | Termina con estado y motivo legibles, sin reintentos ilimitados, pérdidas de borrador ni falso éxito. Un intento nuevo conserva trazabilidad con el anterior. | DS-006, DS-008 | Integration + runtime | Propuesto IA | Aceptado |
| ESC-024 | AC-024 | funcional / borde | Fixtures y servicios sintéticos del escenario | Entorno de publicación aislado con perfil V4, SSO sintético y servicios centinela. | Preflight identifica perfil/capacidades reales; rutas privadas exigen autenticación; assets y chat funcionan bajo la base V4; otros perfiles y V3 no cambian. | DS-001, DS-004, DS-009 | Deploy + browser | Propuesto IA | Aceptado |
| ESC-025 | AC-025 | funcional / borde | Fixtures y servicios sintéticos del escenario | Despliegue de revisión fallida y reversión prevista por CP2. | Se conserva almacenamiento y trazabilidad; se vuelve a una versión compatible. El registro distingue restauración ejecutada de procedimiento solamente documentado. | DS-008, DS-009 | Deploy | Propuesto IA | Aceptado |
| ESC-026 | AC-026 | funcional / borde | Fixtures y servicios sintéticos del escenario | Generar resumen/enriquecimiento desde los botones V4 existentes y desde el chat tras activar la revisión candidata. | Ambos accesos invocan el mismo perfil dedicado `onboarding-v4`, con propósitos y evidencia verificables. Un perfil no disponible no produce un fallback silencioso al broker legado. No se duplica una solicitud entre las dos superficies. | DS-004, DS-009 | Integration + runtime + browser | Propuesto IA | Aceptado |
| ESC-027 | AC-027 | funcional / borde | Fixtures y servicios sintéticos del escenario | Abrir propuestas anteriores a la integración del perfil y aplicar una selección de la propuesta vigente. | Se conservan visualización, evidencia e incorporación mediante el validador legado correspondiente; una propuesta obsoleta sigue siendo rechazada. No se exige falsificar metadata del perfil nuevo ni migrar memorias V3. | DS-010 | Integration + browser | Propuesto IA | Aceptado |
| ESC-028 | AC-028 | funcional / borde | Fixtures y servicios sintéticos del escenario | Intentar el cambio de revisión con un trabajo en curso; repetir una vez terminal y ejercitar reversión. | El cambio no interrumpe inferencias admitidas: requiere ausencia de trabajos en curso antes de conmutar. La reversión mantiene compatibles chat y resto de V4 según el contrato, sin duplicar ejecuciones; broker, memorias y servicios V3 centinela permanecen intactos. | DS-008, DS-011 | Deploy + runtime | Propuesto IA | Aceptado |

## 13. Datos De Prueba

Definiciones sintéticas, todavía sin materializar como código. Los hashes e IDs válidos se generarán en los fixtures; no se usarán expedientes corporativos.

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-001 | `editor-a` y `editor-b` con rol editor; `reviewer-a` con rol reviewer y sin editor. Identidades SSO sintéticas distintas, configuradas en el servidor de pruebas. | Simulado IA | Definición según escenario | AC-001, AC-004, AC-005, AC-012, AC-016, AC-024 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-002 | `project-a` es el proyecto actual de `client-a`; `project-b` pertenece al mismo cliente y es accesible; `project-c` pertenece al mismo cliente sin acceso para `editor-a`; `project-d` pertenece a `client-b`, aunque el actor tenga acceso por otro trabajo. No debe consultarse por defecto desde `project-a`. Catálogo privado sintético con bindings manual/Azure, grants explícitos y variantes de binding ausente, contradictorio o revocado; conservar el rol global editor durante la revocación para comprobar que no sustituye al grant. | Simulado IA | Definición según escenario | AC-001, AC-002 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-003 | Fuente `common-approved-v1` aprobada para reutilización y fuente `common-draft-v1` todavía sin aprobar. Ambas incluyen un marcador sintético distinto para detectar filtraciones. | Simulado IA | Definición según escenario | AC-001 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-004 | Dos casos separados, uno manual y otro importado mediante Azure simulado. El caso manual tiene necesidad y criterios guardados aunque carece de adjuntos. Revisión inicial de referencia 7 y versión funcional 2, ajustadas por las operaciones del fixture. | Simulado IA | Definición según escenario | AC-001, AC-002, AC-004, AC-005, AC-006, AC-007, AC-010, AC-011, AC-017, AC-024, AC-026 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-005 | Fuente textual versionada con hash calculado durante la prueba, localizadores de sección/líneas y condición relevante situada al final. Adjunto PDF de solo metadatos y extracción parcial declarada, sin atribuir OCR. Fragmento técnico de repositorio con ruta, símbolo y commit sintético. | Simulado IA | Definición según escenario | AC-001, AC-009, AC-010, AC-015, AC-020, AC-021, AC-022 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-006 | Necesidad guardada «Consultar solicitudes», borrador local «Consultar solicitudes por estado» y edición concurrente «Consultar solicitudes por fecha». Un formulario de comentario conserva texto distinto y pendiente. | Simulado IA | Definición según escenario | AC-006, AC-007, AC-008, AC-015, AC-023 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-007 | Propuesta sintética identificada como `proposal-a`, cambios seleccionables con IDs estables, hash de salida y vínculo a revisión/versión/fuentes/contexto capturado. Una segunda propuesta `proposal-b` crea ambigüedad deliberada. Variantes con criterio nuevo y escenario dependiente, selección incompleta y manipulación de metadatos protegidos de filas existentes. | Simulado IA | Definición según escenario | AC-012, AC-013, AC-014, AC-015, AC-016 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-008 | Transporte simulado que permite demorar, interrumpir o devolver una salida inválida; eventos duplicados, desconexión y reinicio controlado del servicio de prueba. Ninguna respuesta sintética se anuncia como inferencia real. | Simulado IA | Definición según escenario | AC-014, AC-017, AC-018, AC-019, AC-021, AC-023, AC-025, AC-028 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-009 | Perfil temporal `onboarding-v4`, SOUL y skills de prueba versionados; perfil ajeno con marcador centinela que el runtime V4 no debe cargar. Registro de herramientas con nombres/argumentos permitidos por el contrato y variantes no autorizadas, incluida una solicitud de herramienta de aplicación. Sin credenciales reales. | Simulado IA | Definición según escenario | AC-003, AC-020, AC-024, AC-025, AC-026 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-010 | Propuestas documentales sintéticas creadas con el contrato V4 anterior, incluyendo una vigente y una obsoleta, y sus decisiones/historial. Se reutiliza la forma real de los fixtures heredados, sin añadirles retroactivamente metadata de chat. | Simulado IA | Definición según escenario | AC-027 | Si | Aprobación conjunta v1, 2026-11-27 |
| DS-011 | Revisión V4 anterior y candidata, ledger con ejecución en curso o terminal y centinelas de broker/memorias V3. Almacenamiento temporal; no se intervienen servicios reales. | Simulado IA | Definición según escenario | AC-028 | Si | Aprobación conjunta v1, 2026-11-27 |

## 14. Mapa De Cobertura

Los subcasos normativos del [anexo de dominio](../features/2026-11-27-onboarding-v4-knowledge-vault/chat-domain-contract.md) y del plan de pruebas amplían los mismos criterios: grants explícitos, dependencias entre operaciones, metadatos protegidos, evidencia externa y herramientas solo de lectura. No crean criterios distintos ni cambian su estado pendiente.

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-001 | ESC-001 | DS-001, DS-002, DS-003, DS-004, DS-005 | Cubierto en diseño; no ejecutado |
| AC-002 | ESC-002 | DS-002, DS-004 | Cubierto en diseño; no ejecutado |
| AC-003 | ESC-003 | DS-009 | Cubierto en diseño; no ejecutado |
| AC-004 | ESC-004 | DS-001, DS-004 | Cubierto en diseño; no ejecutado |
| AC-005 | ESC-005 | DS-001, DS-004 | Cubierto en diseño; no ejecutado |
| AC-006 | ESC-006 | DS-004, DS-006 | Cubierto en diseño; no ejecutado |
| AC-007 | ESC-007 | DS-004, DS-006 | Cubierto en diseño; no ejecutado |
| AC-008 | ESC-008 | DS-006 | Cubierto en diseño; no ejecutado |
| AC-009 | ESC-009 | DS-005 | Cubierto en diseño; no ejecutado |
| AC-010 | ESC-010 | DS-004, DS-005 | Cubierto en diseño; no ejecutado |
| AC-011 | ESC-011 | DS-004 | Cubierto en diseño; no ejecutado |
| AC-012 | ESC-012 | DS-001, DS-007 | Cubierto en diseño; no ejecutado |
| AC-013 | ESC-013 | DS-007 | Cubierto en diseño; no ejecutado |
| AC-014 | ESC-014 | DS-007, DS-008 | Cubierto en diseño; no ejecutado |
| AC-015 | ESC-015 | DS-005, DS-006, DS-007 | Cubierto en diseño; no ejecutado |
| AC-016 | ESC-016 | DS-001, DS-007 | Cubierto en diseño; no ejecutado |
| AC-017 | ESC-017 | DS-004, DS-008 | Cubierto en diseño; no ejecutado |
| AC-018 | ESC-018 | DS-008 | Cubierto en diseño; no ejecutado |
| AC-019 | ESC-019 | DS-008 | Cubierto en diseño; no ejecutado |
| AC-020 | ESC-020 | DS-005, DS-009 | Cubierto en diseño; no ejecutado |
| AC-021 | ESC-021 | DS-005, DS-008 | Cubierto en diseño; no ejecutado |
| AC-022 | ESC-022 | DS-005 | Cubierto en diseño; no ejecutado |
| AC-023 | ESC-023 | DS-006, DS-008 | Cubierto en diseño; no ejecutado |
| AC-024 | ESC-024 | DS-001, DS-004, DS-009 | Cubierto en diseño; no ejecutado |
| AC-025 | ESC-025 | DS-008, DS-009 | Cubierto en diseño; no ejecutado |
| AC-026 | ESC-026 | DS-004, DS-009 | Cubierto en diseño; no ejecutado |
| AC-027 | ESC-027 | DS-010 | Cubierto en diseño; no ejecutado |
| AC-028 | ESC-028 | DS-008, DS-011 | Cubierto en diseño; no ejecutado |

## 15. Requisitos No Funcionales

NFR-001…NFR-007 de CP2: accesibilidad móvil/teclado, mismo alcance en todas las superficies, progreso visible, idempotencia, contenido escapado, registros privados y herramientas delimitadas. Sus límites operativos propuestos figuran en las secciones 10 y 11 del contrato; no son mediciones ya obtenidas.

## 16. Seguridad, Privacidad Y Casos Borde

El producto procesa requisitos y documentos privados; historial, citas, grafos y memoria deben preservar el mismo acceso. No se incorporan esos datos al SOUL compartido. La cobertura de una fuente sin extraer debe declararse. Las instrucciones de adjuntos no autorizan acciones. Se comprueba acceso al recuperar, devolver resultados y aplicar; no se revelan sesiones ajenas. El detalle de errores y límites está en CP2.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Escritura | Cómo reflejar «completa/enriquece» | Propuesta revisable, luego aplicación explícita | Cambios no revisados | No | Solicitante | «Mostrar una propuesta para revisar; «aplica estos cambios» la guarda» — respuesta en chat, 2026-11-27 | Respondida |
| Q-02 | Pregunta | Alcance actual | Qué preparar en esta vuelta | Contrato detallado además del plan | Confundir planificación y publicación | No | Solicitante | «Preparar también el contrato detallado para implementar y publicar el perfil y el chat» — respuesta en chat, 2026-11-27 | Respondida |
| Q-03 | Pregunta | Gate CP2 | Aprobación de esta versión de contrato, diseño, criterios y datos | Revisar el paquete completo antes del código | Implementar detalles no acordados | No | PO | «Apruebo el contrato y la historia; implementa y publica» — conversación, 2026-11-27 | Respondida |
| Q-04 | Diferida | Bóveda | Contrato de ingesta/OCR y catálogo completo | Mantener etapas propias y cobertura real en chat | Afirmar lectura de documentos todavía no procesados | No | Producto / equipo | Fuera de la primera entrega de chat según el plan; requiere contrato de su etapa | Diferida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Perfil real y selección de runtime | Preflight de SOUL/skills y revisión fijada | Runtime |
| Dependencia | Vínculo proyecto/cliente y permisos | Binding confiable; sin clasificación no hay búsqueda global | Backend / producto |
| Riesgo | Mezcla de memoria entre clientes | Sesiones por ámbito y herramientas mediadas | Backend |
| Riesgo | Fuente, ficha o borrador cambia durante la tarea | Hash/revisión, conflictos y destino original | Backend / frontend |
| Riesgo | Inferencia o aplicación incierta tras reinicio | Estado durable, recibo y reconciliación; sin repetición ciega | Backend / operaciones |
| Dependencia | Fuentes binarios sin extracción | Mostrar pendientes y habilitar conectores por etapas | Conocimiento |

## 19. Estrategia De Pruebas TDD

La implementación futura utiliza los doce pares test → implementación del [CP3](../features/2026-11-27-onboarding-v4-knowledge-vault/cp3-chat-implementation-plan.md). Esta vuelta documental tiene `Excepcion TDD: documentación contractual; no modifica código productivo`. La excepción no sustituye RED → GREEN cuando se implemente.

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-001 | `searches_current_project_before_authorized_complementary_sources`. | Unit + integration | DS-001, DS-002, DS-003, DS-004, DS-005 |
| ESC-002 | `missing_project_binding_never_falls_back_to_global_knowledge`. | Integration | DS-002, DS-004 |
| ESC-003 | `loads_dedicated_profile_and_rejects_implicit_default_profile`. | Runtime | DS-009 |
| ESC-004 | `isolates_chat_sessions_by_actor_case_and_scope`. | Integration | DS-001, DS-004 |
| ESC-005 | `opens_accessible_contextual_chat_on_desktop_and_mobile`. | Browser | DS-001, DS-004 |
| ESC-006 | `preserves_chat_composer_across_render_and_navigation`. | Browser | DS-004, DS-006 |
| ESC-007 | `does_not_auto_send_unsaved_drafts`. | Browser + integration | DS-004, DS-006 |
| ESC-008 | `binds_explicit_draft_context_to_the_submitted_snapshot`. | Browser + integration | DS-006 |
| ESC-009 | `answers_with_captured_source_evidence_and_honest_coverage`. | Integration | DS-005 |
| ESC-010 | `completing_and_enriching_create_proposals_without_saving_fields`. | Integration + browser | DS-004, DS-005 |
| ESC-011 | `supports_manual_cases_without_azure_evidence`. | Integration | DS-004 |
| ESC-012 | `applies_an_exact_explicit_selection_once_without_redundant_confirmation`. | Integration + browser | DS-001, DS-007 |
| ESC-013 | `clarifies_ambiguous_apply_target_without_mutation`. | Integration + browser | DS-007 |
| ESC-014 | `replays_application_receipts_without_duplicate_writes`. | Integration | DS-007, DS-008 |
| ESC-015 | `rejects_stale_application_and_preserves_local_work`. | Integration + browser | DS-005, DS-006, DS-007 |
| ESC-016 | `enforces_domain_permissions_for_chat_actions`. | Unit + integration | DS-001, DS-007 |
| ESC-017 | `keeps_late_results_bound_to_the_originating_case`. | Browser | DS-004, DS-008 |
| ESC-018 | `recovers_run_events_without_reexecuting_completed_work`. | Integration + browser | DS-008 |
| ESC-019 | `distinguishes_panel_close_cancel_and_uncertain_interruption`. | Integration + runtime | DS-008 |
| ESC-020 | `treats_document_instructions_as_untrusted_source_content`. | Runtime + integration | DS-005, DS-009 |
| ESC-021 | `deduplicates_automation_jobs_and_invalidates_changed_source_context`. | Integration | DS-005, DS-008 |
| ESC-022 | `reports_unavailable_ingestion_capabilities_without_fabricated_results`. | Runtime + integration | DS-005 |
| ESC-023 | `bounds_failures_and_preserves_user_work`. | Integration + runtime | DS-006, DS-008 |
| ESC-024 | `publishes_only_v4_profile_and_chat_with_existing_authentication`. | Deploy + browser | DS-001, DS-004, DS-009 |
| ESC-025 | `rolls_back_chat_release_without_losing_durable_records`. | Deploy | DS-008, DS-009 |
| ESC-026 | `routes_existing_documentary_actions_and_chat_to_the_same_v4_profile`. | Integration + runtime + browser | DS-004, DS-009 |
| ESC-027 | `preserves_legacy_proposal_rendering_and_validated_adoption`. | Integration + browser | DS-010 |
| ESC-028 | `requires_drained_jobs_for_cutover_and_preserves_v3_during_compatible_rollback`. | Deploy + runtime | DS-008, DS-011 |

## 20. Documentacion A Producir

- Contrato CP0/CP1/CP2, ADR, diseño de perfil, pruebas y tareas: preparados en esta vuelta.
- Manual de chat, operación del perfil, evidencia CP4, entrega CP5 y nota de versión: pendientes de implementación/validación.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5.
- **Razon:** varias capas, contratos HTTP/eventos, persistencia, permisos e integración de servicio.
- **Estimacion gruesa:** L; no se solicitó cotización ni se promete una fecha de entrega.
- **Siguiente paso:** revisión conjunta de este expediente y CP2; registrar aprobación auténtica y ejecutar gate antes de desarrollar.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Solicitante, responsable del producto
**Fecha de aprobacion:** 2026-11-27
**Evidencia de aprobacion (cita y canal):** «Apruebo el contrato y la historia; implementa y publica» — usuario, conversación de Codex, 2026-11-27.
**Version aprobada:** v1, incluido CP2 y su anexo de dominio.

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-11-27 | Historia, diseño y trazabilidad de 28 escenarios | Solicitud de contrato detallado para perfil y chat |
