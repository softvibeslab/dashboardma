# Análisis · Gestión de archivos y SharePoint en contexto

**Estado:** propuesta para revisión, 2026-12-01. No describe una función ya desplegada.

**Revisión 2:** incluye Actualizar y Eliminar en el CRUD. La eliminación local con conservación del original fue confirmada por el usuario. La aprobación global de la historia y CP2 permanece pendiente.

## 1. Lo que comprobamos

| Hallazgo | Evidencia local | Implicación |
|---|---|---|
| La sesión V4 contiene identidad y caducidad | `src/auth.js`, `startLogin`, `finishLogin`, `exchangeCode` | El acceso actual a V4 no permite descargar documentos por Graph |
| Se solicitan openid, profile, email y User.Read; el access token no se conserva | Mismo archivo | Hace falta una conexión delegada de documentos, con ciclo de vida propio |
| El capturador hace GET público, sin cookies corporativas | `src/onboarding-v4/context-url.js`, `ContextUrlCapture.capture` | No debe tratarse como un navegador autenticado |
| 401/403 y algunas pantallas de acceso se marcan requires-access | Mismo archivo | No distingue todavía sesión expirada de cuenta sin permiso |
| El extractor ya admite DOCX/PDF/XLSX e imágenes con OCR | `context-extractor.js`, `scripts/v4-context-extractor.py` | Podemos reutilizar el procesamiento del archivo original |
| La captura conserva URL original/final y redirecciones | `context-files.js` | Las URLs de descarga preautenticadas de Graph deben quedar fuera de persistencia y DTO públicos |
| La selección y el grafo ya identifican fuentes versionadas | `context-files.js`, `context-state.js`, `context-graph.js` | Se mantiene procedencia; se amplía el origen, no se convierte el HTML de login en evidencia |
| El usuario pidió incorporación automática para estos enlaces | Conversación del 2026-12-01 | Es una excepción explícita al flujo publicado de selección manual |
| Ya hay actualización de archivos propios y captura de enlaces dentro de Detalles | `context-files-ui.js`, `context-routes.js` | Se lleva al menú compacto; Eliminar es comportamiento nuevo |
| La versión nueva se activa antes de completar extracción | `context-files.js` | Conservar la última versión válida exige separar versión efectiva y pendiente |
| La actualización Azure captura y aplica una nueva versión de la fuente completa, conservando snapshots previos | Ruta `/azure-refresh`, `integrations.js`, `model.js` | La UI debe avisar del alcance; no prometer actualización individual ni revisión de diferencias previa |
| Azure conserva hashes de snapshots y referencias por índice/AttachedFile | `integrations.js`, `attachments.js`; consumo directo en `question-state.js` | Eliminación local necesita exclusión durable independiente del snapshot y aplicada a todas las proyecciones activas |

Se intentó consultar el enlace de ejemplo por el lector web; no fue accesible. El usuario indicó que requiere sesión. No se obtuvo su contenido ni se verificó el nombre, tamaño, formato efectivo o permiso del documento.

## 2. Experiencia propuesta

1. En **Añadir enlace**, pegar una URL. Reconocer el proveedor por el host configurado y la URL válida, sin descargar al escribir.
2. Para SharePoint, sustituir **Registrar enlace** por **Importar y agregar al contexto** y mostrar: «Se guardará una copia para las personas con acceso a este requerimiento».
3. Al pulsar, registrar una operación vinculada a expediente, persona, fuente e intención de inclusión. Si falta conexión, conservar la fila y ofrecer **Conectar Microsoft**.
4. Reutilizar autorización delegada vigente; si requiere interacción, abrir Microsoft y regresar al mismo expediente. La sesión de SharePoint en otra pestaña puede facilitar SSO, pero no es una credencial disponible para V4.
5. Comprobar acceso, descargar el original, validar tipo/tamaño y enviarlo al extractor existente. Mostrar estados reales, sin porcentajes inventados.
6. Con lectura completa y texto utilizable, incorporar la versión extraída al contexto. La fila muestra **SharePoint · En contexto**, acceso al original y **Quitar del contexto**.
7. Con lectura parcial, mostrar la cobertura y **Agregar lo disponible**. Una captura vacía, de login, fallida o denegada no se incorpora.
8. **Analizar contexto** y **Generar propuesta** siguen siendo acciones explícitas. Extraer e incorporar no significa que Hermes ya haya leído todos los fragmentos.

Para un DOCX/XLSX, la fila ofrece **Descargar original**; el visor actual no previsualiza esos binarios. Para texto, imagen o PDF compatibles puede ofrecer **Abrir**. La evidencia extraída se consulta en los detalles y fragmentos del contexto.

## 3. Autenticación y acceso

**Propuesta:** autorización Microsoft delegada, con la misma identidad `tid+oid` de V4; no usar una cuenta global para todos los usuarios. Conectar no concede permisos a un documento al que esa persona no tiene acceso.

La conexión de documentos se separa de la cookie de ingreso existente. Se propone OAuth authorization code con PKCE, estado y nonce de un solo uso y retorno restringido. Los tokens quedan cifrados en almacenamiento privado del servidor, vinculados a identidad y conexión; jamás en el expediente, las URLs del navegador, logs, archivos versionados ni contexto Hermes. La renovación se usa solo para completar operaciones solicitadas y nuevas acciones explícitas, no para un rastreo continuo. La biblioteca de autenticación y la retención/rotación del almacenamiento privado se precisarán en ADR/CP2. [Flujo oficial Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow).

Microsoft documenta la descarga por `GET /shares/{urlCodificada}/driveItem/content` y permiso delegado mínimo `Files.Read`. Esa ruta es la primera alternativa que se debe probar. El endpoint de resolución de metadatos `/shares/.../driveItem` documenta un mínimo distinto, `Files.ReadWrite`; no debe suponerse que ambos aceptan el mismo permiso. Si la descarga directa no cubre el enlace del tenant, se documentará el resultado y se decidirá una alternativa antes de ampliar permisos. No se solicitarán permisos de escritura automáticamente. [Descarga Graph](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content?view=graph-rest-1.0) · [Resolución de enlaces](https://learn.microsoft.com/en-us/graph/api/shares-get?view=graph-rest-1.0).

La descarga Graph puede devolver una redirección a una URL temporal preautenticada. Se sigue únicamente dentro del conector validado, sin reenviar el bearer token al destino. No se persiste esa URL. No se reutiliza el capturador público con un encabezado de autorización genérico. [Comportamiento de descarga](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content?view=graph-rest-1.0).

**Dependencias de despliegue por verificar:** aplicación Entra y tenant autorizados, callback registrado, consentimiento efectivo, política de acceso condicional y autorización al archivo. No se conoce todavía si el tenant permitirá consentimiento individual o exigirá aprobación administrativa. Esta verificación técnica no exige que el usuario pegue contraseñas o tokens en la conversación.

## 4. Semántica de la copia

La operación importa una **copia** al expediente, igual que un archivo adjuntado expresamente. La copia queda accesible según los permisos del requerimiento; no replica automáticamente los permisos ni las revocaciones posteriores de SharePoint. El aviso previo de la UI hace visible este efecto y forma parte del contrato a aprobar.

Se conservan proveedor, URL de origen protegida, fecha, hash, versión/captura y autor. Los identificadores estables del documento y su eTag se guardan cuando la ruta autorizada los proporcione; no se inventan ni se obliga a ampliar scopes solo para obtenerlos. La URL completa de compartición puede actuar como llave de acceso: su representación visible y su uso en prompts se minimizan, y no se envían sus parámetros de acceso a Hermes.

**Actualizar lectura** es explícito y vuelve a comprobar acceso antes de crear otra versión. No hay sincronización silenciosa ni descarga de carpetas. Perder permiso en SharePoint impide una nueva lectura; no borra retroactivamente una copia ya importada.

## 5. Contrato propuesto para precisar en CP2

Las rutas actuales separan registro, captura y selección. Para SharePoint se necesita una operación compuesta idempotente que pueda persistir la intención de incorporación incluso cuando falte autorización. La forma exacta del endpoint se fijará en CP2; no se presenta como API existente.

| Elemento lógico propuesto | Contenido / regla |
|---|---|
| Entrada de importación | URL, nombre opcional, revisión esperada y request ID; intención explícita de importar e incluir |
| Operación durable | ID, caso, persona iniciadora, fuente, versión objetivo, fase y resultado |
| Estado de conexión por persona | connected, connection-required, reconnect-required, consent-required, unavailable |
| Resultado de acceso al documento | access-granted o access-denied; un 403 del documento no significa que falte iniciar sesión |
| Estado de inclusión | pending, included, review-required, excluded, failed |
| Procedencia | sharepoint, URL original protegida, captura/versión, hash, fecha, metadatos disponibles |
| Recuperación | Consulta de estado por request/operation ID; no reenvío ciego ante respuesta perdida |
| Cancelación de inclusión | Quitar/excluir cancela intención pendiente y evita reinclusión por reintentos o polling |

Reglas de concurrencia:

- La extracción finaliza en el expediente y fuente originales aunque el usuario navegue a otra ficha.
- La incorporación se ejecuta en servidor sobre la selección vigente, conserva las otras fuentes y no depende de que siga abierta la pestaña.
- Se incluye exactamente la versión que se descargó y validó. Una captura más nueva no se sustituye accidentalmente por una terminación anterior.
- Antes de publicar resultados se revalida el acceso de la persona iniciadora y la elegibilidad de la fuente para el caso.
- Si la persona quitó la fuente o canceló su intención, una finalización tardía no la vuelve a agregar.
- Repetir el mismo request recupera el recibo. Un reintento explícito tras error no crea dos fuentes por la misma operación.
- Desduplicación segura inicial: mismo enlace canónico en el caso; hash de bytes sirve para versiones repetidas. Dos enlaces diferentes al mismo documento solo se unifican con identidad estable verificada, no por nombre parecido.

## 6. Estados que debe distinguir la interfaz

| Estado | Mensaje y acción |
|---|---|
| Falta conexión | **Conectar Microsoft**; URL y expediente conservados |
| Sesión V4 vencida | **Ingresar con mi cuenta**; no confundir con autorización del documento |
| Conexión Microsoft vencida | **Volver a conectar Microsoft**; recuperar la misma operación |
| Permiso denegado | «Tu cuenta no tiene acceso a este archivo»; **Abrir en SharePoint** |
| Descarga/extracción activa | Fase real; controles que no disparen otra importación |
| Lectura completa | **En contexto**; original y opción de quitar |
| Lectura parcial | Cobertura y confirmación **Agregar lo disponible** |
| Resultado de red incierto | **Consultar estado**; no repetir automáticamente |
| Archivo demasiado grande/no compatible | Motivo, origen y ninguna inclusión falsa |
| No configurado | Indicar conexión no disponible en ese entorno; no simular descarga |

## 7. Trabajo previsto por capa

| Capa | Prueba primero | Implementación prevista |
|---|---|---|
| Backend / autorización | Consentimiento, estado vencido, identidad distinta y desconexión | Conexión Graph aislada y almacenamiento privado |
| Backend / conector | Enlace compartido, redirects, 401/403, límite y contenido de login | Descarga autenticada del original con límites existentes |
| Backend / contexto | Reintento, finalización tardía, selección concurrente y lectura parcial | Operación durable + intención de inclusión, procedencia y versiones |
| Frontend | Reconocimiento, conexión cancelada, estados y vuelta al caso | Formulario y filas compactas; recuperación sin duplicar |
| Integración / grafo | Original → fragmentos → fuente seleccionada → referencias | Reutilizar extractor y proyección; no inferir contenido inexistente |
| QA / operación | Archivo sintético real del tenant con y sin acceso | UAT Microsoft, verificación de datos y publicación aislada |

Rutas de código relacionadas: `src/auth.js` como referencia de identidad; módulos nuevos de conexión/conector bajo `src/onboarding-v4/`; `context-files.js`, `context-routes.js`, `context-state.js`, `context-url.js`, `context-graph.js`; `public/onboarding-v4/context-files-ui.js`; pruebas `test/v4-context-*.test.js`. Los nombres nuevos definitivos pertenecen a CP2/CP3.

## 8. Validación antes de publicar

Confirmar primero que una cuenta de prueba puede descargar un documento sintético permitido y recibe denegación para otro. Después cubrir vuelta de OAuth, sesión caducada, errores de red, DOCX/PDF, OCR, cobertura parcial, 20 MiB, cancelación, reintentos, cambio de caso y conservación de otras selecciones. Ejecutar los gates del perfil y TRUST 5. Una descarga de ejemplo no demuestra acceso a toda la biblioteca.

## 9. Decisiones pendientes

La revisión del PO debe aceptar este flujo, el wireframe y la semántica de copia compartida por permisos del expediente. La configuración del tenant y la prueba de descarga con el mínimo permiso documentado son verificaciones técnicas previas a implementar/publicar la integración operativa. No se han pedido ni concedido permisos de Microsoft en esta revisión.

## 10. Administración compacta por fila

La fila conserva nombre, estado y **Abrir** o **Descargar original** según formato. Un menú **⋯** contiene Actualizar y **Eliminar de V4**; no se agregan tarjetas ni bloques permanentes. Los permisos efectivos del caso controlan las acciones tanto en UI como en servidor.

| Fuente | Actualización propuesta | Alcance visible |
|---|---|---|
| Archivo propio | **Actualizar archivo** | Corregir nombre y/o subir nueva versión |
| URL pública | **Editar o actualizar enlace** | Corregir nombre/URL o volver a capturar |
| SharePoint | **Actualizar desde SharePoint** | Corregir nombre/URL o descargar otra vez con autorización vigente |
| Azure | **Actualizar lista desde Azure** | Vuelve a leer descripción, comentarios, hijos y adjuntos del requerimiento completo |

La confirmación Azure ocurre antes del refresh existente y explica el alcance. Ese endpoint aplica el snapshot al terminar; después se revisa la nueva fuente antes de reconciliar el funcional. No existe una comparación remota previa ni una actualización granular de adjunto en este diseño.

### Actualizar sin perder la última lectura válida

Para archivos propios y enlaces, la nueva versión permanece pendiente mientras se procesa. Se conserva la versión efectiva, su descarga y su decisión de inclusión. Lectura completa activa la nueva versión de forma atómica; lectura parcial ofrece **Usar versión parcial** después de revisar cobertura; fallo conserva la anterior. El cambio de versión invalida dependencias afectadas y no hereda aprobaciones de contenido anterior.

El nombre y la URL deben conservarse por versión/captura: corregir el origen no reescribe hashes ni procedencia histórica. Antes de consultar una URL editada se vuelve a clasificar proveedor y validar destino. El token de Microsoft nunca se pasa al capturador público ni a un host arbitrario. Cambiar de proveedor aplica el flujo de acceso correspondiente.

### Eliminar solo del requerimiento V4

Decisión del usuario: **«Solo de V4; conservar el original (recomendado)»**, respuesta de aclaración en Codex el 2026-12-01. La confirmación nombra el archivo y explica que lo quita de la lista y del contexto activo; el original de Azure/SharePoint permanece intacto. La operación no promete destruir respaldos o registros históricos.

Al confirmar el servidor, la fuente deja de ser utilizable por nuevos análisis y por el grafo activo. Análisis, resumen, propuestas, respuestas y confirmaciones dependientes se marcan desactualizados según sus referencias; el historial conserva la evidencia de qué versión se usó. No se elimina contenido funcional humano por asociación automática. Sin confirmación del servidor, la fila permanece con estado **Eliminando de V4…** o **Consultar estado** ante incertidumbre.

La eliminación cancela intenciones y trabajos que podrían publicar esa fuente. El resultado tardío de una descarga, extracción, actualización o polling no la reincorpora. Se revalida revisión esperada, ACL del caso y existencia activa antes de modificar selección, versión o grafo.

Para Azure, la exclusión durable usa identidad estable del work item y del adjunto (URL/GUID verificado), nunca solo nombre o índice. Se guarda separada del snapshot inmutable para conservar hashes e integridad histórica, y se respeta tras refresh y reordenamientos. Debe aplicarse a catálogo, selección/context builder, grafo, API de adjuntos y consumidores directos como `question-state`. Ocultar la fila o deseleccionar solamente no cumple el requisito.

### Extensiones de contrato a precisar

- Referencia estable de fuente y proveedor; capacidades `canUpdate`, `canDelete` y alcance de actualización entregados por servidor.
- Versiones efectiva/pendiente, nombre y URL propios de cada versión; revisión de selección y estado de borrado local.
- Operaciones update/delete idempotentes con recibo consultable, control de concurrencia y fallos sin éxito anticipado.
- Exclusiones Azure persistentes e invalidación trazable de dependencias; sin modificar snapshots históricos.
- Estado de conexión Microsoft por persona, separado del acceso denegado a un documento concreto.

Estas extensiones aún no son endpoints ni DTO publicados. CP2 debe fijarlos con ADR, y CP3 planear pruebas RED→GREEN de actualización, eliminación, permiso insuficiente, resultado perdido, carreras y no resurrección tras refrescar Azure.
