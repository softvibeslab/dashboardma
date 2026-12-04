# Historia Enriquecida: Equipo: pestaña Proyectos, proyectos en Personas y desactivación de personas

**Readiness:** LISTA
**ID:** HU-equipo-proyectos-01
**Solicitante:** Coordinación del equipo (Rogelio, chat Claude Code 2026-12-04)
**Product Owner (aprueba):** Product (owner_accountable del perfil)
**Enriquecido por:** Agente Claude (skill /enrich)
**Fecha:** 2026-12-04
**Version:** v1

> Expediente unico de la historia: todo lo necesario para decidir **que** se va a construir
> antes de escribir codigo. Enriquecer **no autoriza implementacion**. El desarrollo solo
> inicia cuando `Readiness: LISTA` y el verificador lo confirma:
> `install/verify-story.sh work/stories/2026-12-04-equipo-proyectos-y-desactivacion.md` (o `.ps1`).
> Guia y banco de preguntas: `docs/story-readiness.md`.
>
> Valores controlados (el verificador los lee; escribelos tal cual):
> - Readiness: `BORRADOR` | `EN REVISION` | `LISTA` | `BLOQUEADA`
> - Origen: `Proporcionado` (lo dio el solicitante) | `Propuesto IA` (lo construyo el agente) |
>   `Propuesto Hermes` (lo propuso la base de conocimiento; igual requiere aceptacion del PO)
> - Estado PO: `Pendiente` | `Aceptado` | `Ajustar` | `Rechazado` | `Descartado`
> - Validado PO (datos): `Pendiente` | `Si` | `Ajustar` | `No`
> - Tipo de punto abierto: `Pregunta` | `Supuesto` | `Diferida`
> - Estado de punto abierto: `Abierta` | `Respondida` | `Validado` | `Descartada` | `Diferida`
>
> Privacy by default: sin datos reales, secretos ni nombres de clientes en datos de prueba.
> La tabla operativa real (25 personas con correo) vive en `data/people-projects-seed.json`
> (ruta `/data/` excluida del versionado); este expediente solo referencia su estructura.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** En la vista Equipo (`/dashboard/equipo/`): (a) nueva pestaña **Proyectos** con la tabla `# | Usuario | Correo | Proyectos` y edición de asignaciones de proyecto por persona; (b) columna y filtro **Proyectos** en el grid existente de Personas; (c) **desactivar/reactivar** personas (baja lógica) que las oculta de ambas vistas (Equipo y Personas) y las excluye de la proyección a V4.
- **Por que ahora:** La coordinación necesita ver y mantener en qué proyecto y app trabaja cada persona (hoy solo existe el dato plano "proyectos observados en Azure" en la vista completa), y necesita retirar de las listas y de V4 a personas que ya no participan, sin depender de ediciones en Azure.
- **Costo de no hacerlo:** La asignación persona→proyecto vive en hojas sueltas o en la memoria de coordinación; personas que ya no participan siguen apareciendo en listas y recibiendo preguntas en V4.
- **Alternativa mas barata considerada:** Mostrar solo `directory.users[].projects` del snapshot Azure (solo lectura, ~0.5 día). No basta: el solicitante requiere granularidad proyecto·apps (p. ej. `Ajover · CustomerApp, SalesApp`) que el snapshot plano no trae, y mantenerla editable sin regenerar el snapshot. La desactivación tampoco existe en esa alternativa.

## 2. Historia

Como **coordinador del equipo**, quiero **ver y editar los proyectos/apps de cada persona en Equipo y poder desactivar a quien ya no participa**, para **tener la asignación real del equipo en un solo lugar y que las personas inactivas no aparezcan en listas ni reciban preguntas en V4**.

- **Problema actual:** `/dashboard/equipo/` solo gestiona áreas; el dato de proyectos del snapshot Azure es plano y de solo lectura (`src/people/server.js:14`, vista completa `/dashboard/people`); no existe baja lógica de personas: toda identidad del snapshot aparece siempre.
- **Metrica de exito:** Las 25 asignaciones proporcionadas quedan visibles y editables en la pestaña Proyectos; una persona desactivada desaparece de Personas, Proyectos, la vista completa y del `team-directory.json` publicado a V4 (verificable por hash/revisión).

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Mensajes del solicitante en el chat (2026-12-04): tabla de 25 personas + 2 ampliaciones (grid Personas y desactivar) + 4 respuestas a puntos abiertos | usar |
| Diseno (mockup, prototipo, wireframe) | No | - | proponer wireframe (seccion 9) |
| Criterios de aceptacion | No | - | proponer (Propuesto IA) |
| Escenarios de prueba | No | - | proponer (Propuesto IA) |
| Datos de prueba | Parcial | Tabla real de 25 personas (seed operativo, `data/people-projects-seed.json`); para pruebas se simulan datos | usar como seed / simular (Simulado IA) |
| Reglas de negocio | Parcial | "son proyectos diferentes" (fila 19), "según tu recomendación" (desactivar, no eliminar), "sí" (aplica a ambas vistas), "Proyectos" (nombre de pestaña) | usar y proponer |
| Contratos o integraciones | Si | Estado People `people.v1` (`src/people/store.js`), proyección a V4 `team-directory.v1/v2` (`src/people/v4-directory.js`) | usar |

### Fuentes De Contexto

**Modo de contexto:** workspace (perfil: `hermes: disabled`, `default_context: workspace`)

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | repo workspace | Si | rama `feat/v4-azure-import-enriquecimiento-inicial`, commit `84b4597` | Modelo People (`src/people/store.js`), server y rutas (`src/people/server.js`), proyección V4 (`src/people/v4-directory.js`, `src/onboarding-v4/team-directory.js`), UI Equipo (`public/equipo/index.html`, `public/equipo/app.js`), UI vista completa (`public/people/app.js`), tests existentes (`test/people*.test.js`), manual (`docs/people/equipo.md`) |
| Tabla del solicitante | documento (chat) | Si | Chat Claude Code 2026-12-04; normalizada en `data/people-projects-seed.json` | 25 personas con correo y asignaciones proyecto·apps; define el seed y la granularidad del modelo |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | El snapshot Azure ya valida `users[].projects` (arreglo plano de strings) y la vista completa lo muestra como "Proyectos observados en Azure" | `src/people/server.js:14`, `public/people/app.js:23` | - |
| Hecho | El estado People es `{revision, areas, people, externals, history}` con control de concurrencia por `revision` (409) y historial auditable | `src/people/store.js:4,101` | - |
| Hecho | El registro de persona ya tiene `enabled` ("ficha organizacional habilitada"), con semántica distinta a una baja lógica; la proyección V4 lo ignora | `src/people/store.js:74,121`, `src/people/v4-directory.js:89-93` | - |
| Hecho | La proyección a V4 publica membresías solo de personas con binding y áreas; los externos con `active===false` ya se excluyen con un `continue` | `src/people/v4-directory.js:62,89-93` | - |
| Hecho | Equipo y la vista completa comparten el mismo estado y API (`/dashboard/people` y `/dashboard/equipo` sirven las mismas rutas) | `src/people/server.js:9` | - |
| Hecho | Las identidades proceden solo de Azure; al recargar el snapshot, toda identidad presente reaparece. Una "eliminación" local sin tombstone se desharía sola | ADR-005 (`work/features/2026-11-27-people-simple-v4/`), `src/people/server.js:12-16` | - |
| Supuesto | Las asignaciones de proyecto NO se publican a V4: el esquema `team-directory` no cambia; solo se filtran personas desactivadas | El solicitante pidió visualización/gestión en Equipo, no comportamiento nuevo en V4 | Si V4 necesitara proyectos, habría cambio de esquema y re-estimación (Q-06) |
| Supuesto | Los nombres de proyecto son texto libre con autocompletado desde los ya usados; no se requiere un catálogo CRUD de proyectos como el de áreas | La fuente de verdad del solicitante es una tabla simple; un catálogo duplicaría gestión sin pedido explícito | Si se exige catálogo gestionado, crece alcance (~+0.5 día) (Q-07) |
| Supuesto | Desactivar no revoca la sesión SSO ni los roles de acceso al dashboard (`PEOPLE_ROLES_FILE` es del operador) | Separación existente permisos vs organización (`docs/people/equipo.md`) | Falsa sensación de seguridad; se documenta explícitamente (BR-08) |

## 5. Alcance

**Incluye:**

- Pestaña **Proyectos** en `/dashboard/equipo/` (`#proyectos`): tabla `# | Usuario | Correo | Proyectos`, búsqueda por nombre/correo, filtro por proyecto, orden alfabético; acción "Editar proyectos" por fila (solo coordinación).
- Modelo de datos: campo `projects: [{project, apps[]}]` en el registro de persona del estado People (default `[]`); nueva acción `person.projects` con revisión, confirmación, historial y permisos iguales a `person.areas`.
- Columna **Proyectos** (tags `Proyecto · App1, App2`) y filtro "Todos los proyectos" en el grid de Personas de Equipo.
- **Desactivar/reactivar persona**: campo `active` (default `true`, tombstone local que sobrevive recargas del snapshot), acción `person.active`, confirmación explícita, filtro "Mostrar: Activas / Desactivadas / Todas"; efecto en ambas vistas (Equipo y Personas) y exclusión de sus membresías en la proyección publicada a V4.
- Seed único de las 25 asignaciones desde `data/people-projects-seed.json` por match de correo (script `scripts/seed-people-projects.mjs`); correos sin match se reportan, nunca se inventan identidades.
- Manual de usuario actualizado (`docs/people/equipo.md`).

**No incluye:**

- Publicar proyectos a V4 ni cambiar el esquema `team-directory` (solo se filtran desactivadas).
- Eliminación física de personas ni escritura hacia Azure AD/DevOps.
- Revocación de cuentas, sesiones o roles de acceso al dashboard.
- Catálogo CRUD de proyectos (alta/renombrar/archivar como áreas) — evolución futura si se pide.
- Cambios en personas externas (ya tienen su propio activar/desactivar).
- Sincronización automática con `directory.users[].projects` del snapshot Azure (se mantiene informativo en la vista completa).

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Coordinador (rol `coordinator`) | Editar proyectos de una persona; desactivar/reactivar con confirmación; ver desactivadas con el filtro | Eliminar personas; editar nombre/correo (vienen de Azure); cambiar permisos de acceso |
| Miembro interno (sin `coordinator`) | Ver pestaña Proyectos, columna Proyectos y personas activas en modo consulta | Editar proyectos; desactivar/reactivar; por defecto no ve desactivadas |
| Invitado externo (link con token) | Nada en Equipo (sin cambios: no accede a estas rutas) | - |

## 7. Flujos

**Flujo principal (editar proyectos):**

1. Coordinación abre `/dashboard/equipo/#proyectos`.
2. Busca a la persona (nombre o correo) o filtra por proyecto.
3. Pulsa **Editar proyectos**: drawer con las asignaciones actuales (proyecto + apps), puede agregar, editar o quitar.
4. Guarda; el sistema valida revisión, registra historial y refresca la tabla.

**Flujo principal (desactivar):**

1. En Personas o Proyectos, coordinación pulsa **Desactivar** en la fila.
2. Diálogo de confirmación explica el efecto: desaparece de las listas activas de Equipo y Personas, deja de recibir preguntas en V4; áreas y proyectos se conservan; no revoca su cuenta.
3. Confirma; la persona pasa a estado desactivada, se republica la proyección V4 sin sus membresías y la UI muestra el estado de verificación (patrón existente).
4. Para reactivar: filtro "Mostrar: Desactivadas" → **Reactivar** → recupera áreas/proyectos previos y vuelve a la proyección.

**Flujos alternos y de error:**

- FA-01: Conflicto de revisión (otro coordinador guardó primero) → 409; el drawer conserva la selección y ofrece "Actualizar versión y conservar mi selección" (patrón existente).
- FA-02: Correo del seed sin match en el directorio → se lista en el reporte del script; no se crea nada.
- FA-03: Usuario sin `coordinator` → botones deshabilitados; un POST directo a la API recibe 403.
- FA-04: Persona desactivada presente en una recarga del snapshot Azure → permanece desactivada (tombstone en estado People).
- FA-05: Fallo al republicar a V4 tras desactivar → decisión guardada en People, estado "pendiente de aplicar en V4" con reintento (patrón existente).
- FA-06: Estado People previo sin `projects`/`active` → carga sin error con defaults (`[]`, `true`).

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Una asignación de proyecto es `{project, apps[]}`; `apps` puede ser vacío; una persona puede tener varias asignaciones y el mismo nombre de proyecto puede repetirse entre personas | Tabla del solicitante + respuesta 1 (fila 19: proyectos diferentes) | Luis Solano: `webApps`, `backendServicesWeb`, `Ajover`, `mobileApps · Ajover, Bocadeli` (4 asignaciones) |
| BR-02 | Render de proyectos: `Proyecto` solo, o `Proyecto · App1, App2` si tiene apps | Tabla del solicitante | `Ajover · CustomerApp, SalesApp` |
| BR-03 | Desactivar es baja lógica (tombstone local): nunca borra el registro ni sus áreas/proyectos/historial | Respuesta 2 del solicitante ("según tu recomendación") + ADR-005 | Reactivar restaura exactamente lo que tenía |
| BR-04 | Una persona desactivada no aparece en listas activas de Equipo ni de la vista completa, ni en filtros/selección, salvo con el filtro "Desactivadas"/"Todas" | Respuesta 3 del solicitante ("sí", ambas vistas) | - |
| BR-05 | Una persona desactivada se excluye de las membresías publicadas en `team-directory.json`; sus respuestas históricas en V4 se conservan | Patrón externos `active===false` (`v4-directory.js:62`) | - |
| BR-06 | Solo `coordinator` edita proyectos o cambia `active`; toda escritura exige `revision` vigente y `confirm:true`, y deja historial | Invariantes de `store.act` | - |
| BR-07 | El seed asigna por match exacto de correo (case-insensitive); sin match → reporte, nunca alta | Invariante "identidades solo de Azure" | `jsolano@mobilityappsinc.com.mx` debe existir en el snapshot |
| BR-08 | Desactivar no cambia permisos de acceso: cuenta Microsoft y roles (`PEOPLE_ROLES_FILE`) son del operador; el manual lo declara | Separación permisos/organización existente | - |
| BR-09 | La pestaña se llama **Proyectos** | Respuesta 4 del solicitante | - |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframes propuestos en este documento, aprobados con la historia v1 («Apruebo la historia HU-equipo-proyectos-01 v1», chat 2026-12-04); wireframes y diagrama en `work/features/2026-12-04-equipo-proyectos-y-desactivacion/design/` (AGENTS.md: wireframes obligatorios antes de implementar); resumen textual abajo. Design system: el existente de Equipo (`public/equipo/styles.css`).

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Pestaña Proyectos (tabla + filtros) | Propuesto | carga, vacío ("Sin proyecto"), filtro sin resultados, éxito | Tercera pestaña junto a Personas y Áreas |
| Drawer "Editar proyectos" | Propuesto | edición, error de validación, conflicto 409, guardado | Mismo patrón del drawer de áreas |
| Columna Proyectos en grid Personas | Propuesto | con tags, "Sin proyecto" | Cuarta columna; colapsa en móvil como las filas actuales |
| Diálogo "Desactivar persona" | Propuesto | confirmación, error, éxito con estado de proyección V4 | Texto explica efecto y lo que NO hace (BR-08) |
| Filtro "Mostrar: Activas/Desactivadas/Todas" | Propuesto | lista vacía de desactivadas | Mismo patrón del selector de áreas archivadas |

Wireframe textual (pestaña Proyectos):

```
[Personas] [Áreas] [Proyectos*]
Proyectos                              (n de 28 personas)   [Recargar lista]
[🔍 Buscar nombre o correo] [Todos los proyectos ▾] [Mostrar: Activas ▾]
┌─#──Usuario──────────────────┬─Correo───────────────┬─Proyectos──────────────────┬─────────────┐
│ 1  Nombre Apellido          │ usuario@dominio      │ (Ajover · CustomerApp)     │ [Editar     │
│                             │                      │ (Ciamesa)                  │  proyectos] │
│ 2  Nombre B                 │ usuariob@dominio     │ (Sin proyecto)             │ [Editar…]   │
└─────────────────────────────┴──────────────────────┴────────────────────────────┴─────────────┘
```

Drawer Editar proyectos: identidad (nombre, correo) + lista de asignaciones
`[Proyecto (texto con autocompletado)] [Apps (tags editables)] [Quitar]` + `[+ Agregar proyecto]`
+ errores + `[Cancelar] [Guardar proyectos]`.

Fila de Personas (grid actualizado): `Persona | Áreas | Proyectos | [Editar áreas] [···]`
donde `···` abre menú con `Editar proyectos` y `Desactivar` (o `Reactivar`).

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Estado People (`PEOPLE_DATA_FILE`, `people.v1`) | cambio | Persona gana `projects: [{project, apps[]}]` (default `[]`) y `active: true|false` (default `true`); retrocompatible en lectura | backend |
| API `POST /dashboard/equipo/api/action` | cambio | Nuevas acciones `person.projects` y `person.active` (mismas invariantes que `person.areas`); `/api/state` expone los campos nuevos | backend |
| Proyección V4 (`v4-directory.js` → `team-directory.json`) | cambio | `publish()` omite membresías de personas `active===false` (patrón externos); esquema `team-directory.v1/v2` sin cambios | backend |
| UI Equipo (`public/equipo/index.html`, `app.js`, `styles.css`) | cambio | Pestaña Proyectos, columna+filtro en Personas, drawer proyectos, diálogo desactivar, filtro de estado | frontend |
| UI vista completa (`public/people/app.js`) | cambio | Respeta `active` (oculta desactivadas de la lista activa; permite verlas/reactivarlas) y muestra proyectos asignados | frontend |
| Seed `data/people-projects-seed.json` + `scripts/seed-people-projects.mjs` | nuevo | Carga única por correo; reporte de no-matcheados; archivo privado fuera de versionado | backend/operación |
| Snapshot Azure (`PEOPLE_DIRECTORY_FILE`) | lectura | Sin cambios; `users[].projects` sigue siendo informativo | - |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un usuario con sesión válida en Equipo, cuando abre la pestaña Proyectos, entonces ve la tabla con columnas #, Usuario, Correo y Proyectos con las personas activas ordenadas alfabéticamente y sus proyectos renderizados según BR-02 ("Sin proyecto" cuando no hay) | positivo | Aceptado | |
| AC-02 | Propuesto IA | Dado un coordinador en la pestaña Proyectos, cuando edita las asignaciones de una persona (agregar/quitar proyecto o apps) y guarda, entonces el estado incrementa `revision`, registra historial y la tabla refleja el cambio | positivo | Aceptado | |
| AC-03 | Propuesto IA | Dado que otro coordinador guardó primero (revisión obsoleta), cuando se intenta guardar proyectos, entonces la API responde 409, la selección se conserva y se ofrece actualizar versión sin perderla | negativo | Aceptado | |
| AC-04 | Propuesto IA | Dado el grid de Personas, cuando se carga la vista, entonces cada fila muestra sus proyectos como tags y existe un filtro "Todos los proyectos" que al elegir uno deja solo a sus personas | positivo | Aceptado | |
| AC-05 | Propuesto IA | Dado un coordinador, cuando desactiva a una persona y confirma el diálogo, entonces la persona desaparece de las listas activas de Equipo (Personas y Proyectos) y de la vista completa, y el `team-directory.json` republicado ya no contiene sus membresías | positivo | Aceptado | |
| AC-06 | Propuesto IA | Dado el filtro "Mostrar: Desactivadas", cuando el coordinador reactiva a una persona, entonces reaparece en las listas con exactamente las áreas y proyectos que tenía y sus membresías vuelven a la proyección V4 | positivo | Aceptado | |
| AC-07 | Propuesto IA | Dado un usuario sin rol `coordinator`, cuando abre Proyectos o Personas, entonces ve la información con acciones deshabilitadas; y cuando envía `person.projects` o `person.active` por API directa, entonces recibe 403 y el estado no cambia | negativo | Aceptado | |
| AC-08 | Propuesto IA | Dado que una persona está desactivada, cuando se recarga la copia del snapshot Azure que la incluye, entonces permanece desactivada (el tombstone local prevalece) | borde | Aceptado | |
| AC-09 | Propuesto IA | Dado el archivo seed con asignaciones por correo, cuando se ejecuta el script de seed, entonces cada correo con match recibe sus proyectos (con entrada de historial) y cada correo sin match se lista en el reporte sin crear identidades | positivo | Aceptado | |
| AC-10 | Propuesto IA | Dado un estado People guardado antes de este cambio (sin `projects` ni `active`), cuando el servicio lo lee, entonces carga sin error tratando `projects=[]` y `active=true`, y las vistas funcionan | borde | Aceptado | |
| AC-11 | Propuesto IA | Dado el diálogo de desactivación, cuando se muestra, entonces su texto declara que no revoca la cuenta Microsoft ni los roles de acceso (BR-08) y que áreas/proyectos/historial se conservan | positivo | Aceptado | |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | positivo | Estado con 3 personas: con 1 proyecto, con 2 (una con apps), sin proyecto | 1. GET `/api/state` 2. Render pestaña Proyectos | Tabla ordenada; tags `Ajover · App1, App2`, `Beta`, `Sin proyecto` | DS-01 | integration + UAT manual | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | positivo | Coordinador con revisión vigente | 1. `person.projects` agrega `{project:'Beta',apps:['AppX']}` 2. Releer estado | `revision+1`, historial con before/after, proyectos actualizados | DS-01 | unit | Propuesto IA | Aceptado |
| ESC-03 | AC-03 | negativo | Dos escrituras con la misma revisión base | 1. Guardar A 2. Guardar B con revisión vieja | B recibe 409 "Conflicto de revisión"; estado solo con A | DS-01 | unit | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | positivo | DS-01 cargado | 1. Abrir `#personas` 2. Filtrar por proyecto `Alfa` | Columna Proyectos visible; filtro deja solo personas de `Alfa` | DS-01 | integration + UAT manual | Propuesto IA | Aceptado |
| ESC-05 | AC-05, AC-11 | positivo | Persona con binding y áreas publicadas en V4 | 1. Desactivar y confirmar 2. Leer `team-directory.json` 3. Abrir ambas vistas | Sin sus membresías en la proyección (revisión nueva); ausente de listas activas; diálogo con texto BR-08 | DS-02 | integration + UAT manual | Propuesto IA | Aceptado |
| ESC-06 | AC-06 | positivo | Persona desactivada con áreas/proyectos previos | 1. Filtro "Desactivadas" 2. Reactivar | Reaparece con áreas y proyectos intactos; membresías de vuelta en proyección | DS-02 | integration | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | negativo | Sesión de usuario sin rol coordinator | 1. Abrir vistas 2. POST `person.projects` y `person.active` | Acciones deshabilitadas; API responde 403; estado intacto | DS-03 | integration | Propuesto IA | Aceptado |
| ESC-08 | AC-08 | borde | Persona desactivada; snapshot recargado que la incluye | 1. Recargar directorio 2. Releer estado y vistas | Sigue desactivada; no vuelve a listas activas | DS-02 | unit | Propuesto IA | Aceptado |
| ESC-09 | AC-09 | positivo | Seed con 3 asignaciones: 2 con match, 1 correo inexistente | 1. Ejecutar script de seed 2. Leer estado y reporte | 2 personas con proyectos + historial; 1 correo reportado como sin match; nada inventado | DS-04 | unit | Propuesto IA | Aceptado |
| ESC-10 | AC-10 | borde | Archivo de estado `people.v1` previo, sin campos nuevos | 1. Arrancar servicio 2. GET `/api/state` 3. Guardar un cambio | Carga sin error; `projects=[]`, `active=true`; escritura normal | DS-05 | unit | Propuesto IA | Aceptado |
| ESC-11 | AC-01..AC-06 | regresion | Suite existente de People y proyección | 1. `node --test test/people*.test.js` | Las pruebas existentes siguen en verde | DS-01 | unit/integration | Propuesto IA | Aceptado |

## 13. Datos De Prueba

Datos simulados; la tabla real de 25 personas es seed operativo (`data/people-projects-seed.json`), no dato de prueba.

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Directorio y estado con 3 personas y proyectos variados | Simulado IA | 3 | BR-01, BR-02 / AC-01..AC-04 | Si | |
| DS-02 | Persona con binding V4, áreas y proyectos, para desactivar/reactivar | Simulado IA | 2 | BR-03..BR-05 / AC-05, AC-06, AC-08 | Si | |
| DS-03 | Sesiones: coordinador y consulta | Simulado IA | 2 | BR-06 / AC-07 | Si | |
| DS-04 | Seed simulado con match y sin match | Simulado IA | 3 | BR-07 / AC-09 | Si | |
| DS-05 | Archivo de estado legado sin campos nuevos | Simulado IA | 1 | FA-06 / AC-10 | Si | |

### DS-01 - Personas y proyectos simulados

| id | name | email | projects | Nota |
|---|---|---|---|---|
| az-001 | Persona Uno | uno@equipo.test | `[{project:'Alfa',apps:['AppA','AppB']}]` | Proyecto con 2 apps (BR-02) |
| az-002 | Persona Dos | dos@equipo.test | `[{project:'Alfa',apps:[]},{project:'Beta',apps:['AppX']}]` | 2 proyectos, uno sin apps (BR-01) |
| az-003 | Persona Tres | tres@equipo.test | `[]` | "Sin proyecto" (AC-01) |

### DS-02 - Desactivación

| id | binding V4 | areas | projects | active | Nota |
|---|---|---|---|---|---|
| az-010 | actor-v4-010 | [area-a] (principal) | `[{project:'Alfa',apps:[]}]` | true→false→true | Ciclo completo AC-05/AC-06 |
| az-011 | sin binding | [area-a] | `[]` | true | Control: su ausencia en proyección no es por desactivar |

### DS-03 - Sesiones

| tid/oid | roles | Nota |
|---|---|---|
| t1/o-coord | ['coordinator'] | Puede editar y desactivar |
| t1/o-read | ['viewer'] | Solo consulta; 403 al escribir |

### DS-04 - Seed simulado

| email | projects | Esperado |
|---|---|---|
| uno@equipo.test | `[{project:'Alfa',apps:['AppA']}]` | Match → asignado con historial |
| dos@equipo.test | `[{project:'Gamma',apps:[]}]` | Match → asignado |
| nadie@equipo.test | `[{project:'Alfa',apps:[]}]` | Sin match → reporte, sin alta |

### DS-05 - Estado legado

| Contenido | Nota |
|---|---|
| `{revision:3, areas:[...], people:[{id:'az-001',areas:['area-a'],responsibilities:[],enabled:true,notes:'',primaryAreaId:'area-a'}], externals:[], history:[...]}` | Sin `projects` ni `active`; debe cargar con defaults |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01 | cubierto |
| AC-02 | ESC-02 | DS-01 | cubierto |
| AC-03 | ESC-03 | DS-01 | cubierto |
| AC-04 | ESC-04 | DS-01 | cubierto |
| AC-05 | ESC-05 | DS-02 | cubierto |
| AC-06 | ESC-06 | DS-02 | cubierto |
| AC-07 | ESC-07 | DS-03 | cubierto |
| AC-08 | ESC-08 | DS-02 | cubierto |
| AC-09 | ESC-09 | DS-04 | cubierto |
| AC-10 | ESC-10 | DS-05 | cubierto |
| AC-11 | ESC-05 | DS-02 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Accesibilidad | La pestaña, tabla y diálogos nuevos usan los mismos roles ARIA y manejo de foco que los existentes (tabla con `role=table/row/cell`, diálogos con `aria-labelledby`, foco devuelto al origen al cerrar) |
| NFR-02 | Seguridad de cabeceras | CSP, `X-Content-Type-Options` y demás cabeceras del server no cambian; sin scripts inline nuevos |
| NFR-03 | Rendimiento | Render de la tabla con el volumen del snapshot (≤10.000 usuarios validados por el server) sin framework nuevo; filtros en cliente como hoy |
| NFR-04 | Auditoría | Todo cambio de proyectos o de `active` deja entrada en `history` con actor, fecha y before/after |
| NFR-05 | Compatibilidad | Estados `people.v1` previos cargan sin migración manual (defaults en lectura) |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** Nombres y correos corporativos (ya presentes en el snapshot privado). La tabla seed real vive solo en `data/` (excluido del versionado por "confidential operational state"); el expediente y las pruebas usan datos simulados.
- **Permisos y abuso:** Escritura solo con rol `coordinator` + origen válido + `confirm:true` + revisión vigente; sin rol → 403 (AC-07). Desactivar no toca permisos de acceso (BR-08): el texto del diálogo lo declara para no dar falsa sensación de revocación.
- **Casos borde:** persona sin proyectos (vacío), muchas asignaciones (fila tipo Luis Solano: 4 proyectos), proyecto duplicado en la misma persona (se rechaza), apps duplicadas (se normalizan), conflicto concurrente (409), persona desactivada que vuelve en snapshot (AC-08), estado legado (AC-10), desactivar a una persona sin binding V4 (solo efecto local; proyección sin cambios), desactivar y fallo de publicación V4 (FA-05: queda pendiente con reintento).
- **Mensajes de error al usuario:** reutilizar los existentes ("Conflicto de revisión: recarga antes de guardar.", "La cuenta no tiene acceso asignado…"); nuevos: validación de proyecto vacío/duplicado y confirmación de desactivación con efecto explícito.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Reglas de negocio | Fila 19 (4 valores separados por `;` con `mobileApps · Ajover, Bocadeli`): ¿son proyectos diferentes? | Tratarlos como 4 asignaciones independientes | Seed incorrecto para esa persona | Si | Solicitante | «1.- Si son proyectos diferentes» — chat 2026-12-04 | Respondida |
| Q-02 | Pregunta | Alcance | ¿"Eliminar persona" significa borrado o basta desactivar (baja lógica reversible)? | Desactivar: las identidades vienen de Azure y un borrado local se desharía al recargar el snapshot | Pérdida de historial o reaparición de "eliminadas" | Si | Solicitante | «2.- Segun tu recomendacion» (= desactivar) — chat 2026-12-04 | Respondida |
| Q-03 | Pregunta | Alcance | ¿La desactivación aplica también a la vista completa `/dashboard/people` (comparten estado)? | Sí, por consistencia | Inconsistencia entre vistas | Si | Solicitante | «3.- Si» — chat 2026-12-04 | Respondida |
| Q-04 | Pregunta | Diseño | ¿Nombre de la pestaña: "Proyecto" o "Proyectos"? | "Proyectos", consistente con "Personas"/"Áreas" | Solo etiqueta | No | Solicitante | «4,. Proyectos» — chat 2026-12-04 | Respondida |
| Q-05 | Supuesto | Datos | El seed con correos reales vive solo en `data/people-projects-seed.json` (privado, no versionado), igual tratamiento que el snapshot Azure | Mantenerlo así; el repo solo versiona un `deploy/people-projects-seed.example.json` anonimizado | Correos reales versionados en git | No | PO | «Apruebo la historia HU-equipo-proyectos-01 v1» (2026-12-04): aprueba la recomendación | Validado |
| Q-06 | Supuesto | Integraciones | V4 no consume proyectos: el esquema `team-directory` no cambia, solo se filtran desactivadas | Confirmar; si V4 los necesitara, sería otra historia | Cambio de esquema no estimado | No | PO | «Apruebo la historia HU-equipo-proyectos-01 v1» (2026-12-04): aprueba la recomendación | Validado |
| Q-07 | Pregunta | Reglas de negocio | ¿Los proyectos son texto libre con autocompletado desde los existentes, o catálogo gestionado (alta/renombrar/archivar) como las áreas? | Texto libre con autocompletado en esta iteración; catálogo solo si la operación lo exige después | Con texto libre pueden aparecer variantes de nombre (p. ej. "ajover"/"Ajover"); se mitiga normalizando mayúsculas en comparación | No | PO | «Apruebo la historia HU-equipo-proyectos-01 v1» (2026-12-04): aprueba la recomendación | Validado |
| Q-08 | Supuesto | UAT | El seed se ejecuta una sola vez tras el despliegue; después la fuente de verdad es la UI (el script rechaza correr sobre personas que ya tienen proyectos, salvo `--force`) | Así evitarlo que pise ediciones manuales | Seed re-ejecutado pisa cambios | No | PO | «Apruebo la historia HU-equipo-proyectos-01 v1» (2026-12-04): aprueba la recomendación | Validado |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Snapshot Azure (`PEOPLE_DIRECTORY_FILE`) debe contener los 25 correos del seed, incluidos 3 con dominio `.com.mx` | El script reporta no-matcheados antes de escribir; revisión del reporte en CP4 | Operación |
| Riesgo | Desactivar republica la proyección: un bug filtraría de más o de menos en V4 | ESC-05/ESC-06/ESC-11 + verificación de hash/revisión ya existente en la UI | QA |
| Riesgo | Colisión semántica entre `enabled` (ficha organizacional) y el nuevo `active` | Nombres y docs separados; prueba que `enabled` no afecta listas ni proyección (regresión) | Dev |
| Riesgo | Trabajo en curso en la rama `feat/v4-azure-import-enriquecimiento-inicial` | Crear la feature desde `main` actualizado; coordinar merge | Dev |
| Bloqueo | Historia no LISTA: falta aprobación explícita del PO de wireframe, AC y datos | Paquete de revisión enviado (esta versión) | PO |

## 19. Estrategia De Pruebas TDD

Pares `Txx-test` / `Txx-impl` con evidencia RED → GREEN en `cp4-validation.md`. Comandos del perfil: `npm run check:v4` (build/lint) y suites `node --test test/people*.test.js` para este módulo.

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-02 | `person.projects saves assignments with history` (people-simple-domain) | unit | DS-01 |
| ESC-03 | `person.projects rejects stale revision with 409` | unit | DS-01 |
| ESC-05 | `deactivated person is excluded from published team-directory` (people-v4-projection) | integration | DS-02 |
| ESC-06 | `reactivated person returns to projection with prior areas` | integration | DS-02 |
| ESC-07 | `non-coordinator gets 403 on person.projects and person.active` | integration | DS-03 |
| ESC-08 | `tombstone survives directory reload` | unit | DS-02 |
| ESC-09 | `seed assigns by email and reports unmatched` | unit | DS-04 |
| ESC-10 | `legacy state loads with defaults` | unit | DS-05 |
| ESC-01/04 | aserciones de render en `people-simple-browser.test.js` (tabla, tags, filtros) | integration | DS-01 |
| ESC-11 | suite existente completa en verde | unit/integration | - |

## 20. Documentacion A Producir

- [ ] Manual de usuario: sección "Proyectos" y "Desactivar/reactivar persona" en `docs/people/equipo.md` (incluye qué NO hace la desactivación)
- [ ] Runbook del seed: cómo ejecutar `scripts/seed-people-projects.mjs`, dónde vive el archivo privado y cómo leer el reporte
- [ ] Ejemplo anonimizado `deploy/people-projects-seed.example.json`

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** Aplican varios criterios de escalamiento (`rules-neutral/workflow-lanes.md`): cambia un contrato entre capas (estado `people.v1`, acciones de la API y filtrado de la proyección a V4), toca backend y frontend (`active_layers`), y la estimación supera 2 días. Multi-capa o > 2 días → siempre CP0-CP5.
- **Estimacion gruesa:** M (~3 días con IA y harness; detalle en sección 24)
- **Siguiente paso:** aprobación del PO → `Readiness: LISTA` + `verify-story` → `/intake` (CP0) en `work/features/2026-12-04-equipo-proyectos-y-desactivacion/`

## 22. Aprobacion Del Product Owner

La aprobacion es un intercambio aparte, despues del ultimo cambio. Responder una pregunta
o el silencio no es aprobacion: se cita textualmente.

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Rogelio (Product Owner / owner_accountable)
**Fecha de aprobacion:** 2026-12-04
**Evidencia de aprobacion (cita y canal):** «Apruebo la historia HU-equipo-proyectos-01 v1» - chat Claude Code, 2026-12-04, intercambio aparte tras el paquete de revisión v1
**Version aprobada:** v1

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-04 | Creación con 4 puntos ya respondidos por el solicitante en el chat (Q-01..Q-04) | Solicitud de Coordinación: pestaña Proyectos + columna en Personas + desactivar persona |

## 24. Estimacion Para Cotizacion

**Modo de estimacion:** con IA y harness

### Inventario de cambios (base de la estimacion)

| Componente | Cambio concreto | Evidencia |
|---|---|---|
| `src/people/store.js` | Campos `projects`/`active` + acciones `person.projects`/`person.active` + validaciones | sección 10 |
| `src/people/v4-directory.js` | Filtro de desactivadas en `publish()` | BR-05 |
| `public/equipo/*` | Pestaña Proyectos, columna+filtro, drawer, diálogo desactivar, filtro estado | sección 9 |
| `public/people/app.js` | Respetar `active`, mostrar proyectos asignados, reactivar | Q-03 respondida |
| `scripts/seed-people-projects.mjs` + ejemplo deploy | Seed por correo con reporte | AC-09 |
| `test/people*.test.js` | ~10 pruebas nuevas + regresión | sección 19 |
| `docs/people/equipo.md` | Manual y runbook | sección 20 |

- **Version de la historia estimada:** v1
- **Readiness al estimar:** EN REVISION
- **Puntos abiertos bloqueantes al estimar:** 0 (Q-05..Q-08 no bloquean; recomendaciones asumidas)

| Actividad | Rol | Optimista (h) | Probable (h) | Pesimista (h) | PERT (h) | Nota / supuesto |
|---|---|---|---|---|---|---|
| Refinamiento y analisis | Dev+PO | 1 | 1.5 | 2 | 1.5 | Expediente ya enriquecido |
| Diseno UX/UI | Dev | 1 | 1.5 | 3 | 1.7 | Wireframes + diagrama (AGENTS.md); design system existente |
| Desarrollo backend | Dev | 3 | 5 | 8 | 5.2 | store + proyección + seed |
| Desarrollo frontend | Dev | 3 | 5 | 8 | 5.2 | Equipo + vista completa |
| Pruebas automatizadas (TDD) | Dev | 2 | 3 | 5 | 3.2 | ESC-01..ESC-11 |
| QA funcional | QA | 1 | 2 | 3 | 2.0 | Incluye regresión de áreas/externos |
| Prueba de usuario (UAT) con PO | PO+Dev | 1 | 1 | 2 | 1.2 | ESC-01/04/05 manuales |
| Documentacion | Dev | 1 | 1.5 | 2 | 1.5 | sección 20 |
| Despliegue y release | Dev/Ops | 0.5 | 1 | 2 | 1.1 | Incluye seed en producción y verificación V4 |
| Gestion y coordinacion | Coord | 0.5 | 1 | 1.5 | 1.0 | Checkpoints CP0-CP5 |

- **Total PERT:** 23.6 h
- **Contingencia:** 10 % (base; 0 puntos bloqueantes abiertos)
- **Total con contingencia:** ~26 h - **Rango:** 14 a 36.5 h (sin contingencia)
- **Duracion estimada y equipo:** ~3 días efectivos, 1 dev con IA y harness + QA y PO puntuales
- **Supuestos de la cotizacion:** proyectos no se publican a V4 (Q-06); texto libre con autocompletado, sin catálogo CRUD (Q-07); seed una sola vez (Q-08); snapshot contiene los 25 correos
- **Exclusiones:** catálogo CRUD de proyectos; publicación de proyectos a V4; revocación de cuentas/roles; cambios en personas externas
- **Riesgos que cambian el precio:** Q-07 decidido como catálogo gestionado → +4-6 h; Q-06 decidido como "V4 consume proyectos" → re-estimar (cambio de esquema)
- **Validez de la estimacion:** mientras no cambien las respuestas de Q-05..Q-08 ni el alcance
