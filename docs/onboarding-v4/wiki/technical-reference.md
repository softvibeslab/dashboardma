# Referencia técnica — Diagnóstico y preguntas de V4

Contrato normativo: [CP2](../../../work/features/2026-11-27-onboarding-v4-context-questions/cp2-spec.md). Decisión de confianza y compatibilidad: [ADR-004](../../../work/features/2026-11-27-onboarding-v4-context-questions/adr-004-question-confidence.md). Esta página documenta la implementación para mantenimiento; el cierre de publicación pertenece a CP5.

## Componentes

| Archivo | Responsabilidad |
| --- | --- |
| `src/onboarding-v4/team-directory.js` | Directorio organizativo privado, validación y lectura vigente |
| `src/onboarding-v4/question-state.js` | Estados, hashes de decisiones, dependencias de contenido e invalidación |
| `src/onboarding-v4/question-workflow.js` | Transiciones puras de asignación, toma, borrador, confirmación y adopción; DTO por persona |
| `src/onboarding-v4/model.js` | Versiones/aceptación funcional y bloqueo del bypass legado en preguntas gestionadas |
| `src/onboarding-v4/diagnosis-contract.js` | Esquema, límites, estados e identificadores de candidatos |
| `src/onboarding-v4/diagnosis-service.js` | Captura compartible, ejecución Hermes, validación y vigencia de diagnósticos |
| `src/onboarding-v4/question-service.js` | Elegibilidad previa, serialización, recibos, trabajos y proyección HTTP |
| `src/onboarding-v4/knowledge-catalog.js` | Ámbito autorizado y selección de fuentes antes de leer contenido |
| `public/onboarding-v4/question-workspace.js` | Diagnóstico y preguntas por área con permisos del servidor |

El perfil nativo `onboarding-v4` atiende diagnóstico, chat y asistencia documental. SOUL, conocimiento y skills están versionados en `integrations/hermes/onboarding-v4/`. Las rutas privadas de operación y los límites del mediador se describen en [Operación de Hermes](../hermes-chat-operations.md).

## Directorio y permisos

`V4_TEAM_DIRECTORY_FILE` señala un JSON privado con esta estructura sintética:

```json
{
  "schema": "onboarding.v4.team-directory.v1",
  "revision": 1,
  "areas": [
    {"id": "product", "name": "Producto / BA"},
    {"id": "qa", "name": "QA"}
  ],
  "memberships": [
    {"actorId": "synthetic-qa", "primaryAreaId": "qa", "areaIds": ["qa"]}
  ]
}
```

Los IDs de actor corresponden a identidades ya configuradas. La membresía no crea una cuenta ni concede acceso. El área principal debe formar parte de `areaIds`; todas las áreas referenciadas deben existir. El directorio por defecto incluye Producto/BA, Backend, Frontend, Móvil, QA, Datos, DevOps y Seguridad, con membresías vacías.

El loader exige ruta absoluta, archivo regular sin symlink, máximo 1 MiB y esquema/IDs válidos. Recarga el archivo y rechaza revisiones menores a la última observada por su instancia, o contenido distinto con la misma revisión. Con la proyección People configurada, el publicador incrementa `revision` cuando cambia su huella semántica; no se edita el derivado a mano. No hay contador monotónico persistente separado al reiniciar el consumidor. Un archivo inválido produce `team-directory-invalid` y no se sustituye silenciosamente por membresías supuestas.

La sesión corporativa de V4 se vincula a la identidad configurada mediante coincidencia exacta de `tid` y `oid`; el nombre, el correo o un ID de Azure DevOps no sustituyen esa vinculación. El archivo de identidades y roles se lee al arrancar el servicio, por lo que sus cambios requieren reinicio o recreación de V4. El directorio de áreas se relee durante el uso. La integración People monta su directorio padre completo como solo lectura para que el reemplazo atómico del archivo sea visible sin reiniciar V4 por cada edición. La membresía de área permanece separada de roles y permisos por expediente.

### Administración canónica en Personas y proyección hacia V4

La vista [Equipo](https://iamobilityappsinc.com/dashboard/equipo/) y la [vista completa Personas](https://iamobilityappsinc.com/dashboard/people/) usan el mismo escritor organizativo. La conexión con V4 está **publicada y verificada desde el 2026-11-27**, con evidencia en [CP5 del incremento](../../../work/features/2026-11-27-people-simple-v4/cp5-closure.md). La [guía de usuario](user-guide.md#administrar-áreas-y-miembros) y el [manual operativo de Equipo](../../people/equipo.md) describen el uso y la configuración.

| Función en Personas | Contrato |
| --- | --- |
| Consultar directorio y configuración | `GET /dashboard/people/api/state` o alias `/dashboard/equipo/api/state`; sesión exacta `tid+oid`, estado y proyección |
| Crear o editar área | `POST /dashboard/people/api/action`, `type: area.save`, datos `name` y `active` |
| Editar solo áreas | Misma ruta o alias Equipo, `type: person.areas`, datos `areas` y `primaryAreaId`; conserva los otros campos |
| Eliminar área desde la vista completa | `type: area.delete`; rechaza áreas asignadas o ya publicadas a V4; se deben archivar |
| Configurar una persona | `type: person.save`; conserva el contrato completo y añade principal compatible; no inventa identidad |
| Reintentar publicación | `POST /api/v4/publish` bajo ambos prefijos, `{revision,confirm:true}`; no vuelve a guardar ni duplica historia |
| Autorizar y registrar cambios | Rol `coordinator`, `confirm: true`, revisión vigente e historial con autor y fecha |

Su estado contiene `revision`, `areas`, `people` e `history`. Las áreas tienen ID estable, nombre y estado activo. La ficha admite varias áreas y `primaryAreaId`: una seleccionada la define automáticamente; ninguna la deja en `null`; varias requieren elección válida. Guardar desde la vista completa conserva el principal mientras siga seleccionado. La fuente Azure es una copia de solo lectura. Deshabilitar la ficha organizacional no equivale a revocar acceso ni elimina sus membresías de la proyección.

Los frentes y participaciones de Personas mantienen el catálogo `/dashboard/onboarding-v2/api/people-catalog` y su consumo por V3. La conexión de áreas hacia V4 es independiente: no cambia esos catálogos, ni copia frentes, notas, responsabilidades o roles al directorio derivado.

`PeopleV4Directory` valida un archivo privado `people.v4-bindings.v1` con vínculos `personId → actorId,tid,oid` exactos contra las identidades autorizadas V4. Un vínculo inválido o duplicado impide publicar y conserva la última versión buena. Personas sin vínculo permanecen en People, con aviso de vinculación pendiente. No se infieren permisos de correos o membresías.

El único escritor People serializa guardado y publicación mediante cola de proceso; usa reemplazos atómicos y no depende de locks persistentes que sobrevivan a un crash. Guarda primero la decisión canónica. Si falla la publicación, la devuelve como pendiente; arranque, lectura o reintento la recuperan sin otra entrada de historial. El derivado incluye áreas archivadas y conserva referencias, pero el consumidor excluye esas áreas de nuevas clasificaciones/asignaciones. `active` es opcional en el esquema V4 y su omisión equivale a `true`.

`GET /dashboard/onboarding-v4/api/team-directory-status` usa SSO vigente y devuelve solo `{revision,contentHash}`. `teamDirectoryHash` normaliza y ordena áreas/membresías y excluye la revisión. La interfaz compara ambos valores con la proyección People antes de mostrar aplicación; `published` por sí solo solo confirma el archivo. Cambiar notas no invalida el diagnóstico por una revisión organizativa innecesaria.

Configuración, montaje del directorio completo, GID privado, migración y reversión: [operación de Equipo](../../people/equipo.md#operación-y-despliegue). El contrato normativo de este incremento es [CP2 de Equipo](../../../work/features/2026-11-27-people-simple-v4/cp2-spec.md).

### Permisos del flujo de preguntas de V4

| Operación | Condición adicional al acceso previo vigente |
| --- | --- |
| Analizar/consultar preguntas | Elegibilidad según catálogo y servicio disponible |
| Adoptar candidatos del diagnóstico | Rol `editor`, diagnóstico vigente y selección exacta |
| Asignar área/persona | Rol `coordinator`; destinatario también elegible antes de la asignación |
| Tomar pregunta | Sin dueño y pertenencia explícita a su área |
| Guardar borrador/confirmar | Identidad exacta de `ownerId` |
| Aceptar funcional | Reglas existentes de aprobador independiente y criterios; confirmar no las sustituye |

El servidor calcula `eligibleActorIds` antes de cambiar `ownerId`: es relevante para expedientes sin clasificar, cuyo acceso puede derivar de asignaciones existentes. El cliente no aporta grants, roles ni un destinatario fuera de esa lista. Con membresía conocida, una persona asignada a un área debe pertenecer a ella; una asignación individual sin membresía no modifica el directorio.

## Modelo persistido y proyección

`functional.questions` mantiene compatibilidad: `{id,text,ownerId,blocking,answer,rationale,answeredBy?,answeredAt?}`. Los nuevos datos viven en `questionDetails[questionId]`:

| Campo | Uso |
| --- | --- |
| `schema` | `onboarding.v4.question-detail.v1` |
| `areaId`, `reason` | Clasificación y motivo de la pregunta |
| `suggestion` | `{text,basis,sourceRefs,rationale?}`; nunca decisión humana |
| `sourceRefs`, `dependencies` | Referencias locales y hashes del contenido pertinente |
| `questionVersion`, `decisionVersion` | Vinculación estable de pregunta y decisiones |
| `draft` | `{answer,rationale,authorId,updatedAt}` privado del responsable |
| `confirmation` | Persona, fecha, versiones, hash de pregunta/respuesta, dependencias; motivo/fecha de invalidación si aplica |
| `history` | Cambios de asignación y confirmaciones anteriores, sin eliminar evidencia para evitar límites |
| `createdBy`, `createdAt`, `analysisId` | Procedencia de la incorporación al seguimiento |

Los IDs generados son estables por caso y texto normalizado; los IDs anteriores se conservan. La deduplicación normaliza mayúsculas, espacios y puntuación común, sin fusionar por similitud semántica. Al adoptar un duplicado legado se agrega seguimiento y se conserva la respuesta/responsable; el duplicado gestionado no se sobreescribe.

`contextAnalyses` conserva hasta 20 resultados y `contextJobs` hasta 100 trabajos. `questionAdoptions` registra selección/candidatos, IDs adoptados o repetidos, actor y recibo; máximo 100 adopciones. El flujo permite hasta 200 preguntas y hasta 100 eventos de historial por pregunta; al llegar al límite devuelve conflicto y no borra evidencia silenciosamente.

El DTO público `questionWorkspace.questions` añade `managed`, estado, metadatos de sugerencia, respuesta y permisos `canAssign/canClaim/canDraft/canConfirm`. `draft` solo aparece para su responsable. El servidor retira metadata interna y contexto crudo de la ficha pública antes de incluir esta proyección. `team` contiene áreas, área actual, áreas del actor y personas elegibles. No incluye credenciales ni inferencias de pertenencia.

## Confirmación, hashes y compatibilidad

`questionIsConfirmed(state,question)` exige respuesta/fundamento no vacíos, identidad responsable coincidente, versiones/hashes actuales y dependencias vigentes. `questionStatus` proyecta pending-assignment, pending-answer, draft, confirmed, reconfirmation o legacy-answer.

Los bindings de confirmación, área y decisión se incorporan a `functionalHash`. Borradores y sugerencias se excluyen. Editar un borrador gestionado incrementa revisión/audit, pero no versión/hash funcional. La primera acción sobre legado activa un gate diferente: incrementa versión/hash y deja la ficha en borrador incluso si esa primera acción es guardar un borrador.

Las fuentes se siguen por contenido relevante, no por revisión global. Se soportan campos locales `case.<caseId>.<field>` y referencias de fuentes vinculadas. Se excluye el agregado `functional.questions` para que confirmar no invalide su propia evidencia. Las referencias Azure mantienen identidad lógica a través de revisiones; cambios ajenos a la parte citada no invalidan esa confirmación. Cambiar o retirar el contenido citado sí la invalida. La invalidación queda registrada, por lo que A→B→A no revive una confirmación.

La aceptación funcional completa mantiene su propio control: una nueva versión funcional puede requerir aceptación aunque una pregunta individual continúe confirmada. `/functional` y el endpoint legado de respuesta no pueden alterar dueño/respuesta de preguntas gestionadas: devuelven `question-workflow-required`. El flujo nuevo usa el helper de dominio, nunca escritura directa desde Hermes.

## Diagnóstico y evidencia compartida

El intent del perfil es `diagnose`. El servidor envía un prompt acotado con áreas y preguntas existentes; valida estado, hallazgos, candidatos y sugerencias. El modelo no decide IDs finales, personas, permisos o confirmaciones. Los IDs `DQ-…` los añade el servidor.

Estados de diagnóstico: `sufficient`, `enrichable`, `needs-answers`, `partial`. Fuentes incompletas fuerzan `partial`; bloqueantes sin confirmación impiden declarar `sufficient`. `supported` necesita referencias leídas; `hypothesis` identifica una opción y `unknown` deja la respuesta vacía. La validación rechaza referencias ajenas al contexto autorizado o no leídas por herramientas.

El registro vincula caso, actor, revisión de directorio, `inputHash`, `outputHash`, manifiesto de contexto, perfil y fecha. `readSourceIds` y `readPartialSourceIds` conservan las lecturas realmente ejecutadas; sin una lectura real el diagnóstico se rechaza. `sourceCounts.read` cuenta fuentes consultadas, `partial` es su subconjunto leído parcialmente, `unread` cuenta fuentes disponibles sin consultar y `unprocessed` las no extraídas; `total` describe el manifiesto. Tener cobertura disponible no equivale a haber leído la fuente.

Antes de publicar/adoptar se vuelve a capturar el ámbito del actor actual. Otro editor autorizado puede adoptar sin suplantar al autor del diagnóstico. Cambios del directorio, contenido, permisos o clasificación pueden dejarlo obsoleto.

El diagnóstico usa `caseOnly:true`: ficha y fuentes vinculadas al expediente, con selección antes de lectura. El chat centrado en una pregunta aplica la misma frontera y no hereda el historial general privado. Ningún borrador de respuesta se presenta al proveedor como una decisión; las respuestas legadas también se distinguen de confirmaciones.

El chat general conserva RK-001: primero el proyecto del requerimiento; después otros proyectos del mismo cliente permitidos al actor y la biblioteca común con aprobación explícita de reutilización. No consulta por defecto todos los proyectos internos. `caseOnly` es deliberadamente más limitado para que un análisis compartido no publique una derivación privada de otro proyecto.

## HTTP y concurrencia

Base: `/dashboard/onboarding-v4/api`. Se aplican autenticación, validación de Origin y los controles V4 existentes. Todas las mutaciones incluyen `expectedRevision` y `clientRequestId` UUID; campos adicionales se rechazan. El mismo ID con igual carga recupera el recibo; otra carga con ese ID produce conflicto.

| Método y ruta tras la base | Cuerpo adicional | Resultado |
| --- | --- | --- |
| `POST /cases/:id/diagnosis` | Ninguno | 202 con trabajo y vista |
| `POST /cases/:id/diagnoses/:diagnosisId/adopt` | `selection:[candidateId]` | Vista completa |
| `POST /cases/:id/questions/:qid/assign` | `areaId`, `ownerId` | Vista completa |
| `POST /cases/:id/questions/:qid/claim` | Ninguno | Vista completa |
| `POST /cases/:id/questions/:qid/draft` | `answer`, `rationale` | Vista completa |
| `POST /cases/:id/questions/:qid/confirm` | `answer`, `rationale` | Vista completa |

La conversación existente acepta `questionId` opcional únicamente para `intent=ask`; no admite una propuesta funcional mezclada en ese modo. Los mensajes/run conservan la pregunta de origen y solo una respuesta del asistente compartible habilita copia al borrador del responsable. Navegar a otra ficha no cambia el destino de una respuesta tardía.

Los trabajos pasan por queued → in-progress → completed, failed u obsolete; tras reinicio, los inciertos quedan interrupted. No se repiten automáticamente. La confirmación y el guardado humano no se revierten si falla el reanálisis posterior.

Antes de enriquecer se obtiene diagnóstico vigente si no existe. Después de confirmar, incorporar enriquecimiento o aplicar una propuesta de chat, se agenda un reanálisis combinado por contenido/actor. La finalización de un diagnóstico no dispara otro diagnóstico ni una generación funcional en bucle. Un contexto modificado durante la ejecución produce resultado obsoleto y permite un nuevo intento explícito.

## Operación y validación

Se conservan los límites del perfil: contexto real de hasta 40 KB, salida de 2000 tokens/32 KB, hasta tres inferencias y cuatro herramientas, y 60 segundos por ejecución nativa. El diagnóstico limita su DTO a cuatro preguntas y seis hallazgos; el prompt solicita tres de cada uno para favorecer respuestas dentro del presupuesto. Estos límites pueden producir un análisis parcial o un error visible, nunca lectura ficticia de fuentes.

Pruebas locales del dominio:

```sh
node --test test/v4-question-domain.test.js test/v4-model.test.js test/v4-chat-contract.test.js test/v4-knowledge-catalog.test.js
```

La [evidencia del dominio](../../../work/features/2026-11-27-onboarding-v4-context-questions/evidence/domain-validation.md) registra RED→GREEN y sus límites. Para la entrega completa, ejecutar `npm run check:v4`, `npm run test:v4`, los gates de gobierno y las verificaciones del perfil y smoke previstas en CP4. Las pruebas sintéticas no sustituyen la sesión corporativa ni una inferencia real acotada.

Antes del despliegue, drenar trabajos de chat/documentales/diagnóstico, respaldar datos/configuración privados y actualizar perfil y servicio de forma compatible. Mantener volumen de V4 y los datos de V3. Registrar commit, versión del perfil, smoke y reversión en CP5. No publicar valores del archivo de identidades, catálogo, directorio o claves.

| Error/condición | Interpretación operativa |
| --- | --- |
| `stale-revision` | Otra escritura ocurrió; conservar borrador y reconciliar versión |
| `diagnosis-stale` | Contenido/directorio/ámbito cambió; solicitar nuevo diagnóstico |
| `question-assigned` | La toma competidora ya asignó una persona |
| `question-workflow-required` | Se intentó cambiar una respuesta/asignación gestionada por una ruta legada |
| `team-directory-invalid` | Esquema, archivo o revisión de directorio inválidos; corregir configuración y aumentar revisión cuando cambie |
| `forbidden` | Verificar identidad, acceso previo, rol, área y responsable; no conceder grants mediante asignación |

## Enriquecimiento inicial al importar (2026-12-03)

Componentes nuevos sobre este mismo dominio: `vault-ingest.js` (bóveda de adjuntos Azure
sobre `ContextFileService`, procedencia `origin`), `enrich-config.js` + `auto-enrich.js`
(flag maestro, presets de etapas, topes e idempotencia por snapshot — UUID sintético
determinista como `clientRequestId`), `usage-ledger.js` (ledger JSONL de tokens por
origen envolviendo el perfil Hermes), `case-brief.js` (resumen ≤ 4 KB del caso como
fuente `case.<id>.brief` del catálogo; metadato derivado que **no** consume revisión) y
`artifact-html.js` (proyección HTML autocontenida del expediente). Allowlist de
administración por env `V4_ADMIN_ALLOWLIST`. Manual y runbook:
[enriquecimiento-inicial.md](../enriquecimiento-inicial.md); contrato y evidencia en
`work/features/2026-12-03-v4-azure-import-enriquecimiento-inicial/`.
| `question-history-full` / límites de adopción | No eliminar decisiones para forzar avance; revisar una política explícita de conservación con el equipo |
| `timeout`, `context-limit`, `analysis-failed` | Revisar disponibilidad/presupuesto y fuentes; las respuestas humanas guardadas se conservan |

La entrega inicial de diagnóstico y preguntas descrita por este CP2 no incluía extracción binaria/OCR ni grafos. La entrega posterior de [contexto y propuestas](../context-files-and-proposal-review.md) incorpora archivos propios, capturas explícitas de URLs, extracción/OCR y un grafo local de evidencia. Esto no descarga automáticamente los binarios de Azure para extraerlos ni convierte cualquier entrada del catálogo en una fuente leída: registrar una fuente no implementa su lector. Se conservan la procedencia, el acceso por proyecto/cliente y la autorización para reutilizar conocimiento; no hay indexación global ni notificaciones automáticas de asignación.
