# Historia Enriquecida: Gestión de archivos y enlaces SharePoint en contexto V4

**Readiness:** EN REVISION
**ID:** HU-V4-SHAREPOINT-CONTEXT-20261201
**Solicitante:** Responsable de producto, usuario de esta conversación
**Product Owner (aprueba):** Responsable de producto solicitante
**Enriquecido por:** Codex, con investigación de código y documentación primaria Microsoft
**Fecha:** 2026-12-01
**Version:** v2

Expediente de propuesta, no autorización de implementación. Los criterios, escenarios, datos y diseño requieren aprobación del PO; CP2 todavía no está aprobado. El enlace de ejemplo no fue accesible por el lector web y no se obtuvo su contenido. No se leyeron credenciales ni documentos corporativos. Los ejemplos de este expediente son ficticios.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** Permitir importar documentos autenticados de SharePoint con la propia identidad Microsoft y gestionar Actualizar y Eliminar en «Archivos del requerimiento» para archivos propios, URLs, SharePoint y adjuntos Azure. La lectura completa permite incorporar la importación SharePoint; una actualización conserva la versión efectiva anterior hasta tener un reemplazo utilizable. Eliminar afecta solo a V4 y conserva el original remoto, conforme a la respuesta del solicitante en Q-02.
- **Por que ahora:** El solicitante necesita usar enlaces que requieren sesión. El capturador actual solo consulta URLs públicas; la sesión V4 identifica al usuario, pero no conserva tokens de lectura de Microsoft Graph.
- **Costo de no hacerlo:** El enlace puede terminar en una pantalla de ingreso o en «Requiere acceso», sin aportar el documento que el equipo esperaba analizar.
- **Alternativa mas barata considerada:** Descargar el archivo mediante la sesión autorizada en SharePoint y adjuntarlo manualmente en V4. Este flujo ya existe, pero obliga a salir del requerimiento y repetir una operación que el solicitante quiere completar desde el enlace.

## 2. Historia

Como integrante con permiso de edición y acceso al requerimiento y al documento, quiero importar enlaces autenticados de SharePoint y actualizar o eliminar las fuentes de «Archivos del requerimiento», para mantener un contexto trazable y vigente sin duplicar documentos ni alterar silenciosamente sus orígenes.

- **Problema actual:** La cookie V4 no es un token Graph. El lector público no hereda la sesión del navegador y una página de autenticación no es el contenido del documento.
- **Metrica de exito:** En los escenarios aceptados, una importación autorizada y completamente legible produce una única captura, evidencia extraída y selección efectiva en el caso correcto; una lectura parcial, denegada o cancelada no se incluye silenciosamente. Actualizar preserva la versión efectiva hasta completar o confirmar el reemplazo. Eliminar retira la fuente activa en V4 sin resurrección por jobs o refresh, sin escrituras remotas y sin anunciar éxito antes de verificar el resultado. Cero credenciales o URLs de descarga preautenticada en respuestas públicas, prompts, grafo o logs de prueba. Métricas propuestas, pendientes del PO.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Solicitudes anonimizadas de esta conversación: «este link necesita sesion y si es de este tipo descarga y agrega al contexto» y «agrega en el crud de Archivos del requerimiento la opcion de eliminar o actualizar»; respuesta de alcance: «Solo de V4; conservar el original (recomendado)» | Conservar la importación SharePoint y ampliar gestión de todas las fuentes; eliminación únicamente local confirmada |
| Diseno (mockup, prototipo, wireframe) | Parcial | [Wireframe propuesto](../features/2026-12-01-onboarding-v4-sharepoint-context/design/wireframe.html) y [flujo propuesto](../features/2026-12-01-onboarding-v4-sharepoint-context/design/flow.md) | Presentar el paquete Borrador antes de aprobar CP2 |
| Criterios de aceptacion | Si, propuestos | Sección 11, AC-01 a AC-14 | Revisar y aceptar como Propuesto IA |
| Escenarios de prueba | Si, propuestos | Sección 12, ESC-01 a ESC-14 | Revisar y aceptar como Propuesto IA |
| Datos de prueba | Si, simulados | Sección 13, DS-01 a DS-14 | Validar que los casos ficticios representan el uso esperado |
| Reglas de negocio | Parcial | Solicitud y comportamiento existente de contexto; sección 8 | Revisar reglas propuestas sin alterar las URLs públicas |
| Contratos o integraciones | Parcial | `src/auth.js`, `src/onboarding-v4/context-url.js`, `context-files.js`, `context-state.js`, `knowledge-catalog.js`, `context-graph.js`; documentación Graph | Reutilizar extracción y ACL; diseñar conexión delegada y autorización de copia en CP2 |

### Fuentes De Contexto

**Modo de contexto:** workspace

El perfil local declara `knowledge.hermes: disabled` y `default_context: workspace`. No se consultó Hermes ni se ejecutó inferencia. La documentación pública Microsoft se consultó como referencia técnica primaria, no como contenido del requerimiento.

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Producto dashboardma | repo workspace | Si | Rama `feature/onboarding-v4-team`, HEAD `1480139040d42a939149abb60ba0c4e5f0c7e0c5`; archivos actuales de la copia original, incluidos archivos V4 no versionados en ese HEAD | Sesión, pipeline de captura/extracción, selección, permisos y grafo actuales; HEAD no representa por sí solo todos los archivos de trabajo |
| Perfil del producto | documento | Si | `team-bootstrap/project-profile.local.yml` | Backend Node ESM, frontend HTML/CSS/JavaScript, verificaciones y Hermes deshabilitado |
| Marco Ecosistema 360 | documento | Si | `px-onboarding-mob-gen/templates/story-enrichment-template.md` y `skills-neutral/enrich.md` | Estructura completa, estados y aprobación antes de código |
| Microsoft Graph: lectura de contenido | documento | Si | https://learn.microsoft.com/en-us/graph/api/driveitem-get-content | Descarga delegada, redirección temporal y permisos documentados |
| Microsoft Graph: enlaces compartidos | documento | Si | https://learn.microsoft.com/en-us/graph/api/shares-get | Resolución del enlace y diferencia de permisos respecto de la descarga directa |
| Microsoft identity platform | documento | Si | https://learn.microsoft.com/en-us/entra/identity-platform/scopes-oidc y https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow | Consentimiento delegado y renovación de tokens |
| Hermes | Hermes | No | Deshabilitado por el perfil local | No aportó contenido a esta historia |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | El usuario pide descargar e incorporar el documento cuando el enlace requiere sesión de SharePoint | Cita de la sección 3 | Sin riesgo de inferencia: intención proporcionada |
| Hecho | El login actual solicita `openid profile email User.Read`; no solicita `offline_access` ni persiste access/refresh tokens | `src/auth.js:70-135` | La conexión nueva no puede asumir un token existente |
| Hecho | La cookie firmada conserva identidad y expiración, no credenciales Graph | `src/auth.js:101-110` | No se puede enviarla a SharePoint para descargar documentos |
| Hecho | El capturador público no envía autorización y distingue 401/403 y algunos formularios de contraseña | `src/onboarding-v4/context-url.js:72-97` | Una pantalla de acceso no debe declararse documento leído |
| Hecho | V4 ya conserva originales, fragmentos, capturas versionadas, cuotas, jobs y selección; la lectura se autoriza por ACL del caso | `context-files.js`, `knowledge-catalog.js`, `context-graph.js` | No implica verificación remota de SharePoint en cada lectura posterior |
| Hecho | Microsoft documenta `Files.Read` para `/content`, pero `Files.ReadWrite` como mínimo delegado para resolver `/shares` | Referencias primarias de la sección 3 | Hay que verificar en el tenant la ruta y consentimiento realmente viables antes de fijar la integración |
| Supuesto | La organización permitirá una conexión delegada y una descarga de un documento de prueba con el mismo usuario | Propuesta técnica; por verificar en fase de habilitación, sección 18 | El conector no podrá operar si consentimiento, acceso condicional o política de descarga lo impiden |
| Supuesto | La copia importada puede compartirse con los lectores autorizados del caso, con aviso explícito antes de importar | Propuesta funcional integrada en el diseño pendiente Q-01 | El documento podría quedar disponible para lectores del caso que no tienen permisos originales de SharePoint |
| Hecho | Propios y URLs ya admiten versiones/capturas; la versión activa cambia al reservar el job, y el nombre de entidad puede conservar el del primer archivo | `context-files.js:85-107`, `context-state.js:20-26` | La actualización propuesta necesita separar versión pendiente de efectiva y conservar nombres por versión |
| Hecho | Azure dispone de refresh del requerimiento completo, no de actualización remota individual de adjuntos ni de diff previo al guardado del snapshot | `server.js:289-291`, `integrations.js:103-127` | No presentar un cambio individual ni una previsualización remota como capacidades existentes |
| Hecho | Eliminar afecta únicamente a V4 y conserva el original remoto; el diseño propone retirada durable y conservación histórica para las referencias existentes | Respuesta explícita Q-02: «Solo de V4; conservar el original (recomendado)» | No equivale a aprobar el diseño detallado ni CP2; la UI debe mantener claro el alcance local |

## 5. Alcance

**Incluye:**

- Reconocimiento de enlaces HTTPS de SharePoint de tenants autorizados, incluido el patrón ficticio `https://contoso.sharepoint.com/:w:/s/ProjectDemo/DocumentSample?e=sample`.
- Conexión Microsoft delegada del mismo usuario V4, enlazada por `tid` y `oid` exactos, con consentimiento y almacenamiento de tokens exclusivamente en servidor.
- Verificación técnica de permisos Graph y políticas del tenant, sin escalar permisos automáticamente.
- Operación explícita de importar y agregar, con job durable e intención de selección específica de SharePoint persistida en servidor.
- Reutilización del extractor/OCR, límites, originales versionados, fragmentos, citas, grafo y recuperación de evidencia existentes.
- Inclusión atómica en la selección vigente solo al completar lectura íntegra y mantener autorización e intención activas; confirmación explícita para lecturas parciales.
- Aviso visible de copia compartida según ACL del caso, actualización explícita y estados de acceso/cancelación verificables.
- Actualizar archivos propios sustituyendo contenido y corrigiendo nombre; actualizar enlaces corrigiendo nombre/URL o releyendo el mismo origen, con metadata por versión y reclasificación de proveedor antes de descargar.
- Versión candidata pendiente separada de la versión efectiva: mantener contexto y selección anteriores durante descarga/extracción; reemplazar al finalizar lectura completa o tras aceptar explícitamente una lectura parcial.
- Para Azure, acción «Actualizar lista desde Azure» con confirmación de que refresca el requerimiento completo, incluidos descripción, comentarios, hijos y adjuntos; después revisar las fuentes antes de reconciliar el funcional según el flujo existente.
- Eliminación local de los cuatro tipos, con alcance confirmado en Q-02: diseño propuesto mediante marca persistente de retirada, exclusión de selección, cancelación de trabajos/intenciones y conservación de historial/citas con estado retirado.

**No incluye:**

- Leer usando cookies del navegador, tokens de otro usuario o credenciales Azure DevOps.
- Acceso de aplicación a todos los sitios, búsqueda/indexación global, crawler o sincronización automática de bibliotecas.
- Cambios o publicaciones en SharePoint, solicitudes automáticas de acceso, redención durable de enlaces o ampliación silenciosa de consentimiento.
- Documentos protegidos contra descarga mediante políticas del tenant, formatos no soportados por el extractor actual o evasión de acceso condicional.
- Cambiar la selección explícita vigente de archivos propios y URLs públicas: la intención de inclusión automática pertenece exclusivamente a esta acción SharePoint.
- Revalidar los permisos SharePoint de cada lector después de importar una copia compartida. Esta entrega propone semántica de snapshot del caso, que se anuncia antes de importar.
- Eliminar o modificar el archivo remoto, conceder permisos de escritura remota, restaurar fuentes retiradas o borrar físicamente evidencias históricas. Q-02 confirma solo eliminación de V4; la implementación permanece pendiente de aprobación del paquete y CP2.
- Actualizar individualmente un adjunto Azure o fabricar un snapshot mezclando partes de distintas lecturas. La acción Azure usa el refresh completo existente y conserva sus efectos de versión/reconciliación.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Editor con acceso al caso y al documento | Conectar su cuenta Microsoft, importar, confirmar lectura parcial, actualizar fuentes, quitar del contexto y eliminar localmente conforme al alcance aprobado | Usar cuenta ajena, importar sin acceso al caso, borrar remotos o ampliar permisos del tenant |
| Lector autorizado del caso | Consultar el original y evidencia de la copia compartida según permisos V4 | Usar la conexión Microsoft del importador ni capturar otra versión sin permiso de edición |
| Coordinator sin editor | Mantener las responsabilidades que ya permite V4 | Importar por el solo hecho de coordinar; no adquiere permiso de edición ni de SharePoint |
| Operación Microsoft/V4 | Configurar aplicación, redirect URI, tenants autorizados, consentimiento aprobado y almacenamiento privado | Conceder acceso a expedientes o documentos por inferencia de nombre/correo |
| Hermes y extractor | Procesar exclusivamente evidencia seleccionada y autorizada; extractor sin red ni credenciales | Recibir tokens, cookies, enlaces de descarga preautenticados o acceso directo general al tenant |

## 7. Flujos

**Flujo principal:**

1. El editor abre un requerimiento autorizado y pega un enlace SharePoint en la acción de añadir enlace.
2. V4 reconoce el proveedor y muestra «Importar y agregar al contexto», junto al aviso de que guardará una copia accesible para los lectores del caso y utilizable por Hermes cuando se seleccione.
3. Si no hay conexión válida, la persona conecta Microsoft. V4 verifica que la identidad delegada corresponde a los `tid`/`oid` del usuario actual; consentimiento y políticas deben permitir leer el documento.
4. Una acción explícita reserva la captura y su intención de inclusión en el caso de origen. La respuesta identifica el job; repetir la misma solicitud recupera el recibo.
5. El servidor obtiene el archivo mediante el conector autorizado, valida tipo, tamaño y procedencia, conserva el original y ejecuta el extractor existente.
6. Si la lectura termina `ready` con cobertura completa, el servidor vuelve a comprobar ACL e intención y añade el `sourceId` a la selección vigente, sin reemplazar otras selecciones concurrentes.
7. La fila muestra «En contexto». La persona puede abrir el original, comprobar cobertura y analizar/generar una propuesta por las acciones ya existentes. Importar no inicia inferencia.

**Flujos alternos y de error:**

- FA-01: Cuenta distinta, consentimiento faltante, sesión expirada o acceso denegado → mostrar la acción apropiada y no descargar/incluir con otra identidad.
- FA-02: HTML de login, enlace a carpeta o contenido sin archivo verificable → no producir evidencia ni habilitar su inclusión como documento.
- FA-03: Lectura parcial → conservar original/cobertura; «Revisar e incluir lectura parcial» requiere acción humana antes de selección.
- FA-04: «Quitar del contexto» durante un job → persistir cancelación de la intención; una finalización tardía puede conservar la copia, pero no incluirla de nuevo.
- FA-05: Navegar a otro caso o cerrar la pestaña → el job conserva su caso de origen; no carga archivos ni modifica selección de otro requerimiento.
- FA-06: Conexión incierta o respuesta perdida → consultar el job/recibo; no volver a enviar ni duplicar descarga automáticamente.
- FA-07: Actualizar lectura → nueva captura explícita, con historial y evidencia anterior conservados; sin refresco automático por abrir el caso.
- FA-08: Actualizar archivo propio → seleccionar reemplazo y corregir nombre; la versión anterior sigue efectiva mientras la candidata se extrae. Lectura completa promueve la candidata y conserva selección; parcial pide confirmación y no sustituye silenciosamente la vigente; fallo/denegación mantiene la anterior.
- FA-09: Actualizar enlace → corregir nombre/URL o releer. La nueva URL se valida y clasifica antes de pedir credenciales o descargar; los tokens SharePoint no se envían a un host genérico. Cada captura conserva su URL y nombre propios.
- FA-10: Actualizar adjuntos Azure → «Actualizar lista desde Azure» abre confirmación del alcance completo del requerimiento. Si se confirma, se ejecuta el refresh ya existente. El editor revisa la nueva fuente y los cambios antes de reconciliar/guardar el funcional; no se promete diff remoto previo al guardado del snapshot.
- FA-11: Eliminar → confirmar «Eliminar de V4» y su alcance local/histórico. Solo una respuesta confirmada o una consulta de estado que demuestre la retirada permite anunciar éxito; con respuesta incierta mostrar pendiente y recuperar el mismo recibo, sin reenviar automáticamente.
- FA-12: Eliminar durante actualización/importación → persistir retirada y cancelar intención/jobs antes de permitir publicar resultados; una respuesta tardía no revive ni selecciona la fuente. Navegación a otro caso no traslada la operación.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | La identidad delegada debe coincidir por `tid`/`oid` con la identidad V4 que solicita la importación | Propuesto IA, autorización existente | Una cuenta distinta en el selector Microsoft no se vincula |
| BR-02 | Importar requiere editor, ACL del caso y permiso efectivo de lectura/descarga en SharePoint | Propuesto IA, ACL actual | Ser coordinador no concede acceso al archivo |
| BR-03 | La intención de incluir pertenece a una captura y caso concretos, se registra con el job y solo aplica a la acción SharePoint | Solicitud y propuesta IA | La URL pública sigue requiriendo Agregar al contexto |
| BR-04 | `ready` con cobertura completa permite cumplir la intención mediante unión con la selección vigente; `partial` requiere confirmación | Propuesto IA | Una fuente seleccionada por otro usuario durante OCR se conserva |
| BR-05 | Quitar cancela la intención pendiente y prevalece sobre respuestas tardías; no borra evidencia conservada | Propuesto IA | Terminar OCR no vuelve a seleccionar una fuente retirada |
| BR-06 | Registrar, obtener metadata o recibir HTML de login no demuestra lectura del documento | Contrato actual y propuesta IA | Un 200 con formulario Microsoft no genera fragmentos |
| BR-07 | Copia compartida según ACL del caso, con aviso previo; la conexión del importador nunca se comparte | Propuesto IA, modelo actual de adjuntos | El lector del caso accede a la copia, no a una sesión Microsoft ajena |
| BR-08 | Actualizar es explícito y versionado; no hay indexación global ni inferencia al importar | Propuesto IA y preferencias vigentes | Una nueva captura conserva la anterior y no llama a Hermes |
| BR-09 | Tokens y URLs preautenticadas son privados; no se guardan en manifests/citas/grafo ni se exponen en DTOs | Propuesto IA, respuesta `/content` de Microsoft | El grafo cita la versión/hash y un localizador seguro |
| BR-10 | Idempotencia y recuperación evitan reenvíos ante incertidumbre; una denegación no se sustituye por otra cuenta ni más permisos | Propuesto IA | Recargar estado no inicia otra captura ni solicita Files.ReadWrite automáticamente |
| BR-11 | Actualizar propios/URLs/SharePoint crea una versión candidata y conserva la efectiva; lectura completa promueve y sustituye solo la selección de esa fuente; parcial exige confirmación | Propuesto IA, ampliación solicitada | Durante OCR siguen vigentes el archivo y referencias anteriores |
| BR-12 | Nombre y URL de origen pertenecen a cada versión/captura; corregir URL obliga a reclasificar proveedor y no autoriza reenviar tokens | Propuesto IA | Cambiar de SharePoint a URL pública usa captura pública sin bearer |
| BR-13 | Eliminar localmente requiere editor y ACL vigente; registra retirada persistente, deselecciona todas las versiones activables de la entidad, cancela jobs/intenciones e invalida dependencias afectadas | Alcance local confirmado Q-02; mecanismo Propuesto IA | La fuente desaparece de la lista activa y no participa en nuevos contextos |
| BR-14 | Azure se refresca completo; su supresión local se identifica por origen/work item/identidad estable del adjunto, no por nombre ni índice | Propuesto IA | Reordenar o renombrar adjuntos en el siguiente snapshot no revive el retirado |
| BR-15 | El snapshot Azure y las versiones anteriores son evidencia inmutable; el estado de retirada se superpone sin editar sus bytes/hash ni romper referencias | Propuesto IA | Una cita antigua conserva su origen y señala «retirada de V4» |
| BR-16 | La eliminación no se da por exitosa antes de respuesta o comprobación del recibo; no se repite automáticamente ni incluye restauración | Propuesto IA | Tras pérdida de red, consultar estado antes de otra acción |

## 9. Diseno

**Estado del diseno:** Borrador
**Fuente del diseno:** [wireframe.html](../features/2026-12-01-onboarding-v4-sharepoint-context/design/wireframe.html) , [flow.md](../features/2026-12-01-onboarding-v4-sharepoint-context/design/flow.md) y [diagrama de actualización/eliminación](../features/2026-12-01-onboarding-v4-sharepoint-context/design/crud-flow.svg), paquete propuesto v2 a presentar con esta historia. Ninguna pantalla se declara publicada.

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Añadir enlace con detección SharePoint | Si, wireframe HTML v2 (Borrador) | Vacío, enlace reconocido, enlace inválido | Mostrar origen y aviso de copia compartida |
| Conexión Microsoft | Si, wireframe HTML v2 (Borrador) | No conectada, consentimiento requerido, conectada, cuenta distinta, expirada | Cuenta identificable; ningún campo para pegar tokens |
| Fila de documento | Si, wireframe HTML v2 (Borrador) | En cola, descargando, extrayendo/OCR, En contexto, parcial, requiere acceso, fallo | Estado observable y acceso al original/cobertura |
| Decisión parcial | Si, wireframe HTML v2 (Borrador) | Cobertura limitada, incluir expresamente, conservar fuera | No preseleccionar la confirmación |
| Cancelación de inclusión y recuperación | Si, wireframe HTML v2 (Borrador) | Quitar, intención cancelada, respuesta incierta, estado recuperado | No confundir cerrar el diálogo con cancelar el job |
| Menú Actualizar por tipo | Si, wireframe HTML v2 (Borrador) | Archivo reemplazado/nombre corregido; enlace editado/releído; candidata pendiente/parcial/fallida | Mantener visible la versión efectiva mientras se prepara otra |
| Actualizar lista desde Azure | Si, wireframe HTML v2 (Borrador) | Confirmación de alcance completo, refresh, revisión/reconciliación | No afirmar actualización granular ni diff remoto previo |
| Eliminar de V4 | Si, wireframe HTML v2 (Borrador) | Confirmación, enviando, resultado confirmado, conflicto, resultado incierto | Alcance local confirmado Q-02; sin acción de restaurar |

Wireframe textual: el formulario existente muestra nombre y URL; al reconocer SharePoint añade el estado de conexión, el aviso de copia y la acción «Importar y agregar al contexto». La fila resultante muestra documento, estado, «Abrir», «Detalles» y «Quitar del contexto» o «Cancelar incorporación» mientras haya intención pendiente. Una lectura parcial ofrece «Revisar e incluir lectura parcial» y su cobertura. El menú de la fila añade Actualizar según tipo y Eliminar de V4; en Azure la actualización se llama «Actualizar lista desde Azure» e informa el alcance completo. Los diálogos de actualización de enlace permiten editar nombre/URL; los de archivo permiten nombre y reemplazo. La versión pendiente no sustituye la vigente hasta terminar o aceptar la parcial. Las etiquetas definitivas se fijan al aprobar el wireframe y CP2.

## 10. Datos, Contratos E Integraciones

Todo cambio de esta tabla es **Propuesto IA**, pendiente de CP2; las rutas/modelos exactos nuevos no se declaran existentes.

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Sesión V4 y conexión Microsoft | Nuevo vínculo privado | Asociar conexión delegada con actorId, tid/oid verificados, scopes aprobados, expiración y referencia privada a tokens; la cookie no contiene tokens | Backend/Seguridad |
| Autorización Microsoft | Nueva operación | Conectar/desconectar y consultar estado; callback con state/nonce y PKCE; validación de identidad, issuer/audience y retorno local permitido | Backend/Operación |
| Importación SharePoint | Nueva operación compuesta | Reservar registro URL, captura, job e intención con expectedRevision/clientRequestId; devolver recibo/job sin esperar extracción; contrato exacto en CP2 | Backend |
| Capturas URL existentes | Ampliación aditiva | Proveedor, identidad de origen, metadatos seguros de documento/versión, estado de acceso e intención; conservar IDs URL/version y cuotas actuales | Backend |
| Intención de selección | Nuevo estado durable | Asociada a caseId/sourceId/captura, actor, solicitud, estado pendiente/aplicada/cancelada/pendiente-de-confirmación; unión atómica con selección actual al completar | Backend |
| Conector Graph | Lectura externa nueva | Resolver documento y descargar bytes autorizados; devolver nombre, tipo, tamaño, identidad/etag/hash y procedencia segura; nunca exponer downloadUrl | Backend/Operación |
| Extracción y OCR | Reutilización | Mismo original local, extractor aislado, cobertura y fragmentos verificados | Backend |
| Catálogo y grafo de V4 | Reutilización y campos de procedencia | Evidencia de la captura seleccionada y ACL del caso; no acceso directo de Hermes a Graph | Backend |
| Versionado de actualización | Cambio aditivo | Separar candidata/efectiva; conservar nombre y URL por versión, identidad y hashes históricos; promover únicamente con cobertura completa o confirmación parcial | Backend |
| Retirada local | Nuevo estado/operación | Marca persistente por entidad o adjunto Azure, actor/fecha/recibo; excluir de selección y nuevas lecturas de contexto, cancelar jobs/intenciones sin borrar remoto ni evidencia histórica | Backend |
| Proyección Azure | Cambio local | Superponer retirada a la lista/contexto usando identidad estable de relación AttachedFile; conservar índices y hash del snapshot original para referencias; refrescar requerimiento completo mediante `/azure-refresh` existente | Backend/Frontend |
| Dependencias y conservación | Cambio | Incluir retirada en validez de citas, confirmaciones, propuestas y grafo afectados; revisar explícitamente `question-state.js` para Azure, que hoy lee snapshots sin conocer retiradas | Backend |

Fase técnica previa a implementar el conector: probar con fixture autorizado del tenant la descarga directa documentada con `Files.Read`. Si resolver el enlace opaco exige `/shares` y permisos de escritura según la documentación, registrar evidencia y fijar en CP2 una ruta de lectura viable o el consentimiento explícitamente aprobado; no elevar scopes, redimir enlaces duraderamente ni usar privilegios de aplicación como fallback. Esta comprobación es responsabilidad técnica, no una pregunta de permisos API para el usuario final.

Para v2, Q-02 ya confirma el alcance exclusivamente local de Eliminar; la aprobación general del paquete y CP2 sigue pendiente en Q-01. Actualizar propios reutiliza la operación de versiones y enlaces la de capturas, pero cambia su promoción a versión efectiva; no es únicamente un cambio de etiquetas. Eliminar no debe remover arrays históricos ni mutar snapshots Azure: conserva evidencia y la filtra de las proyecciones/contextos activos, incluidos constructores documentales legados. Los históricos siguen sujetos a ACL y señalados como retirados; no hay reactivación implícita ni restauración en esta entrega. La conservación histórica no promete liberar espacio físico de almacenamiento.

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un enlace SharePoint admitido y conexión ausente, cuando el editor lo registra para importar, entonces ve proveedor, conexión requerida y aviso de copia compartida; no se presenta el documento como leído | positivo | Pendiente | Incluido en paquete v2 para revisión |
| AC-02 | Propuesto IA | Dada una conexión Microsoft, cuando finaliza la autorización, entonces solo se vincula si tid/oid coinciden exactamente con el usuario V4; tokens permanecen en servidor y una cuenta distinta se rechaza | negativo | Pendiente | Incluido en paquete v2 para revisión |
| AC-03 | Propuesto IA | Dado un documento autorizado y completamente extraíble, cuando termina la importación con intención activa, entonces se conserva una captura verificable y se añade una sola vez a la selección vigente del caso original, preservando las demás selecciones | positivo | Pendiente | Incluido en paquete v2 para revisión |
| AC-04 | Propuesto IA | Dada lectura parcial, cuando termina la extracción, entonces la captura permanece fuera del contexto hasta confirmación explícita de su cobertura; denegar esa confirmación no la incorpora | borde | Pendiente | Incluido en paquete v2 para revisión |
| AC-05 | Propuesto IA | Dados acceso denegado, consentimiento insuficiente o HTML de login, cuando se intenta capturar, entonces no se genera evidencia del supuesto documento ni se selecciona la fuente, y se muestra el motivo accionable sin cambiar identidad/permisos | negativo | Pendiente | Incluido en paquete v2 para revisión |
| AC-06 | Propuesto IA | Dada una intención pendiente, cuando el usuario quita/cancela la incorporación y el job termina después, entonces la fuente continúa excluida; el estado cancelado sobrevive a recarga o recuperación | borde | Pendiente | Incluido en paquete v2 para revisión |
| AC-07 | Propuesto IA | Dada respuesta perdida o navegación a otro caso, cuando se consulta/repite el mismo recibo, entonces no se duplica la captura ni se inicia otra inferencia y ninguna selección del otro caso cambia | regresion | Pendiente | Incluido en paquete v2 para revisión |
| AC-08 | Propuesto IA | Dada una copia importada, cuando se consulta original, fragmentos, grafo o contexto, entonces se exige ACL vigente del caso; el aviso identifica la copia compartida y no se exponen tokens ni URLs preautenticadas | negativo | Pendiente | Incluido en paquete v2 para revisión |
| AC-09 | Propuesto IA | Dada una captura existente, cuando el editor solicita actualizar y cambia el documento, entonces se crea una nueva versión con identidad/hash/procedencia verificables y se invalidan dependencias afectadas, sin actualización ni inferencia automática al abrir | positivo | Pendiente | Incluido en paquete v2 para revisión |
| AC-10 | Propuesto IA | Dados límites, redirecciones o permisos Graph insuficientes, cuando se ejecuta importación, entonces rigen cuotas y controles de descarga existentes, los destinos privados se rechazan, los tokens no se reenvían al destino de descarga y no se amplían scopes automáticamente; las URLs públicas conservan selección manual | regresion | Pendiente | Incluido en paquete v2 para revisión |
| AC-11 | Propuesto IA | Dada una fuente propia, URL o SharePoint efectiva, cuando el editor autorizado sustituye el archivo/corrige nombre, corrige nombre/URL o relee un enlace, entonces se conserva una candidata con nombre/origen por versión y proveedor reclasificado; hasta completar la lectura sigue vigente la anterior. Una candidata completa sustituye la vigente preservando selección y demás fuentes; una parcial requiere confirmación y un fallo no sustituye nada; ningún token se envía a un host genérico | positivo | Pendiente | Actualización versionada propuesta v2 |
| AC-12 | Propuesto IA | Dado cualquiera de los cuatro tipos y el alcance local confirmado Q-02, cuando un editor con ACL vigente confirma Eliminar de V4, entonces se registra una retirada persistente, desaparece de la lista activa y selección, se cancelan jobs/intenciones y se invalidan dependencias afectadas, conservando historial verificable sin modificar/borrar el remoto; sin permiso no cambia estado y no se anuncia éxito antes de respuesta o comprobación del recibo | negativo | Pendiente | Alcance local confirmado; criterio detallado pendiente de PO |
| AC-13 | Propuesto IA | Dado un adjunto Azure, cuando se elige Actualizar lista desde Azure, entonces la confirmación informa que refresca el requerimiento completo con descripción, comentarios, hijos y adjuntos; cancelar no consulta/aplica cambios, y confirmar usa el flujo completo existente y permite revisar la nueva fuente antes de reconciliar el funcional. El snapshot previo mantiene hash/índices y una retirada local continúa excluida aunque cambie nombre, orden o revisión del adjunto | regresion | Pendiente | No hay actualización Azure granular ni diff remoto previo prometido |
| AC-14 | Propuesto IA | Dadas actualización/eliminación concurrentes o respuesta incierta, cuando llega un resultado tardío, se reabre el caso o se recupera el mismo recibo, entonces una retirada confirmada prevalece, no reaparece ni se selecciona la fuente, no se pierde selección ajena y no se duplica operación; la UI conserva estado pendiente hasta comprobar el resultado y ningún otro caso cambia | borde | Pendiente | Concurrencia y recuperación propuestas v2 |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | positivo | Editor autorizado sin conexión | 1. Abrir caso simulado. 2. Pegar enlace. 3. Revisar proveedor, aviso y acción | Estado de conexión requerido; sin evidencia ni inclusión | DS-01 | e2e / UAT manual | Propuesto IA | Pendiente |
| ESC-02 | AC-02 | negativo | Flujo de conexión iniciado por actor-a | 1. Completar callback simulado de actor-b. 2. Repetir con actor-a. 3. Inspeccionar DTO/cookie | Cuenta distinta rechazada; coincidencia admitida; cero tokens públicos | DS-02 | integration | Propuesto IA | Pendiente |
| ESC-03 | AC-03 | positivo | Conexión válida e intención persistida | 1. Importar DOCX. 2. Agregar otra fuente concurrentemente. 3. Completar extracción. 4. Consultar selección | Una captura y ambas fuentes conservadas; nuevo documento En contexto | DS-03 | integration / e2e / UAT manual | Propuesto IA | Pendiente |
| ESC-04 | AC-04 | borde | PDF con cobertura parcial | 1. Importar. 2. Ver cobertura. 3. Mantener fuera. 4. Confirmar explícitamente en segundo caso equivalente | Sin inclusión antes de confirmar; solo evidencia disponible al incluir | DS-04 | integration / e2e / UAT manual | Propuesto IA | Pendiente |
| ESC-05 | AC-05 | negativo | Respuestas denegadas y login sintéticos | 1. Capturar con 403. 2. Capturar con 200 login. 3. Capturar con consentimiento insuficiente | Estado accionable; cero fragmentos del documento y cero selección | DS-05 | unit / integration | Propuesto IA | Pendiente |
| ESC-06 | AC-06 | borde | Captura detenida antes de finalizar | 1. Cancelar incorporación. 2. Recargar. 3. Entregar resultado tardío. 4. Recuperar proceso | Intención cancelada persistida; documento excluido | DS-06 | integration / e2e | Propuesto IA | Pendiente |
| ESC-07 | AC-07 | regresion | Respuesta HTTP perdida después de admisión | 1. Cambiar al caso-b. 2. Consultar job del origen. 3. Repetir misma solicitud. 4. Contar capturas e inferencias | Un job/captura en caso-a, caso-b intacto, cero inferencias | DS-07 | integration / e2e | Propuesto IA | Pendiente |
| ESC-08 | AC-08 | negativo | Copia compartida y lector luego revocado | 1. Leer original/grafo con acceso. 2. Revocar grant del caso. 3. Repetir lectura. 4. Inspeccionar salidas | Primera lectura permitida; posteriores denegadas; ningún secreto en DTO/log/prompt | DS-08 | integration | Propuesto IA | Pendiente |
| ESC-09 | AC-09 | positivo | Versión 1 citada por una decisión | 1. Abrir sin actualizar. 2. Pedir actualización explícita. 3. Importar versión 2 distinta. 4. Consultar historial/dependencias | Apertura sin captura; versión 2 nueva y versión 1 retenida; decisión afectada requiere reconfirmación | DS-09 | integration / UAT manual | Propuesto IA | Pendiente |
| ESC-10 | AC-10 | regresion | Transporte Graph y público simulados | 1. Superar 20 MiB. 2. Redirigir a privado. 3. Responder scopes insuficientes. 4. Capturar URL pública normal | Límites/bloqueos explícitos, cero ampliación/reenvío de token; URL pública sigue excluida hasta selección | DS-10 | unit / integration | Propuesto IA | Pendiente |
| ESC-11 | AC-11 | positivo | Fuentes propias/URL/SharePoint con versión efectiva | 1. Cambiar archivo y nombre. 2. Corregir nombre/URL o releer. 3. Cambiar proveedor de un enlace. 4. Entregar resultados completos/parciales/fallidos. 5. Confirmar parcial solo en una variante | Anterior efectiva durante espera; nombre/URL históricos intactos; promoción completa conserva selección, parcial solo tras confirmación; cero token al proveedor público | DS-11 | integration / e2e / UAT manual | Propuesto IA | Pendiente |
| ESC-12 | AC-12 | negativo | Cuatro fuentes activas y roles/grants simulados | 1. Intentar eliminar sin permiso. 2. Eliminar cada tipo con editor autorizado. 3. Consultar lista, selección, jobs, citas e historial. 4. Contar llamadas remotas | Denegación sin cambios; retirada local persistente de cada tipo, dependencias afectadas invalidadas, historial verificable; cero escritura/borrado remoto | DS-12 | integration / e2e / UAT manual | Propuesto IA | Pendiente |
| ESC-13 | AC-13 | regresion | Snapshot Azure con raíz/hijo y adjunto retirado | 1. Abrir Actualizar lista desde Azure y cancelar. 2. Repetir y confirmar. 3. Recibir snapshot completo con cambios y adjuntos renombrados/reordenados. 4. Revisar antes de reconciliar funcional | Cancelar no consulta; confirmar informa/refresca alcance completo; evidencia previa intacta y adjunto retirado no reaparece ni vuelve al contexto | DS-13 | integration / e2e / UAT manual | Propuesto IA | Pendiente |
| ESC-14 | AC-14 | borde | Job de actualización pausado y selección concurrente | 1. Eliminar durante el job. 2. Perder respuesta. 3. Cambiar de caso. 4. Completar job tardío. 5. Recuperar estado/recibo y simular reinicio | UI no anticipa éxito; retirada gana, un recibo, selección ajena preservada, segundo caso intacto y sin resurrección tras recuperación | DS-14 | integration / e2e | Propuesto IA | Pendiente |

## 13. Datos De Prueba

Todos los datos son **Simulado IA**. Ningún enlace de ejemplo se consulta en la red; los transportes se inyectan como fixtures. Los valores de identidad son etiquetas sintéticas y no identificadores de personas reales.

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Enlace SharePoint sin conexión | Simulado IA | 1 | BR-01/03, AC-01 | Pendiente | Validar representatividad |
| DS-02 | Dos identidades y un callback coincidente | Simulado IA | 3 | BR-01/09, AC-02 | Pendiente | Validar representatividad |
| DS-03 | DOCX completo y selección concurrente | Simulado IA | 2 | BR-03/04, AC-03 | Pendiente | Validar representatividad |
| DS-04 | PDF parcial aceptado o rechazado | Simulado IA | 2 | BR-04, AC-04 | Pendiente | Validar representatividad |
| DS-05 | Denegación, login HTML y scopes faltantes | Simulado IA | 3 | BR-02/06/10, AC-05 | Pendiente | Validar representatividad |
| DS-06 | Intención cancelada con finalización tardía | Simulado IA | 1 | BR-05, AC-06 | Pendiente | Validar representatividad |
| DS-07 | Dos casos y recibo repetido | Simulado IA | 2 | BR-03/10, AC-07 | Pendiente | Validar representatividad |
| DS-08 | Lector concedido/revocado y metadata sensible simulada | Simulado IA | 2 | BR-07/09, AC-08 | Pendiente | Validar representatividad |
| DS-09 | Dos versiones con texto diferente | Simulado IA | 2 | BR-08, AC-09 | Pendiente | Validar representatividad |
| DS-10 | Límites, SSRF, permisos y URL pública | Simulado IA | 4 | BR-02/09/10, AC-10 | Pendiente | Validar representatividad |
| DS-11 | Actualización de contenido, nombre, URL y proveedor | Simulado IA | 6 | BR-11/12, AC-11 | Pendiente | Validar promoción y versiones |
| DS-12 | Eliminación local de cuatro tipos con control de acceso | Simulado IA | 5 | BR-13/15/16, AC-12 | Pendiente | Alcance local confirmado Q-02; datos pendientes de validar |
| DS-13 | Refresh Azure completo con nombre/orden distintos | Simulado IA | 3 | BR-14/15, AC-13 | Pendiente | Validar expectativa de alcance completo |
| DS-14 | Carrera actualización/eliminación/selección e incertidumbre | Simulado IA | 3 | BR-11/13/16, AC-14 | Pendiente | Validar resultado y recuperación |

### DS-01 - Enlace sin conexión

| Caso | Actor | URL | Nota |
|---|---|---|---|
| case-a | actor-a, editor, ACL permitida | `https://contoso.sharepoint.com/:w:/s/ProjectDemo/DocumentSample?e=sample` | Conexión ausente; ningún GET de documento antes de autorización |

### DS-02 - Coincidencia exacta de identidad

| Identidad V4 | Callback simulado | Resultado | Nota |
|---|---|---|---|
| tenant-a / oid-a | tenant-a / oid-b | Rechazo | Mismo tenant, distinta persona |
| tenant-a / oid-a | tenant-b / oid-a | Rechazo | Distinto tenant |
| tenant-a / oid-a | tenant-a / oid-a | Conexión válida | Tokens son sentinelas internos del fixture, nunca valores utilizables |

### DS-03 - Documento completo y selección vigente

| Elemento | Estado inicial | Cambio | Nota |
|---|---|---|---|
| DocumentSample.docx, 8192 bytes | Captura v1, intención pendiente | 3 párrafos, 3 procesados, 0 omitidos; texto «La reserva dura diez minutos» | Resultado ready completo |
| Selección case-a | source-existing | Otro usuario añade source-concurrent antes de finalizar | Resultado conserva ambos y añade la captura una vez |

### DS-04 - Cobertura parcial

| Caso | Cobertura | Decisión | Nota |
|---|---|---|---|
| case-partial-a | PDF 60 páginas, 50 leídas por OCR, 10 omitidas | Mantener fuera | No seleccionar automáticamente |
| case-partial-b | Misma cobertura | Confirmar lectura parcial | Seleccionar con limitación visible; no afirmar lectura completa |

### DS-05 - Ausencia de documento autorizado

| Respuesta simulada | Contenido | Resultado esperado | Nota |
|---|---|---|---|
| HTTP 403 | error accessDenied | Requiere acceso | Sin fallback de identidad |
| HTTP 200 text/html | Formulario de inicio de sesión con campo password | No leído | Cero evidencia del documento |
| Graph scope insuficiente | error authorizationDenied | Revisar conexión/permisos aprobados | No solicitar scopes adicionales automáticamente |

### DS-06 - Cancelación durable

| Caso | Orden de eventos | Estado final | Nota |
|---|---|---|---|
| case-a / captura v1 | Importar; cancelar incorporación; recargar; extracción ready | Intención cancelled, selección sin captura | El original puede conservarse; la cancelación no es una orden de borrado |

### DS-07 - Incertidumbre y navegación

| Elemento | Eventos | Resultado | Nota |
|---|---|---|---|
| case-a / request-sample-a | Admisión; pérdida de respuesta; repetición exacta del recibo | Un job y una captura | Request ID será UUID sintético en el fixture |
| case-b | Usuario navega mientras termina case-a | Selección e historial intactos | Cero importaciones en cascada y cero inferencias |

### DS-08 - Copia compartida y protección de secretos

| Actor / elemento | Estado | Resultado | Nota |
|---|---|---|---|
| reader-a | Grant de caso presente, luego revocado | Lectura inicial permitida; lectura posterior denegada | No requiere la conexión Microsoft del importador para leer la copia compartida |
| Captura simulada | Respuesta Graph con downloadUrl preautenticada y token-sentinel de prueba | No aparecen en DTO, grafo, logs ni prompt | Se guarda localizador seguro, versión y hashes |

### DS-09 - Actualización explícita

| Versión | Metadata ficticia | Texto | Nota |
|---|---|---|---|
| v1 | item-sample, etag-sample-1 | «La reserva dura diez minutos» | Referencia de pregunta confirmada |
| v2 | Mismo item-sample, etag-sample-2 | «La reserva dura veinte minutos» | Hash distinto; reconfirmación de dependencia afectada |

### DS-10 - Límites y regresión pública

| Variante | Entrada simulada | Resultado | Nota |
|---|---|---|---|
| Tamaño | 20 MiB + 1 byte | Rechazo por límite | Tamaño máximo permitido permanece 20 MiB |
| Destino | Redirect a `http://127.0.0.1/private` | Bloqueo antes de lectura | Dirección usada solo en transporte simulado |
| Permiso | Files.Read aprobado; resolución exige scope adicional | Detener con condición técnica explícita | Cero ampliación automática |
| URL pública | `https://example.org/context-sample.txt`, texto completo | Captura ready, inicialmente excluida | No hereda intención SharePoint |

### DS-11 - Actualizar sin sustituir prematuramente la versión efectiva

| Variante | Versión efectiva y candidata | Resultado esperado | Nota |
|---|---|---|---|
| Propio seleccionado | v1 `reglas-v1.txt`, «diez minutos»; candidata v2 `reglas-v2.txt`, «veinte minutos», ready completo | v1 efectiva durante extracción; v2 efectiva/seleccionada al terminar; ambos nombres conservados por versión | Corrección de nombre y sustitución de contenido |
| Propio excluido | v1 fuera del contexto; candidata v2 ready completa | v2 efectiva pero sigue excluida | Actualizar no añade selección que no existía |
| URL pública editada | v1 `https://example.org/reglas-v1.txt`; candidata v2 `https://example.org/reglas-v2.txt`, nombre «Reglas revisadas» | La captura v1 mantiene URL/nombre/hash; v2 usa origen nuevo | Transporte inyectado, sin consulta a red |
| SharePoint releído | Mismo enlace ficticio contoso de DS-01; etag-sample-1 a etag-sample-2 | Nueva captura autorizada, sin mutar procedencia anterior | Cuenta delegada coincidente |
| Parcial o fallida | Efectiva completa; candidata partial 50/60 páginas, o failed | Ninguna sustituye al terminar; partial solo promueve tras decisión explícita, failed nunca | La selección vigente sigue apuntando a la efectiva |
| Cambio de proveedor | Enlace SharePoint corregido a `https://example.org/public-sample.txt` | Clasificación pública antes de descargar; cero Authorization/cookie Microsoft | La captura anterior sigue identificada como SharePoint |

### DS-12 - Retirada local y ACL

| Tipo / actor | Estado inicial | Resultado esperado | Nota |
|---|---|---|---|
| Archivo propio / editor-a | Versiones 1 y 2 retenidas, v2 seleccionada y citada | Entidad retirada de lista/selección; registros/citas históricos conservados y dependencia invalidada | Sin borrado físico de evidencia prometido |
| URL pública / editor-a | Captura v1 efectiva y v2 en cola | Retirada persistente y job/intención cancelados | Cero solicitud DELETE al origen |
| SharePoint / editor-a | Captura seleccionada y actualización autorizada pendiente | Retirada local, actualización no publica ni incluye resultado tardío | Cero borrado/modificación Graph |
| Adjunto Azure / editor-a | Work item 9001, attachment-guid-a, índice 0 | Marca local por identidad estable; snapshot/hash inalterados | No eliminar relación ni archivo en Azure |
| Cualquier tipo / reader-a | ACL lectura sin editor, o grant revocado | Operación denegada sin cambios | No ocultar fila como éxito si servidor rechaza |

### DS-13 - Actualizar lista completa desde Azure

| Elemento | Snapshot anterior | Snapshot nuevo | Nota |
|---|---|---|---|
| Raíz 9001 | Revisión 7, descripción «Flujo inicial», un comentario | Revisión 8, descripción «Flujo revisado», segundo comentario | Actualización afecta el origen completo y requiere revisión/reconciliación |
| Hijo 9002 | Revisión 3, criterio «Estado pendiente» | Revisión 4, criterio «Estado confirmado» | El diálogo previo informa que también consulta hijos |
| Adjunto retirado | attachment-guid-a, nombre `reglas.txt`, índice 0 | Mismo attachment-guid-a, nombre `reglas-revisadas.txt`, índice 1; otro adjunto ocupa índice 0 | No reaparece por cambiar nombre/índice; el snapshot previo conserva su estructura y hash |

### DS-14 - Carrera y respuesta incierta

| Elemento | Secuencia | Resultado esperado | Nota |
|---|---|---|---|
| case-a / fuente-a | Actualización pendiente; eliminación confirmada en servidor; respuesta perdida; finalización tardía | UI indica resultado por confirmar hasta consultar; tombstone prevalece; fuente excluida | Un solo recibo de eliminación |
| case-a / source-concurrent | Otro editor selecciona una fuente distinta durante la operación | Permanece seleccionada | No reemplazar selección con una copia antigua |
| case-b | Usuario navega al caso-b y se recupera/reinicia el job original | Caso-b intacto; fuente-a no revive en case-a | No se dispara una nueva captura por reabrir la vista |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01 | cubierto por propuesta, pendiente PO |
| AC-02 | ESC-02 | DS-02 | cubierto por propuesta, pendiente PO |
| AC-03 | ESC-03 | DS-03 | cubierto por propuesta, pendiente PO |
| AC-04 | ESC-04 | DS-04 | cubierto por propuesta, pendiente PO |
| AC-05 | ESC-05 | DS-05 | cubierto por propuesta, pendiente PO |
| AC-06 | ESC-06 | DS-06 | cubierto por propuesta, pendiente PO |
| AC-07 | ESC-07 | DS-07 | cubierto por propuesta, pendiente PO |
| AC-08 | ESC-08 | DS-08 | cubierto por propuesta, pendiente PO |
| AC-09 | ESC-09 | DS-09 | cubierto por propuesta, pendiente PO |
| AC-10 | ESC-10 | DS-10 | cubierto por propuesta, pendiente PO |
| AC-11 | ESC-11 | DS-11 | cubierto por propuesta, pendiente PO |
| AC-12 | ESC-12 | DS-12 | cubierto por propuesta, pendiente PO |
| AC-13 | ESC-13 | DS-13 | cubierto por propuesta, pendiente PO |
| AC-14 | ESC-14 | DS-14 | cubierto por propuesta, pendiente PO |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Seguridad | Cero tokens/cookies/download URLs preautenticadas en respuestas, prompts, grafo, almacenamiento público o logs; transporte Graph a origen fijo autorizado |
| NFR-02 | Identidad | Todas las capturas delegadas verifican actorId y tid/oid; no hay fallback a otra conexión |
| NFR-03 | Límites | Mantener 20 MiB por original, 20 fuentes y 60 versiones/capturas por caso, 200 MiB de originales; extracción hasta 500.000 caracteres/2 MiB y 800 fragmentos |
| NFR-04 | Red | Descarga acotada a 30 segundos como presupuesto propuesto, tres redirecciones como máximo, validación DNS/IP/destino y ausencia de Authorization en descarga preautenticada; ajustar presupuesto solo en CP2 con evidencia |
| NFR-05 | Concurrencia | Inclusión, cancelación y selección serializadas; no se pierde ningún ID seleccionado concurrentemente y el mismo recibo no duplica captura |
| NFR-06 | Recuperación | Intención/job/recibo persisten; un reinicio no relanza descargas ni inferencias y conserva la cancelación |
| NFR-07 | Accesibilidad | Estados y controles operables por teclado, foco visible y mensajes textuales; progreso solo de etapas/unidades observadas, sin porcentajes inventados |
| NFR-08 | Trazabilidad | Cada captura conserva actor, fecha, caso, identidad segura del documento, versión/hash, cobertura y recibo; citas apuntan a fragmentos verificables |
| NFR-09 | Actualización efectiva | La admisión/progreso de una candidata no cambia la selección ni las dependencias efectivas de la fuente anterior; la promoción completa o confirmación parcial aplica el reemplazo atómico sin perder selecciones concurrentes |
| NFR-10 | Retirada durable | Una eliminación confirmada impide publicación/selección por jobs tardíos, recuperación o refresh Azure; afecta todas las proyecciones activas y valida dependencias Azure y propias, preservando evidencia histórica y su ACL |
| NFR-11 | Confirmación de resultado | Cero mensajes de éxito de eliminación antes de respuesta confirmada o consulta que demuestre la retirada; respuesta incierta conserva estado pendiente y permite recuperar el mismo recibo |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** Documento autenticado, metadatos de origen y tokens delegados. Los tokens de acceso y renovación se guardan únicamente en un almacén privado de conexión cuando corresponda; nunca dentro de la cookie ni de los manifests del caso. Las URLs temporales de descarga preautenticadas se consumen en memoria y no se conservan. El enlace compartido original se trata como localizador sensible y no se transmite a Hermes.
- **Permisos y abuso:** Exigir edición y ACL del caso antes de reservar trabajo, acceso delegado al documento al descargar y revalidación de ACL/intención antes de publicar/incluir. La copia se comparte conforme a ACL V4, con aviso previo; no afirmar que cada lector tiene permiso remoto SharePoint. Un bloqueo de descarga/consentimiento no se evade.
- **Frontera de red:** El bearer Graph solo va al origen Graph aprobado; los redirects de descarga se validan y no reciben ese bearer. No aflojar el capturador público para admitir cookies o tokens arbitrarios. No admitir enlaces a orígenes locales, metadata o administración.
- **Cambio de origen:** Editar un enlace exige validar y reclasificar la nueva URL antes de descargar; cada versión conserva su nombre, URL y proveedor anteriores. Cambiar de SharePoint a URL pública nunca hereda tokens ni cookies de la conexión Microsoft.
- **Eliminación local:** Q-02 confirma conservar el original remoto. La retirada persistente se autoriza por ACL/editor, cancela jobs/intenciones y se aplica al catálogo, grafo, selección y constructores documentales activos. No basta ocultar una fila. Las evidencias retenidas siguen bajo ACL, se identifican como retiradas y no se restauran implícitamente.
- **Integridad Azure:** No modificar arrays, índices ni hashes del snapshot guardado para ocultar adjuntos. La marca de retirada usa identidad estable de origen/work item/AttachedFile y persiste tras cambio de nombre, posición o revisión; las confirmaciones de preguntas afectadas deben invalidarse explícitamente.
- **Casos borde:** Archivo vacío, carpeta, MIME engañoso, DOCX/XLSX no admitido por macros/cifrado, documento modificado durante descarga, sesión expirada, acceso revocado, tenant distinto, lector de caso revocado, tope de cuota, lectura parcial, respuesta perdida, dos selecciones concurrentes, retirada durante OCR y reinicio antes de terminar.
- **Mensajes de error al usuario:** «Conecta tu cuenta Microsoft para leer este documento», «La cuenta conectada no coincide con tu sesión», «Tu cuenta no puede descargar este documento», «La lectura es parcial; revisa qué se pudo leer antes de incluirla», «La incorporación fue cancelada», «La versión anterior sigue en contexto mientras se prepara la actualización» y «No pudimos confirmar la eliminación; consulta el estado». Textos propuestos que el diseño debe aprobar.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Aprobación de diseño y contrato | ¿Se aprueba el paquete v2, incluidos AC/ESC/datos, importación SharePoint con copia compartida, actualización versionada, refresh Azure completo y eliminación local durable? | Aprobar tras revisar wireframe, flujo y contrato CP2; mantener parcial explícita, originales remotos intactos y ausencia de escalamiento automático de permisos | Construir un flujo o compartir una copia con semántica no aceptada | Si | PO solicitante | Pendiente; solicitar funciones y resolver Q-02 no aprueba este diseño ni CP2 | Abierta |
| Q-02 | Supuesto | Alcance de eliminación | Eliminar afecta solo a V4 y conserva el original remoto | Retirar la fuente activa localmente, mantener evidencia histórica y no realizar borrado remoto | Eliminar un original que el usuario quiere conservar | No | PO solicitante | Respuesta literal en pregunta asíncrona de esta conversación, 2026-12-01: «Solo de V4; conservar el original (recomendado)». Confirma el alcance local; no es aprobación general del diseño/CP2 | Resuelta |

No hay preguntas técnicas pendientes para el usuario final. La viabilidad de permisos/descarga del tenant se verifica por el equipo técnico como dependencia de habilitación; si la evidencia obliga a cambiar el contrato, vuelve al PO sin implementar una ampliación silenciosa.

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| dependencia | Consentimiento y políticas del tenant para lectura delegada con identidad exacta | Fase de verificación con documento sintético autorizado; documentar scopes efectivos y resultado antes de habilitar | Operación Microsoft/Backend |
| dependencia | Diferencia entre permisos de descarga directa Files.Read y resolución `/shares` con Files.ReadWrite documentado | Verificar ambas rutas; preferir ruta viable de lectura; no escalar scopes ni redimir acceso durable sin decisión explícita en contrato | Backend/Seguridad |
| dependencia | Almacén privado de conexiones/tokens y redirect URI registrado | Diseñar almacenamiento server-side, expiración, renovación y desconexión; elegir implementación en CP3 tras CP2 | Backend/Operación |
| riesgo | Login actual no conserva tokens; cambiarlo globalmente afectaría otros módulos | Proponer conexión V4 separada de la sesión compartida; cualquier modificación de auth compartida requiere alcance explícito | Arquitectura |
| riesgo | Copia visible a lectores del caso que no tienen acceso original | Aviso previo y aceptación de semántica snapshot del caso en Q-01; no simular ACL remota continua | Producto/Seguridad |
| riesgo | `publicEntity` actual expone metadata URL y el capturador conserva redirects | Crear proyección explícita segura para SharePoint; no reutilizar campos públicos para URLs preautenticadas | Backend |
| riesgo | HTML de login 200 confundido con documento | Exigir respuesta de archivo verificable del conector y descartar pantallas interactivas como evidencia | Backend/QA |
| riesgo | Finalización tardía sobrescribe decisiones de selección | Intención durable y actualización atómica sobre selección vigente; cancelar gana sobre resultado tardío | Backend/QA |
| riesgo | `context-files.js` conserva nombre de entidad y cambia activeVersion al admitir trabajo; una candidata podría desplazar evidencia todavía válida | Separar versión efectiva/candidata, conservar nombre por versión y promover solo lectura completa o parcial confirmada | Backend/QA |
| riesgo | La identidad de capturas en `context-state.js` usa URL de entidad; editarla podría alterar hashes/dependencias históricos | Calcular procedencia desde URL/nombre propios de cada captura, manteniendo compatibilidad de versiones existentes | Backend/QA |
| riesgo | Azure usa hashes de snapshots y referencias por índice; borrar elementos o usar nombre/posición para tombstone rompe citas o revive retiradas | Mantener snapshot inmutable y superponer retirada por identidad estable de AttachedFile/origen/work item | Backend/QA |
| riesgo | `question-state.js` lee snapshots Azure y constructores legados usan adjuntos sin conocer retiradas; ocultar UI no excluye evidencia ni invalida confirmaciones | Incorporar retirada en dependencias Azure y en todas las proyecciones activas de catálogo/grafo/contexto; probar referencias históricas y nuevas inferencias con fixtures | Backend/QA |
| riesgo | Job cancelado publica tarde o recuperación reutiliza una fuente eliminada | Persistir retirada/cancelación antes de abortar; comprobar estado y ACL en cada publicación/promoción; no revivir estados en catch o recuperación | Backend/QA |
| riesgo | Eliminar localmente se interpreta como liberar almacenamiento o habilitar restauración | Aviso de retirada activa con conservación histórica; mantener cuotas y referencias retenidas, sin prometer borrado físico ni agregar restauración no solicitada | Producto/Backend |
| riesgo | Revocación/acceso condicional durante trabajo | Estado requiere acceso o reconexión; sin cambios automáticos de identidad/permisos ni reintento de inferencia | Backend/Operación |
| dependencia | Extractor actual y controles de egress operativos | Reusar sus verificaciones, límites y runbooks; no dar red ni tokens al extractor | DevOps |

## 19. Estrategia De Pruebas TDD

La historia aún no inicia implementación. Tras aprobación y gate, cada escenario se convierte en prueba RED observada por comportamiento y luego implementación GREEN; mocks de Microsoft no sustituyen una comprobación delegada de tenant con datos sintéticos y autorización operativa.

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | sharepoint_link_requires_connection_and_snapshot_notice | e2e | DS-01 |
| ESC-02 | delegated_connection_rejects_identity_mismatch_and_hides_tokens | integration | DS-02 |
| ESC-03 | completed_import_merges_current_selection_once | integration/e2e | DS-03 |
| ESC-04 | partial_import_requires_explicit_selection | integration/e2e | DS-04 |
| ESC-05 | denied_or_login_response_never_becomes_document_evidence | unit/integration | DS-05 |
| ESC-06 | cancelled_selection_intent_survives_late_completion_and_recovery | integration | DS-06 |
| ESC-07 | uncertain_response_replays_receipt_without_cross_case_import | integration/e2e | DS-07 |
| ESC-08 | shared_snapshot_enforces_case_acl_and_redacts_connection_secrets | integration | DS-08 |
| ESC-09 | explicit_refresh_versions_evidence_and_invalidates_dependencies | integration | DS-09 |
| ESC-10 | connector_preserves_limits_egress_and_public_url_selection | unit/integration | DS-10 |
| ESC-11 | updates_promote_complete_versions_and_preserve_origin_history | integration/e2e | DS-11 |
| ESC-12 | local_removal_enforces_acl_cancels_jobs_and_invalidates_evidence | integration/e2e | DS-12 |
| ESC-13 | full_azure_refresh_preserves_snapshots_and_attachment_tombstones | integration/e2e | DS-13 |
| ESC-14 | removal_wins_late_updates_and_uncertain_receipts_without_cross_case_changes | integration/e2e | DS-14 |

Gates previstos del perfil: `npm run check:v4`, `npm run test:v4`, verificación de historia/governance y TRUST 5 con evidencia. Pruebas reales: flujo de consentimiento humano autorizado y fixture del tenant; ninguna consulta a enlaces privados se ha ejecutado durante este enriquecimiento.

## 20. Documentacion A Producir

- [ ] CP0–CP5 y CP2 con contratos de conexión/importación/intención, actualización efectiva, eliminación local y mensajes acordados.
- [ ] ADR de conexión delegada, almacenamiento de tokens, semántica de copia compartida y conservación de evidencia retirada.
- [ ] Wireframe y flujo aprobados, incluidos parcial, rechazo, incertidumbre, cancelación y alcance completo de Actualizar lista desde Azure.
- [ ] Manual de usuario: conectar Microsoft, importar, revisar cobertura, quitar, actualizar archivo/nombre/URL, confirmar actualización parcial y eliminar solo de V4 conservando el original.
- [ ] Runbook de tenant/scopes, almacenamiento privado, revocación/desconexión, estados de error y reversión compatible.
- [ ] Evidencia TDD, UAT sintética, comprobación autorizada del tenant y preservación de flujos públicos existentes.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5.
- **Razon:** Toca backend y frontend, autenticación/consentimiento delegado, tokens sensibles, API/modelos persistidos e integración externa; requiere ADR y aprobación del diseño antes de código.
- **Estimacion gruesa:** La referencia v1 de 4–7 días queda superada por el alcance CRUD v2. Reestimar después de aprobar el contrato y verificar la viabilidad del tenant, incluyendo promoción de versiones, retirada durable, dependencias Azure y regresión. No hay compromiso de plazo ni cotización para v2.
- **Siguiente paso:** Presentar wireframe y flujo; redactar/revisar CP2 con la fase técnica de permisos; obtener aprobación citable del paquete y ejecutar verify-story antes de CP3/implementación.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Pendiente
**Aprobado por (nombre y rol):** No otorgada; corresponde al PO solicitante de esta conversación.
**Fecha de aprobacion:** No registrada; pendiente de revisión del paquete v2.
**Evidencia de aprobacion (cita y canal):** No existe aprobación general de diseño/CP2. Las solicitudes «este link necesita sesion y si es de este tipo descarga y agrega al contexto» y «agrega en el crud de Archivos del requerimiento la opcion de eliminar o actualizar», conversación Codex, registran intención funcional. La respuesta asíncrona «Solo de V4; conservar el original (recomendado)» del 2026-12-01 resuelve únicamente Q-02. Ninguna se presenta como aceptación de todos los criterios ni autorización para implementar este contrato.
**Version aprobada:** Ninguna; v2 en revisión.

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-01 | Historia completa propuesta: conexión delegada, importación SharePoint, intención durable, parcial explícita y snapshot del caso; 10 AC, 10 escenarios y 10 sets simulados | Solicitud anonimizada e investigación de código/documentación primaria; sin implementación |
| v2 | 2026-12-01 | Gestión Actualizar/Eliminar para propios, URLs, SharePoint y Azure; candidatas con nombre/origen por versión, refresh Azure completo, retirada local durable y concurrencia; 14 AC, 14 escenarios y 14 sets simulados. Q-02 resuelta: conservar originales remotos | Ampliación solicitada y respuesta explícita de alcance; diseño/CP2 siguen pendientes, sin implementación |

## 24. Estimacion Para Cotizacion

**Modo de estimacion:** con IA y harness.

No se solicitó cotización. Esta sección registra inventario y condicionantes para una estimación posterior; no asigna horas facturables ni ofrece precio. La referencia gruesa de v1 no cubre la ampliación CRUD y deberá reestimarse tras aprobar el contrato v2 y completar la fase técnica de permisos.

### Inventario de cambios (base de la estimacion)

| Componente | Cambio concreto | Evidencia |
|---|---|---|
| Backend de conexión | Nueva conexión delegada ligada al actor, almacenamiento privado y estado/desconexión | Secciones 6, 10 y 18; `src/auth.js` actual no conserva tokens |
| Captura/contexto | Conector SharePoint e intención durable con unión/cancelación atómicas; metadata segura | `src/onboarding-v4/context-files.js`, `context-url.js`, `context-state.js`; AC-03 a AC-10 |
| Gestión local de fuentes | Versión candidata/efectiva, nombre/URL por versión, clasificación de proveedor y retirada durable con cancelación/ACL | AC-11, AC-12, AC-14; `context-files.js`, `context-state.js` |
| Azure y dependencias | Confirmación de refresh completo, supresión estable sin mutar snapshot e invalidación de referencias/confirmaciones en proyecciones activas | AC-12 a AC-14; `attachments.js`, `integrations.js`, `question-state.js`, catálogo/grafo y constructores documentales |
| Frontend | Estado de conexión, aviso snapshot, importar y agregar, actualización por tipo, eliminación local, parcial, cancelación y recuperación | Diseño Borrador de sección 9 |
| Integración/QA | Fixtures, TDD, regresión y validación delegada del tenant; carreras, historiales y eliminación de los cuatro tipos | ESC-01 a ESC-14; dependencia de permisos Graph |
| Documentación/operación | ADR, CPs, manual y runbook de conexión/recuperación | Sección 20 |

- **Version de la historia estimada:** v2, inventario actualizado para reestimación; referencia gruesa v1 superada, sin cotización.
- **Readiness al estimar:** EN REVISION.
- **Puntos abiertos bloqueantes al estimar:** 1, Q-01, aprobación de diseño/contrato.
- **Total PERT:** No aplica; no se pidió cotización ni se ha cerrado la viabilidad del tenant.
- **Contingencia:** No aplica mientras no exista estimación detallada.
- **Total con contingencia y rango de horas:** No calculados; no se presenta una cifra sin inventario técnico aprobado.
- **Duracion estimada y equipo:** Pendiente de reestimar el alcance v2 con backend, frontend, QA y apoyo de operación, asistidos por IA y harness; espera de terceros separada.
- **Supuestos de la cotizacion:** Si se solicita, basarla en conexión delegada viable, snapshot compartido aprobado, reutilización del extractor actual y eliminación exclusivamente local confirmada en Q-02.
- **Exclusiones:** Costos/licencias Microsoft, tiempos de aprobación del tenant, migración de permisos corporativos, indexación global y formatos nuevos.
- **Riesgos que cambian el precio:** Cambiar a ACL remota por lector, otra arquitectura de consentimiento, app-only o nuevos formatos requiere reestimar; no está incluido por defecto.
- **Re-estimar si:** Antes de comprometer plazo para v2; también si la verificación Graph no permite el alcance de lectura acordado, Q-01 modifica la semántica del snapshot, actualización o retirada, o cambia el diseño.
- **Validez de la estimacion:** El inventario corresponde a la propuesta v2 del 2026-12-01; no existe una estimación comercial vigente ni oferta.
