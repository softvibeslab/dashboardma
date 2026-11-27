# Contrato de dominio — contexto autorizado y cambios del chat

**Aprobación vigente (2026-11-27):** «Apruebo el contrato y la historia; implementa y publica» — solicitante/PO, conversación de Codex. Contrato e historia v1 aprobados; implementación y publicación autorizadas. Los textos de planificación de abajo se conservan como línea base; la ejecución y su evidencia se registran en CP4/CP5.

Fecha: 2026-11-27. Estado: **Propuesto IA**, pendiente de aprobación junto con [CP2](cp2-spec.md). Este anexo es normativo para CP2; no describe capacidades ya implementadas.

## 1. Catálogo privado y resolución de ámbito

El modelo actual de V4 tiene roles de equipo y asignaciones funcionales; no tiene `clientId`, `projectId` ni una ACL por proyecto. No se deduce acceso a proyectos a partir del rol `editor`, de pertenecer al equipo o de poseer credenciales técnicas de Azure. La primera integración incorpora un catálogo privado explícito, administrado en despliegue y leído por el servidor. No es un documento indexado ni un archivo modificable mediante chat.

Archivo operativo propuesto: `knowledge-catalog.json` en el directorio privado de datos V4, fuera de assets/Git. Ejemplo exclusivamente sintético: `deploy/onboarding-v4-knowledge-catalog.example.json`. Resolver/validador: `src/onboarding-v4/knowledge-catalog.js`. Esquema `onboarding.v4.knowledge-catalog.v1`; revisión entera creciente y hash canónico. Una sustitución validada y atómica publica la nueva revisión; un catálogo inválido no habilita recuperación externa. No se añade UI de administración ni un endpoint de edición del catálogo en este incremento.

| Registro | Campos y reglas |
|---|---|
| `clients[]` | `{id, name}`; identificador estable y único, sin información privada en el ejemplo |
| `projects[]` | `{id, clientId, name, readerActorIds, azureBindings}`; cliente existente; grants a IDs reales de la configuración SSO, no nombres que declare el usuario |
| `azureBindings[]` de proyecto | `{organization, project}`; valores canónicos comprobados contra configuración/snapshot. Una pareja exacta solo vincula un proyecto de negocio. Alias explícitos si Azure usa nombre en vez de ID; no similitud textual |
| `caseBindings[]` | `{caseId, projectId}`; asociación manual de expediente existente, única. Para importados puede ratificar la pareja Azure; una discrepancia impide ampliar contexto |
| `caseReaders[]` | `{caseId, actorIds}`; permisos explícitos para casos todavía sin proyecto. No concede acceso a otros expedientes |
| `sources[]` | `{id, scope, projectId?, readerActorIds, kind, version, contentHash, status, locatorRoot, approvedForReuse, approvalRef?}`; `scope` es `project` o `common`; `status` es `ready`, `partial`, `pending` o `failed`. `locatorRoot` es referencia del conector permitido, no ruta elegible por el navegador |
| `repositories[]` | `{id, projectId, sourceId, indexRef, revision}`; relación explícita con proyecto e índice privado permitido; no habilita consultas al conjunto global |

Los IDs de catálogo siguen el formato de identificadores del dominio V4; `caseId` conserva su UUID. Las listas de actores se interpretan como grants positivos; ausencia o lista vacía no significa «todos». Un recurso de proyecto requiere acceso al proyecto **y** a la fuente. Una fuente `common` solo está disponible con `approvedForReuse: true`, referencia de aprobación y grant vigente para la persona. La aprobación no la otorgan el modelo, Graphify ni una importación.

Resolución por solicitud:

1. Autenticar al actor y comprobar acceso V4 al expediente. Resolver `caseBindings` o la pareja organización/proyecto de sus snapshots Azure; clasificaciones múltiples contradictorias producen `scope-changed` sin recuperación externa.
2. Si hay proyecto, exigir su grant antes de habilitar el chat contextual. El cliente procede del catálogo; no del prompt. La ficha actual es contexto primario. Recuperar otras fuentes/casos del proyecto requiere sus grants correspondientes.
3. Si falta clasificación, estado `project-unmapped`: solo ficha/fuentes ya vinculadas permitidas. Debe ser creador, responsable/aprobador, revisor asignado, responsable de pregunta o figurar en `caseReaders`. El rol global por sí solo no abre un expediente no clasificado al chat. No se inventa cliente ni se habilita búsqueda de otros proyectos.
4. Ejecutar recuperación primaria dentro del proyecto actual antes de permitir consulta complementaria. Registrar intento, disponibilidad y resultados; un índice ausente no se registra como búsqueda completa. La consulta complementaria solo considera proyectos del mismo cliente con grants y biblioteca común aprobada.
5. Capturar `catalogRevision`, hash y bindings en el manifiesto. Revalidar al recuperar, leer historial/resultados y aplicar. Una revisión del catálogo que no cambia el ámbito ni fuentes efectivas no invalida por sí sola; un grant retirado o una reclasificación sí impide usar el resultado.

Esta política gobierna chat, herramientas y generación documental nueva desde botones V4. No se presenta como una migración de permisos ya existente en todos los endpoints legados. La receta de publicación debe cargar los bindings/grants del piloto antes de activar la recuperación. Cambios en la autorización general de V4 fuera de estas superficies requieren su propio alcance.

## 2. Herramientas del perfil en la primera entrega

El mediador registra únicamente las siguientes herramientas. Cada llamada hereda actor/caso/ámbito/manifiesto del run; ningún argumento puede sustituir esos valores. Rechaza campos desconocidos, rutas de sistema, URLs arbitrarias y nombres de herramientas fuera de esta tabla. Todas son de lectura.

| Herramienta | Argumentos permitidos | Resultado |
|---|---|---|
| `authorized_context` | `{}` | Captura de ficha, sección, fuentes disponibles y borrador solo si la persona lo incluyó en la solicitud; versiones y cobertura |
| `search_project_knowledge` | `{query, limit?}` | Fragmentos/relaciones del proyecto actual con evidencia y cobertura; registra la búsqueda primaria |
| `search_related_knowledge` | `{query, scope, limit?}` con `scope: same-client/common` | Contexto complementario permitido; requiere intento primario registrado. Si no hay binding válido, devuelve `scope-required` |
| `read_authorized_source` | `{sourceId, version, locator?}` | Fragmento autorizado de la versión capturada, localizador y cobertura; nunca abre una ruta propuesta por el modelo |
| `v4_job_status` | `{runId}` | Estado de un trabajo de la misma persona/sesión/caso; sin contenido de otras sesiones |

`query`: 1–1000 caracteres; `limit`: entero 1–10, por defecto 5; `locator`: referencia emitida previamente por el conector, máximo 1000 caracteres. Cada respuesta de herramienta se acota a 8000 bytes serializados y declara `partial`/continuación si procede. Ese límite está incluido en el presupuesto total de 40 000 bytes del CP2; no se suma como presupuesto adicional. Los cinco nombres disponibles no elevan el máximo de cuatro llamadas por turno.

Cuando un conector no está integrado, su capacidad aparece no disponible y no se registra un resultado de lectura ficticio. El conocimiento necesario para generar puede venir ya en la captura autorizada; no es obligatorio gastar una llamada si el servidor realizó la recuperación primaria y dejó su traza. Un fallo del índice primario no permite sustituirlo por una consulta global.

La propuesta se entrega como salida final estructurada validada; no hay herramienta de escritura de expedientes. La skill `v4-proposal-apply` explica cómo revisar/seleccionar y qué confirmación de persistencia mostrar; **no habilita `apply` como tool del modelo**. La solicitud humana de aplicación usa el endpoint V4 específico sin una segunda inferencia. Las automatizaciones de ingreso son trabajos admitidos por el backend, no shell ni cron libre del perfil.

## 3. Operaciones funcionales tipadas

Cada operación validada contiene `{id, op, field, targetId?, value, evidenceRefs, explanation}`. `id` lo asigna el servidor y es estable dentro de la propuesta; `evidenceRefs` solo referencia entradas del manifiesto. Máximo 40 operaciones por propuesta. `explanation` tiene hasta 2000 caracteres. Se rechazan campos/operadores no enumerados, duplicación del mismo destino y combinaciones incompatibles. No hay eliminación de filas ni edición de metadatos de dominio en este incremento.

| `field` | Operaciones | Tipo de `value` y límites |
|---|---|---|
| `title` | `set` | Texto hasta 2000 caracteres |
| `initiative`, `need` | `set` | Texto hasta 20 000 caracteres |
| `inScope`, `outOfScope`, `actors`, `processSteps`, `preconditions`, `dependencies`, `businessRules`, `wireframes` | `set` / `append` | Lista de textos; cada texto hasta 5000 caracteres y lista final máximo 200 elementos. `set` sustituye la lista completa y la tarjeta lo anuncia |
| `criteria` | `append` nuevo / `set` con `targetId` existente | `{text, expectedOutcome, sourceRefs}`; textos hasta 20 000 caracteres; referencias Azure válidas en el expediente, hasta 200 de 1000 caracteres |
| `scenarios` | `append` nuevo / `set` con `targetId` existente | `{criterionRef, preconditions, steps, expectedResult, testData}`; textos hasta 20 000 caracteres, pasos hasta 200 de 5000 caracteres; `criterionRef` definido abajo |
| `questions` | `append` nuevo / `set` con `targetId` existente | `{text, blocking}`; texto hasta 20 000 caracteres y booleano explícito |

Cada operación sobre `criteria/scenarios/questions` representa **una fila**, no una sustitución de la colección completa. La colección final mantiene el máximo 200 del dominio. `targetId` está prohibido para append y para campos simples/listas. `set` de una fila requiere que exista en la versión capturada; no cambia su ID. IDs nuevos se reservan por servidor al persistir la propuesta y se reutilizan en cualquier replay.

El adaptador construye una copia de la versión vigente y aplica únicamente las operaciones seleccionadas. Luego ejecuta las validaciones y mutación `functional` existentes bajo el escritor de V4. No se amplía `normalizeFunctional` para aceptar metadatos arbitrarios del modelo.

- Criterio nuevo: servidor incorpora `reviewerId: ''`; autor y versión los genera el dominio. Criterio existente: conserva `reviewerId`, autor y versión de entrada; la mutación válida actualiza autor/versión según las reglas existentes cuando cambia contenido. El modelo nunca los fija.
- Escenario: servidor fija `status: 'planned'`. `criterionRef` es exactamente `{criterionId}` de un criterio existente o `{operationId}` de un append de criterio de la misma propuesta. Para salida cruda del modelo se admite una clave local de operación, que el servidor traduce a IDs antes de mostrar la propuesta; no es un ID de dominio confiable.
- Selección parcial: un escenario ligado a un criterio nuevo exige que la operación del criterio también esté seleccionada. De lo contrario responde `selection-required` con los IDs faltantes; no añade operaciones a escondidas ni cambia el destino del escenario. El recibo conserva el mapa operación → ID de fila generado.
- Pregunta nueva: `ownerId` es el actor autenticado, `answer` y `rationale` vacíos. Pregunta existente: conserva responsable, respuesta, fundamento y metadata de respuesta. Cambiar estos datos o responder por chat es una capacidad fuera de este contrato; continúan las acciones humanas existentes.
- `sectionDeclarations`, asignaciones, decisiones, revisiones, handoffs, estados de QA y datos de permisos no son objetivos de estas operaciones. Su ausencia no equivale a aprobación ni a sección «no aplica».

## 4. Evidencia externa y recibo de aplicación

El dominio actual valida `criteria.sourceRefs` contra `sourceSnapshots` Azure. No se insertan allí IDs de biblioteca, repositorios, ficha manual ni otros proyectos; tampoco se fabrican snapshots Azure para hacerlos válidos.

`ContextManifest.sources` conserva evidencia nueva con `{id, kind, scope, projectId?, version, contentHash, locator, coverage}`; `kind` distingue `case-field`, `azure`, `document`, `repository` y `derived-proposal`. Las operaciones apuntan a sus entradas mediante `evidenceRefs`. El servidor comprueba que cada cita pertenece a la captura autorizada y a una fuente leída. Las referencias Azure de `value.sourceRefs` además deben existir en el dominio actual.

El recibo durable de aplicación conserva `{proposalId, proposalHash, contextHash, catalogRevision, appliedOperations, fieldBindings, sourceManifest}` junto a actor/solicitud/revisión. `fieldBindings` vincula operación, campo y, si procede, ID de criterio/escenario/pregunta persistido. La ficha puede mostrar «Fuentes de esta propuesta» desde ese recibo sin alterar el contrato legado de `sourceRefs`. El manifiesto guarda identificadores/localizadores/hashes, no copias de cuerpos privados.

La mutación funcional, el recibo y su mapa de IDs se guardan en la misma escritura atómica del expediente. El registro de chat puede actualizarse después y reconciliarse leyendo ese recibo. El replay conserva la entrada original exacta; no recalcula otra selección, otra versión ni IDs nuevos.

La presentación de fuentes externas vuelve a comprobar permisos; ocultar una fuente revocada no borra el recibo de auditoría ni permite recuperar su texto desde otro endpoint. Una fuente modificada impide aplicar propuestas pendientes dependientes; evidencia ya incorporada se marca desactualizada para revisión humana, sin reescribir silenciosamente historia ni decisiones anteriores.

## 5. Verificación y datos

Los subcasos se añaden a AC-CHAT-001/002/009/012/014/015/016/020 de [chat-test-plan.md](chat-test-plan.md), conservando los 28 escenarios y datasets sintéticos existentes. Deben cubrir grants de proyecto ausentes aunque el actor sea editor; catálogo cambiado; dependencia criterio→escenario; metadatos protegidos; citas externas sin falsa importación Azure; herramienta desconocida y ausencia de tool de aplicación.

La política del marco sobre datos se cumple con esquemas, fixtures y ejemplos sintéticos. No se exportaron bases, documentos privados, credenciales ni catálogos reales al repositorio. Validación de esquemas/permisos/reintentos queda en CP3/CP4; este documento no la declara ejecutada.
