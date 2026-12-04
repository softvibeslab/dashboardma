# Operación del perfil y chat de V4

El perfil nativo `onboarding-v4` atiende el chat, el diagnóstico de suficiencia y los controles Resumir contexto / Enriquecer funcional. El flujo de preguntas se documenta en [la base de wiki/manual](wiki/README.md). Las conversaciones son privadas por persona y expediente. Generar produce una propuesta; Aplicar selección o «aplica estos cambios» guarda la selección mediante las reglas de V4, con recibo idempotente. El modelo no tiene herramienta de escritura.

## Configuración y alcance

- Perfil: `/root/.hermes/profiles/onboarding-v4`. Recursos versionados en `integrations/hermes/onboarding-v4/`.
- Servicio: `dashboardma-onboarding-v4-hermes.service`. Código en `/srv/mobilityapps/hermes/onboarding-v4/release/scripts`, socket en `run/agent.sock`, clave privada `mediator.key`, estado efímero en `scratch/`.
- V4 utiliza `V4_HERMES_PROFILE_ENABLED=true`, `V4_HERMES_PROFILE_SOCKET`, `V4_HERMES_PROFILE_KEY` , `V4_KNOWLEDGE_CATALOG_FILE` y `V4_TEAM_DIRECTORY_FILE`. Ninguna clave se entrega al navegador.
- Compose incorpora `deploy/onboarding-v4-hermes.override.yml`, el grupo privado y tres montajes de solo lectura (socket, catálogo y directorio de áreas). Mantiene volumen V4 y SSO existente.
- Runtime fijado en `ae2a81ccc00e9b7c06301523e5bb09608397149c`; modelo, presupuestos y ocho skills se comprueban contra `profile.json`.
- SOUL/skills son inmutables dentro del worker. Su HOME temporal tiene los recursos enlazados y se descarta al terminar. Las conversaciones durables están en el volumen V4, no en memorias generales de Hermes.

El catálogo es configuración privada autoritativa. El ejemplo contiene datos sintéticos. Para mapear un proyecto se necesita cliente, proyecto, organización/proyecto Azure y IDs exactos de personas con permiso, más bindings explícitos para casos manuales. No inferir grants del rol editor ni añadir a todo el equipo. Una fuente común exige aprobación de reutilización y referencia de aprobación. Los cambios de catálogo invalidan accesos o propuestas según su versión/hash.

Sin clasificación, el modo `project-unmapped` se limita al caso y fuentes vinculadas de su creador/responsables/personas asignadas o lectores explícitos del caso. La entrega inicial del perfil no incluía extracción binaria/OCR. La entrega posterior de [contexto y propuestas](context-files-and-proposal-review.md) incorpora archivos propios, capturas explícitas de URLs, extracción/OCR y un grafo local de evidencia; requiere el extractor y los controles de salida descritos en esa guía. Los binarios de Azure no se extraen automáticamente. Registrar documentos externos en el catálogo tampoco implementa su lector: se reportan como no leídos hasta disponer de un lector autorizado. No habilitar índices globales como atajo.

## Validación

1. `npm run check:v4` y `npm run test:v4`.
2. Preflight desde el servidor con socket y archivo de clave privados: `node scripts/onboarding-v4-hermes-preflight.js`. Solo imprime descriptor, capacidades y aislamiento; no imprime credenciales.
3. Prueba real acotada: `V4_SMOKE_SOCKET=... V4_SMOKE_KEY_FILE=... node scripts/v4-profile-real-smoke.mjs`. Crea un servidor local y datos sintéticos temporales; hace llamadas pagadas para propuesta, resumen y enriquecimiento; aplica/repite un recibo sin llamar al modelo. No usar como healthcheck periódico.
4. Smoke público anónimo: `node scripts/v4-deployed-smoke.mjs`. Verificar además `chat.js`, `chat.css` y rechazo anónimo de rutas de chat. El inicio de sesión Azure humano es UAT separado.

## Actualización y reversión

Antes de conmutar, comprobar cero trabajos activos en el descriptor del mediador, cero ejecuciones documentales `in-progress` y cero jobs de chat queued/preparing/running y cero contextJobs queued/in-progress. Guardar respaldo privado del volumen y configuración, imagen y fechas de V3/V4. Construir imagen desde el commit revisado; validar Compose sin mostrar su expansión (contiene entorno privado). Cambiar solo `onboarding-v4` en el proyecto Compose `dashboardma-v4`.

Reversión: restaurar `deploy.env` y `runtime.env` del respaldo privado y recrear únicamente V4 con las recetas anteriores registradas en el recibo de despliegue. Conservar el volumen, chats, propuestas y recibos nuevos: el runtime anterior puede leer campos desconocidos, pero no aplica el gate de confirmación de preguntas gestionadas. Si ya se utilizó el flujo nuevo, una reversión debe conservar un runtime compatible con ese gate o suspender escrituras hasta completar la recuperación. No tratar lectura compatible como equivalencia funcional. No restaurar a ciegas el tar del volumen si hubo escrituras posteriores. Detener el mediador solo después de drenar sus trabajos. V3 y su broker no cambian.

Una tarea interrumpida se conserva sin repetición automática. Reintentar un mismo `clientRequestId` recupera su recibo; cambiar payload con ese identificador se rechaza. Un nuevo intento requiere nueva acción humana. El socket se recupera tras reinicio solo si pertenece al servicio, es un socket y ya no tiene listener; no sustituye archivos ni sockets activos.

El stream SSE del proveedor tiene un tope de transporte de 2 MiB para permitir sus metadatos repetidos; la salida efectiva conserva los límites aprobados de 2000 tokens y 32 000 bytes. El contexto enviado mantiene 40 000 bytes por llamada, hasta tres llamadas y cuatro herramientas por ejecución.


## Directorio de áreas y diagnóstico

El directorio productivo se administra desde [Equipo](https://iamobilityappsinc.com/dashboard/equipo/) o la vista completa Personas. Desde el 2026-11-27, People publica automáticamente sus áreas y membresías vinculadas en un directorio derivado; V4 lo monta como solo lectura y lo relee sin reinicios por edición. El override `onboarding-v4-people-directory.override.yml` debe ir después del de Hermes. No editar a mano ese derivado: el publicador valida identidades exactas, conserva revisiones y rechaza entradas inválidas. La [guía operativa de Equipo](../people/equipo.md) describe montajes, permisos, reintentos y reversión compatible.

La [operación inicial del directorio](../../work/features/2026-11-27-onboarding-v4-context-questions/team-directory-operation.md) documenta el origen aprobado de once personas y nueve áreas; esas asignaciones se preservaron durante la migración. `deploy/onboarding-v4-team-directory.example.json` sigue siendo un ejemplo sintético para otros entornos. Identidades, roles y permisos continúan en su configuración independiente; asignar áreas no los amplía. No guardar identidades corporativas en ejemplos versionados.

Para validar el incremento con proveedor real: `V4_SMOKE_SOCKET=... V4_SMOKE_KEY_FILE=... node scripts/v4-questions-real-smoke.mjs`. Hace hasta cuatro trabajos nativos acotados sobre datos sintéticos (diagnóstico, consulta de pregunta, reanálisis tras confirmar y enriquecimiento); no escribe casos productivos. No ejecutarlo como healthcheck.

Los reanálisis automáticos se disparan tras confirmar una respuesta o aplicar enriquecimiento. La decisión humana permanece guardada aunque falle Hermes. Un resultado obsoleto no se incorpora y requiere volver a analizar. Al reiniciar, trabajos pendientes se muestran interrumpidos y no se repiten. El diagnóstico compartido y el chat de pregunta usan únicamente la ficha y sus fuentes vinculadas; el chat general mantiene RK-001 y su historial privado.

El preflight de configuración debe usar un directorio temporal de datos (por ejemplo, `V4_DATA_DIR=/tmp/v4-config-validation`). La creación de un servidor recupera trabajos interrumpidos: no ejecutar un segundo servidor/preflight contra el volumen productivo mientras el escritor principal está activo.
