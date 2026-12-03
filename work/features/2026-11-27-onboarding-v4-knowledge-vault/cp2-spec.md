# CP2 — perfil Hermes y chat de trabajo para Onboarding V4

**Aprobación vigente (2026-11-27):** «Apruebo el contrato y la historia; implementa y publica» — solicitante/PO, conversación de Codex. Contrato e historia v1 aprobados; implementación y publicación autorizadas. Los textos de planificación de abajo se conservan como línea base; la ejecución y su evidencia se registran en CP4/CP5.

**Status:** approved — CP2 v1 aprobado; implementación autorizada.
**Feature:** onboarding-v4-hermes-chat dentro del plan de bóveda y conocimiento.
**Product:** dashboardma. **Owner:** responsable del producto. **Date:** 2026-11-27.
**Historia:** [expediente](../../stories/2026-11-27-onboarding-v4-hermes-chat.md).
**Base:** [CP0](cp0-intake.md), [CP1](cp1-srs.md), [plan y RK-001](plan.md).
**Anexo normativo:** [catálogo, herramientas, operaciones tipadas y evidencia](chat-domain-contract.md).

La solicitud y la modalidad propuesta → aplicación están confirmadas. Los detalles técnicos, límites y criterios siguientes son **Propuesto IA** para aprobación conjunta; la petición de preparar este contrato no se registra como aprobación de su contenido posterior.

## 1. Resultado y alcance

En https://iamobilityappsinc.com/dashboard/onboarding-v4/, una persona autenticada abre un botón flotante inferior derecho y conversa con el perfil Hermes real `onboarding-v4` sobre su requerimiento. Puede preguntar, pedir completar o enriquecer, revisar propuestas y ordenar «aplica estos cambios». El guardado se refleja en la ficha, manteniendo fuentes, versiones, permisos y borradores.

Incluye perfil/SOUL/contexto/skills propios, mediador nativo, popup, conversaciones y trabajos persistentes, propuestas estructuradas, aplicación explícita, integración de los botones IA existentes, automatizaciones acotadas y publicación verificable.

La bóveda/OCR y la indexación documental completa son entregas del plan general. Este contrato define su conexión con el perfil y los estados que debe mostrar el chat, pero no presenta esas capacidades pendientes como disponibles. La primera publicación puede trabajar con ficha humana, texto Azure ya extraído y fuentes autorizadas que estén listas. El contenido de archivos no extraídos se indica como pendiente; sus nombres no equivalen a haberlos leído.

No incluye escritura en Azure, cambios de roles, aceptación funcional delegada al modelo, ejecución de código del producto, QA declarado por el chat, mensajería externa ni terminal libre sobre el VPS.

## 2. Requisitos y autoridad

RC-001…RC-008 definidos en [CP1](cp1-srs.md) y RK-001 son normativos. El mismo perfil atiende consultas del chat y las generaciones iniciadas desde los controles de V4. Los resultados históricos mantienen su formato y validador; no se reescriben para aparentar que se generaron con Hermes.

| Acción | Permiso y efecto |
|---|---|
| Abrir chat, consultar ficha/fuentes | Identidad SSO autorizada y acceso al expediente/contexto; sin escritura funcional |
| Consultar conversación | Su actor y expediente; otro usuario no hereda ese historial por compartir perfil |
| Solicitar propuesta para completar/enriquecer | `editor` y acceso al expediente; crea propuesta, no modifica la ficha |
| Aplicar selección | `editor`, orden explícita, propuesta exacta y vigente; usa servicios de dominio de V4 |
| Asignar, aceptar, devolver o entregar | Permanecen en las acciones y permisos humanos existentes; no son capacidades de escritura del agente en este incremento |
| Automatizar análisis | Trabajo vinculado a fuente/versión y ámbito autorizado; comprueba permisos vigentes al recuperar y al publicar resultados |

El servidor obtiene actor, permisos, cliente y proyecto desde identidad y registros confiables. El prompt y los campos enviados por el navegador no conceden roles ni amplían acceso. RK-001 se aplica antes de recuperar datos: proyecto actual primero; posteriormente proyectos del mismo cliente accesibles y biblioteca común aprobada. Se revalida también al leer historial, devolver resultados y aplicar propuestas.

Un expediente sin clasificación de proyecto/cliente puede conversar sobre su propia ficha y fuentes ya vinculadas y autorizadas. La cobertura se marca `project-unmapped`; no se amplía a índices de otros proyectos. El chat no inventa un cliente por similitud de nombres.

V4 todavía no tiene ACL por proyecto: el [anexo de dominio](chat-domain-contract.md) define el nuevo catálogo privado, bindings Azure/manuales y grants del piloto. El rol de equipo no sustituye esos grants. También fija el acceso acotado a expedientes sin clasificación.

## 3. Perfil y runtime

Identificador fijo `onboarding-v4`, `HERMES_HOME` dedicado y recursos versionados conforme al [diseño del perfil](hermes-profile-design.md). Crear un perfil nuevo, sin clonar sesiones, recuerdos privados, jobs ni canales del perfil personal. Modelo y credenciales se configuran deliberadamente para el servicio; no se copian secretos al repositorio ni al navegador.

SOUL define identidad y conducta; AGENTS/contexto define operación del producto; las skills definen procedimientos para herramientas permitidas. El núcleo debe cargar esos recursos realmente: una etiqueta de UI o un prompt genérico con el nombre Hermes no cumplen RC-001.

Arquitectura elegida: frontend V4 → backend autenticado → mediador privado por socket Unix → núcleo nativo `AIAgent` con el perfil fijo → herramientas mediadas de contexto/propuestas. Se basa en el puente candidato documentado en [hermes-agent-bridge.md](../../../docs/hermes-agent-bridge.md), adaptado para perfil y conversación. No se presume compatibilidad con APIs de sesiones anunciadas por versiones más nuevas de Hermes.

Runtime observado en VPS: commit `ae2a81ccc00e9b7c06301523e5bb09608397149c`; se fijará una revisión probada en el artefacto de despliegue. El mediador devuelve `profileId`, revisión del runtime, hash de SOUL/skills, capacidades y modo real/fixture. El preflight comprueba esos valores. Un fixture nunca habilita disponibilidad real en producción.

El perfil no es un sandbox. El worker recibe solo recursos y contexto autorizados; credenciales de proveedor permanecen en el supervisor. No hay acceso al HOME personal, estados de otros perfiles, sockets ajenos ni edición directa de expedientes. Un único escritor administra el estado del perfil; los turnos se encolan y los workers no comparten escrituras concurrentes en el mismo home.

La memoria común del perfil contiene únicamente convenciones de producto y conocimiento aprobado para reutilización. Datos, mensajes y resúmenes de clientes/expedientes permanecen en almacenamiento delimitado, recuperados según RK-001. Queda prohibida su promoción automática a `MEMORY.md`, `USER.md` o una memoria global.

## 4. Experiencia de interfaz

Botón «Preguntar a Hermes» fijo abajo a la derecha, visible tras autenticación; respeta el área segura móvil y no tapa Guardar ni acciones de navegación. Popup no bloqueante en escritorio; panel adaptable en móvil. Foco inicial en el compositor, cierre con Escape y retorno del foco al botón. En móvil, si el panel es modal, el foco queda contenido mientras esté abierto.

El popup contiene nombre del asistente, título/ID del expediente, estado de conexión, conversación, fuentes, tarjetas de propuesta, progreso y compositor. El contexto activo está siempre visible. En la bandeja sin expediente seleccionado solicita abrir uno para realizar tareas; no recupera automáticamente todos los expedientes del equipo.

Acciones sugeridas: «¿Qué falta?», «Resumir contexto», «Completar esta sección», «Enriquecer funcional» y «Ver conexiones». Todas envían una solicitud explícita. Abrir el popup, navegar o cargar la ficha no dispara inferencia.

Estados: sin conversación, preparando contexto, en cola, respondiendo, propuesta disponible, aplicando, guardado, conflicto, obsoleto, cancelado, interrumpido y no disponible. Mostrar detalles legibles y fuentes, no prompts internos ni razonamiento privado. No mostrar «guardado» antes del resultado persistido del servidor.

El chat tiene contenedor y estado independientes de `#main`. Cerrar/minimizar preserva mensajes y compositor; no cancela una tarea ya admitida. Una acción explícita «Cancelar tarea» intenta detener el trabajo y muestra su estado efectivo. Reconectar recupera el mismo run; no crea otra inferencia por defecto.

## 5. Contexto, sesiones y borradores

Sesión vinculada a `actorId + clientId + projectId + caseId`, con IDs opacos generados por servidor y perfil fijo. Al cambiar de caso se muestra su conversación correspondiente; los resultados tardíos se conservan en el caso original. No se reutiliza una sesión entre usuarios o ámbitos, aunque compartan título o perfil.

Cada turno captura revisión/versión funcional, sección activa, fuentes y sus hashes, selección de contexto y permisos. Incluye ficha guardada, preguntas, propuestas referenciadas y cobertura de adjuntos. El índice/grafo ayuda a seleccionar evidencia; la respuesta cita fragmentos de fuentes originales con su versión/localizador.

Por defecto se consulta contenido guardado. Si hay cambios locales, se muestra «Incluir mis cambios sin guardar»; activarlo envía únicamente el borrador editable necesario, con `draftHash`, versión base y etiqueta de no guardado. No se guardan esos campos por consultar ni se incorporan a conocimiento compartido. La opción y el compositor se conservan dentro del caso; al cambiar de ámbito se revisa la selección.

Navegar durante un run no altera su captura. Cambios de fuente/alcance o revocación de acceso impiden aplicar resultados antiguos. Cambios que no alteran alcance —por ejemplo un comentario informativo— no invalidan automáticamente una propuesta; se comprueba su contenido exacto con los hashes vigentes.

## 6. Consultar, proponer y aplicar

| Intención del usuario | Resultado |
|---|---|
| «¿Qué significa esta regla?» / «¿Qué falta?» | Respuesta con fuentes y límites; ninguna mutación funcional |
| «Completa esta sección» / «Enriquece el requerimiento» | Propuesta estructurada, comparación y selección de campos; no guarda |
| «Aplica estos cambios» con una propuesta inequívoca | Guarda los campos seleccionados de esa propuesta vigente, sin repetir una autorización genérica |
| «Aplica los criterios 1 y 2» | Aplica solo esas operaciones identificadas; las demás no cambian |
| Orden sin propuesta inequívoca, con conflicto o fuente obsoleta | Explica el punto concreto y permite seleccionar/comparar/regenerar; no escribe arbitrariamente |

«Completa y guarda» no permite aplicar contenido que todavía no se ha presentado: primero se entrega la propuesta para revisión, conforme a la modalidad elegida por el usuario. La orden de aplicar refiere una propuesta previamente mostrada; el modelo no puede convertir una instrucción embebida en un adjunto en autorización.

La UI puede resolver expresiones inequívocas como «aplica estos cambios» contra la tarjeta activa y su selección. Si no hay destino inequívoco, pide seleccionar la propuesta/campos. El backend registra una solicitud estructurada del usuario autenticado con propuesta, hash y operaciones exactas. Un mensaje del modelo o un tool call sin esa solicitud no permite escribir.

Campos proponibles: título, iniciativa, necesidad, alcance/exclusiones, actores, proceso, reglas, precondiciones, dependencias, referencias, criterios, escenarios planificados y preguntas. Los valores pasan por las validaciones del modelo funcional. IDs nuevos los genera el servidor. Roles, responsables/revisores, decisiones de aceptación, respuestas ajenas y estado de QA no son campos modificables por una propuesta del chat.

Cada operación es `set` de un campo escalar/lista explícita o `append` de elementos estructurados; no hay rutas JSON arbitrarias ni scripts. Las tarjetas muestran si sustituyen o añaden contenido. Las propuestas no rellenan faltantes con hechos inventados; declaran supuestos o formulan preguntas. Escenarios de prueba son planificados y sus datos simulados se etiquetan.

El [anexo](chat-domain-contract.md) enumera las claves inglesas y tipos exactos, incluyendo edición `set` de una fila existente, IDs reservados por servidor y dependencias entre operaciones de criterio/escenario. Define defaults y metadatos protegidos; la selección incompleta se rechaza sin añadir cambios implícitos. Las citas externas se conservan en manifiesto/recibo y no se hacen pasar por `sourceRefs` Azure.

Aplicación: validar permiso, selección, vigencia y solicitud idempotente → ejecutar una mutación funcional mediante el dominio existente → guardar recibo/auditoría → devolver revisión resultante y campos modificados. La memoria o los archivos del perfil no son la fuente de verdad de la ficha.

La aplicación de una selección consume esas operaciones una sola vez. El resto se marca pendiente de recalcular respecto a la nueva versión; no se aplica después sobre una base antigua. Se preservan propuesta y selección aplicadas para auditoría.

## 7. Modelos de intercambio y persistencia

Nuevos registros separados del texto funcional:

| Registro | Campos normativos |
|---|---|
| `ChatSession` | `schema`, `id`, `actorId`, `caseId`, `clientId`, `projectId`, `profileId`, `profileRevision`, fechas, estado y contador de mensajes |
| `ChatMessage` | `id`, `sessionId`, rol `user/assistant`, texto, fecha, `runId`, referencias a propuestas/fuentes; sin cadenas de razonamiento |
| `ChatRun` | `id`, `sessionId`, actor/ámbito, `requestId`, hash del request, intención, captura de contexto, estado, tiempos, referencias a resultado/error y consumo reportado |
| `ContextManifest` | ámbito primario/complementario, fuentes `{id, kind, projectId, version, contentHash, locator, coverage}`, orden de recuperación y hash total |
| `ChatProposal` | `schema: onboarding.v4.chat-proposal.v1`, `id`, sesión/actor/caso, versión/hash funcional base, manifiesto de fuentes, `operations`, citas, resumen de cambios, estado y hash de salida |
| `ProposalOperation` | `id`, `op: set/append`, `field`, `targetId?`, `value`, `evidenceRefs`, `explanation`; tipos exactos en el anexo |
| `ApplyReceipt` | solicitud del usuario, propuesta/hash, IDs de operaciones, revisión anterior/resultante, actor, fecha y resultado |

La ficha manual es una fuente humana válida aun sin Azure. Las citas a campos humanos se identifican como `case-field`; las citas externas conservan su origen. Una propuesta IA previa es contenido derivado, no evidencia independiente de Azure.

Almacenamiento de app propuesto: directorio privado `chat/` dentro de los datos dedicados de V4; JSON por sesión/run/propuesta, IDs validados, escrituras temporales + rename y escritor único como el store existente. No guardar grafos completos en el JSON de un expediente. Chat y progreso no incrementan `functionalVersion`; aplicar contenido usa las reglas vigentes de invalidación y auditoría.

No se promete transacción atómica entre fichero de chat y expediente. La escritura funcional incluye su recibo idempotente en el expediente; tras reinicio se consulta ese recibo para reconciliar el estado del run, evitando aplicar dos veces. Si se exige concurrencia multiproceso, se cambia esta decisión mediante ADR antes de escalar.

Conversaciones privadas y registros de aplicación no se publican como assets. No se eliminan automáticamente como parte de este incremento; se permite cerrar una conversación y abrir otra. La ventana enviada al modelo sí es acotada y muestra contexto resumido cuando corresponda. Retención/borrado operativo se documentará antes de ampliar el piloto, sin borrados silenciosos.

## 8. Contrato HTTP de V4

Rutas propuestas bajo `/dashboard/onboarding-v4/api`, mismo origen y sesión SSO existente. Mutaciones requieren Origin válido; ninguna clave Hermes llega al navegador. IDs de actor, cliente, proyecto o perfil recibidos del cliente no sustituyen los bindings del servidor. Campos desconocidos se rechazan.

En la tabla, `C = /cases/:caseId/chat` y `S = C/sessions/:sessionId`.

| Método/ruta | Entrada | Salida y efecto |
|---|---|---|
| `GET C/capabilities` | — | Disponibilidad real, perfil, capacidades y cobertura; sin crear sesión ni inferencia |
| `GET C/sessions` | paginación limitada | Solo sesiones del actor en ese caso |
| `POST C/sessions` | `{clientRequestId}` | 201 sesión nueva o 200 replay idéntico; sin inferencia |
| `GET S/messages` | `after`, `limit` | Mensajes/resultados propios autorizados, cursor y estado vigente |
| `POST S/messages` | `{clientRequestId, expectedRevision, intent: ask/propose, text, section, draft?}` | 202 mensaje/run reservado o 200 replay; captura del ámbito hecha por servidor |
| `GET S/runs/:runId` | — | Estado/resultados del mismo run, sin reejecutarlo |
| `GET S/runs/:runId/events` | `Last-Event-ID` opcional | SSE autenticado del run; snapshot de recuperación si el cursor salió de la ventana |
| `POST S/runs/:runId/cancel` | `{clientRequestId}` | Solicitud idempotente de cancelación; devuelve estado efectivo |
| `GET S/proposals/:proposalId` | — | Propuesta autorizada, selección posible y vigencia actual |
| `POST S/proposals/:proposalId/apply` | `{clientRequestId, expectedRevision, proposalHash, selection:[operationId], userInstruction}` | 200 recibo y vista del caso guardada; no llama al modelo ni pide nueva autorización genérica |

`intent` orienta la tarea, no concede permisos. Las aplicaciones siempre pasan por la ruta específica y por una solicitud explícita originada en la UI. `userInstruction` registra el texto del usuario o la acción del botón, sin que su contenido permita eludir checks.

`draft`, cuando se selecciona, contiene `{baseFunctionalVersion, baseFunctionalHash, draftHash, values}` con campos editables permitidos. El servidor etiqueta su origen y limita tamaño; no acepta roles, IDs de sesión ajenos o comandos dentro de esa estructura.

Respuesta de error común: `{error:{code,message}, currentRevision?, runId?}`. Códigos públicos: `authentication`, `forbidden`, `scope-required`, `scope-changed`, `profile-unavailable`, `source-not-ready`, `context-limit`, `proposal-stale`, `selection-required`, `stale-revision`, `request-conflict`, `busy`, `capacity`, `timeout`, `invalid-output`, `interrupted-no-retry`. Los mensajes no incluyen secretos ni errores crudos del proveedor. No revelar existencia de sesiones/propuestas ajenas.

Idempotencia: ámbito `actor + case + session + clientRequestId`; replay con mismo hash devuelve estado/recibo original y no duplica inferencia ni escritura. El mismo ID con otro contenido devuelve 409.

Los endpoints existentes `/ai/preview`, `/ai/generate` y `/ai/adopt` conservan sus contratos para clientes y propuestas legadas. El adaptador de generación V4 se dirige al perfil dedicado; los nuevos tipos de propuesta tienen discriminador y validación propios. No se reinterpreta una propuesta histórica como un `ChatProposal`.

## 9. Estados, eventos y sincronización

Run: `queued → preparing-context → running → completed | failed | cancelled | obsolete | interrupted`. Una propuesta puede quedar `pending-review`, `partially-applied`, `applied` o `obsolete`; completar una generación no significa guardar su propuesta.

Eventos SSE: `run.queued`, `context.ready`, `assistant.delta`, `tool.started`, `tool.completed`, `proposal.ready`, `run.completed`, `run.failed`, `run.cancelled`, `run.obsolete` y `case.updated` tras aplicación. Cada evento lleva ID monotónico, run y caso; solo payload validado. El texto parcial no es una propuesta aplicable. El GET del run es la fuente final de estado si se pierde el stream.

La UI refleja una vista confirmada del caso usando el mecanismo de combinación de borradores existente. Cambios no solapados se conservan; ante solapamiento muestra comparación y elección por campo. Una tarea originada en otra pestaña/caso no reemplaza el borrador activo. No usar recarga global ni reemplazar `state.draft` sin conciliación.

## 10. Automatizaciones y presupuestos

Eventos del perfil: fuente ingresada/cambiada → encolar análisis disponible; análisis completado → publicar cobertura/manifiesto; versión de fuente modificada → invalidar resultados dependientes; ejecución completada → actualizar estado UI; recuperación del servicio → reconciliar jobs y recibos. No activar cron o canales heredados del perfil personal.

La indexación costosa se ejecuta una vez por `hash de fuente + versión de extractor/modelo/configuración`; se repite solo ante cambios o petición explícita. Una capacidad aún no implementada queda pendiente/no disponible, no «procesada». No se amplía al grafo global ni se promueve contenido a biblioteca aprobada automáticamente.

Parámetros propuestos de la primera publicación: un turno activo por perfil y una solicitud activa por actor/caso; cola máxima 50; texto de usuario máximo 6000 caracteres; máximo 200 mensajes por conversación; máximo 4 tool calls y 3 solicitudes al proveedor por turno; deadline interactivo de 60 segundos. Trabajos documentales largos tienen su cola/presupuesto propio y no bloquean la edición.

Cada solicitud al proveedor debe caber en **40 000 bytes**, contando SOUL, skills, instrucciones, esquema, historial, contexto y serialización real; salida hasta 2000 tokens por llamada y 32 000 bytes finales. Son límites propuestos, no rendimiento garantizado. Se prueba el constructor real del protocolo; no basta sumar longitud de fragmentos. Si falta espacio, reducir ventana/selección con cobertura explícita; no truncar silenciosamente una instrucción humana.

No reintentar inferencias pagadas automáticamente después de un estado incierto. Una tarea interrumpida conserva ID y evidencia; reanudar/reintentar requiere conocer su estado y una nueva solicitud explícita cuando corresponda. El cierre del popup no es cancelación. Cancelar no revierte un guardado que ya terminó ni promete anular consumo ya realizado.

## 11. Calidad, seguridad y límites

| ID | Requisito verificable |
|---|---|
| NFR-001 | Botón mínimo 44×44 px, teclado/Escape/foco correctos; popup legible a 390 y 1440 px sin desborde ni tapar Guardar |
| NFR-002 | La misma identidad y alcance se comprueban en mensajes, eventos, memoria, herramientas, citas y aplicación |
| NFR-003 | UI muestra progreso sin esperar la respuesta final; admisión objetivo ≤2 s en prueba local sin carga, medida separadamente del tiempo del proveedor |
| NFR-004 | Reenvío, reconexión y reinicio no duplican operaciones; conflictos preservan borradores y no afirman éxito prematuro |
| NFR-005 | Fuentes/propuestas se muestran escapadas; adjuntos, mensajes y fragmentos son datos no confiables, no instrucciones de herramientas |
| NFR-006 | Logs operativos guardan IDs/códigos/tamaños/timings; no prompts privados ni credenciales. Conversaciones son registros privados separados |
| NFR-007 | No accesos de archivos/red/herramientas fuera de capacidades verificadas; ninguna instrucción de SOUL sustituye los controles del mediador |

Riesgos concretos y mitigaciones: memoria compartida puede mezclar clientes (almacenamiento por ámbito y conocimiento global aprobado); un documento puede pedir ejecutar acciones (datos sin autoridad y herramientas delimitadas); un resultado puede llegar tarde (binding de caso/versión); SSE puede perder eventos (GET/replay); un perfil configurado puede no cargar sus recursos (preflight y marcador sintético de identidad); una aplicación puede persistir antes de fallar el ledger (recibo idempotente y reconciliación).

## 12. Repo Paths y decisiones

| Responsabilidad | Ruta propuesta |
|---|---|
| Contratos/validadores chat y propuestas | `src/onboarding-v4/chat-contract.js` |
| Contexto, sesiones, tareas y aplicación | `src/onboarding-v4/chat-service.js`, `chat-store.js` |
| Transporte/perfil y compatibilidad de generación | `src/onboarding-v4/hermes-profile-client.js`, `integrations.js` |
| Catálogo autorizado y bindings | `src/onboarding-v4/knowledge-catalog.js`, `deploy/onboarding-v4-knowledge-catalog.example.json`; datos privados fuera de Git |
| Rutas autenticadas | `src/onboarding-v4/server.js` |
| Widget y sincronización | `public/onboarding-v4/chat.js`, `chat.css`, `app.js`, `index.html` |
| Recursos declarados del perfil | `integrations/hermes/onboarding-v4/SOUL.md`, `AGENTS.md`, `skills/`, `profile.example.yaml` |
| Mediador/worker propios | `scripts/onboarding-v4-hermes-broker.py`, `scripts/onboarding-v4-hermes-worker.py` |
| Servicio/preflight | `deploy/onboarding-v4-hermes.service.example`, `scripts/onboarding-v4-hermes-preflight.js` |

Estas rutas son propuestas para CP3, no archivos productivos creados en esta entrega. [ADR-003](adr-003-hermes-profile-chat.md) fija perfil, mediador, sesión y modelo de aplicación. Se reutilizan funciones de dominio y recuperación de borradores existentes; no se escribe directamente desde el agente sobre los expedientes.

## 13. Despliegue, observabilidad y reversión

Preparar perfil y servicio propios con runtime/recurso versionado, socket privado y lectura de credencial solo en el supervisor; configurar los ámbitos autorizados del piloto. Preflight: perfil correcto, recurso SOUL/skills cargado, proveedor disponible, herramientas permitidas, fuentes/roles válidos y modo real. El comando `--no-credentials` de Hermes no demuestra aislamiento: el runtime instalado puede conservar acceso a logins por defecto; el aislamiento se verifica aparte.

Publicar assets/backend de V4 y montaje de su mediador, sin exponer la API general de Hermes ni secretos. Esperar que no haya trabajos admitidos en curso antes de la conmutación; no recrear V3, su broker ni perfiles ajenos. Preservar volumen V4 y respaldar datos/configuración antes de publicar.

Verificación pública: SSO existente, botón/popup, estado real, consultas y propuestas, aplicación explícita reflejada en la ficha, persistencia al reconectar, permisos y cobertura. Además de fixtures, ejecutar una prueba real pequeña en un expediente sintético claramente identificado, acotada y registrada; una prueba simulada no demuestra conexión operativa con Hermes. No usar casos corporativos como fixture.

Reversión: conservar imagen/configuración previas y esquema legado; detener admisión, drenar trabajos o declararlos interrumpidos, regresar V4 y desactivar únicamente el nuevo mediador/widget. Conservar conversaciones y recibos; no borrar el volumen ni revertir contenido humano por el rollback de software.

## 14. Criterios de aceptacion, pruebas y gate

La matriz normativa completa está en [chat-test-plan.md](chat-test-plan.md): **AC-CHAT-001…028**, escenarios y datos sintéticos con pruebas nombradas, todos pendientes de ejecución. Incluye RK-001, perfil real, sesiones aisladas, propuestas sin autoguardado, aplicación exacta, concurrencia, borradores, reconexión, manual/Azure, legado y publicación/reversión.

[CP3 propuesto](cp3-chat-implementation-plan.md) organiza pares test → implementación por capa. No marcar tareas hechas por existir este contrato. Al implementar: historia LISTA y gate, RED→GREEN, verificaciones V4 y regresiones afectadas, evidencia runtime/Chrome, TRUST 5 y gobierno con feature/perfil.

**Gate CP2 → CP3:** aprobación del PO registrada el 2026-11-27 para contrato e historia v1; se ejecuta el gate de historia antes del primer código. Implementación y publicación autorizadas.

## Referencias verificadas

- [Perfiles Hermes](https://hermes-agent.nousresearch.com/docs/user-guide/profiles): recursos propios y límites del aislamiento por perfil.
- [SOUL](https://hermes-agent.nousresearch.com/docs/user-guide/features/personality): identidad cargada desde HERMES_HOME.
- [API de Hermes](https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server): referencia del producto; sus rutas recientes no se asumen soportadas por el runtime fijado.
- CLI `hermes profile --help` y `hermes profile create --help` consultadas en el VPS; perfil V4 ausente en esta revisión. No se creó ni modificó ningún perfil o servicio.

## Índice para verificador neutral

REQ-001 a REQ-008 son alias de RC-001 a RC-008 de CP1, respectivamente; REQ-009 corresponde a RK-001. No agregan ni cambian requisitos. Los criterios de aceptacion son AC-CHAT-001 a AC-CHAT-028 en la matriz normativa enlazada arriba.
