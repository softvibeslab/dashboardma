# Contrato: preguntas, evidencia documental y colaboración

**Estado:** propuesta técnica para incorporar a CP2; no es evidencia de implementación ni sustituye el gate del expediente.
**Base inspeccionada:** `aaa9605`, rama `feat/v4-meeting-contributions-20261203`.
**Alcance:** frontend HTML/CSS/JavaScript, backend Node ESM; evolución de preguntas, chat, guía y directorio existentes.
**Diseño:** [vista desktop/móvil](../design/questions.html), [flujo](../design/questions-flow.svg).

## 1. Evidencia y frontera

Las reuniones del 1 y 3 de diciembre piden aclarar preguntas, responder desde documentos, conservar decisiones, atender pendientes con fecha y limitar la participación externa a lo asignado. La reunión del 1 dic sitúa el problema de versionado a 07:06, enlaces acotados a 18:37, contactos de negocio a 22:33 y contradicciones a 29:06. La trazabilidad global de la reunión del 3 dic pertenece al expediente padre.

Ya existen `functional.questions`, `questionDetails`, asignación, borrador, confirmación, historial, sugerencias con fuentes, chat contextual y propuestas seleccionables con recibo. Este contrato los amplía; no crea otro expediente ni otro directorio.

La historia original `work/stories/2026-12-01-personas-foraneas-acceso-invitado.md`, leída en el checkout principal, está **EN REVISION**; Q-01..Q-05 y aprobación siguen pendientes. Sus recomendaciones no se presentan como acuerdos. CP2 debe adoptar explícitamente las decisiones de la sección 8 antes de habilitar acceso externo. La autorización de ejecución y el resultado del gate los registra el expediente padre.

Canales aprobados posteriormente por el usuario: **correo + Teams + bandeja V4** (addendum 9). El proveedor/cuenta de envío y su configuración de producción siguen pendientes. No se incorporan WhatsApp, Notion, tareas Azure automáticas, acceso del invitado a toda un área, chat externo ni documentos completos para invitados. La invitación continúa siendo un enlace copiable; los avisos de pendientes se rigen por el addendum.

## 2. Base real y rutas de repositorio

| Pieza existente | Uso y cambio delimitado |
|---|---|
| `src/onboarding-v4/question-state.js` | Mantener `questionIsConfirmed`, dependencias por fuente y protección A→B→A. Añadir clasificación de vencimiento como proyección, sin cambiar confirmaciones por el paso del tiempo. |
| `src/onboarding-v4/question-workflow.js` | Mantener las transiciones `assign`, `claim`, `draft`, `confirm`, `adopt`; incorporar metadatos de fecha, propuesta documental y colaboración explícita. |
| `src/onboarding-v4/question-service.js` | Serialización de escritura, revisión optimista, recibos idempotentes y diagnóstico posterior a confirmación; reutilizarlos. |
| `src/onboarding-v4/chat-contract.js`, `chat-service.js` | Ampliar la propuesta enfocada en una pregunta. Ya existe `set` de preguntas que conserva respuesta, fundamento y responsable; hoy `questionId` solo permite `ask`. |
| `src/onboarding-v4/model.js` | `touchQuestionWorkflow`, `syncQuestionChanges` y renovación de aceptación funcional. No reemplazar el modelo de aceptación. |
| `src/onboarding-v4/server.js` | Extender rutas actuales; las rutas externas tendrán guard separado antes del acceso corporativo y nunca devolverán `view()` interno. |
| `src/onboarding-v4/guide.js`, `public/onboarding-v4/guide.js` | Añadir fechas a pendientes existentes de “Mi trabajo / Tu siguiente paso”. |
| `public/onboarding-v4/question-workspace.js`, `.css`, `chat.js`, `app.js` | Acciones dentro de tarjetas existentes: reformular, revisar documento, fecha e invitación. |
| `src/people/store.js`, `server.js`, `v4-directory.js`, `public/equipo/app.js` | Incorporar personas externas mediante el escritor y UI actuales; no introducir un catálogo paralelo. |
| `src/onboarding-v4/team-directory.js` | Lectura v1 compatible y v2 explícita para externos; mantener bindings Azure existentes. |

## 3. Invariantes

1. Una reformulación conserva `question.id`, `ownerId`, `answer`, `rationale`, `answeredBy`, `answeredAt`, borrador, fuentes y todo el historial. No se reemplaza la pregunta por una nueva con ID derivado del texto.
2. Toda propuesta requiere revisión y acción humana explícita. Un resultado de IA nunca confirma una respuesta, elimina preguntas ni cambia responsable/fecha/invitados.
3. Se mantiene la regla vigente: cambiar texto o bloqueo invalida la confirmación anterior y exige reconfirmación; por tanto un cambio de significado siempre la exige. No se incorpora un clasificador semántico para eximir cambios “solo de redacción”. El historial conserva la decisión original. A→B→A no revive confirmaciones.
4. Fecha límite y colaboradores son metadatos de coordinación. Modificarlos incrementa `case.revision` y auditoría, pero no `functionalVersion`, `questionVersion` ni el hash de la respuesta. Cambiar la persona interna responsable sigue la regla actual de invalidación.
5. Un documento aporta propuestas por pregunta. Leer, copiar a borrador y confirmar son tres hechos distintos. Una fuente sin extracción válida no produce “respuesta documentada”.
6. La confirmación final sigue siendo del responsable **interno** de la pregunta. Una contribución externa conserva identidad y fecha, y se revisa antes de incorporarse.
7. El acceso externo exige coincidencia explícita persona–pregunta vigente en servidor. Compartir área no concede lectura ni escritura; la UI filtrada por sí sola no autoriza.
8. Cada mutación usa revisión esperada, UUID e idempotencia bajo el mismo escritor; cambios concurrentes responden 409 y no borran el borrador del navegador.

## 4. Modelos

Se conservan `functional.questions[]` y `questionDetails[id].schema = onboarding.v4.question-detail.v1`; los siguientes campos opcionales permiten leer expedientes previos sin migración destructiva:

```text
questionDetails[id].coordination = {
  dueAt: ISO8601-UTC | null,
  timeZone: IANA | null,
  invitedPersonIds: ["external:<uuid>"],
  updatedBy: internalActorId,
  updatedAt: ISO8601-UTC
}

questionDetails[id].responseProposals = [{
  id: UUID,
  kind: "document" | "guest",
  status: "pending-review" | "copied-to-draft" | "dismissed",
  answer: string, rationale: string,
  questionVersion: integer, questionHash: SHA256,
  citations: [{sourceId, locator, version, contentHash}],
  contributorId?: "external:<uuid>",
  analysisId?: UUID,
  createdBy: internalActorId | externalActorId,
  createdAt: ISO8601-UTC,
  reviewedBy?: internalActorId, reviewedAt?: ISO8601-UTC
}]
```

`current` de una propuesta se calcula comparando pregunta, asignación interna y dependencias vigentes; no se almacena como promesa perpetua. Las citas documentales deben provenir de lecturas ejecutadas y verificadas del expediente. No se acepta una cita inventada por el modelo ni un `sourceId` de otro caso. La contribución externa no inventa citas: puede tener texto explicativo, pero `citations` vacío hasta revisión interna.

Límites compatibles: texto de pregunta hasta 4.000 caracteres en este flujo; respuesta y fundamento hasta 20.000 cada uno; 30 referencias por propuesta; 40 preguntas por análisis documental; 100 propuestas por pregunta. Si se alcanza el límite, responder 409 y conservar todo: no truncar historia para aceptar un nuevo evento. Se mantiene el máximo existente de 100 eventos de historial.

La lista de pendientes se deriva: `confirmed`, `reconfirmation`, `pending-answer`, etc. conservan su significado. Campo adicional `dueStatus = overdue | due-soon | scheduled | undated | completed`; `completed` solo si `questionIsConfirmed()` es verdadero. `overdue` cuando `dueAt <= now`; `due-soon` cuando faltan hasta 24 horas (umbral técnico propuesto, visible en UI). Fechas se guardan UTC y se muestran con zona explícita; el fixture usa `America/Cancun`.

**Directorio v2 propuesto:** mismo objeto `areas`, `memberships`, `revision`; `schema: onboarding.v4.team-directory.v2` agrega `externalPeople: [{id, displayName, organization, enabled, areaIds}]`. Los correos viven en People y no se proyectan a la vista del invitado. Los usuarios Azure mantienen `tid/oid` y sus bindings v1. Los externos no se insertan en el arreglo interno de `users` ni reciben roles globales. Se valida v1 o v2 explícitamente y se actualiza el hash del productor/consumidor en conjunto.

**Invitación:** almacén privado V4 con `{id, personId, tokenHash, createdBy, createdAt, expiresAt, revokedAt}`; un enlace vigente por persona. Token aleatorio de 256 bits, visible una sola vez, hash persistido; sesión restringida a la ruta de invitado y revocación comprobada en cada request. Los IDs de preguntas autorizadas se consultan en vivo, no se congelan en el token. Estado de persona y proyección del directorio se comprueban también en cada request.

## 5. Contratos HTTP y aplicación

Base interna V4: `/dashboard/onboarding-v4/api`. `C` significa `{expectedRevision: integer, clientRequestId: UUID}`. Rechazar campos desconocidos. Errores comunes: 400 entrada inválida; 401 sin sesión; 403 sin permiso; 404 destino ausente; 409 revisión/propuesta obsoleta o UUID reutilizado con contenido diferente; 413 límites; 503 fuente/runtime no disponible.

| Ruta | Contrato concreto |
|---|---|
| **Existente, extendida:** `POST /cases/:id/chat/sessions/:sessionId/messages` | `{...C, intent:"propose", section:"questions", questionId, text}` solicita reformulación dirigida. Sin `draft`. Requiere editor y acceso al caso. `ask` conserva comportamiento actual. Captura `activeQuestion` y su hash como hoy. Devuelve 202/recibo existente. |
| **Existentes:** `GET .../runs/:runId`, `GET .../proposals/:proposalId` | Run y propuesta con captura original, texto antes/después, explicación, citas y aviso de reconfirmación. En propuesta enfocada, únicamente una operación `set`, `field:"questions"`, `targetId` igual a la pregunta capturada. Se rechaza cualquier append, asignación, respuesta u otra sección. |
| **Existente:** `POST .../proposals/:proposalId/apply` | `{...C, proposalHash, selection:[operationId], userInstruction}`. Reutiliza recibo y `applyAction(functional)`. Cambio de texto registra además `question-reworded` en historial con antes/después, actor y proposalId. No confirmar en esta transacción. |
| **Nueva:** `POST /cases/:id/questions/document-responses` | `{...C, questionIds:[id], sourceIds:[id]}`. Editor con acceso. Fuentes seleccionadas deben estar extraídas y vinculadas al caso. Se reutilizan cola/estado de jobs de preguntas con `kind:"document-responses"`; 202 `{job}`. No modifica respuestas. |
| **Existente extendida:** `GET /cases/:id/context/jobs/:jobId` | Proyecta estado y resultado del job documental, con filas `{questionId, status:"matched"|"needs-review"|"no-evidence", proposalId?, explanation}`. Los resultados se anexan a `responseProposals`; el guard de vigencia se ejecuta al terminar. Resultado tardío queda `obsolete`, sin anexar propuestas aplicables. |
| **Nueva:** `POST /cases/:id/questions/:qid/response-proposals/:pid/review` | `{...C, decision:"use-draft"|"dismiss", replaceDraftHash?:SHA256, reason?:string}`. `use-draft` requiere responsable interno actual; verifica vigencia y fuentes y llama a la misma transición `draft`. Copia propuesta sin confirmar. Si hay borrador diferente, exige confirmación visible de reemplazo y `replaceDraftHash` igual al hash del borrador vigente; ausencia o hash distinto devuelve 409 sin mutación. Si no hay borrador diferente, omitir ese campo. `dismiss` permite responsable o editor y registra motivo opcional `reason` (máximo 2.000). |
| **Existentes:** `POST /cases/:id/questions/:qid/draft` y `/confirm` | `{...C, answer, rationale}`. No se amplían permisos por ser externo. Confirmar actualiza dependencias, historial y diagnóstico por el camino actual. |
| **Nueva:** `POST /cases/:id/questions/:qid/coordination` | `{...C, dueAt: ISO-UTC|null, timeZone:IANA|null, invitedPersonIds:[id]}`. Coordinator con acceso. Personas externas activas y existentes, máximo 20; actualización atómica de metadatos, recibo y evento `question.coordination`. No IA. |
| **Existente extendida:** `GET /guide/state` | Los pendientes de preguntas agregan `questionId`, `dueAt`, `dueStatus`, `ownerId`, `reviewPending`. Revalidar acceso por `catalog.resolve` antes de devolver cada caso. Orden: vencidos; próximos; sin fecha; resto. Conservar otras acciones de la guía. GET no encola ni envía: el outbox del addendum 9 ejecuta los avisos. |
| **Existente extendida People:** `POST /dashboard/equipo/api/action` | Acciones `external.save` y `external.disable`; patrón actual `{type, revision, confirm:true, id?, data}`. `save.data = {name,email,organization,areas,primaryAreaId,enabled}`. UUID servidor con prefijo `external:`; correo normalizado y único frente a externos y copia Azure. `disable` revoca acceso efectivo por estado deshabilitado. No escritura Azure. |
| **Nueva interna:** `POST /guest-invitations` | `{clientRequestId, personId, expiresAt, confirm:true}`. Coordinator; fecha futura y máximo 7 días en este contrato propuesto. Devuelve 201 `{id, url, expiresAt}` una sola vez. Recibo repetido devuelve metadatos `replay:true` sin repetir token; la UI permite renovar si perdió el enlace. |
| **Nueva interna:** `POST /guest-invitations/:id/revoke` | `{clientRequestId, confirm:true}`. Coordinator. Revocación idempotente; no token en respuesta. |

Superficie pública propuesta: `/dashboard/onboarding-v4/guest/`. El link usa `#token=...`: el documento limpia el fragmento antes de canjearlo; token nunca viaja en URL de request ni referrer. `POST /guest/api/session {token}` crea sesión HttpOnly/Secure/SameSite y Path restringido, devuelve identidad externa mínima. `GET /guest/api/questions` devuelve solo preguntas con asignación explícita vigente a esa persona, con `{caseId, caseTitle, questionId, text, dueAt, contextSummary, ownDraft, ownSubmissions}`; **no** reutiliza la respuesta interna de caso ni incluye diagnóstico/chat/directorio/fuentes completas.

`POST /guest/api/questions/:caseId/:qid/responses` recibe `{clientRequestId, expectedQuestionVersion, answer, rationale, intent:"save-draft"|"submit"}`. Verifica sesión, invitación, persona y asignación en cada petición, conserva draft privado o crea propuesta `kind:"guest"` pendiente de revisión. Nunca escribe `functional.questions[].answer`. Un cambio concurrente de pregunta devuelve 409 conservando el texto en pantalla; cambio de asignación deniega el siguiente request. El acceso inválido/expirado/revocado devuelve el mismo 401 y mensaje sin datos; recurso fuera de asignación responde 404 genérico. No se permite usar cookie de invitado en APIs internas.

## 6. UI y estados

- **Tarjeta existente:** área, responsable interno, bloqueo, fecha, estado de respuesta; botón “Aclarar con Hermes”. La propuesta muestra “Actual / Propuesta”, explicación y “Aplicar y solicitar nueva confirmación”. Descartar no modifica nada.
- **Documento:** desde preguntas, seleccionar un documento ya presente y las preguntas; progreso real del job. Cada coincidencia muestra extracto y fuente, cobertura y “Llevar a mi borrador”. Ausencia de evidencia queda como tal; no se rellena con hipótesis documentada.
- **Bandeja actual:** filtros “Vencidas”, “Próximas 24 h”, “Sin fecha”, “Por revisar”; fecha visible también en tarjeta. El coordinador ajusta fecha en detalle. Mostrar el estado real de cada canal: pendiente de configurar, en cola, aceptado por proveedor, entrega confirmada o resultado desconocido. “Enviado” no se infiere de encolar.
- **Colaboración:** selector de externos del directorio en la pregunta; el responsable interno permanece visible. “Crear enlace” muestra fecha de vencimiento y copiar. No envía mensajes. Si People aún no publicó la persona, mostrar pendiente y deshabilitar invitación.
- **Invitado:** cabecera mínima y solo sus preguntas; respuesta, fundamento, guardar borrador y enviar a revisión; estados vacío, revisión de pregunta requerida, acceso finalizado, error de red. Sin navegación corporativa. Mobile apila las comparaciones y conserva acciones visibles sin scroll horizontal.
- **Errores:** 409 preserva edición local y ofrece recargar; fuente parcial se etiqueta; job fallido conserva respuestas; cambio de permisos no deja un resultado aplicable; ninguna salida del modelo se interpreta como HTML.

## 7. TDD exacto y evidencia que debe registrarse

Cada fila es un par `Txx-test` / `Txx-impl`; ejecutar primero RED por comportamiento ausente (no por sintaxis/import roto), registrar salida, luego GREEN con el mismo test. Los nombres de prueba siguientes son el contrato del comportamiento, no pruebas ya ejecutadas.

| Par | Archivo / comando dirigido | Caso y rojo esperado |
|---|---|---|
| Q01 | `node --test test/v4-question-chat.test.js test/v4-chat-contract.test.js` | `targeted reword proposal changes only its question and never writes an answer`: hoy `questionId + propose` es rechazado; después admite solo `set` del destino y rechaza append/cambio de owner. |
| Q02 | `node --test test/v4-question-domain.test.js test/v4-chat-contract.test.js` | `reword keeps identity answer draft and history while requiring reconfirmation`: preparar respuesta confirmada; aplicar; conservar todos los datos y registrar antes/después; reconfirmación requerida; A→B→A continúa pendiente. RED por ausencia del evento o flujo dirigido, no por invalidación que ya existe. |
| Q03 | `node --test test/v4-question-document-responses.test.js` (nuevo) | `document matches require executed source reads and remain unconfirmed`: fixture de 3 preguntas, 1 coincidencia, 1 ambigua, 1 sin evidencia; no confirmar ninguna. Rechazar fuente ajena, sin lectura o hash cambiado. |
| Q04 | `node --test test/v4-question-document-responses.test.js` | `copy reviewed proposal preserves existing draft until explicitly replaced`: revisión seleccionada copia solo un borrador; no sobrescribir otro sin decisión. Finalizar job tras cambiar pregunta no crea propuesta vigente; repetir UUID no duplica. |
| Q05 | `node --test test/v4-question-coordination.test.js` (nuevo) | `coordination dates do not invalidate functional acceptance`: fecha UTC y zona válidas, clear con null, límites, permiso coordinator, revisión obsoleta. Cambiar fecha no altera functionalVersion/confirmation. |
| Q06 | `node --test test/v4-guide-unit.test.js test/v4-guide-http.test.js test/v4-question-coordination.test.js` | `question inbox derives overdue and upcoming with current case access`: reloj fijo, casos a -1 s / +24 h / +24 h +1 s / sin fecha / confirmada; solo casos autorizados y orden estable. No llamada de notificación. |
| Q07 | `node --test test/people-external.test.js test/people-v4-projection.test.js test/people-v4-integration.test.js` (primera suite nueva) | `external directory publication preserves Azure bindings`: alta y correo duplicado; v1 sigue válido; v2 proyecta externo sin tid/oid inventados; desactivar corta elegibilidad. |
| Q08 | `node --test test/v4-guest-access.test.js` (nuevo) | `guest only reads explicitly assigned current questions`: tres preguntas, una asignada y otra de la misma área; ve exactamente una. No leer caso interno, chat, fuente ni directorio. Token ajeno/expirado/revocado produce mismo estado. |
| Q09 | `node --test test/v4-guest-access.test.js` | `guest submission is attributed pending review and never confirms`: guardar privado y enviar; respuesta funcional intacta; reviewer interno copia/confirma; cambio de pregunta da 409; revocación/reasignación/desactivación corta sesión en siguiente request. |
| Q10 | `node --test test/v4-meeting-questions-browser.test.js` (nuevo) | Desktop 1440×900 y móvil 390×844: diff, revisar evidencia, filtros y vista invitada. Teclado/foco, textos escapados, ausencia de scroll horizontal y preservación de borrador tras 409. |

Regresiones mínimas: `node --test test/v4-question*.test.js test/v4-chat*.test.js test/v4-guide*.test.js`; después `npm run check:v4`, `npm run test:v4`, y si se toca People `npm run check:people` + `npm run test:people`. El verificador de gobernanza y TRUST 5 del expediente padre son obligatorios para cerrar; este documento no declara ninguno en verde.

**Datasets simulados:** caso “Pedidos del Distribuidor Demo”; preguntas `Q-pricing`, `Q-offline`, `Q-returns`; personas “Ana Producto” interna y “Contacto Demo” externo (`contacto@example.test`); PDF sintético con una regla exacta, otra contradictoria y una no mencionada. Fechas con reloj fijo `2026-12-03T18:00:00Z`. No reutilizar datos de clientes ni tokens de producción.

## 8. Decisiones CP2, dependencias y orden

1. **Q01–Q06 internos:** pueden implementarse tras gate del expediente padre; solo dependen del chat, almacenamiento, catálogo y preguntas actuales.
2. **Documentos:** depender de extracción y fuente versionada existentes. No declarar compatible SharePoint o PDF si no hay lectura verificada. Reusar los presupuestos del runtime; no aumentar límites de IA por este contrato.
3. **Invitados:** CP2/ADR debe adoptar directorio v2, token multiuso de hasta 7 días revocable, contribuciones sujetas a revisión y alcance por asignación individual. El `ownerId` actual sigue interno y `invitedPersonIds` expresa quién aporta. Esta separación evita otorgar `confirm` a una identidad externa y **modifica** la recomendación pendiente de la historia original de usarlo como responsable: registrarlo allí al aprobar.
4. **Historia original:** resolver referencias pendientes y actualizarla en el producto, no copiar aprobaciones inexistentes. La opción anterior de heredar acceso de toda el área queda fuera de este contrato, de acuerdo con “solo sus preguntas”.
5. **Vencimientos:** `due-soon` a 24 horas es decisión propuesta; no hay escalamiento automático ni destinatario/canal inventado. Correo y Teams están incluidos por decisión posterior (addendum 9); el umbral de aviso y el binding de producción aún requieren definición CP2.
6. **Despliegue People/V4:** publicar lector compatible antes del productor v2; conservar rollback al archivo v1 para identidades internas y deshabilitar invitados si no hay catálogo externo válido. No habilitar rutas externas sin pruebas Q07–Q10 y verificación del proxy de cookies/caché.

**Excepcion TDD de estos artefactos:** documentación y diseño estático; validación de estructura HTML/SVG y revisión visual. Las pruebas de comportamiento enumeradas son tareas futuras, no evidencia RED/GREEN ejecutada.

### Validación de los artefactos de este contrato

- 2026-12-03: parser HTML sin error, `viewport` presente, sin `fetch` ni recursos remotos; SVG válido con `xml.etree.ElementTree`.
- `git diff --check` sin errores para el expediente (los tres archivos nuevos se revisan también por parser).
- Se intentó revisión visual con Chrome DevTools, pero no había navegador escuchando en el puerto configurado (ECONNREFUSED). Revisión visual en navegador pendiente; no se declara como realizada.
- No se ejecutaron los tests de comportamiento futuros ni se modificó código productivo.

## 9. Addendum: correo + Teams + bandeja

**Decisión de alcance aprobada:** el usuario respondió literalmente **«1 y 3»** en el chat de esta ejecución (2026-12-03), seleccionando **correo y Teams**, además de la bandeja V4. Esta cita aprueba los canales; no acredita proveedor, cuenta remitente, destino Teams, credenciales ni SLA. Ningún envío real forma parte de la preparación de este contrato.

**Aviso propuesto:** un evento previo al vencimiento con umbral configurable; **24 horas es propuesta para revisión CP2**, no plazo acordado ni SLA. Un evento de vencimiento puede configurarse por separado si CP2 lo acepta. No asumir recordatorio diario, escalamiento a jefatura ni repetición indefinida. Mientras no haya regla aprobada, el núcleo permite evaluar fixtures pero no dispara avisos productivos.

### Núcleo implementable y contrato del outbox

- Reutilizar `coordination.dueAt`, responsable interno y permisos vigentes. El evaluador recorre preguntas pendientes y genera, de manera atómica, como máximo una fila por **pregunta/versión de decisión/fecha límite/umbral/canal**. La bandeja siempre funciona aunque falte un canal externo.
- Clave única propuesta: `SHA256(caseId, questionId, questionVersion, decisionVersion, dueAt, ownerId, policyVersion, thresholdId, channel)`, donde `channel = email | teams`. `thresholdId` identifica una regla configurada, no una cadena inventada por IA. Cambiar fecha, responsable o política crea otro evento lógico y cancela filas pendientes del evento obsoleto.
- Fila: `{id, dedupeKey, caseId, questionId, questionVersion, decisionVersion, dueAt, ownerId, policyVersion, thresholdId, channel, destinationRef, destinationHash, status, attempts, createdAt, attemptedAt?, providerMessageId?, receipt?, errorCode?}`. Estados: `pending-config | queued | sending | provider-accepted | delivered | failed-safe | unknown | cancelled`. El historial almacena cambios de estado y actor/proceso; nunca secretos ni tokens.
- Los destinos se resuelven **en servidor** desde el directorio autorizado y bindings privados: correo del responsable actual; identidad Teams vinculada a esa persona. No admitir destinatarios, canales o webhooks arbitrarios desde IA o formularios. Destino ausente/no autorizado → `pending-config`, visible a coordinación. Invitados permanecen sujetos a su contrato de acceso; esta fase no incorpora envío automático de su link secreto.
- Antes de despachar, revalidar permiso del destinatario al caso, responsable, vigencia de pregunta/fecha, estado no confirmado y política; si cambió, cancelar sin enviar. Mensaje mínimo: pendiente y fecha, con enlace interno sujeto a sesión; evitar texto del requerimiento, adjuntos y tokens de invitación.
- Adaptador configurable por canal: `send({idempotencyKey, destination, message}) -> {outcome:"accepted"|"not-sent"|"unknown", providerMessageId?, receipt?}`; `lookup({idempotencyKey,providerMessageId?})` es opcional y solo lectura. `accepted` indica aceptación del proveedor; `delivered` requiere evidencia específica de entrega. Adaptadores falsos registran payloads sintéticos sin red.
- El escritor reserva `sending` antes de llamar al adaptador. Timeout, desconexión o reinicio después de iniciar la llamada → **`unknown`**; no reencolar automáticamente, no cambiar de adaptador y no reenviar por otro canal como sustituto. Si el proveedor permite consulta/idempotencia, reconciliar primero; si no, conservar `unknown` para revisión humana. Solo `not-sent` con evidencia de que no hubo envío puede pasar a reintento seguro bajo política configurada. Correo y Teams mantienen recibos independientes: éxito en uno no repite el otro.

**Configuración privada:** módulo de proveedores y referencias a secretos fuera del repositorio; bindings de remitente/tenant/aplicación y destino Teams explícitos. No fijar Graph, SMTP, webhook ni cuenta concreta por inferencia. `deliveryMode = dry-run | disabled | live`; default `disabled`, fixtures usan `dry-run`. Activar `live` requiere binding validado y decisión del despliegue; no activar por existir credenciales ambientales. Una simulación se etiqueta y nunca se presenta como mensaje enviado.

**Proyección UI/API:** ampliar el resultado de `GET /guide/state` con `notifications:{email:{status,lastAttemptAt?,deliveryConfirmedAt?},teams:{status,lastAttemptAt?,deliveryConfirmedAt?}}` por pregunta; sin correo completo, secreto ni recibo bruto. El detalle interno autorizado puede consultar `GET /cases/:id/questions/:qid/notifications` con estados y auditoría reducida. GET no dispara efectos. El coordinador ve “Correo: pendiente de configurar / Teams: pendiente de configurar”; producción solo muestra confirmaciones respaldadas por recibos. No se agrega botón de “reenviar” que pueda duplicar un resultado desconocido.

### Pares TDD adicionales y dependencia de producción

| Par | Comando dirigido | Evidencia RED → GREEN requerida |
|---|---|---|
| Q11 | `node --test test/v4-question-notifications.test.js` (nuevo) | Evaluar dos veces y con dos workers el mismo vencimiento genera exactamente una fila `email` y una `teams`; cambio de fecha cancela pendientes obsoletos; confirmar antes de dispatch cancela ambos. |
| Q12 | `node --test test/v4-question-notifications.test.js` | Destino ausente queda `pending-config`; destino no autorizado nunca llega al adaptador; configuración disabled no envía; dry-run solo registra simulación. |
| Q13 | `node --test test/v4-question-notifications.test.js` | Email aceptado + Teams timeout: email se invoca una vez, Teams queda unknown; nuevo ciclo y reinicio no repiten ninguno; reconciliación consulta sin enviar. Un rechazo comprobado antes del envío permite reintento seguro sin duplicar el otro canal. |
| Q14 | `node --test test/v4-guide-http.test.js test/v4-meeting-questions-browser.test.js` | Estados independientes y accesibles en desktop/móvil; unknown nunca aparece enviado; sin secretos ni contenido privado ajeno en la proyección. |

**Listo para implementar localmente tras gate:** outbox, deduplicación, evaluación de políticas, guards, adaptadores simulados, consulta de estado y UI. **Pendiente para producción:** proveedor de cada canal, remitente/cuenta, mapping Teams, secreto y permisos autorizados, umbrales aprobados y mecanismo del proveedor para consultar resultados inciertos. No inventar estos bindings ni enviar mensajes de prueba reales durante la implementación local.
