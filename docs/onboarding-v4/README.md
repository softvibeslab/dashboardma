# V4 · Espacio del equipo

Manual del enriquecimiento completo, progreso y CP0–CP5: [Ecosistema 360 — usuario y administración](ecosystem.md).

**Enriquecimiento inicial al importar de Azure (2026-12-03):** bóveda de adjuntos, disparo automático configurable, administración e indicadores de consumo — manual y runbook en [enriquecimiento-inicial.md](enriquecimiento-inicial.md) (flag apagado por defecto; CP5 pendiente del PO).

**Manual de usuario y administración (1 dic 2026):** [PDF](wiki/user-manual.pdf) · [HTML navegable](wiki/user-manual.html) · [Markdown editable](wiki/user-manual.md).

V4 organiza el análisis por funcionalidad y por responsabilidad. El equipo completa la ficha, resuelve preguntas asignadas, revisa cada criterio y acepta una versión funcional antes de preparar su entrega técnica. Es un espacio interno compartido: «Mi trabajo» es un filtro; todos los integrantes autorizados pueden consultar el equipo.

**Versión publicada:** https://iamobilityappsinc.com/dashboard/onboarding-v4/. «Ingresar con mi cuenta» dirige al acceso Microsoft existente. Los comandos locales siguientes sirven para desarrollo con identidades de prueba.

**Publicado el 2026-11-27:** el diagnóstico de contexto, las preguntas por área, las sugerencias de Hermes y la confirmación humana tienen una [guía de usuario y base de wiki](wiki/README.md). El contrato y el estado de entrega están en [la feature de diagnóstico y preguntas](../../work/features/2026-11-27-onboarding-v4-context-questions/cp5-closure.md).

**Wiki del equipo (edición 2026-12-01):** [índice](wiki/README.md) · [informe de todo lo realizado](wiki/informe-2026-11.md) · [onboarding del equipo](wiki/onboarding-equipo.md) · [casos de uso con diagramas](wiki/casos-de-uso.md) · [arquitectura](wiki/arquitectura.md) · [dashboard de presentación (HTML)](wiki/onboarding-v4-dashboard.html) · [wiki navegable (HTML)](wiki/onboarding-v4-wiki.html).

La carga de documentos/URLs, el grafo de evidencia y la revisión de puntos por área se describen en la [guía de contexto y propuestas](context-files-and-proposal-review.md). El estado de validación y publicación está enlazado desde esa guía.

## Revisar localmente

Requiere Node.js 20 o superior. Desde la raíz de dashboardma:

```sh
npm run review:v4
```

Abrir http://127.0.0.1:4194/dashboard/onboarding-v4/. El comando genera cuatro identidades sintéticas y conserva sus claves en `.runtime/onboarding-v4-review/users.json` con permisos privados. Copia el token de la identidad deseada al acceso local; nunca lo publiques. La interfaz identifica explícitamente este modo y sus decisiones de prueba. El archivo permanece fuera de Git. No se precargan expedientes.

| Identidad local | Responsabilidad |
|---|---|
| ba | Crear, editar y asignar responsables |
| qa | Responder preguntas asignadas y revisar criterios |
| reviewer | Aceptar o devolver el funcional cuando está asignado |
| dev | Consultar y editar funcionales; preparar entregas aceptadas |

`npm run setup:v4` prepara las identidades sin arrancar el servidor. `Ctrl+C` detiene el proceso. Los expedientes de revisión persisten en `data/onboarding-v4-local-review`; no comparten datos con V2/V3. El arranque local deshabilita Azure/IA y escucha únicamente en 127.0.0.1.

## Recorrido del equipo

1. Crear un requerimiento en **Equipo**, o importar explícitamente un ticket cuando Azure esté configurado.
2. Recorrer Contexto → Funcional → Preguntas → Revisión → Entrega. Completar necesidad, alcance, actores, proceso y criterios. Las secciones opcionales admiten «no aplica» con explicación. Los escenarios son planes de prueba, no evidencia de software ejecutado.
3. Asignar responsable funcional, aprobador independiente y revisores de criterios. Las preguntas bloqueantes gestionadas necesitan respuesta y fundamento confirmados por su responsable; las anteriores conservan su compatibilidad hasta incorporarse explícitamente al nuevo seguimiento.
4. Enviar a revisión. Cada revisor decide sobre su criterio; el aprobador acepta la versión funcional completa cuando se cumplen las condiciones. Una devolución requiere motivo.
5. Descargar la ficha o preparar un paquete histórico con decisiones, fuentes y huellas de integridad. La entrega conserva el alcance aprobado y deja pendiente la preparación técnica.

Los comentarios sirven para conversar sobre una sección o un criterio. No aceptan ni modifican el funcional. Cambiar contenido invalida las decisiones afectadas; volver al texto anterior no recupera aprobaciones antiguas. Si otra persona guardó antes, se muestra conflicto y se conserva el borrador para compararlo con la versión vigente.

Las respuestas, comentarios y guía pendientes se conservan al recorrer las secciones y guardar otro formulario. Si sigues escribiendo mientras se guarda la ficha, el texto posterior queda pendiente de un nuevo guardado. **Descartar este borrador** pide confirmación y recupera solo el contenido guardado de ese formulario.

Ante un conflicto, **Aplicar combinación al borrador** reúne cambios en campos distintos; si ambos cambiaron el mismo campo, debes elegir qué versión conservar. Después se revisa y guarda la combinación. Los criterios, preguntas y escenarios se comparan como grupos completos. Si tu copia contiene respuestas de otra persona o asignaciones que no puedes cambiar, conserva la versión del equipo y reaplica tu texto. Un comentario cuyo destino cambió conserva su anclaje anterior hasta que revises y confirmes expresamente el nuevo destino.

## Mis áreas

Versión interactiva, con simulador, buscador y la nota técnica: [manual de Mis áreas](wiki/mis-areas-manual.html).

Cada persona configura **sus propias áreas**. Con **⚙ Configurar áreas** ves todas las áreas activas, marcas las tuyas, quitas las que no correspondan y eliges tu **área principal**. Coordinación también puede asignarlas desde Equipo. Pertenecer a un área te permite reclamar y confirmar sus preguntas, así que elige solo las áreas en las que realmente trabajas.

**Primera sesión.** Si ya tienes áreas, V4 muestra **Bienvenido** con ellas marcadas. Desmarca las que no correspondan o pulsa **⚙ Configurar áreas** para agregar otras; **Aplicar** te devuelve a Bienvenido. Con una sola área, esa es tu principal; con varias, elige **Área principal**. **Guardar** las confirma en Personas y V4 las usa de inmediato. Si al entrar no tienes áreas, se abre directamente **Configurar áreas** para que las elijas. **Ahora no** pospone la elección hasta tu próxima sesión del navegador; sin áreas no se guarda nada.

Si ves «Tu usuario aún no está vinculado al directorio del equipo», pide a coordinación que te vincule; V4 no crea personas automáticamente. Si tu participación está deshabilitada, Mis áreas no está disponible: habla con coordinación.

**Cambiar tus áreas después.** Pulsa tu nombre al pie de la barra lateral. El menú muestra tu nombre y correo, **Mis áreas** y **Cerrar sesión**. En Mis áreas puedes desmarcar áreas o usar **⚙ Configurar áreas** para agregar o quitar, con buscador. Las áreas archivadas no aparecen; si tenías una que se archivó después, al guardar se retira de tu membresía. En celular, tu nombre se muestra como un círculo con tus iniciales arriba a la derecha. El menú se recorre con las flechas y se cierra con Escape; Escape en Configurar áreas cierra solo esa ventana. Si alguien cambió tus áreas mientras editabas, tu selección se conserva para que la revises y vuelvas a guardar.

**Pedírselo a Hermes.** En el chat de un expediente abierto, con el modo de propuesta, escribe por ejemplo «cámbiame a QA como principal» o «quítame de Backend». Hermes propone una tarjeta **Mis áreas** solo entre las áreas que ya tienes; nada cambia hasta que pulses **Aplicar en mis áreas**. Para agregar un área nueva, Hermes te orienta a **Mis áreas → Configurar áreas**. Hermes nunca cambia las áreas de otras personas. Tras recargar, la tarjeta del historial puede verse «Por revisar» aunque ya la aplicaste; la fuente de verdad es tu membresía en **Mis áreas**.

## Tu siguiente paso y traer de Azure

Al entrar a V4 (después de Mis áreas), se abre el panel **Tu siguiente paso**. Muestra hasta 3 tareas que te tocan, en este orden: configurar tus áreas, preguntas **bloqueantes** que debes responder, criterios por revisar, versión funcional pendiente de tu decisión, expedientes tuyos con pendientes y propuestas de Hermes sin revisar. **Ir** abre el expediente en la pestaña correcta. **Ver todos** muestra hasta 5. **Ocultar por ahora** lo cierra hasta tu próxima sesión del navegador. El botón **Mi siguiente paso** de la barra superior, con el contador de pendientes, lo reabre cuando quieras. Solo aparecen expedientes donde tienes un rol.

**Traer un requerimiento de Azure** (solo con permiso de edición): pulsa **Traer de Azure** y escribe el número del ticket (`901`), pega su link (`https://dev.azure.com/<organización>/<proyecto>/_workitems/edit/901` o `https://<organización>.visualstudio.com/<proyecto>/_workitems/edit/901`) o parte del título. La guía muestra el resultado con **Importar este requerimiento** y **Buscar otro**. También puedes escribir **importar** o **sí**, que funciona solo cuando hay un único resultado; con varios te pide elegir. Si el ticket ya está en V4, verás **Ya lo tienes: abrir**; importar de nuevo nunca duplica. Al importar se abre el expediente y la guía te dice el siguiente paso.

Los links de otra organización o proyecto se rechazan. La búsqueda es de solo lectura y respeta la política de Azure vigente. Hay un máximo de 10 búsquedas por minuto por persona. Si Azure no está disponible, la guía ofrece **Crear requerimiento**. El agente no decide ni importa por su cuenta: cada importación requiere tu botón o tu «importar».

Referencia técnica:

- `GET /api/guide/state` devuelve `{counts, suggestions (≤5), idle, actor, canImport, azureAvailable}`.
- `POST /api/guide/azure/lookup {input}` devuelve `{kind:'id'|'link'|'title', items:[{id,title,project,importAllowed,existingCaseId}]}`. Errores: 400 si la entrada es inválida, 403 sin rol `editor`, 422 si el link es ajeno, 429 si se supera el límite y 503 si Azure no está disponible.
- La importación usa `POST /api/cases/import-azure`, que ya existía y es idempotente.

## Editar y eliminar

**Archivos y enlaces del requerimiento** (solo con permiso de edición). En **Preparar contexto → Archivos del requerimiento**, cada fila tiene un botón **⋯** con:

- **Renombrar**: cambia solo el nombre visible. La versión, la huella y si está en el contexto no cambian.
- **Reemplazar** (archivo): sube una versión nueva del mismo archivo, como antes.
- **Cambiar enlace** (enlace): crea un enlace nuevo con su propia lectura y retira el anterior. Si el anterior estaba en el contexto, el nuevo entra en su lugar.
- **Eliminar de V4**: pide confirmación. La fuente sale de la lista y del contexto, y si se estaba leyendo, la lectura se cancela. **No se borra el archivo original** (por ejemplo, en Azure o SharePoint). Los análisis y propuestas anteriores la siguen citando con la marca «fuente eliminada».

Si ves «La versión cambió; actualiza el contexto antes de guardar», es porque una lectura terminó justo en ese momento: la pantalla ya se actualizó, vuelve a pulsar la acción.

**Funcionalidades (requerimientos).** En la lista, el botón **⋯** de cada fila ofrece:

- **Editar título e iniciativa**, para quien puede editar el expediente.
- **Eliminar**, solo para **quien creó el requerimiento**. Hay que confirmar. El requerimiento desaparece de Mi trabajo, Equipo, la búsqueda y la guía. Quien abra un link guardado verá «Este requerimiento fue eliminado». Si venía de Azure, se puede volver a importar y se crea uno nuevo.

Las demás personas ven la pista «Solo quien creó el requerimiento puede eliminarlo». La eliminación es lógica: el expediente se conserva fuera del almacén activo (`cases-deleted/`) y operación puede recuperarlo.

Referencia técnica:

- `POST /api/cases/:id/context/(files|urls)/:entityId/rename {expectedRevision, clientRequestId, name}` → 200 (`displayName`).
- `POST /api/cases/:id/context/(files|urls)/:entityId/delete {expectedRevision, clientRequestId}` → 200 `{cancelledJobs}`. 404 si ya está retirada.
- `POST /api/cases/:id/context/urls/:urlId/replace {expectedRevision, clientRequestId, url}` → 202 con el enlace nuevo.
- `POST /api/cases/:id/delete {expectedRevision, clientRequestId, confirmTitle}` → 200. 403 si no lo creaste, 400 si el título de confirmación no coincide, 409 si la revisión es obsoleta, 410 si ya estaba eliminado. Las filas de `GET /api/cases` incluyen `canDelete`.

## Configuración interna

`npm run start:v4` utiliza SSO por defecto y falla si falta `SESSION_SECRET`. Reutiliza la cookie firmada `ma_ct_session` y el ingreso corporativo `/dashboard/auth/login`. El servicio de autenticación/proxy existente debe estar disponible en ese origen; el servidor V4 no implementa otro proveedor de identidad.

| Variable | Uso |
|---|---|
| V4_IDENTITY_ROLES_FILE | JSON privado de integrantes: id, name, email, tid, oid y roles |
| SESSION_SECRET | Secreto del firmante SSO existente; sin fallback local |
| V4_DATA_DIR | Almacenamiento exclusivo, por defecto data/onboarding-v4 |
| V4_PUBLIC_ORIGIN | Origen exacto permitido para POST, sin barra final |
| V4_LISTEN_HOST / V4_PORT | Por defecto 127.0.0.1 y 4194 |
| V4_BASE_PATH | Por defecto /dashboard/onboarding-v4 |
| V4_AZURE_PAT | Credencial de lectura del adaptador existente |
| V4_AZURE_IMPORT_POLICY | ids o project, según la autorización del operador |
| V4_AZURE_ALLOWED_IDS | IDs autorizados separados por comas para política ids |
| V4_AZURE_ALLOWED_PROJECT | Proyecto autorizado del adaptador para política project |
| V4_TEAM_DIRECTORY_FILE | Directorio privado de áreas y membresías explícitas; sin inferir áreas de roles |
| V4_HERMES_PROFILE_ENABLED / V4_HERMES_PROFILE_SOCKET / V4_HERMES_PROFILE_KEY | Perfil nativo dedicado y transporte privado |
| V4_KNOWLEDGE_CATALOG_FILE | Clientes, proyectos, fuentes y acceso autorizados |
| V4_HERMES_MODEL | Modelo documental heredado cuando no se activa el perfil dedicado |
| V4_HERMES_BROKER_SOCKET / V4_HERMES_BROKER_KEY | Socket privado y clave del broker existente |
| V4_HERMES_AUTHORIZED | true solo para un transporte previamente autorizado |

Los roles admitidos son editor, coordinator, reviewer y qa. La autorización SSO cruza exactamente tid+oid con la configuración del servidor. Los nombres/correos solo se usan para presentación. El adaptador Azure conserva el ámbito fijo ya definido en V3 y no escribe en Azure.

Con el perfil nativo dedicado, la asistencia IA analiza expedientes manuales o importados usando sus fuentes autorizadas. La alternativa heredada requiere fuente Azure compatible y transporte documental disponible. **Ver contexto** no genera inferencia. **Generar propuesta** crea una ejecución explícita; la salida no modifica la ficha. La incorporación es selectiva, humana y solo sobre contexto vigente. Se muestra la indisponibilidad real, incluyendo fuentes sin contenido extraído. El perfil dedicado `onboarding-v4` atiende diagnóstico, chat, resumen y enriquecimiento; [operación y límites](hermes-chat-operations.md).

## Heredar la V3 publicada

Estado del 2026-11-26: V4 publicada y healthy en el VPS; SSO configurado, configuración Azure y readiness del broker comprobados. Smoke público 7/7 y Chrome con ingreso dirigido a Microsoft. Se heredaron cinco integrantes editor/coordinator; falta designar reviewer/qa para completar revisiones independientes. [Estado de publicación](../../work/features/2026-11-26-onboarding-v4-team/publication.md) y [validación local](../../work/features/2026-11-26-onboarding-v4-team/cp4-validation.md).

El arranque `start:v4:inherit` habilita deliberadamente `V4_INHERIT_V3=true`. Reutiliza únicamente las variables autorizadas de identidad, origen, lectura Azure y broker documental de V3. Una variable V4 presente gana sobre V3, incluso si está vacía para desactivar una integración. El puerto, ruta, directorio de expedientes y modo local V3 nunca se heredan.

Con el archivo runtime privado suministrado por el operador, sin copiar sus valores al repositorio:

```sh
node --env-file=/ruta/privada/runtime-v3.env src/onboarding-v4/server.js --inherit-v3 --check-config
node --env-file=/ruta/privada/runtime-v3.env src/onboarding-v4/server.js --inherit-v3
```

`--check-config` informa configuración SSO, cantidad de identidades, lectura Azure configurada y readiness firmado del broker. No imprime secretos, no lee tickets ni ejecuta inferencia. Configuración detectada no equivale a una prueba de acceso corporativo o a una llamada real al proveedor. No se inicia con identidades sintéticas heredadas de `V3_REVIEW_USERS_FILE`.

Las claves heredables son `V3_IDENTITY_ROLES_FILE`, `V3_PUBLIC_ORIGIN`, `V3_AZURE_PAT`, `V3_AZURE_IMPORT_POLICY`, `V3_AZURE_ALLOWED_IDS`, `V3_AZURE_ALLOWED_PROJECT` y `V3_HERMES_MODEL`, `V3_HERMES_BROKER_SOCKET`, `V3_HERMES_BROKER_KEY`, `V3_HERMES_AUTHORIZED`. `SESSION_SECRET` se suministra explícitamente. No se descubren archivos `.env` ni se lee el estado operativo de V3.

El destino solicitado es `https://iamobilityappsinc.com/dashboard/onboarding-v4/`, junto a la V3 existente. Publicar esta ruta requiere instalar el servicio V4 aislado en el servidor; configurar variables localmente no la publica. La [receta de despliegue](deploy.md) conserva las conexiones autorizadas y mantiene datos propios.

## Onboarding heredado y adaptado

V4 recupera la presentación de fuentes y la guía de V3 dentro de cada expediente. El contexto original es legible y conserva descripción, criterios, hijos, comentarios y el estado real de los adjuntos. Los resúmenes IA se presentan por contenido funcional y referencias; una sugerencia puede llevarse a la guía editable, guardarse por separado y usarse después en una generación explícita.

Los pasos guían la navegación; no cambian estados ni conceden aprobaciones por haber visitado una pantalla. El historial sigue disponible. Se mantienen la incorporación selectiva de propuestas, los responsables de preguntas y la aceptación independiente sobre la versión exacta.

## Verificar

```sh
npm run check:v4
npm run test:v4
```

Las pruebas de navegador localizan Google Chrome en macOS o usan `CHROME_BIN`. Ejecutan un servidor temporal con fixtures sintéticos, sin credenciales corporativas ni llamadas pagadas. Guardan capturas en un directorio temporal e indican su ruta. Las pruebas V4 no requieren paquetes adicionales.

`npm run smoke:v4` comprueba de forma anónima la publicación en iamobilityappsinc.com: configuración SSO, interfaz, assets y rechazo de API privada. Una redirección al login no se considera una publicación V4 válida. El resultado no acredita que una identidad corporativa pueda iniciar sesión; véase la [receta de despliegue](deploy.md).

La aplicación usa un proceso escritor y JSON por expediente. Límites: 200 expedientes, 100 versiones funcionales, 200 criterios/preguntas y 1 MiB por solicitud editable. No está diseñada para varios procesos que escriban el mismo directorio. No se migraron expedientes V3; la publicación posterior autorizada tiene almacenamiento propio.

Contrato y evidencia: [feature aprobada](../../work/features/2026-11-26-onboarding-v4-team/README.md), [CP2](../../work/features/2026-11-26-onboarding-v4-team/cp2-spec.md), [CP4](../../work/features/2026-11-26-onboarding-v4-team/cp4-validation.md).
