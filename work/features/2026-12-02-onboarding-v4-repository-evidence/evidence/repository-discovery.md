# Descubrimiento de repositorios: evidencia anonimizada

Fecha de observación: 2026-12-02. Informe generado: 2026-12-02 13:31:28 UTC. Actualización de lectura Azure REST y CI: 2026-12-02 13:35:56 UTC.

Alcance: inspección de metadatos en clones locales y en un servidor autorizado. No se modificaron repositorios del producto, referencias, checkouts ni configuración remota. Este informe documenta descubrimiento; no cierra CP4 ni CP5.

## Resultado observado

| Identificador anónimo | Evidencia disponible | Límite de la evidencia |
| --- | --- | --- |
| repo-mobile | Clon MAUI, dos referencias de funcionalidad almacenadas, proyecto xUnit y pruebas de búsqueda/asistente; pipeline YAML versionado. | Ambos SHA de funcionalidad confirmados por REST; checkout distinto. La plataforma objetivo depende de una propiedad externa. |
| repo-web | Clon web, referencia de funcionalidad almacenada, pruebas Jest de búsqueda/asistente y comandos de build/lint/test declarados; pipeline YAML versionado. | SHA de funcionalidad confirmado por REST; checkout histórico distinto de esa referencia. |
| repo-portal-web | Clon web, pruebas Vitest, comandos de build/lint/test declarados; pipeline YAML versionado. | No se identificó referencia específica de la funcionalidad en el inventario inspeccionado. |
| repo-api | Clon API, referencia de funcionalidad almacenada, proyecto xUnit y expediente FTD con comandos de build/test. | Los resultados del FTD son históricos; no se reprodujeron en esta inspección. |
| repo-commerce-api | Clon y solución .NET identificados. | No se encontró proyecto de pruebas ni pipeline YAML en el checkout inspeccionado. |
| repo-gateway | Clon y proyectos .NET identificados. | No se encontró proyecto de pruebas ni pipeline YAML en el checkout inspeccionado. |

Los nombres reales, rutas, SHA, referencias, URLs sanitizadas y rutas de pruebas están únicamente en el archivo privado `.runtime/ecosystem-deploy/live-validation/repository-discovery.json`, fuera de este worktree. Directorio privado con permisos `0700`; archivo con permisos `0600`. No se versionan nombres de clientes, identificadores de casos ni contenido de historias.

## Acceso remoto y pipelines

- Se intentó `git ls-remote` únicamente para las referencias de funcionalidad identificadas en repo-mobile, repo-web y repo-api, con interacción desactivada y autenticación existente. Los tres intentos devolvieron código 128 por fallo de autenticación. No se conservaron mensajes crudos que pudieran revelar credenciales.
- Se verificó una alternativa autorizada: la credencial existente del lector V4, resuelta solo en memoria dentro del contenedor. Las solicitudes HTTPS al host Azure conocido rechazaron redirecciones. Metadatos Git, las tres referencias exactas de repo-mobile/repo-web y sus definiciones de build devolvieron HTTP 200. Los SHA remotos coinciden con los snapshots inspeccionados. El fallo anterior de Git no equivale a ausencia de acceso Azure.
- Las referencias de los demás repositorios conservan condición de snapshots no confirmados remotamente. No se ejecutó fetch, checkout ni actualización de referencias.
- Los pipelines de repo-mobile, repo-web y repo-portal-web delegan en plantillas de un repositorio de infraestructura, usando una rama de desarrollo sin fijación a un SHA. Se verificaron sus referencias declaradas y, para repo-mobile/repo-web, la existencia de definiciones de build habilitadas que apuntan al YAML versionado. El contenido de las plantillas sigue sin verificarse; se consultaron ejecuciones existentes con el resultado detallado a continuación.
- No se encontró el clon de plantillas en una búsqueda acotada del servidor. Esto no demuestra su ausencia global.
- La ausencia de archivos YAML en los snapshots API inspeccionados no demuestra ausencia de pipelines configurados en el servicio remoto.

## Consulta de ejecuciones y plantillas

| Consulta autorizada | Resultado observado | Consecuencia |
| --- | --- | --- |
| repo-mobile: definición habilitada y primera rama de funcionalidad exacta | HTTP 200; cero ejecuciones visibles; sin página de continuación. | No hay resultado de CI comprobable para el SHA objetivo en esta consulta. |
| repo-mobile: misma definición y segunda rama de funcionalidad exacta | HTTP 200; cero ejecuciones visibles; sin página de continuación. | No hay resultado de CI comprobable para el SHA objetivo en esta consulta. |
| repo-web: definición habilitada y rama de funcionalidad exacta | HTTP 200; cero ejecuciones visibles; sin página de continuación. | No hay resultado de CI comprobable para el SHA objetivo en esta consulta. |
| Repositorio de plantillas de infraestructura y su referencia declarada | HTTP 404 tanto para metadatos como para referencias. | Puede tratarse de ubicación no disponible o visibilidad insuficiente; no demuestra ausencia global del repositorio. Contenido y SHA de las plantillas pendientes. |

Las consultas se limitaron a las definiciones y ramas identificadas, comparando el SHA esperado cuando hubiera resultados. No se inició ninguna ejecución. No se eligió una de las dos ramas móviles; esa decisión continúa pendiente.

## Comandos y pruebas

Se observaron scripts Jest y Vitest en manifests, proyectos xUnit y comandos .NET en documentación histórica. No se ejecutaron pruebas, builds ni pipelines; no se verificó un artefacto desplegado. No se convierten recuentos de archivos o resultados históricos en pruebas aprobadas de esta sesión.

## Pendientes para CP3–CP5

1. Confirmar mediante el acceso de lectura autorizado las referencias y SHA de los demás repositorios que formen parte del alcance; repo-mobile y repo-web ya tienen sus referencias de funcionalidad verificadas.
2. Elegir la referencia objetivo de repo-mobile entre las dos identificadas y relacionar los demás repositorios con el alcance aprobado.
3. Resolver la plataforma MAUI, obtener las plantillas CI y registrar los comandos completos y sus prerrequisitos.
4. Identificar el repositorio del motor/worker pendiente.
5. Ejecutar pruebas y builds sobre los SHA acordados, adjuntar resultados de CI y verificar entrega antes de cerrar CP4/CP5.

Excepción TDD: documentación de una inspección de solo lectura; no se modificó código productivo.
