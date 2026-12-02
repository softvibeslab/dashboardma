# Equipo — personas y áreas

**Publicado y verificado el 2026-11-27.** Las rutas de Equipo y Personas, el acceso Microsoft y la lectura del directorio desde V4 se comprobaron en producción. Evidencia y límites en [CP5](../../work/features/2026-11-27-people-simple-v4/cp5-closure.md).

La vista sencilla se sirve en [Equipo](https://iamobilityappsinc.com/dashboard/equipo/). La [vista completa de Personas](https://iamobilityappsinc.com/dashboard/people/) conserva organización, notas, responsabilidades, frentes y participaciones. Ambas vistas guardan las áreas y membresías en el mismo documento de People. El [contrato CP2](../../work/features/2026-11-27-people-simple-v4/cp2-spec.md) y [ADR-005](../../work/features/2026-11-27-people-simple-v4/adr-005-canonical-team-directory.md) describen la fuente y la proyección a V4.

## Manual de usuario

### Entrar y encontrar una persona

1. Abre **Equipo** y pulsa **Iniciar sesión con Microsoft** si no tienes sesión corporativa.
2. En **Personas**, busca por nombre o correo. Puedes filtrar por un área o por **Sin área asignada**.
3. Comprueba las etiquetas de áreas en la fila. Si una persona tiene varias, la principal aparece identificada.
4. Pulsa **Editar áreas**.

Los nombres y correos proceden de la copia Azure configurada y no se editan desde esta pantalla. **Ver fecha de actualización** muestra la fecha de esa fuente. **Recargar lista** vuelve a leer la copia disponible; no realiza una sincronización en vivo con Azure ni garantiza cobertura de todo el tenant. Durante la preparación de este incremento, la copia contenía 28 personas; la interfaz calcula el total a partir de la fuente vigente.

Para guardar se requiere rol de coordinación en People. Una persona con acceso de consulta ve la información con los controles de edición deshabilitados. Tener un área, incluida QA o IA/Lead, no añade permisos.

### Asignar una o varias áreas

1. Marca las áreas a las que pertenece la persona.
2. Si seleccionas una sola, se convierte automáticamente en su área principal.
3. Si seleccionas varias, elige **Área principal**. Solo puedes elegir una de las seleccionadas. Se conserva la principal anterior si continúa en la selección.
4. Pulsa **Guardar áreas** una vez. Ese botón confirma el cambio; no hay una casilla adicional de confirmación.
5. Revisa el mensaje de guardado y aplicación en V4.

Puedes quitar todas las áreas: la persona queda sin área principal. Las notas, responsabilidades organizacionales, habilitación, frentes y participaciones no cambian al usar este formulario. El área principal organiza qué preguntas aparecen primero en V4; no asigna por sí misma responsables ni concede acceso a expedientes.

**Cancelar**, cerrar el panel o presionar Escape conserva lo ya guardado. Si hay una selección sin guardar, la interfaz pide confirmar su descarte. Si falla el guardado, mantiene la selección.

### Crear, renombrar, archivar y restaurar áreas

- **Crear:** abre **Áreas**, pulsa **+ Nueva área**, escribe el nombre y **Guardar área**.
- **Renombrar:** abre el menú **···** de un área y selecciona **Renombrar**. Cambia la etiqueta sin crear otra área ni perder sus miembros.
- **Archivar:** selecciona **Archivar** y confirma el efecto mostrado. El área deja de ofrecerse para nuevas asignaciones; conserva sus miembros, preguntas anteriores e historial.
- **Restaurar:** en **Mostrar**, elige **Áreas archivadas**; abre el menú del área y selecciona **Restaurar**.

La vista sencilla no ofrece eliminar áreas. La vista completa conserva su acción anterior para áreas sin miembros que nunca se hayan publicado en V4. Una vez compartida con V4, el sistema pide archivarla para conservar referencias históricas.

Una membresía existente en un área archivada puede conservarse o retirarse. No se puede añadir otra persona a esa área mientras permanezca archivada. Una pregunta anterior continúa visible; su responsable puede seguir respondiéndola conforme a sus permisos.

### Entender el resultado en V4

| Mensaje | Significado y acción |
| --- | --- |
| **Aplicado en V4** | La revisión y la huella publicadas coinciden con las que V4 acaba de leer. Recarga el requerimiento para ver las áreas actuales. |
| **Guardado; pendiente de verificar en V4** | People guardó la organización, pero todavía no se ha comprobado el consumidor. Usa **Reintentar conexión con V4** si está disponible. |
| **Áreas guardadas; pendiente de aplicar en V4** | Falló la publicación derivada. La decisión de People permanece guardada. No hace falta volver a asignar las áreas. |
| **Áreas guardadas; falta vincular esta persona con V4** | La identidad del directorio no tiene un vínculo autorizado a una cuenta V4. Operación debe comprobarlo; reintentar la publicación no crea ese vínculo. |
| **Conexión con V4 pendiente de configurar** | El entorno no tiene configurada esta integración. Las áreas se guardan en People. |

El guardado organizativo y la aplicación en V4 son pasos distintos. El mensaje general del directorio no demuestra que todas las personas de la copia Azure tengan acceso a V4. Tras guardar una persona, la vista comprueba además su vínculo particular.

### Resolver un conflicto o un error

Si otra persona guardó primero, la revisión ya no coincide. El formulario conserva tu selección y ofrece **Actualizar versión y conservar mi selección**. Lee las diferencias entre lo guardado y tu selección antes de volver a guardar. Un área archivada o retirada durante la edición puede dejar de estar disponible; la pantalla lo indica.

En la edición del nombre, **Actualizar versión y conservar el nombre** mantiene el texto mientras obtiene la revisión vigente. Ante un fallo de archivado, cierra la confirmación, recarga la lista y revisa el estado antes de reintentar.

Si termina la sesión, vuelve a entrar con Microsoft. Si no aparece alguien, revisa primero la antigüedad y cobertura de la copia Azure. Si aparece en Equipo pero no al asignar una pregunta en V4, verifica tanto su vínculo como su acceso previo al expediente: un área no amplía ese acceso.

### Usar la vista completa

**Vista completa** abre la pantalla anterior. Mantiene sus formularios, confirmaciones e historial, y añade el selector de área principal dentro de **Organización**. Guardar notas o responsabilidades conserva el principal mientras siga seleccionado. Si retiras el principal y dejas varias áreas, debes elegir otro.

Los frentes y participaciones continúan usando el catálogo existente V2/V3; no se duplican en Equipo ni forman parte de la proyección de áreas hacia V4.

## Referencia técnica

### Fuentes y módulos

| Componente | Responsabilidad |
| --- | --- |
| `public/equipo/index.html`, `app.js`, `styles.css` | Vista sencilla, panel de áreas, estados de guardado y comprobación de V4 |
| `public/people/app.js` | Vista completa compatible y selector principal |
| `src/people/server.js` | SSO, alias HTTP, fuente Azure y ejecución del escritor |
| `src/people/store.js` | Documento canónico, validación, revisiones, historial y cola del único escritor |
| `src/people/v4-directory.js` | Vínculos verificados y publicación atómica de directorio derivado |
| `src/onboarding-v4/team-directory.js` | Validación, lectura vigente y huella semántica del consumidor |
| `deploy/people-v4-directory.override.yml` | Montajes privados y grupo suplementario de People |
| `deploy/onboarding-v4-people-directory.override.yml` | Montaje del directorio derivado de solo lectura en V4 |

People conserva `{revision,areas,people,history}`. Cada área tiene `{id,name,active}`. La ficha organizacional tiene `{id,areas,primaryAreaId,responsibilities,enabled,notes}` y conserva los campos existentes no editados. Las identidades, nombres y correos siguen perteneciendo a la copia Azure; los roles pertenecen a su configuración autorizada independiente.

### HTTP y estado

Ambos prefijos, `/dashboard/people` y `/dashboard/equipo`, usan el mismo escritor. El alias de Equipo devuelve su propia ruta de retorno para Microsoft.

| Operación | Contrato |
| --- | --- |
| `GET /api/state` | Fuente Azure, estado canónico, actor, permisos y `projection` |
| `POST /api/action` · `person.areas` | `{type,id,revision,confirm:true,data:{areas,primaryAreaId}}`; cambia solo áreas y principal |
| `POST /api/action` · `person.save` | Conserva el contrato completo; admite principal y preserva el anterior cuando sigue seleccionado |
| `POST /api/action` · `area.save` | Crea, renombra, archiva o restaura mediante nombre y `active` |
| `POST /api/v4/publish` | `{revision,confirm:true}`; reintenta sin volver a guardar ni crear otra entrada de historial |
| `GET /dashboard/onboarding-v4/api/team-directory-status` | SSO V4; devuelve solo `{revision,contentHash}` |

Las mutaciones exigen coordinador, Origin exacto, revisión vigente, confirmación explícita y campos permitidos. La identidad SSO se resuelve por tenant y object ID exactos; no por nombre o correo.

**Autoservicio «Mis áreas» (2026-12-02, decisión del PO v4).** Excepción acotada al requisito de coordinador, usada por el onboarding de primera sesión, «Configurar áreas» y el menú de identidad de V4. Cada persona configura **sus propias áreas** entre todas las áreas activas (agregar, quitar, principal); nunca las de otra persona. **Riesgo aceptado por el PO:** la membresía de área habilita reclamar y confirmar preguntas de esa área en V4.

| Operación | Contrato |
| --- | --- |
| `GET /api/self` | Sesión SSO; `{schema:'people.self.v1',linked,enabled,revision,areas:[{id,name}] (todas las áreas activas: catálogo de «Configurar áreas»),membership:{areas,primaryAreaId}\|null,onboarding:{status,at}\|null}` |
| `POST /api/self` · `person.areas.self` | `{type,revision,confirm:true,data:{areas,primaryAreaId}}` o `data:{defer:true}`; sin `id` de persona |

La persona editada es siempre la vinculada por binding (`tid`+`oid`) a la sesión; no se acepta un identificador de persona y no requiere roles de People.

| Situación | Respuesta |
| --- | --- |
| Sin binding | 403 al escribir; `GET` sin catálogo; no crea personas |
| Persona con `enabled:false` | 403 (guardar y posponer); `GET` con `areas:[]` |
| Área archivada que la persona no tenía, o inexistente | 400 |
| Selección vacía o principal fuera de la selección | 400 |
| `defer` sin registro de persona | 409 (no crea registro; la UI pospone solo en la sesión del navegador) |
| `defer` con onboarding completado | 409 |
| Guardar válido | marca `onboarding.status:'completado'` y republica la proyección |

La historia registra `type:'person.areas.self'` con el actor del binding. El camino de coordinador (`person.areas`, `person.save`) sigue igual y conserva la marca de onboarding existente. Requiere la proyección V4 configurada (bindings e identidades); sin ella responde 503. Hermes recibe como catálogo solo las áreas que la persona ya tiene y la validación del chat rechaza cualquier otra; para agregar áreas orienta a «Configurar áreas».

`projection` contiene `status: published|pending|disabled`, `revision`, `contentHash`, `linkedPersonIds`, `unlinkedCount` y mensaje opcional. Los IDs enlazados pertenecen al snapshot Azure. El DTO no expone tenant, object ID ni el archivo de vínculos. `published` confirma la escritura del derivado; la UI solo anuncia aplicación tras comparar revisión/huella con V4 y, para una edición individual, comprobar el vínculo de esa persona.

### Publicación y recuperación

La proyección incluye áreas activas y archivadas y las membresías vinculadas. No transporta notas, responsabilidades, roles o permisos de proyectos. Personas sin vínculo permanecen en People y no se enrolan automáticamente.

El publicador valida todos los vínculos contra el archivo de identidades V4. Un vínculo huérfano, duplicado o inválido impide publicar el conjunto; se conserva el último archivo bueno. La huella ordena áreas, miembros y áreas de cada miembro y normaliza `active` omitido como verdadero. Cambiar notas o repetir una publicación idéntica no cambia su revisión. Cambiar contenido organizativo incrementa la revisión derivada.

People guarda primero el documento canónico y después publica. Si falla la publicación, devuelve el guardado exitoso con estado pendiente. El arranque, una lectura posterior o el reintento explícito intentan recuperarla sin añadir historia. Un documento canónico ausente/vacío de revisión 0 no reemplaza un derivado previo no vacío.

La operación admite **un solo proceso escritor People**. Su cola por ruta canónica serializa cambios y publicaciones; no utiliza leases persistentes `.lock`. Un lock residual de la implementación anterior se ignora sin borrarlo, de modo que no bloquea la recuperación tras un cierre inesperado. La escritura sigue siendo atómica mediante archivo temporal y `rename`. No se afirma una transacción distribuida entre People y V4, ni soporte de varias réplicas escritoras.

## Operación y despliegue

**Publicación verificada:** People y V4 ejecutan la revisión `f581c5f2765d102d76693e100c35d04031cdf5d2`. Se conservaron nueve áreas, once membresías, las identidades y los permisos existentes. El directorio derivado y V4 coinciden en revisión y huella. La copia Azure contiene 28 personas y mantiene su fecha `2026-11-13T22:56:17.104Z`; las otras 17 no reciben automáticamente identidad ni permisos V4. Recibo y pruebas en CP5.

Se conservan la sesión corporativa, roles People, copia Azure y volumen propios. La integración añade estas variables de runtime:

| Variable | Contenido |
| --- | --- |
| `PEOPLE_V4_DIRECTORY_DIR` | Directorio dedicado de salida; contiene `team-directory.json` |
| `PEOPLE_V4_BINDINGS_FILE` | Archivo privado `people.v4-bindings.v1` con `personId,actorId,tid,oid` por vínculo verificado |
| `PEOPLE_V4_IDENTITIES_FILE` | Archivo autorizado de identidades/roles V4; solo lectura |

En Compose, `PEOPLE_V4_IDENTITIES_GID` añade el grupo privado necesario para leer identidades y vínculos; debe corresponder a los permisos reales del VPS, no a una constante inventada. People se ejecuta como UID/GID 1000 y necesita escritura en su volumen y en el directorio derivado. Los archivos de vínculos/identidades se montan de solo lectura.

V4 usa `V4_PEOPLE_DIRECTORY_DIR` para montar **el directorio completo** de salida como solo lectura. Su `V4_TEAM_DIRECTORY_FILE` apunta a `/run/v4/people-directory/team-directory.json`. Montar el directorio permite que la siguiente lectura vea cada reemplazo atómico: **no se reinicia V4 cada vez que cambia un área**. La pestaña abierta debe recargar el requerimiento para obtener su vista actual. Esto no cambia la carga de roles al arrancar; altas o cambios de permisos tienen su operación independiente.

La imagen People incorpora `src/onboarding-v4/team-directory.js`, necesario para validar y calcular la misma huella que el consumidor. La regla de proxy contempla únicamente las rutas de People y Equipo; se mantiene el puerto interno 4195.

### Publicar con datos existentes

1. Respaldar configuración privada y volúmenes. Comprobar un único escritor People y drenar trabajos activos de V4 antes de recrear su contenedor.
2. Reconciliar la fuente Azure, las membresías autorizadas existentes y los IDs de área V4. Abortar si aparecen conflictos inesperados. La preparación de este incremento observó People vacío y once membresías V4 autorizadas.
3. Sembrar el documento canónico y conservar la revisión/directorio V4 vigente como base. Mantener los vínculos exactos fuera de Git; no introducir datos personales en fixtures o capturas.
4. Construir las imágenes revisadas y validar con datos temporales. No iniciar otra instancia People apuntando al almacenamiento productivo: el arranque también puede publicar.
5. Reemplazar únicamente People y V4 con sus montajes compatibles. No reconstruir V2/V3 desde este worktree; sus catálogos y runtimes productivos se conservan.
6. Verificar las dos vistas, assets, autenticación, comparación de revisión/huella y preservación de datos. Registrar límites de UAT; no fabricar una cookie corporativa para suplantar una sesión humana.
7. Registrar la publicación en CP5. Ante reversión, conservar las decisiones posteriores y la compatibilidad con áreas archivadas; no restaurar un volumen anterior sobre nuevas escrituras.

### Comprobaciones y diagnóstico

- `npm run check:people` y `npm run test:people`: sintaxis, dominio, HTTP, proyección y recorrido de interfaz según los scripts de este release.
- `npm run check:v4` y `npm run test:v4`: consumidor y regresión V4.
- Evidencia ejecutada: [CP4](../../work/features/2026-11-27-people-simple-v4/cp4-validation.md). Los resultados de pruebas no sustituyen la verificación productiva.
- Estado pendiente: comprobar configuración, permisos del directorio, bindings y coincidencia exacta con identidades autorizadas.
- Publicado en People pero no comprobado en V4: revisar montaje de directorio completo, ruta efectiva, acceso SSO al endpoint y coincidencia de hash/revisión.
- Sin vínculo: verificar identidad Azure y autorización V4 por el procedimiento operativo; asignar un área no crea permisos.
- No publicar contenido de archivos privados, tokens, cookies ni detalles personales en logs o incidencias.
