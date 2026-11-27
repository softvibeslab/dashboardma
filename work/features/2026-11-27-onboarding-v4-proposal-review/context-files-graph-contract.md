**Aprobación v3:** «hazlo» — PO solicitante, conversación Codex 2026-11-27, después de presentar diseño y contrato. Las notas previas se conservan como línea base; implementación autorizada.

# Contrato aprobado — Archivos, OCR, URLs, análisis y grafo

**Estado:** aprobado por el PO mediante «hazlo», conversación Codex 2026-11-27 después de presentar el diseño v3.  
**Fecha:** 2026-11-27.  
**Base inspeccionada:** release `0b28408d325b50e20c41a47431142ae52dd41f38`, en `.runtime/v4-attachment-release`.  
**Relación:** anexo normativo propuesto del paquete de diseño v3 de la historia y CP2 de `onboarding-v4-proposal-review`; no sustituye esos documentos. La versión del paquete no cambia por sí sola el schema documental V4 v2.  
**Trabajo realizado:** investigación de código y contratos. No se ejecutó extracción, inferencia ni modificación productiva.

**Preferencia recibida:** «1,2 y tambien links o urls». Q-02 queda respondida: incluir documentos digitales, OCR de escaneos/imágenes y fuentes URL. Esta definición de alcance no equivale a aprobación del contrato completo ni afirma que las capacidades estén desplegadas.

## 1. Capacidades comprobadas y límites actuales

| Componente | Evidencia en el repositorio | Capacidad real |
|---|---|---|
| Upload del dashboard anterior | `src/server.js:195–217`, `src/server.js:293` | Multipart propio, `requirementSources`, archivos en `uploads/<requirementId>`. Hasta 50 MiB por envío con autenticación y 10 MiB sin ella. No pertenece al servidor, expedientes ni ACL de V4. No es un endpoint reutilizable por cambiar la URL. |
| Extracción del dashboard anterior | `src/enrichment.js:42–75` | TXT/MD/CSV de hasta 50.000 bytes, diez fuentes, 12.000 caracteres por fuente y 24.000 acumulados. PDF, Office, imágenes y videos quedan pendientes. |
| Intake utilizado por V4 | `src/onboarding-v2/azure-intake.js:65–102` | Adjuntos Azure TXT/MD/CSV/JSON UTF-8 de hasta 256 KiB y 100.000 caracteres. Veinte adjuntos por work item; diez hijos de primer nivel; snapshot máximo 8 MiB. No extrae PDF, Office, imágenes ni SQL. |
| Visor publicado de V4 | `src/onboarding-v4/attachments.js`, `server.js:217` | Bytes Azure bajo autorización vigente y vínculo exacto. Vista PDF/PNG/JPEG/WebP y texto TXT/MD/SQL/CSV/JSON; descarga otros formatos. Máximo 20 MiB, texto en preview 1 MiB/500.000 puntos de código, plazo 30 s. No guarda originales, no amplía extracción ni declara lectura por Hermes. |
| Catálogo | `src/onboarding-v4/knowledge-catalog.js:68–175` | Fuentes de ficha y snapshot Azure; usa únicamente texto con `status=extracted`. Admite callback servidor `readSource` para fuentes externas, pero `server.js:345` no lo conecta. Registrar un documento no lo procesa. |
| Selección actual | `knowledge-catalog.js:118–175` | Captura de 4.000 a 30.000 bytes, fragmento de hasta 2.500 caracteres por fuente, búsqueda textual básica y cobertura explícita. Diagnóstico usa 16.000 bytes y `caseOnly:true`. No tiene índice de archivos locales ni grafo. |
| Diagnóstico | `src/onboarding-v4/diagnosis-service.js`, `diagnosis-contract.js` | Hallazgos `known/gap/contradiction`, preguntas por área y citas a fuentes realmente leídas por herramientas. Máximo validado seis hallazgos y cuatro preguntas. Es base reutilizable para analizar contexto; no es lector binario. |
| Perfil Hermes | `integrations/hermes/onboarding-v4/profile.json`, `scripts/onboarding-v4-hermes-worker.py:78–85` | 40.000 bytes de entrada, 2.000 tokens de salida, tres solicitudes proveedor, cuatro herramientas y 60 s. Expone `binaryExtraction:false`, `ocr:false`. La skill documental solo analiza texto ya extraído. |
| Graphify anterior | `src/onboarding-v3/hermes-agent-engine.js:10–16`, `scripts/v3-hermes-agent-broker.py:39` | Acepta texto previamente curado con `kind=graphify`; no construye grafos. |
| Persistencia V4 | `src/onboarding-v4/store.js`, `model.js:190–201` | Un JSON por caso, escritura atómica y cola local, máximo 200 casos. `source-import` admite exclusivamente snapshots Azure. No existe modelo de archivo propio/versiones/extracción. |
| Runtime | `Dockerfile.onboarding-v4`, `deploy/onboarding-v4.compose.yml`, `package.json` | Node, volumen privado de datos V4; raíz del contenedor de solo lectura y `/tmp` de 16 MiB. No instala librerías de extracción ni herramientas PDF/Office/OCR. El paquete no declara dependencias npm. |

El plan general menciona bóveda, Graphify, OCR y Codebase Memory en `work/features/2026-11-27-onboarding-v4-knowledge-vault/plan.md:15–91`; CP2 de esa entrega, sección inicial, declara estas capacidades pendientes. No constituyen implementación ni contratos de upload aprobados. `docs/onboarding-v4/hermes-chat-operations.md:16` también documenta que el lector externo está pendiente.

## 2. Alcance propuesto

Antes de generar, la persona puede adjuntar archivos al expediente o registrar enlaces, solicitar su captura, ver extracción/OCR y elegir las fuentes que entran al contexto. **Analizar contexto** produce hallazgos citados y un grafo navegable. **Enriquecer** recupera evidencia original utilizando el grafo y las fuentes seleccionadas. El popup final conserva puntos por revisar que se incorporan a las preguntas gestionadas existentes.

La primera audiencia propuesta es el **expediente**. Los archivos son compartibles con quienes ya tienen acceso al caso, bajo la misma resolución de ámbito; no son archivos privados de chat ni se publican automáticamente como conocimiento de proyecto/cliente/común. No se escribe en Azure. No se migran archivos legacy ni se habilitan rutas globales de disco.

La extracción nueva de esta entrega aplica a **archivos subidos directamente a V4 y capturas URL solicitadas explícitamente**. Azure conserva su visor y el texto que el intake ya haya extraído; no se descargan ni extraen automáticamente sus PDF/Office/imágenes. Esos adjuntos continúan identificados como no extraídos. Si la persona decide cargar una copia a V4, esta tiene identidad/versiones propias y no se afirma equivalencia con el adjunto Azure sin un vínculo y hash verificados.

Registrar una URL crea metadatos, **no una lectura**. Capturar/actualizar es una acción explícita de la persona, limitada a HTTP(S) público y autorizado para ese expediente. Los enlaces que exigen autenticación externa se muestran como **Requiere acceso**; el lector no incorpora SSO, cookies, credenciales de V4/Azure ni una sesión del navegador. Una integración autenticada externa necesitaría contrato y configuración explícitos. El contenido capturado y sus versiones quedan bajo el mismo ACL del expediente.

El grafo representa relaciones con procedencia verificable. Un hallazgo escrito por Hermes sigue siendo una interpretación pendiente de revisión, incluso si está citado. Una arista `cites` significa «esta salida cita este fragmento», no «el fragmento prueba que la salida es verdadera».

## 3. Formatos y límites aprobados

| Entrada | Tratamiento propuesto | Localizador |
|---|---|---|
| TXT, MD, SQL | UTF-8 estricto; texto como datos, sin ejecución | Líneas y desplazamientos |
| CSV | Texto y registros; advertir delimitador/celdas no interpretables | Registro y columna |
| JSON | Validación y texto legible; no ejecución | JSON Pointer cuando exista; desplazamientos |
| PDF digital | Extracción del texto disponible por página | Página y fragmento; sin prometer reconstrucción exacta de tablas |
| DOCX | Párrafos y tablas del cuerpo; inventario de componentes omitidos | Párrafo o tabla/fila/celda; no inventar página física |
| XLSX | Hojas, celdas, valores almacenados y fórmulas como texto | Hoja y rango de celdas; no recalcular fórmulas ni consultar enlaces |
| PDF escaneado o mixto | OCR incluido: procesar por página; conservar texto nativo legible y aplicar OCR donde falte texto utilizable | Página, bloque y coordenadas si el motor las devuelve |
| PNG, JPEG, WebP | OCR incluido para imagen estática; no inferir texto inexistente ni interpretar otros fotogramas como leídos | Imagen/bloque y coordenadas reales |
| URL HTTP(S) con HTML legible | Captura puntual y extracción del cuerpo legible; no ejecutar JavaScript ni seguir enlaces/recursos de la página | URL original/final, captura y encabezado/bloque |
| URL HTTP(S) con descarga de formato admitido | Capturar bytes y utilizar el mismo extractor/OCR de archivos propios | URL/captura más localizador del formato |

DOC/XLS antiguos, archivos con macros, paquetes comprimidos generales y documentos cifrados no se declaran compatibles en este borrador. Si un formato no se analiza, la UI lo identifica antes de generar; descargarlo o visualizarlo no cuenta como haberlo leído. **Q-02 respondida: OCR incluido.** Una página borrosa, ilegible, cifrada o fuera del presupuesto conserva su limitación; el motor no completa huecos con texto inventado. Las páginas mixtas registran por separado extracción nativa/OCR, evitando duplicar ambos textos. No se promete leer texto incrustado en imágenes dentro de DOCX/XLSX en esta entrega; se inventariará como componente omitido si existe. OCR reconoce texto: no implica descripción semántica de imágenes, interpretación visual de diagramas ni comprensión de gráficos sin evidencia textual.

Presupuestos iniciales propuestos:

- Un archivo por petición, hasta **20 MiB** de bytes originales, nombre de hasta 180 puntos de código. Veinte fuentes propias activas por caso **sumando archivos y URLs**, sesenta versiones/capturas retenidas y 200 MiB totales de originales capturados por caso. Un registro URL ocupa una fuente; cada intento explícito de captura ocupa una versión. Conflicto explicable al alcanzar capacidad, sin borrar versiones automáticamente.
- Extracción hasta 2 MiB de texto UTF-8 y 500.000 caracteres por versión. PDF hasta 200 páginas; XLSX hasta veinte hojas y 50.000 celdas no vacías. DOCX/XLSX: hasta 80 MiB descomprimidos y 2.000 entradas de paquete. Rebasar un límite produce `partial` con cobertura, no `ready` completo.
- Fragmentos de hasta 2.000 caracteres y 800 fragmentos por versión. Límites cortan en fronteras del formato cuando es posible; lo omitido queda contado. Ningún localizador debe prometer precisión que el extractor no conserve.
- OCR: hasta cincuenta páginas por versión dentro de las 200 páginas PDF; máximo veinte megapíxeles por imagen/página rasterizada y 120 s acumulados de OCR por trabajo. Idiomas iniciales español/inglés, según packs efectivamente instalados. No se inventa idioma detectado ni puntuación de confianza; si el motor no los ofrece quedan `null`. Los límites son máximos de operación, no promesa de completar cincuenta páginas en ese plazo; lo pendiente queda `partial` y contado.
- Un extractor activo y una cola acotada a veinte trabajos por proceso; extracción nativa hasta 60 s y OCR hasta 120 s, con techo total de 180 s por versión. La memoria/CPU del worker se fijan y prueban en CP3, antes de elegir dependencia. El `/tmp` actual de 16 MiB no basta para este contrato y debe redimensionarse de manera explícita.
- URL de hasta 4.096 caracteres; máximo tres redirecciones HTTP y ocho alias DNS por resolución. Captura de hasta 20 MiB de bytes recibidos **y** descomprimidos; para HTML, límite adicional de 5 MiB descomprimidos. Plazo total 30 s incluyendo resolución/redirecciones/lectura, conexión hasta 10 s y espera sin bytes hasta 5 s. Una captura activa por proceso, dentro de la misma cola de veinte; no rastreo recursivo.
- Presupuestos del perfil Hermes sin aumento: no enviar archivos completos ni equiparar «extraído» con «incluido/leído». Recuperación del diagnóstico permanece en 16.000 bytes y la documental en su presupuesto actual.

Estos límites fueron aprobados como contrato de producto/operación. Las capacidades y versiones efectivamente verificadas constan en ADR-009 y CP4.

## 4. Arquitectura y persistencia propuestas

Usar una bóveda propia bajo el volumen V4, con originales inmutables identificados por SHA-256 y una versión explícita por archivo. Mantener el manifiesto pequeño y los recibos en el expediente; originales y fragmentos en almacenamiento de archivos separado. El navegador recibe IDs opacos, nunca rutas ni claves de almacenamiento.

Propuesta de ubicación interna, no contrato público: `context-files/<caseId>/<fileId>/<version>/`. El store valida pertenencia y tipos antes de resolver cualquier ruta; se reutiliza el patrón de escritura temporal y renombre. Primero se publica un original íntegro; después se incorpora su manifiesto mediante la escritura serializada del caso. Una caída entre ambas operaciones puede dejar un original huérfano, pero nunca una versión aparentemente lista sin bytes. CP3 debe incluir recuperación de huérfanos y consistencia de los fragmentos, sin borrado de contenido referenciado.

La extracción binaria y OCR necesitan código y dependencias nuevos. **Decisión arquitectónica propuesta:** worker acotado fuera del proceso HTTP, sin red, credenciales ni herramientas de Hermes, con entrada de solo lectura y salida de fragmentos/manifiesto validada. CP3 comparará extractores PDF/DOCX/XLSX, HTML legible y OCR compatibles con el runtime, licencia, localizadores, idiomas y límites de recursos. No se elige ni se afirma instalado un servicio o paquete concreto. Un worker propio del despliegue permite resolver la extracción sin obligar a contratar un servicio externo; un proveedor externo requeriría decisión y contrato de datos separados.

La captura URL se ejecuta en un componente de red acotado separado del extractor. Recibe una URL validada y un identificador de trabajo; entrega bytes/manifiesto verificables a la bóveda. Su egress se limita a la política de la sección 6.1. El extractor/OCR permanece sin red y no abre referencias HTML, XML, paquetes Office ni enlaces PDF. No se amplían las herramientas de red del perfil Hermes.

El grafo de procedencia inicial no exige Neo4j, Graphify ni base vectorial. Se puede persistir/proyectar como datos JSON limitados a un expediente y recorrer con índices en memoria. Eso no implementa todas las capacidades mencionadas en el plan Graphify. Si se exige Graphify como motor, debe evaluarse como integración adicional con autorización, versiones y evidencia de despliegue.

## 5. Modelos exactos propuestos

Las formas siguientes son DTO y contratos **nuevos propuestos**, no exports existentes. Todos los objetos rechazan campos desconocidos. UUID, SHA-256, ISO-8601, enteros no negativos y enums se validan en servidor. `null` se usa en los campos enumerados que aún no tengan valor.

```text
ContextFile = {
  id: UUID, caseId: UUID, name: string, createdBy: actorId, createdAt: ISO8601,
  activeVersion: integer, versions: [ContextFileVersion]
}
ContextFileVersion = {
  version: integer, sourceId: string, originalHash: SHA256, sizeBytes: integer,
  mediaType: string, createdBy: actorId, createdAt: ISO8601,
  extractionJobId: UUID,
  status: queued|extracting|ready|partial|unsupported|failed|interrupted,
  extractedHash: SHA256|null, extractor: {id:string,version:string,configHash:SHA256}|null,
  fragmentCount: integer, coverage: ExtractionCoverage, errorCode: string|null
}
ContextUrl = {
  id:UUID, caseId:UUID, name:string, originalUrl:string,
  createdBy:actorId, createdAt:ISO8601, activeVersion:integer,
  captures:[ContextUrlCapture]
}
ContextUrlCapture = {
  version:integer, sourceId:string, originalUrl:string, finalUrl:string|null,
  redirectChain:[string], requestedBy:actorId, requestedAt:ISO8601,
  capturedAt:ISO8601|null, captureJobId:UUID,
  status:queued|capturing|extracting|ready|partial|requires-access|unsupported|failed|interrupted,
  httpStatus:integer|null, mediaType:string|null, sizeBytes:integer,
  originalHash:SHA256|null, extractedHash:SHA256|null,
  extractor:{id:string,version:string,configHash:SHA256}|null,
  fragmentCount:integer, coverage:ExtractionCoverage, errorCode:string|null
}
ExtractionCoverage = {
  unit: character|page|paragraph|cell|image|block, discoveredUnits: integer|null,
  processedUnits: integer, omittedUnits: integer|null, limitations: [string],
  ocr:{engineId:string|null,engineVersion:string|null,configuredLanguages:[string],
       processedUnits:integer,failedUnits:integer,omittedUnits:integer,units:[OcrUnit]}
}
OcrUnit = {
  ordinal:integer, method:native|ocr|native-and-ocr,
  status:read|no-text|failed|omitted, language:string|null,
  confidence:{value:number,min:number,max:number,metric:string}|null
}
ContextFragment = {
  id: string, sourceId: string, version: integer, originalHash: SHA256,
  extractedHash: SHA256, ordinal: integer, text: string, textHash: SHA256,
  ocrUnitOrdinal:integer|null,
  locator: {kind:lines|json-pointer|csv-cells|pdf-page|docx-paragraph|docx-table|xlsx-range|ocr-image|html-block,
            label:string, start:integer|null, end:integer|null,
            box:{x:number,y:number,width:number,height:number,
                 imageWidth:integer,imageHeight:integer}|null}
}
ContextSelection = {
  revision: integer, selectedSourceIds:[string], updatedBy:actorId, updatedAt:ISO8601
}
ContextRunBinding = {
  selectionRevision: integer, functionalHash: SHA256, catalogHash: SHA256,
  scopeHash: SHA256,
  sources:[{id:string,version:string|integer,contentHash:SHA256,
            originalHash:SHA256|null,extractedHash:SHA256|null}],
  manifestHash:SHA256, fragmentIds:[string], retrievalVersion:string,
  graphId:UUID|null, graphHash:SHA256|null
}
ContextJob = {
  id:UUID, caseId:UUID, kind:capture|extract|analyze,
  fileId:UUID|null, urlId:UUID|null, version:integer|null, diagnosisJobId:UUID|null,
  requestedBy:actorId, createdAt:ISO8601, startedAt:ISO8601|null,
  finishedAt:ISO8601|null,
  status:queued|running|completed|partial|requires-access|unsupported|failed|obsolete|interrupted,
  stage:queued|capturing|extracting|ocr|selecting-evidence|analyzing|building-graph|finished,
  processedUnits:integer|null, totalUnits:integer|null,
  inputHash:SHA256, graphId:UUID|null, errorCode:string|null
}
```

`sourceId` de archivo/captura corresponde a una versión concreta; por ejemplo `FILE-<uuid>-v1` o `URL-<uuid>-v1`, generado por servidor. Un registro URL empieza con `activeVersion=0`, sin capturas y fuente `URL-<uuid>-v0` de cobertura no leída; su `contentHash` es el hash de metadatos estables de registro, no un supuesto hash remoto. Cada captura explícita reserva una versión consecutiva; `originalHash` se calcula sobre los bytes completos almacenados después de descompresión de transporte, y `capturedAt` solo existe tras recibirlos/verificarlos. URL original/final, fecha, hash y localizadores aparecen en las citas de capturas. Un registro o fallo sin bytes completos tiene `originalHash=null`, ningún fragmento y ninguna lectura declarada.

`fragment.id` es estable dentro de la versión de fuente y de la versión/configuración del extractor. `box` contiene coordenadas reales en píxeles del raster indicado, validadas dentro de sus dimensiones; `null` si el motor no las ofrece. `OcrUnit.confidence` conserva valor, escala y nombre de métrica reportados por el motor; no expresa certeza de un hecho ni se fabrica a partir del texto. Los idiomas configurados no se presentan como idiomas detectados. La captura conserva metadatos OCR aunque solo algunos fragmentos quepan en el contexto Hermes.

La selección se hace entre fuentes ofrecidas por el servidor para ese caso; no acepta URLs crudas ni IDs externos en ese endpoint. La ficha humana y las decisiones confirmadas siguen siendo contexto base obligatorio. La selección opcional cubre documentos propios, URLs registradas/capturadas y fuentes Azure del expediente.

Una sustitución crea otra versión y conserva la anterior. Si la versión anterior estaba seleccionada, se sustituye explícitamente en la selección por la nueva y aumenta `selection.revision`; la respuesta informa el cambio. Una nueva carga queda seleccionada inicialmente, con estado pendiente visible. Excluir cambia la selección, conserva original/historial y no equivale a borrado.

Registrar una URL la deja inicialmente seleccionada como **Registrada · sin capturar**, sin actividad de red. **Capturar/Actualizar** reserva su nueva versión y sustituye en la selección la versión anterior si estaba seleccionada; queda pendiente visible durante el trabajo. Un intento fallido o `requires-access` no vuelve silenciosamente a la captura anterior. Esta se conserva y puede elegirse explícitamente como captura histórica, mostrando su fecha. Una nueva captura con bytes idénticos sigue siendo una nueva comprobación fechada; puede reutilizar extracción por hash/configuración dentro del caso, sin borrar la procedencia de ninguna versión.

El manifiesto de ejecución congela versiones, extracción, selección y permisos antes de la inferencia. El texto enviado mantiene fragmentos exactos y cobertura. Los cambios operativos del job no cambian por sí solos la identidad del contenido ni provocan nuevas inferencias.

## 6. HTTP propuesto

Base `/dashboard/onboarding-v4/api`. Los endpoints de archivos/contexto siguientes son nuevos. Todos requieren sesión, resolución `catalog.resolve`, pertenencia al caso y, para escribir, rol editor existente y Origin válido.

| Método y ruta | Entrada exacta propuesta | Resultado |
|---|---|---|
| `GET /cases/:id/context` | Sin body | `{caseRevision,selection,files,urls,sources,jobs,currentGraphId,coverage}`; `sources` contiene los IDs/versiones elegibles y cobertura, nunca rutas |
| `POST /cases/:id/context/files` | Multipart con exactamente `metadata` JSON `{expectedRevision,clientRequestId,name}` y `file` binario | `202 {caseRevision,file,job,selection}`; persiste original y encola extracción, sin inferencia |
| `POST /cases/:id/context/files/:fileId/versions` | Mismo multipart | `202` con versión nueva y cambio de selección explícito |
| `GET /cases/:id/context/files/:fileId/versions/:version/content?mode=preview\|download` | Solo `mode` | Bytes autorizados; mismas reglas MIME/preview/nombres que visor, usando original local |
| `POST /cases/:id/context/selection` | `{expectedRevision,clientRequestId,selectedSourceIds}` | `200 {caseRevision,selection}` |
| `POST /cases/:id/context/files/:fileId/versions/:version/retry` | `{expectedRevision,clientRequestId}` | `202 {caseRevision,job}`; reintento explícito de extracción fallida/interrumpida, sin otra versión del original |
| `POST /cases/:id/context/urls` | `{expectedRevision,clientRequestId,name,url}` | `201 {caseRevision,url,selection}`; registra sin consultar la red |
| `POST /cases/:id/context/urls/:urlId/captures` | `{expectedRevision,clientRequestId}` | `202 {caseRevision,url,capture,job,selection}`; captura/actualización explícita, nueva versión |
| `GET /cases/:id/context/urls/:urlId/captures/:version/content?mode=preview\|download` | Solo `mode` | Contenido **ya capturado** autorizado; nunca vuelve a consultar la URL |
| `POST /cases/:id/context/analyze` | `{expectedRevision,clientRequestId,allowPartial}` | `202 {caseRevision,job}` o `200` con análisis vigente reutilizado; no duplicar trabajo |
| `GET /cases/:id/context/jobs/:jobId` | Sin body | `{job,caseRevision}` |
| `GET /cases/:id/context/graphs/:graphId` | Query opcional exacta `{sourceId,cursor}`, sin body | `ContextGraph` autorizado con página visible; sin descargar automáticamente originales |

`sources` del primer endpoint tiene forma exacta `{id,kind,name,version,contentHash,status,selected,selectable,coverage}`, con `kind=case-field|azure|file|url`, `status=registered|ready|partial|pending|requires-access|unsupported|failed`, `coverage={partial:boolean,limitations:[string]}`. `selectable=false` identifica contexto humano obligatorio. `caseRevision` es la revisión actual del expediente. `jobs` son los trabajos visibles del expediente con los límites del historial vigentes. Una captura HTML ofrece preview del texto extraído escapado; su HTML original solo se descarga como adjunto `application/octet-stream`, nunca se ejecuta o inserta en el origen de V4.

`allowPartial=false` rechaza analizar con fuentes seleccionadas registradas sin capturar, pendientes, que requieren acceso, fallidas, no compatibles o parciales: `409 context-not-ready`, lista de IDs y estados. `true` es una aceptación explícita visible; procesa solamente evidencia disponible y conserva los huecos. No inicia capturas de red ni OCR que no se hayan solicitado/reservado y no espera indefinidamente ni afirma que la fuente pendiente se leyó.

La generación existente recibe la ampliación propuesta `{expectedRevision,executionId,purpose,includeSummary,contextSelectionRevision,allowPartial}`; el servidor captura la selección guardada y rechaza revisión distinta. Para `enrich`, enlaza el diagnóstico/grafo vigente de ese contexto o produce el diagnóstico previo mediante el flujo existente; registra su ID en la ejecución documental. El popup muestra qué fuente quedó fuera y el alcance efectivamente leído. No se inventan fases si no existe ese enlace observable.

Mismo `clientRequestId` y contenido devuelve el mismo recibo autorizado; contenido distinto devuelve 409. En upload, la identidad incluye SHA-256 calculado mientras se recibe el archivo. Revalidar revisión/ACL antes de incorporar el manifiesto; un upload rechazado no deja una fuente activa. Reautorización al consultar job/grafo y antes de servir bytes o guardar salida. Los errores conservan `{error:{code,message}}`, con `details` propuesto limitado a IDs/estados autorizados para `context-not-ready`.

No se propone borrado irreversible en esta entrega. Reemplazar y excluir cubren el flujo solicitado; la política de eliminación/retención permanente debe quedar definida antes de habilitar una acción destructiva.

### 6.1. Política concreta propuesta de captura URL

El capturador solo hace `GET` a un destino cuya lectura solicitó un editor del caso. No acepta método, headers, cookies, proxy, cuerpo o credenciales proporcionados por el cliente. Registrar/capturar no amplía los permisos de V4 ni autoriza al modelo a navegar por otros enlaces.

1. **Sintaxis/origen:** analizar mediante un parser de URL, aceptar exclusivamente `http`/`https` con puertos efectivos 80/443 respectivamente y hostname DNS normalizado. Rechazar userinfo, caracteres de control, hosts vacíos/ambiguos, literales IP y formas numéricas alternativas; no aceptar `file:`, `ftp:`, `data:`, `javascript:` ni otros esquemas. Conservar fragmento como referencia original, sin enviarlo al servidor. No admitir credenciales embebidas en userinfo ni parámetros explícitos de contraseña/token/API key/firma; enlaces de acceso firmado requieren una integración explícita, no el lector público. La URL completa y sus parámetros son datos del caso, nunca logs públicos.
2. **Destino autorizado:** denegar localhost, dominios/alias internos, single-label y sufijos reservados locales; lista explícita de hosts de la propia aplicación, administración y servicios del despliegue. Resolver toda cadena CNAME hasta el límite y todos los registros A/AAAA. Rechazar si cualquier dirección resuelta es loopback, privada, link-local, multicast, reservada/no enrutable globalmente o equivalente IPv4 encapsulado en IPv6; incluye endpoints de metadatos de nube. Un hostname público que aliasa o resuelve a destino bloqueado también se rechaza.
3. **Conexión:** fijar la conexión a una de las IP públicas aprobadas en esa resolución; no permitir que el cliente HTTP vuelva a resolver por su cuenta. Verificar la IP remota efectiva y conservar hostname original para Host/SNI y validación TLS. Cada reconexión debe reutilizar una IP aprobada o repetir validación completa; nunca caer a DNS/proxy ambiental sin revisar. Egress del componente de captura deniega adicionalmente redes locales, control/administración y metadatos, aun si falla el filtro de aplicación. CP3 debe demostrar estos controles en el transporte elegido; una validación de cadena URL sola no cumple.
4. **Redirecciones:** desactivar seguimiento automático. Aceptar como máximo tres respuestas 301/302/303/307/308, resolver `Location` contra la URL actual y volver a aplicar todas las reglas sintaxis/DNS/IP/egress en cada salto, incluso si cambia el hostname. No permitir downgrade HTTPS→HTTP. Nunca reenviar Authorization, cookies de V4/Azure, cookies recibidas, Referer del expediente ni headers de sesión. Registrar solo la cadena validada bajo ACL; un destino bloqueado termina el trabajo sin consultarlo. Estas medidas y la revisión de todos los A/AAAA siguen el enfoque de [prevención de SSRF de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
5. **Respuesta/presupuesto:** aceptar contenido completo de HTTP 200 dentro de los límites de bytes, tiempo y tipo. Contar bytes recibidos y descomprimidos durante streaming; no confiar solo en Content-Length, extensión o Content-Type. Verificar firma/tipo antes del extractor; si el HTML declara una descarga pero los bytes son otra cosa, reportar el tipo real o rechazarlo. Una lectura cortada no se guarda como original íntegro. Los límites sobre originales, contenido descomprimido y procesamiento se apoyan en la [guía de carga de archivos de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
6. **Acceso/HTML:** ante 401/403 o una página/redirección de autenticación identificada, terminar como `requires-access`; no resolver CAPTCHA ni intentar login, cookies o bypass. Una página sin texto legible porque depende de JavaScript queda `unsupported` con código `url-unreadable`, no se presenta como documento analizado. Extraer texto del cuerpo HTML sin ejecutar scripts, cargar CSS/frames/imágenes, obedecer meta-refresh ni seguir hipervínculos. Descargar un PDF escaneado o PNG/JPEG/WebP directamente enlazado sí pasa al OCR aislado ya incluido.
7. **Persistencia/citas:** guardar original completo verificado, originalUrl/finalUrl, capturedAt, versión y hash bajo ACL; texto y fragmentos son derivados con sus propios hashes. No convertir una URL en una fuente viva durante diagnóstico/enriquecimiento. Consultar estado, abrir grafo o volver a generar usa la captura guardada; únicamente **Capturar/Actualizar** vuelve a consultar Internet. Una revocación de acceso al caso cancela o impide publicar la captura y sus derivados.

Los filtros no prometen acceso a todos los portales públicos ni conocimiento de si una persona tiene permisos fuera de V4. La UI distingue **Registrada**, **Capturando**, **Requiere acceso**, **Sin texto legible**, **Parcial** y **Lista**, y permite excluir/reemplazar la fuente o cargar una copia autorizada. Se registra un motivo estable sin volcar HTML privado, URLs con parámetros sensibles ni detalles de la red interna en errores.

## 7. Jobs observables y reanudación

La extracción comienza como trabajo determinista tras almacenar el original subido o capturado. OCR es parte de ese trabajo cuando el formato/página lo requiere; la UI muestra nombre, estado, páginas nativas/OCR, fallos y límites realmente observados. Solo muestra contadores, idioma detectado y métrica de confianza si el extractor los devuelve; no usa porcentajes de avance o certeza ficticios.

Una URL registrada no encola ninguna consulta. Capturar/Actualizar crea un job `kind=capture`, con etapas observadas `capturing → extracting → ocr` según corresponda y sin inferencia Hermes. Al terminar guarda la versión y cobertura. Las etapas no aplicables se omiten, no se simulan. Un trabajo interrumpido de red se reintenta solo mediante otra captura explícita; una versión anterior sigue disponible como histórica, sin afirmar que representa el estado actual de Internet.

**Analizar contexto** es una acción explícita que reutiliza `diagnosis-service` y su forma validada de hallazgos/preguntas. No añade otro modelo que afirme hechos. El wrapper `ContextJob` guarda `diagnosisJobId` y binding; «Analizando con Hermes» solo aplica mientras ese trabajo está activo. `building-graph` corresponde a construcción determinista posterior con salida validada, no otra inferencia. Si hay diagnóstico actual para el mismo binding, se reutiliza y se construye/proyecta el grafo sin nueva llamada.

Al reiniciar, un extractor a medio terminar queda `interrupted`; se permite reintento explícito con original íntegro. Una inferencia interrumpida no se reenvía automáticamente. La recuperación de pantalla consulta el mismo job/ejecución. Error de red se muestra como estado desconocido hasta consultar; no equivale a fallo confirmado.

La deduplicación es por expediente y hash+versión de extractor/configuración. No exponer si otro caso contiene el mismo archivo. Ningún cache evita revisar los permisos actuales.

El reintento usa la misma versión/configuración de extractor reservada por el job y solo aplica a una extracción sin resultado final. No sobrescribe fragmentos de una extracción lista. Un cambio posterior de extractor/configuración exige una nueva versión de análisis/archivo con binding propio y conserva la previa; ese reprocesamiento masivo no está incluido en el flujo de reintento.

## 8. Grafo de procedencia y recuperación para enriquecer

```text
ContextGraph = {
  schema:'onboarding.v4.context-graph.v1', id:UUID, caseId:UUID,
  createdAt:ISO8601, createdBy:actorId, inputHash:SHA256,
  diagnosisId:UUID|null, binding:ContextRunBinding,
  nodes:[GraphNode], edges:[GraphEdge], graphHash:SHA256,
  coverage:{partial:boolean,unreadSourceIds:[string],omittedFragmentCount:integer,
            limitations:[string]}, current:boolean,
  page:{sourceId:string|null,nextCursor:string|null,totalNodes:integer,totalEdges:integer,
        omittedNodes:integer,omittedEdges:integer}
}
GraphNode = {
  id:string, kind:case|source|fragment|finding|review-point|question|area|person,
  label:string, entityId:string, version:string|integer|null,
  basis:recorded|ai-proposed|human-confirmed,
  sourceRefs:[string], locator:string|null, excerpt?:string
}
GraphEdge = {
  id:string, from:string, to:string,
  kind:contains|fragment-of|cites|suggested-area|adopted-as|assigned-area|assigned-person,
  basis:recorded|ai-proposed|human-confirmed,
  provenance:{recordId:string,recordHash:SHA256,sourceRefs:[string]}
}
```

Nodos/aristas se construyen desde registros existentes y citas validadas, no desde nombres de archivos. `contains` vincula caso/fuentes y resultados que realmente pertenecen al caso. `fragment-of` conecta fragmento con versión de fuente. Una captura URL es un nodo de fuente propio; conserva original/final, fecha y hash a través de su `entityId/version`, y un registro sin captura no tiene fragmentos ni citas de lectura. Fragmentos OCR citan página/imagen real y conservan su cobertura/limitaciones. `cites` va del hallazgo/punto/pregunta al fragmento/fuente efectivamente referido. `adopted-as` exige recibo real de punto→pregunta; asignaciones salen del estado de preguntas existente. Las áreas/personas se proyectan solo si son visibles por el directorio autorizado.

`suggested-area` representa únicamente el `areaId` explícito y validado de un punto/pregunta candidata del resultado. Su basis es ai-proposed y la UI la etiqueta Área propuesta con trazo discontinuo. No implica asignación guardada ni permite sugerir personas por inferencia. `assigned-area` y `assigned-person` requieren el registro vigente de una pregunta incorporada y su acción humana.

Los puntos privados de una propuesta solo son visibles para su autor; al adoptar se muestra la pregunta compartida y su procedencia autorizada. El grafo compartido de análisis no puede publicar puntos, chats o borradores privados. El grafo histórico es inmutable; cambios de preguntas/asignaciones generan una proyección/versionado nuevo, no modifican el binding de una inferencia anterior. `current` se calcula, no se confía a un valor guardado.

El vínculo entre hallazgo y punto no se deduce por proximidad semántica: ambos pueden citar el mismo fragmento. Solo se agregaría una arista directa si el contrato del resultado guarda una referencia explícita validada. `known` del diagnóstico se etiqueta como hallazgo IA con evidencia, no `human-confirmed`. Contradicciones propuestas no son conflictos demostrados por el sistema. Sin cita se muestra la limitación; no fabricar un nodo de evidencia.

**Recuperación efectiva propuesta, anterior a la llamada documental:**

1. Resolver permisos y selección; verificar hashes, versiones y estado del grafo/diagnóstico. Tomar únicamente las fuentes del expediente (`caseOnly:true`), incluidas sus capturas URL y texto OCR ya guardados. No consultar nuevamente Internet ni confundir el dominio remoto con otro ámbito de autorización.
2. Formar una consulta acotada con necesidad, título, sección, preguntas pendientes y decisiones humanas vigentes.
3. Seleccionar fragmentos mediante búsqueda textual determinista sobre el texto extraído. Dar prioridad acotada a los fragmentos citados por hallazgos/preguntas vigentes recorriendo `cites → fragment-of`; resolver siempre la versión original. Desempatar establemente por sourceId/ordinal. Registrar versión del algoritmo y razón de selección (`text-match` o `graph-citation`).
4. Distribuir el presupuesto entre fuentes seleccionadas y contexto humano; no permitir que la primera fuente consuma todo sin dejar constancia. Los derivados sirven como guía, nunca sustituyen evidencia original. Fragmentos realmente enviados quedan en `ContextRunBinding.fragmentIds` y manifiesto con texto/hash/localizador.
5. Entregar esos fragmentos a las herramientas autorizadas del perfil. Validar citas contra IDs presentes **y** leídos, como hace el diagnóstico actual. Si no caben todos, devolver cobertura parcial con conteos de fuentes/fragmentos omitidos.
6. Incorporar al grafo los puntos del resultado y, después de adopción humana, sus preguntas. El enriquecimiento no requiere cargar todos los nodos en pantalla ni enviar el JSON visual completo al modelo.

Límite inicial de proyección visible: 300 nodos/600 aristas por página con expansión por fuente. Sin `sourceId`, el GET entrega la vista resumida del caso, fuentes, hallazgos y preguntas; con `sourceId`, incluye sus fragmentos y los extremos necesarios de aristas. `cursor` es opaco, emitido por servidor y ligado al mismo grafo/filtro; rechaza un cursor de otro caso o versión. `page` informa los totales y omisiones de la proyección autorizada, y las aristas de cada página tienen ambos extremos visibles. El servidor conserva el conjunto autorizado de fragmentos y recupera sobre él: el límite del dibujo no recorta silenciosamente el índice. `graphHash` corresponde al grafo persistido completo antes de paginar; no se usa como supuesto hash de la página. El binding de creación refiere al grafo previo utilizado o `null`, nunca contiene su propio hash circularmente.

No se proponen enlaces semánticos nuevos `supports/causes/related-to` sin evidencia explícita ni integración de repositorios en esta entrega. Si se piden, necesitan un tipo de inferencia, fuente, revisión y contrato propio. No se usan porcentajes de certeza inventados.

Concreción CP3 del inspector ya aprobado: nodos `fragment` incluyen `excerpt` con texto exacto de ese fragmento, hasta2000 caracteres. Permite mostrar la evidencia al seleccionarlo sin inventar un endpoint o contenido; se aplica autorización antes de entregar texto. Otros tipos de nodo no incluyen este campo. La vista lo escapa como texto y muestra localizador/versión. Cumple el alcance aprobado en AC-13.

## 9. Invalidación y compatibilidad

Añadir `contextDependencyHash` a los bindings V4 v2 de diagnóstico, resumen revisado y propuesta documental. Se deriva de selección, versiones/hash originales, identidad/fecha de captura URL, extracción/OCR/configuración y fragmentos elegibles; no solo del nombre del archivo o texto de la URL. Modificar `diagnosisInputHash` para incluirlo: actualmente depende únicamente del funcional/preguntas y no detectaría un upload/captura por sí solo.

- Cargar/capturar/seleccionar/reemplazar/excluir una fuente cambia contexto efectivo y vuelve obsoletos diagnóstico, grafo y propuestas dependientes. La extracción/OCR que pasa de pendiente a disponible también cambia el binding efectivo. Refrescar URL reserva una nueva captura; una página que cambió fuera de V4 no se detecta ni invalida por sí sola hasta una captura explícita.
- Una extracción en ejecución no sobrescribe resultados ligados a una versión anterior. Una generación que termina después de cambiar su binding se guarda como `obsolete` y no permite aplicar puntos desde esa salida.
- `current` y adopción revalidan selección, hashes, permisos, directorio y dependencias. Una simple relectura o polling no reactiva un resultado obsoleto ni genera otro automáticamente.
- Preguntas ya incorporadas conservan identidad, responsables, respuestas e historial. Sus referencias apuntan a versiones inmutables y muestran evidencia sustituida/excluida; no borrar preguntas. Si una decisión/confirmación depende de una fuente sustituida, el contrato debe extender el mecanismo vigente de reconciliación/reconfirmación, sin atribuir validez a evidencia ya cambiada.
- Excluir de la siguiente inferencia no revoca el acceso a una fuente histórica del propio expediente. Revocar acceso al caso sí impide ver archivo, job, grafo y salida. No mostrar derivados cuya autorización ya no se pueda demostrar.
- Propuestas v1 y casos sin archivos se siguen leyendo; no fabricar graph/bindings históricos. Los hashes v1 mantienen su semántica; la nueva dependencia se aplica de forma versionada a contratos v2. V2/V3 y dashboard legacy no cambian.

## 10. Decisiones mínimas antes de CP3

1. **Preferencia de formatos ya resuelta:** PDF digital/DOCX/XLSX/texto, OCR para PDF escaneado/mixto y PNG/JPEG/WebP, y URLs. Ratificar como parte del contrato completo el alcance de extracción, localizadores y presupuestos propuestos; no volver a preguntar si se incluye OCR.
2. Aceptar archivos compartidos dentro del expediente, originales/versiones conservados y exclusión reversible; sin publicación global ni borrado irreversible.
3. Aceptar grafo de procedencia utilizado por recuperación y hallazgos IA citados; indicar si se exige adicionalmente el producto Graphify o inferencias semánticas nuevas.
4. Aceptar análisis explícito, extracción/OCR al subir o capturar, captura/actualización URL explícitas, selección antes de generar, aceptación explícita de cobertura parcial y obsolescencia cuando cambian fuentes. La captura pública no incluye autenticación externa ni navegación automática.
5. Ratificar arquitectura de extractor/OCR aislado y capturador con egress acotado; cerrar en CP3 dependencia, versión, licencia, idiomas, transporte con DNS/IP fijada, límites CPU/memoria/temporal, fixtures y operación. Eso requiere ADR y contrato de los componentes antes de código; no afirmar que el nodo web actual ya lo soporta ni elegir un servicio externo sin autorización.

Validación requerida al implementar: fixtures sintéticos por formato (PDF nativo/escaneado/mixto/cifrado, imagen legible/borrosa, DOCX tablas y XLSX fórmulas), OCR parcial/idioma/confianza ausente, HTML legible y enlace directo a archivo/OCR, registro sin consulta, acceso requerido sin credenciales, DNS con A/AAAA mixtos, alias a privado, cambio DNS entre resolución/conexión, redirects a metadata/localhost/administración, límites de bytes descomprimidos, timeout, captura actualizada durante generación, reintentos idempotentes, sustitución durante ejecución, fuente excluida fuera del contexto, citas a captura/fragmento original, recuperación influida por aristas reales, no duplicación de preguntas, ACL revocada durante captura/extracción/lectura, aislamiento del worker y evidencia RED→GREEN. No ejecutar inferencias reales ni cambios productivos como parte de este borrador.

## Aclaraciones de implementación aprobada

`currentGraphId` identifica la proyección más reciente disponible del expediente. Su nombre no garantiza que la inferencia siga vigente: `GET graph.current` calcula esa vigencia, y la UI muestra el aviso de grafo anterior cuando corresponde. Guardar una asignación crea una proyección nueva con la asignación real y conserva el binding de la inferencia anterior; no ejecuta una inferencia adicional por ese solo cambio.

El inspector recibe `GraphNode.excerpt` únicamente para fragmentos verificados y autorizados (hasta 2.000 caracteres); la UI lo presenta como texto, junto al localizador.
