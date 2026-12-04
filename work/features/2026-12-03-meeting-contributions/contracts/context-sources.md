# Contrato propuesto: contexto comercial, producto y fuentes

**Feature:** `2026-12-03-meeting-contributions`
**Base inspeccionada:** `aaa9605`, posterior al release publicado `ca8b6d5`.
**Estado:** propuesta técnica para integrar en CP2; este documento no afirma aprobación ni implementación.
**Alcance de esta entrega:** contrato y escenarios. No cambia conexiones, permisos Microsoft, fuentes reales ni código.

## 1. Frontera y reutilización

Las reuniones requieren diferenciar prospecto/cliente y adaptación de producto/nuevo desarrollo, comprobar qué fuentes se leyeron y resolver contradicciones. Ya existen diagnóstico, manifiestos, fragmentos, versionado, preguntas con confirmación, catálogo autorizado y grafo. Se amplían esos componentes; no se crea un segundo repositorio de conocimiento ni un segundo diagnóstico.

| Componente existente | Uso en este contrato |
|---|---|
| `model.js` | Identidad del caso, revisión optimista, versión funcional, aprobación independiente, historial y recibos |
| `knowledge-catalog.js` | `resolve` conserva ACL; `capture` incorpora contexto declarativo y fuentes seleccionadas con procedencia |
| `context-state.js` | IDs/versiones/hashes, selección y huella de dependencias |
| `context-files.js` / `context-routes.js` | Originales, extracción, versiones, retirada local, descarga y jobs |
| `diagnosis-service.js` / `diagnosis-contract.js` | Hallazgos `known`, `gap`, `contradiction` y evidencia de lectura real |
| `context-graph.js` | Fuentes, fragmentos, citas y preguntas; se añaden relaciones explícitas con criterios/escenarios |
| `question-workflow.js` | Adoptar, asignar, responder y confirmar preguntas; resolver una contradicción usa este mismo flujo |
| `case-brief.js` | Resumen determinista del caso y su cobertura; no genera hechos adicionales |

Las operaciones locales de las secciones 2–6 son independientes del conector de documentos. La sección 7 define ese conector, pero su activación depende de configuración/consentimiento externos documentados en la sección 10. El código de operaciones remotas no se declara implementable con credenciales reales hasta resolver esa dependencia.

## 2. Contexto declarativo del caso

### 2.1 Modelo persistido

Campo aditivo `state.contextProfile`, ausente en expedientes antiguos. Su contenido es una declaración humana del caso, no un binding de permisos ni un registro CRM:

```json
{
  "schema": "onboarding.v4.context-profile.v1",
  "version": 1,
  "relationship": "prospect",
  "engagement": "presales",
  "purpose": "adaptation",
  "organizationLabel": "Distribuidora Ejemplo",
  "productLabel": "Producto de ventas de ejemplo",
  "productVersion": "Versión de referencia por confirmar",
  "businessObjective": "Adaptar el proceso de preventa del producto existente.",
  "currentOperation": "La operación actual se describe en los documentos seleccionados.",
  "productBaselineSourceIds": ["FILE-11111111-1111-4111-8111-111111111111-v1"],
  "requirementSourceIds": ["FILE-22222222-2222-4222-8222-222222222222-v1"],
  "updatedBy": "synthetic-editor",
  "updatedAt": "2026-12-03T18:00:00.000Z"
}
```

Datos del ejemplo: **Simulado IA**. El servidor crea `schema`, `version`, `updatedBy` y `updatedAt`; el cliente no los puede escribir.

| Campo editable | Contrato |
|---|---|
| `relationship` | `unspecified`, `prospect` o `customer`; default `unspecified` |
| `engagement` | `unspecified`, `presales` o `project`; no se infiere de tener ticket Azure |
| `purpose` | `unspecified`, `acquisition`, `configuration`, `adaptation` o `new-development` |
| `organizationLabel`, `productLabel` | Texto plano, hasta 200 caracteres; vacío permitido |
| `productVersion` | Texto plano, hasta 120 caracteres; vacío permitido |
| `businessObjective`, `currentOperation` | Texto plano, hasta 2000 caracteres por campo; vacío permitido |
| `productBaselineSourceIds`, `requirementSourceIds` | Arreglos sin duplicados, hasta 40 IDs cada uno; IDs de versiones existentes, activas y seleccionadas en el caso |

Propósito mostrado en UI: **Adquirir producto**, **Configurar producto**, **Adaptar producto existente**, **Desarrollo nuevo**. `unspecified` se muestra como «Por definir» y nunca se convierte automáticamente en desarrollo nuevo. Los campos describen el objetivo del caso; no obligan a contratar un proyecto, nombrar PM o crear Azure para guardar/analizar el prospecto.

Para configuración/adaptación, una referencia de producto ausente o no leída produce un faltante visible: «Falta evidencia del comportamiento actual del producto». No permite a Hermes afirmar que una capacidad existe o que debe desarrollarse desde cero. Esta advertencia por sí sola no agrega un nuevo gate global a expedientes antiguos; una pregunta bloqueante incorporada sí conserva el gate vigente de preguntas.

### 2.2 API exacta propuesta

Base existente: `/dashboard/onboarding-v4/api/cases/:caseId`.

`GET /context/profile` → `200`:

```json
{
  "caseRevision": 12,
  "profile": null,
  "permissions": {"canEdit": true},
  "catalogScope": {"coverage": "project-unmapped"}
}
```

`profile: null` significa que nunca se guardó esta declaración. `catalogScope.coverage` usa la proyección vigente; no devuelve proyectos/personas que el actor no puede consultar.

`POST /context/profile` recibe exactamente:

```json
{
  "expectedRevision": 12,
  "clientRequestId": "33333333-3333-4333-8333-333333333333",
  "profile": {
    "relationship": "prospect",
    "engagement": "presales",
    "purpose": "adaptation",
    "organizationLabel": "Distribuidora Ejemplo",
    "productLabel": "Producto de ejemplo",
    "productVersion": "",
    "businessObjective": "Adaptar el proceso de preventa.",
    "currentOperation": "",
    "productBaselineSourceIds": [],
    "requirementSourceIds": []
  }
}
```

Respuesta `200`: `{caseRevision, profile, functionalVersion, functionalHash, warnings}`. `warnings` contiene `{code, message, sourceIds}`; códigos iniciales `product-baseline-missing`, `source-not-readable`, `source-no-longer-selected`. GET puede señalar referencias conservadas históricamente que dejaron de estar seleccionadas; POST rechaza nuevos IDs no activos/seleccionados con `400 context-profile-source`.

Mutación: `store.serial` → ACL con `catalog.resolve` → rol `editor` de configuración del servidor → recibo → revisión → validación exacta → persistencia. UUID y revisión siguen las reglas existentes. `401` sin sesión; `403` sin acceso/editor; `404` caso inexistente; `410` retirado; `409 stale-revision` o `request-conflict`; `400 context-profile-input` para valores inválidos; `413` si el cuerpo supera 16 KiB. No se acepta `actorId`, `clientId`, `projectId`, rol, tenant o scope del cliente.

Idempotencia en `state.requestReceipts`: operación `context.profile`, actor, UUID y hash del payload. Repetición idéntica devuelve el recibo sin incrementar versiones; mismo UUID con otro payload devuelve 409. La comparación se realiza antes de rechazar por revisión vieja, conforme al patrón de replay existente.

### 2.3 Efectos e integridad

- Un cambio material guardado incrementa `contextProfile.version`, `state.revision` y `functionalVersion`; registra auditoría y snapshot del contexto previo. Pasa a `draft` y requiere nueva aceptación funcional. Guardar valores idénticos no crea una nueva versión.
- `functionalHash` y `criterionHash` incluyen la huella del perfil **solo cuando existe**. Así los casos antiguos conservan sus hashes, mientras un cambio de contexto vuelve obsoletas las revisiones basadas en él. `remember` y los paquetes de entrega incluyen el perfil existente.
- `contextDependencyHash` incorpora opcionalmente `contextProfileHash`. No se agrega una clave nula a todos los casos antiguos, pues alteraría sus huellas sin edición humana.
- El catálogo agrega una fuente citable `case.<caseId>.context-profile`, tipo `case-field`, versión del perfil y hash determinista. Su texto indica «Contexto declarado por el equipo». No se cuenta como evidencia independiente de una capacidad del producto.
- El brief usa este perfil, preservando su límite actual de 4 KiB. Cambiarlo invalida propuestas/diagnóstico por las huellas existentes; no dispara una inferencia pagada nueva por guardar un formulario.
- Etiquetar una organización no cambia `caseBindings`, `azureBindings`, `readerActorIds` ni `approvedForReuse`. La ausencia de proyecto conserva el acceso `project-unmapped` existente. No se habilita búsqueda entre todos los clientes.

## 3. Cobertura visible y verificable

No se crea un endpoint paralelo de fuentes. `GET /context` conserva su DTO y añade `coverageSummary`:

```json
{
  "totalActive": 5,
  "selected": 4,
  "extractedComplete": 2,
  "extractedPartial": 1,
  "unavailable": 1,
  "analyzedComplete": 1,
  "analyzedPartial": 1,
  "selectedNotAnalyzed": 2,
  "analysisId": "44444444-4444-4444-8444-444444444444",
  "analysisCurrent": true
}
```

Contadores calculados desde `contextSourceRecords`, `getContextSelection` y la proyección del diagnóstico vigente. `analyzed*` cruza `readSourceIds`/`readPartialSourceIds` con IDs exactos/versiones del manifiesto; una fuente puede estar extraída y no haber sido leída por Hermes. `analysisId: null` implica contadores de lectura cero. Con análisis obsoleto, `analysisCurrent: false`, se muestran resultados históricos como tales y los contadores de lectura **vigente** son cero. Fuentes del perfil/brief no incrementan la cantidad de archivos procesados.

`extractedComplete` exige estado utilizable, cobertura sin omisiones y texto/fragmentos válidos; no se calcula por mera existencia del archivo. Corregir el cálculo de `composeBrief` que actualmente suma archivos activos y snapshots bajo «Fuentes legibles»: derivarlo de esta misma función de cobertura, sin un contador alternativo.

Estados UI de cada fuente: **Registrada**, **En espera**, **Descargando**, **Extrayendo**, **Lista**, **Lectura parcial**, **Requiere acceso**, **Formato no compatible**, **Falló**, **Retirada**. Estado de uso separado: **Fuera del contexto**, **En contexto / sin analizar**, **Leída por Hermes**, **Lectura parcial por Hermes**, **Análisis anterior**. No transformar una descarga o selección en lectura confirmada.

Se conserva el endpoint `POST /context/analyze` con `{expectedRevision, clientRequestId, allowPartial}`. La cobertura parcial necesita la aceptación explícita existente. Una pantalla de login no produce fragmentos de documento ni cobertura completa.

## 4. Contradicciones sin segundo motor

`validateDiagnosisOutput` ya admite `finding.kind === 'contradiction'` y verifica fuentes leídas. Se conserva esa salida. La identidad pública del hallazgo es la que usa el grafo: `finding:<diagnosisId>:<index>`, acompañada por `outputHash` e `inputHash` del diagnóstico. No se deducen relaciones por similitud de texto.

Se añade un registro humano `state.contextFindingReviews` (máximo 200) para relacionar el hallazgo con una pregunta existente y con criterios/escenarios afectados. Un registro contiene:

```json
{
  "findingId": "finding:44444444-4444-4444-8444-444444444444:0",
  "diagnosisId": "44444444-4444-4444-8444-444444444444",
  "diagnosisInputHash": "<hash>",
  "diagnosisOutputHash": "<hash>",
  "sourceRefs": ["<source-id>"],
  "targets": [{"kind": "criterion", "id": "AC-01", "subjectHash": "<hash>"}],
  "action": "link-question",
  "questionId": "Q-01",
  "reason": "La condición requiere confirmación del negocio.",
  "actorId": "synthetic-editor",
  "at": "2026-12-03T18:00:00.000Z"
}
```

`GET /context/findings` → `{caseRevision, diagnosisId, current, findings}`. Cada hallazgo agrega `id`, `kind`, `text`, `sourceRefs`, `targets`, `review`, `status` y `permissions`. `status`: `unreviewed`, `awaiting-answer`, `resolved`, `dismissed` o `stale`.

`POST /context/findings/review` recibe exactamente `{expectedRevision, clientRequestId, findingId, action, questionId, targets, reason}`:

- `action: 'link-question'`: editor con ACL; `questionId` existente en el caso, pregunta gestionada y fuentes citadas dentro del mismo expediente. Antes puede usar la adopción existente `/diagnoses/:id/adopt`. No se crea/duplica una pregunta de forma lateral.
- `action: 'dismiss'`: coordinador, o aprobador funcional asignado con rol reviewer y ACL; `questionId: null`; razón obligatoria. La razón no equivale a una aceptación del funcional.
- `targets`: hasta 20 `{kind:'criterion'|'scenario', id}`; IDs existentes en el mismo caso, sin repetidos. El servidor fija hashes actuales; no acepta hashes fabricados desde el cliente.
- `reason`: texto de 1–2000 caracteres. `findingId` debe resolver a una contradicción del diagnóstico vigente; de otro modo `409 context-finding-stale`.
- Respuesta `200`: `{caseRevision, finding}`. Mismas revisiones, recibos, Origin y errores comunes del perfil. Eventos `context.finding-linked` / `context.finding-dismissed`.

`resolved` es derivado: pregunta vinculada confirmada con dependencias vigentes, diagnóstico/fuentes/targets todavía compatibles. Borrador o respuesta heredada no resuelve. Una nueva fuente, edición de criterio/escenario o cambio semántico de pregunta marca el seguimiento anterior `stale`; se conserva el registro histórico y se requiere revisar nuevamente. Confirmar la respuesta no aprueba el criterio ni el funcional.

Extensión del grafo: nodos `criterion`/`scenario` desde IDs reales y aristas `covers` (escenario→criterio), `affects` (hallazgo→target humano) y `resolved-by` (hallazgo→pregunta vinculada). `affects` se etiqueta `human-confirmed` y lleva recordId/hash; el diagnóstico solo aporta la contradicción propuesta. No se altera una relación histórica para presentarla como vigente.

No se convierte todo hallazgo IA en bloqueo automático. El equipo decide si incorpora una pregunta bloqueante; entonces aplica el gate vigente de preguntas. Los reportes muestran cantidad de contradicciones no revisadas y su estado, sin prometer coherencia total por tener cero hallazgos.

## 5. Actualización segura de fuentes existentes

El release base ya permite renombrar, reemplazar y retirar archivos/URLs. La propuesta SharePoint antigua mezcla estos cambios ya hechos con capacidades todavía pendientes; no se reimplementa su CRUD completo.

Brecha comprobada: `ContextFileService.upload` y `enqueueCapture` fijan `activeVersion` antes de terminar la extracción. Para conservar evidencia útil al actualizar se añaden `pendingVersion` y una promoción explícita:

1. Primera versión: puede permanecer activa sin contenido utilizable, con estado real; ninguna fuente no extraída se presenta como leída.
2. Reemplazo con versión efectiva: conserva `activeVersion` e IDs seleccionados; crea `pendingVersion` y job. Fuente candidata visible pero no usada en inferencia.
3. Candidata completa: en una operación serial comprueba entidad no retirada e intención vigente, cambia `activeVersion`, reemplaza únicamente el ID anterior seleccionado y limpia `pendingVersion`. No pisa selecciones ajenas.
4. Candidata parcial: conserva efectiva; `POST /context/(files|urls)/:entityId/promote` recibe `{expectedRevision, clientRequestId, version, acceptPartial:true}`. Editor/ACL, candidata existente y parcial; respuesta `{caseRevision, sourceId, selection}`. No permite promover failed/unsupported.
5. Fallo/cancelación: conserva efectiva. Retirada local prevalece sobre finalización tardía y cancela candidata/intenciones.

No se cambian bytes/hashes de versiones anteriores. El flujo Azure continúa refrescando el snapshot completo mediante la ruta existente; no se promete refresh individual remoto ni escritura Azure. Los nuevos hashes y estados actualizan dependencias con `syncQuestionChanges` y la notificación de contexto ya existentes.

## 6. Experiencia mínima y estados de UI

Ubicación: primera tarjeta de **Contexto**, antes de las fuentes. En móvil todos los campos y acciones se apilan; ningún campo requiere scroll horizontal.

```text
CONTEXTO DEL REQUERIMIENTO                    [Guardar contexto]
Relación [Prospecto ▾]  Momento [Preventa ▾]
Propósito [Adaptar producto existente ▾]
Producto [________________] Versión [____________]
Objetivo [______________________________________]
Operación actual [______________________________]
Evidencia del producto [Seleccionar fuentes del caso]
Documentos de la necesidad [Seleccionar fuentes del caso]
Falta evidencia del comportamiento actual del producto.

FUENTES   4 seleccionadas · 2 extraídas · 1 leída por Hermes
Documento ejemplo | v1 efectiva | v2 extrayendo | [Detalles]

CONSISTENCIA DEL CONTEXTO
Contradicción propuesta · AC-01 / ESC-01 · [Ver citas]
[Vincular pregunta] [Descartar con motivo]
Pregunta vinculada: Q-01 · Pendiente de confirmación
```

Estados perfil: sin definir, edición con borrador, guardando, guardado, conflicto (conservar borrador), acceso de lectura. Seleccionar «Por definir» no descarta campos existentes. Estados contradicción según sección 4; sin diagnóstico muestra «Analiza el contexto»; diagnóstico fallido no muestra «Sin contradicciones». La representación visual definitiva y diagrama general se enlazan desde `../design/` por la feature principal.

```mermaid
flowchart LR
  A[Prospecto o cliente] --> B[Declarar propósito y producto]
  B --> C[Seleccionar fuentes del caso]
  C --> D[Comprobar extracción y cobertura]
  D --> E[Diagnóstico existente de Hermes]
  E --> F{Contradicción propuesta}
  F -->|Revisar| G[Vincular pregunta y targets]
  G --> H[Responsable confirma respuesta]
  H --> I[Revisar criterio y funcional]
  F -->|Descartar con motivo| I
```

## 7. Conector SharePoint/OneDrive: contrato condicionado

Este apartado propone interfaces para preparar pruebas locales con un adaptador simulado. **No registra aplicación, solicita consentimiento, agrega scopes, usa tokens reales ni habilita descarga remota.** Se reutiliza la historia `2026-12-01-onboarding-v4-sharepoint-context` y el spike OneDrive E5; evita dos conectores Microsoft.

### 7.1 Conexión privada

Almacén privado fuera del JSON del caso: `document-connections/<opaqueActorRef>.json`, permisos privados existentes, tokens cifrados con llave de operación. Registro: `{schema, connectionId, actorId, verifiedTid, verifiedOid, grantedScopes, expiresAt, encryptedTokenRef, status, revision}`. DTO público solo `{status, accountLabel, expiresAt, reconnectRequired}`. Estados: `disabled`, `disconnected`, `connecting`, `connected`, `expired`, `consent-required`, `account-mismatch`, `unavailable`.

Rutas propuestas bajo `/dashboard/onboarding-v4/api`:

| Ruta | Entrada / salida |
|---|---|
| `GET /document-connections/microsoft` | Estado de la conexión propia; nunca tokens ni scopes negociados por el navegador |
| `POST /document-connections/microsoft/start` | `{clientRequestId, caseId}` → `{authorizationUrl}`; retorno fijo al caso, sin returnUrl arbitraria; solo editor/ACL |
| `GET /document-connections/microsoft/callback` | `state`, `code` o error del proveedor; valida transacción de un uso, PKCE, issuer/audience, nonce y coincidencia exacta tid/oid; vuelve a URL local fija |
| `POST /document-connections/microsoft/disconnect` | `{clientRequestId}` → estado desconectado; cancela credenciales/intenciones pendientes propias, no elimina copias históricas del caso |

Sin configuración aprobada, start/import responde `503 document-connection-disabled`; no genera autorización contra Microsoft ni acepta tokens pegados. La app y scopes concretos se fijan en la decisión externa DOC-01, no en este documento como hechos.

### 7.2 Captura de documento

`POST /cases/:caseId/context/microsoft-imports` recibe `{expectedRevision, clientRequestId, url, includeWhenReady:true}`. Retorna `202 {caseRevision, urlId, version, sourceId, jobId, connectionStatus}`. Solo reconoce hosts corporativos permitidos por configuración; URLs públicas conservan el flujo URL existente. Si falta conexión, persiste intención con `awaiting-connection` sin descargar; la UI ofrece Conectar Microsoft, nunca «documento leído».

Extiende `contextUrls[].captures[]` con `provider:'microsoft-drive'`, `providerResource:{tenantId,driveId,itemId,etag}`, nombre de versión y hashes. Esos identificadores son procedencia; no secretos. `originalUrl` debe ser la URL compartida validada, jamás la URL temporal de descarga. `finalUrl` pública se omite para captura Microsoft. El DTO, auditoría, manifiesto y grafo nunca reciben URLs preautenticadas ni bearer tokens.

Adaptador servidor `MicrosoftDocumentReader.read({connectionId, actorId, url, signal})` devuelve bytes acotados, nombre, tipo, tamaño, identidad/etag y URL segura. Primero comprueba acceso efectivo con la identidad que solicitó la operación. Descarga y redirecciones usan el mismo límite de 20 MiB y controles de destinos del capturador actual. Un bearer de Graph nunca se reenvía a un host de descarga ni host genérico.

Los bytes pasan al extractor existente sin red. Intención durable `contextImportIntents[]`: `{id, actorId, sourceId, jobId, state:'waiting'|'awaiting-connection'|'awaiting-partial-confirmation'|'applied'|'cancelled'|'failed', createdAt}`. Completo + intención vigente une fuente a selección actual; parcial espera confirmación de sección 5; retirada/cancelación prevalece; ni la extracción ni la inclusión ejecutan Hermes automáticamente.

Cuando el resultado remoto es incierto se consulta el job/recibo existente; no se reinicia con otra cuenta/scope ni por otra superficie. Errores públicos acotados: `document-access-denied`, `document-account-mismatch`, `document-consent-required`, `document-session-expired`, `document-login-response`, `document-provider-unavailable`, `context-limit`. 401/403 del proveedor no se convierten en «formato no compatible».

## 8. Pares TDD propuestos

Fixtures exclusivamente sintéticos. RED debe ser una aserción sobre la conducta ausente; no import inexistente/sintaxis. Crear stubs mínimos si hacen falta para alcanzar la aserción. No se afirma ejecución en este documento.

| Par | RED esperado → GREEN | Ubicación propuesta |
|---|---|---|
| CTX-01-test/impl | Caso sin proyecto no puede guardar perfil → guarda prospecto/preventa sin Azure ni PM y no cambia ACL | `test/v4-context-profile.test.js` |
| CTX-02-test/impl | Cambio de adaptación a nuevo conserva aprobación antigua → incrementa versión, invalida decisiones y conserva historial | Mismo archivo + `v4-context-profile-http.test.js` |
| CTX-03-test/impl | Cliente inyecta actor/client/project o fuente ajena → 400/403 sin escritura; replay idéntico no duplica; stale 409 conserva borrador | HTTP + browser |
| CTX-04-test/impl | Cargar caso antiguo modifica hashes → igualdad exacta sin perfil guardado; perfiles materiales sí cambian huella | Unitarias de modelo/catálogo |
| CTX-05-test/impl | Perfil adaptación sin evidencia genera afirmación de capacidad → faltante explícito y prompt con propósito/baseline, sin hecho inventado | Fixture de catálogo/Ecosistema |
| CTX-06-test/impl | Archivo subido cuenta como leído → contadores extracción/lectura separados; parcial/obsoleto/sin diagnóstico exactos | `v4-context-coverage.test.js`, brief |
| CTX-07-test/impl | Reemplazo fallido cambia fuente efectiva → conserva v1; completa promueve v2; parcial exige confirmación | Extender `v4-context-files.test.js` |
| CTX-08-test/impl | Retirada durante extracción revive fuente → candidata descartada, selección ajena conservada, replay estable | Extender recovery/concurrency |
| CTX-09-test/impl | Contradicción enlazada a respuesta borrador aparece resuelta → solo confirmación vigente; cambio target/fuente la vuelve stale | `v4-context-findings.test.js` |
| CTX-10-test/impl | Hallazgo privado/ajeno, target inexistente o descarte sin permiso se guarda → rechazo sin registro ni aprobación lateral | HTTP findings |
| CTX-11-test/impl | Grafo inventa relación por nombres iguales → solo aristas explícitas y citas del diagnóstico leído | Extender `v4-context-graph.test.js` |
| CTX-12-test/impl | UI pierde borrador/confunde análisis fallido con ausencia de contradicciones → estados diferenciados, foco y vista móvil | `v4-context-profile-browser.test.js` |
| DOC-01-test/impl | Conector sin configuración intenta red → 503, cero llamadas externas | Adaptador sintético |
| DOC-02-test/impl | Callback de otra cuenta se acepta → mismatch; state replay falla; token ausente en DTO/log/contexto | OAuth simulado, condicionado a DOC-01 |
| DOC-03-test/impl | Respuesta 200 login/403 genera fuente → estados de acceso, cero fragmentos; no cambio de scope/cuenta | Reader simulado |
| DOC-04-test/impl | Completar import pisa selección/cancelación → unión serial y cancelación durable; parcial exige decisión | Integración con extractor fixture |
| DOC-05-test/impl | URL temporal/bearer llega a manifiesto/redirección → ausencia verificable; solo original y procedencia segura | Reader + DTO + catálogo |

Gates locales posteriores: `npm run check:v4`, pruebas focalizadas, `npm run test:v4`, validación de historia y gobernanza de la feature; registrar resultados observados en CP4. La UAT Graph usa un documento sintético del tenant autorizado y se registra como bloqueada si no hay conexión aprobada, nunca simulada como acceso real.

## 9. Repo Paths y compatibilidad

Nuevos propuestos: `src/onboarding-v4/context-profile.js`, `context-coverage.js`, `context-findings.js`; tests CTX; formulario dentro de `public/onboarding-v4/context.js`/`context-files-ui.js`, conservando estilos y navegación. Reusar `context-routes.js`, `model.js`, `knowledge-catalog.js`, `context-state.js`, `case-brief.js`, `context-graph.js` y servicios de preguntas. No incluir nuevas propiedades en `CHAT_FIELDS` sin contrato de propuesta específico: Hermes puede citar el perfil, pero no editarlo mediante operación arbitraria.

Conector condicionado: `document-connections.js`, `microsoft-document-reader.js`, `document-connection-routes.js`; el registro de permisos/configuración debe aprobarse en ADR antes de habilitar runtime. No tocar `src/auth.js` para convertir silenciosamente el login corporativo en acceso documental.

Migración aditiva y perezosa: casos antiguos funcionan sin perfil/reviews/intenciones. No ejecutar rewrite masivo. `activeVersion` vigente se conserva y `pendingVersion` solo nace con reemplazos posteriores. UI usa DTO aditivo y no necesita que todos los casos tengan datos nuevos. Rollback al release base ignora metadata nueva; antes de volver se drenan jobs de conectores/candidatas y se mantiene copia de evidencia.

## 10. Decisiones externas y alcance pendiente

| ID | Pendiente concreto | Trabajo independiente que sí puede prepararse |
|---|---|---|
| DOC-01 | App/tenant Microsoft autorizado, callback registrado, llave para tokens y scopes mínimos efectivamente aprobados. La propuesta previa menciona probar lectura; no demuestra consentimiento vigente ni viabilidad para todos los enlaces. No elevar a escritura ni permisos de aplicación por fallback. | Contrato, stubs, pruebas sin red, UI disabled y operaciones locales CTX |
| DOC-02 | Aceptación de copia compartida: lectores del expediente pueden ver el snapshot aunque no tengan permiso remoto propio. Aviso en UI y decisión del PO deben quedar citables. | Vista previa del aviso y contrato de ACL existente; no importar documentos reales |
| DOC-03 | Fixture sintético SharePoint/OneDrive autorizado y prueba de descarga para enlaces del tenant; especificar hosts admitidos. | Reader simulado, límites y captura/versionado local |
| CTX-EXT-01 | Fuentes del producto/ecommerce y referencias reutilizables entre clientes. Mantener catálogo actual; ninguna búsqueda global se activa por elegir un producto. | Selección de fuentes del caso y aviso de evidencia ausente |
| EST-EXT-01 | El usuario ubicó dos PDF en `docs/estrella`: la matriz DEV permite comprobar PERT y unitarias; el otro es una ficha de contexto, no cronograma. Faltan el cronograma general y la regla efectiva del ajuste 5%. | Cálculo del subtotal verificado y ejemplos sintéticos en [calculators.md](calculators.md); no inventar calendario ni aplicar 15% universal |

La búsqueda inicial por nombres/extensiones no localizó las calculadoras. Después el usuario identificó `dashboardma/docs/estrella`; los dos PDF se extrajeron y revisaron visualmente, con cotejo aritmético de las 49 filas DEV. El resultado y los hashes están en [calculators.md](calculators.md). Esta evidencia supera la ausencia inicial de archivos, pero no aporta el cronograma general. Referencia de la necesidad: reunión del 3 de diciembre, 58:53 (dos pasos: desarrolladores y cronograma general).

La propuesta SharePoint consultada vive en el checkout principal bajo `work/features/2026-12-01-onboarding-v4-sharepoint-context/analysis.md` y `work/stories/2026-12-01-onboarding-v4-sharepoint-context.md`; no estaba versionada en la base de este worktree. Este documento registra la parte reutilizada y las dependencias, sin atribuirle aprobación retroactiva.
