# Historia Enriquecida: Onboarding de áreas en la primera sesión + "Mis áreas" + cambio vía agente

**Readiness:** LISTA
**ID:** HU-V4-MIS-AREAS
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Agente IA (Claude) — harness Ecosistema 360
**Fecha:** 2026-12-01
**Version:** v4

## 1. Resumen Ejecutivo

- **Que se va a hacer:** (a) Al entrar por primera vez a V4, la persona autenticada elige
  sus áreas y su área principal en un asistente de bienvenida; (b) después puede editarlas
  desde una opción en el bloque donde aparece su nombre; (c) el agente del chat puede
  proponer el cambio de área de la propia persona cuando ella lo pide, y el cambio se
  aplica con la confirmación humana existente.
- **Por que ahora:** Hoy las áreas solo las asigna un coordinator desde Equipo
  (`person.areas`); la persona nueva entra a V4 sin membresía y las vistas por área
  (preguntas, responsables elegibles) no le funcionan hasta que alguien la configure.
- **Costo de no hacerlo:** Cuello de botella en el coordinator y primera experiencia vacía
  para cada integrante nuevo.
- **Alternativa mas barata considerada:** Seguir asignando desde Equipo. No resuelve la
  primera sesión ni el autoservicio pedido.

## 2. Historia

Como **integrante autenticado de V4**, quiero **elegir mis áreas y mi principal al entrar
por primera vez, editarlas desde mi nombre y poder pedirle el cambio al agente**, para
**ver desde el inicio las preguntas y trabajo de mis áreas sin depender del coordinator**.

- **Problema actual:** No existe flujo de primera sesión (verificado: sin wizard ni flag en
  V4/People/Equipo); la identidad del sidebar no tiene menú; el chat del agente no tiene
  ninguna operación sobre personas o áreas.
- **Metrica de exito:** Un actor nuevo con binding queda con membresía (áreas + principal)
  sin intervención del coordinator; el cambio vía agente se aplica con un clic de
  confirmación.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Mensaje del solicitante (2026-12-01) | usar |
| Diseno | No | — | wireframes + diagrama de flujo en `design/` ANTES de codificar (regla de AGENTS.md); wireframe textual propuesto en sección 9 |
| Criterios de aceptacion | No | — | proponer (Propuesto IA) |
| Escenarios / datos de prueba | No | — | proponer / simular |
| Reglas de negocio | Parcial | Regla de principal en `src/people/store.js` (1 área → principal automática; varias → elegir; 0 → null) | reutilizar |
| Contratos o integraciones | Si | Contrato Equipo→V4 `onboarding.v4.team-directory.v1` (`work/features/2026-11-27-people-simple-v4/cp2-spec.md`, ADR-005 "un escritor: People") | extender sin romper |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Repo `dashboardma` | repo workspace | Si | rama `feature/onboarding-v4-team`, commit `1480139` + árbol sin commitear de V4/People | Arquitectura real: auth SSO (`src/auth.js`), server V4 (`src/onboarding-v4/server.js`), People (`src/people/`), proyección (`team-directory.js`), chat (`chat-service.js`, `chat-contract.js`, worker Hermes) |
| Historia Equipo/áreas | doc | Si | `work/stories/2026-11-27-people-simple-v4.md` | Modelo de áreas, regla de principal, patrón de aprobación |
| FTD responsables por área | doc | Si | `work/features/2026-12-01-onboarding-v4-area-assignees/` | Las membresías ya alimentan los selectores de V4 |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | Las áreas son canónicas en People; V4 lee la proyección `team-directory.json` montada en solo lectura; escribir exige rol `coordinator`, `revision` vigente y `confirm:true` | `src/people/store.js`, `v4-directory.js`, ADR-005 | - |
| Hecho | El actor V4 se resuelve por `tid+oid` de la sesión SSO; el mapa persona↔actor vive en un archivo privado de bindings | `src/onboarding-v4/server.js`, `v4-directory.js` | - |
| Hecho | El agente no ejecuta cambios: produce `operations` que se validan (`chat-contract.js`, hoy solo campos funcionales del expediente) y un humano las aplica; sus tools son de solo lectura y su perfil prohíbe hoy roles/responsables | `chat-service.js`, `chat-contract.js`, `scripts/onboarding-v4-hermes-worker.py`, `integrations/hermes/onboarding-v4/AGENTS.md` | - |
| Hecho | No existe flag de primera sesión ni menú en el bloque de identidad del sidebar | grep wizard/firstRun; `public/onboarding-v4/index.html` `#identity` | - |
| Supuesto | "Primera vez" = actor sin membresía en la proyección y sin marca de onboarding resuelto | Inferido del requerimiento | Modal repetido o nunca mostrado (Q-01) |
| Supuesto | El agente solo cambia las áreas DE LA PROPIA persona que lo pide, nunca de terceros | "cambiar el area de la persona si lo quiere" leído como autoservicio | Escalada de permisos vía chat (Q-04) |
| Supuesto | La cookie de sesión `ma_ct_session` (Path=/dashboard) permite al frontend de V4 llamar a la API de People en el mismo origen | `src/auth.js` | Haría falta proxy en V4 (Q-06) |

## 5. Alcance

**Incluye:**

- Asistente de primera sesión en V4 (modal sobre el elemento dialog existente): lista de áreas
  activas con selección múltiple, área principal, guardar y "Ahora no".
- Nueva acción de autoservicio en People (`person.areas.self`): la persona edita SOLO sus
  propias áreas/principal, autorizada por el binding tid/oid (sin rol coordinator), con
  republicación de la proyección a V4; People sigue siendo el único escritor (ADR-005).
- Marca de onboarding resuelto en la persona (People) para no repetir el modal (según Q-01).
- Menú en el bloque de identidad del sidebar (nombre/email) con las opciones **"Mis áreas"**
  (reabre el mismo editor precargado) y **"Cerrar sesión"** (usa el endpoint de logout
  existente; aprobado en Q-05).
- Agente: nueva operación de propuesta `team.my-areas` (solo actor propio) permitida en el
  contrato del chat, instrucciones del perfil Hermes actualizadas, aplicación con el flujo
  humano `apply` existente.
- Pruebas (node:test + browser) y documentación de usuario.

**No incluye:**

- Cambiar áreas de terceros desde el agente o desde V4 (Equipo/coordinator sigue igual).
- Altas de personas o sincronización Azure (People no hace altas; igual que historia Equipo).
- Crear/renombrar/archivar áreas desde V4 (solo People/Equipo).
- Cambios de roles, permisos o grants de V4.
- Chat global fuera de expediente (el agente propone desde el chat de un expediente, como hoy).

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Integrante autenticado con binding | Ver el asistente de primera vez; elegir/editar SUS áreas y principal; pedirlo al agente y aplicar su propia propuesta | Editar áreas de otros; crear/archivar áreas |
| Integrante autenticado sin binding en People | Ver mensaje "pide acceso al coordinator" | Autoservicio de áreas (no hay persona a quien escribir) |
| Coordinator | Todo lo actual de Equipo (`person.areas` sobre cualquiera) | — |
| Agente (Hermes) | Proponer `team.my-areas` del actor que conversa | Aplicar cambios por sí mismo; proponer áreas de terceros; tocar roles/responsables |

## 7. Flujos

**Flujo principal (primera sesión):**

1. Actor entra a V4; `boot()` ya trae actor + proyección.
2. Si no tiene membresía ni marca de onboarding → modal "Bienvenido": áreas activas
   (checks) + principal (se exige si elige varias; automática si elige una).
3. Guardar → acción `person.areas.self` en People → People republica la proyección → V4
   refleja (preguntas por área, selectores elegibles).
4. El modal no vuelve a aparecer.

**Flujos alternos y de error:**

- FA-01: "Ahora no" → se registra posposición; el modal reaparece en la siguiente sesión
  hasta completar o hasta que un coordinator lo asigne desde Equipo (Q-02).
- FA-02: Actor sin binding → modal informativo sin selección; no se crea persona (Q-03).
- FA-03: Edición posterior: clic en el nombre (sidebar) → menú → "Mis áreas" → mismo editor
  precargado → guardar.
- FA-04: Vía agente: "cámbiame al área X" en el chat de un expediente → propuesta
  `team.my-areas` (áreas resultantes + principal) → la persona pulsa Aplicar → mismo camino
  self-service; intent `ask` no puede producir la operación (regla vigente).
- FA-05: Conflicto de `revision` o fallo al republicar la proyección → lo guardado en
  People no se pierde; V4 muestra estado pendiente y permite reintentar (patrón ESC-04 de
  la historia Equipo).
- FA-06: Agente recibe "cambia el área de otra persona" → responde que solo puede
  cambiar las del interlocutor y sugiere Equipo/coordinator; la validación rechaza la
  operación si llegara.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Una área seleccionada → es la principal; varias → la principal se elige entre ellas; cero → principal null (y el onboarding no queda completado) | `src/people/store.js` (regla vigente) | ESC-02 |
| BR-02 | El autoservicio solo opera sobre la persona vinculada por binding al actor de la sesión | Requerimiento + modelo de bindings | ESC-05 |
| BR-03 | Áreas archivadas no son seleccionables en el autoservicio; las históricas se conservan | Historia Equipo AC-03 | ESC-02 |
| BR-04 | People sigue siendo el único escritor de áreas/membresías; V4 nunca escribe la proyección | ADR-005 | diseño |
| BR-05 | Toda propuesta del agente la aplica un humano (clic en Aplicar); el agente nunca ejecuta | Contrato de chat vigente | ESC-06 |
| BR-06 | La propuesta del agente solo puede referir al actor de la sesión del chat | Q-04 (supuesto a aprobar) | ESC-07 |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:**
`work/features/2026-12-01-onboarding-v4-mis-areas/design/wireframe.html` (5 marcos con
estados) y `design/flow.svg` (flujo completo), con los tokens del wireframe aprobado de
Equipo (superficie blanca, borde gris, selección oliva, botón principal oscuro). El PO
aprobó la propuesta de diseño descrita en esta sección con la historia: «ok con lo
recomendado» (conversación, 2026-12-01).

| Pantalla / componente | Existe en el diseno | Estados cubiertos | Observaciones |
|---|---|---|---|
| Modal "Bienvenido" (primera sesión) | No | carga, vacío (sin áreas activas), sin binding, guardando, error, éxito | Título "Bienvenido, {nombre}"; texto corto; checks de áreas activas; radio de principal (visible al elegir ≥2); botones "Guardar" y "Ahora no" |
| Menú de identidad (sidebar) | No | cerrado, abierto, foco teclado | El bloque `#identity` pasa a botón; menú: nombre + email + "Mis áreas" |
| Editor "Mis áreas" | No | precargado, guardando, conflicto revisión, proyección pendiente, éxito | Mismo contenido del modal de bienvenida, precargado con la membresía actual |
| Propuesta del agente en el chat | Parcial (patrón de propuestas existente) | propuesta, aplicada, rechazada | Tarjeta de propuesta: "Áreas: A, B — Principal: A" + botón Aplicar existente |

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| People `/api/action` | cambio | Nuevo tipo `person.areas.self` (autorizado por binding, sin coordinator; mismo payload de áreas/principal + marca de onboarding) | Backend |
| Persona en `PEOPLE_DATA_FILE` | cambio | Campo nuevo de estado de onboarding (`completado | pospuesto`, fecha) según Q-01 | Backend |
| Proyección `onboarding.v4.team-directory.v1` | sin cambio de esquema | Republicación tras autoservicio (flujo existente) | Backend |
| V4 frontend (`app.js`, `index.html`, css) | cambio | Modal de bienvenida, menú de identidad, editor "Mis áreas"; archivos nuevos se agregan a la lista blanca de estáticos y a `check:v4` | Frontend |
| Contrato del chat (`chat-contract.js`) | cambio | Operación `team.my-areas` validada (solo actor propio, áreas activas existentes, regla de principal) | Backend |
| Perfil Hermes (`integrations/hermes/onboarding-v4/`) | cambio | AGENTS.md/SOUL.md/skill: permitir proponer áreas propias (excepción acotada a la prohibición de responsables); lista de skills y `profile.json` consistentes con el worker | Backend |
| Worker Hermes (`scripts/onboarding-v4-hermes-worker.py`) | cambio | Tool de lectura del catálogo de áreas + membresía propia (sigue solo lectura) | Backend |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un actor con binding y sin onboarding completado, cuando entra a V4, entonces: con áreas, ve «Bienvenido» con sus áreas marcadas y el botón «Configurar áreas»; sin áreas, se abre directamente «Configurar áreas» con todas las áreas activas para elegir (v4) | positivo | Aceptado | v4: «A , pero ahorita todos pueden configurar sus areas solo la de ellos , y detectar si no tiene area al hacer login para mostrar el popup para que lo seleccionen» 2026-12-02 |
| AC-02 | Propuesto IA | Dada la selección, cuando elige una sola área la principal se asigna sola; con varias se le exige elegir principal entre ellas; con cero no puede "Guardar" (solo "Ahora no"); las archivadas no aparecen | borde | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-03 | Propuesto IA | Dado que guarda, cuando People confirma, entonces la membresía queda en People, la proyección se republica y V4 muestra sus áreas (preguntas/selectores) sin tocar roles, grants ni otros campos de la persona | positivo | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-04 | Propuesto IA | Dado que pulsa "Ahora no" (o ya tiene membresía/marca), cuando vuelve a entrar, entonces el modal reaparece solo en el caso pospuesto y nunca para quien ya completó o ya tiene áreas | borde | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-05 | Propuesto IA | Dado el bloque del nombre en el sidebar, cuando lo abre, entonces ve nombre + email y la opción "Mis áreas" que abre el editor precargado; guardar actualiza por el mismo camino self | positivo | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-06 | Propuesto IA | Dado un intento de usar la acción self sobre una persona distinta a la del binding de la sesión (o sin binding), cuando llega a People, entonces se rechaza con error claro y sin cambios | negativo | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-07 | Propuesto IA | Dado un chat de expediente, cuando la persona pide cambiar sus áreas y el agente responde con la operación `team.my-areas`, entonces la propuesta pasa validación, se muestra como tarjeta y al Aplicar queda el cambio (intent `ask` no puede producirla) | positivo | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-08 | Propuesto IA | Dado que se pide al agente cambiar áreas de un tercero o un área inexistente/archivada, cuando genera (o no) la operación, entonces la validación la rechaza y el chat lo explica; nada cambia | negativo | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-09 | Propuesto IA | Dado un conflicto de revisión o un fallo de republicación, cuando ocurre al guardar, entonces no se pierde lo guardado válido, no se anuncia éxito falso y se puede reintentar | negativo | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-10 | Propuesto IA | Dado teclado y móvil (390px), cuando se recorre modal, menú y editor, entonces el flujo es completable con foco visible y sin desbordamiento; documentación de usuario publicada | accesibilidad | Aceptado | «ok con lo recomendado» 2026-12-01 |
| AC-11 | Propuesto IA | Dado el menú del nombre, cuando la persona elige "Cerrar sesión", entonces la sesión termina usando el endpoint de logout existente y se redirige al login correspondiente al modo (sso / local-review) | positivo | Aceptado | Q-05 aprobada «ok con lo recomendado» 2026-12-01 |
| AC-12 | Propuesto IA | Dado «Configurar áreas», cuando la persona marca o quita cualquier área activa y guarda, entonces cambian solo SUS áreas (nunca las de otra persona); deshabilitados y sin binding reciben 403; Hermes sigue limitado a sus áreas actuales y orienta a «Configurar áreas» para agregar | positivo | Aceptado | v4: «A , pero ahorita todos pueden configurar sus areas solo la de ellos , y detectar si no tiene area al hacer login para mostrar el popup para que lo seleccionen» 2026-12-02 (reemplaza la restricción del plan a; riesgo M1 aceptado por el PO) |
| AC-13 | Propuesto IA | Dado un actor sin áreas, cuando pulsa «Ahora no», entonces no se escribe nada en Personas y la selección se ofrece de nuevo en su próxima sesión del navegador | borde | Aceptado | v4: «A , pero ahorita todos pueden configurar sus areas solo la de ellos , y detectar si no tiene area al hacer login para mostrar el popup para que lo seleccionen» 2026-12-02 |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-03 | positivo | Actor nuevo con binding, directorio sintético | Entrar → elegir 2 áreas + principal → Guardar | Membresía en People, proyección republicada, V4 refleja | DS-01 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | borde | Catálogo con área archivada | Elegir 1 (principal auto) / 3 sin principal (bloquea) / 0 (solo "Ahora no"); verificar archivada ausente | Reglas BR-01/BR-03 aplicadas | DS-01 | unit + browser | Propuesto IA | Aceptado |
| ESC-03 | AC-04 | borde | Un actor pospuso; otro completó | Reentrar con ambos | Modal solo para el pospuesto | DS-01 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-04 | AC-05, AC-11 | positivo | Actor con membresía A,B (principal A) | Abrir menú del nombre → "Mis áreas" → quitar B, dejar A → Guardar; luego abrir menú → "Cerrar sesión" | Editor precargado; membresía actualizada; demás campos intactos; logout redirige según el modo | DS-01 | browser | Propuesto IA | Aceptado |
| ESC-05 | AC-06 | negativo | Sesión del actor 1 | Enviar `person.areas.self` con personId del actor 2; repetir sin binding | 403/validación con error claro; sin cambios ni recibo de éxito | DS-01 | HTTP | Propuesto IA | Aceptado |
| ESC-06 | AC-07 | positivo | Expediente abierto, sesión de chat, worker stub | Pedir "cámbiame a QA como principal" con intent propose → Aplicar | Propuesta `team.my-areas` válida; tras aplicar, membresía QA principal; con `ask` no hay operación | DS-02 | integración | Propuesto IA | Aceptado |
| ESC-07 | AC-08 | negativo | Igual que ESC-06 | Pedir cambiar áreas de otra persona; forzar operación con área archivada | Validación rechaza; chat explica; sin cambios | DS-02 | integración | Propuesto IA | Aceptado |
| ESC-08 | AC-09 | negativo | Revisión obsoleta; publicación forzada a fallar | Guardar con revisión vieja; guardar con fallo de republicación → reintentar | Conflicto informado; guardado sin éxito falso; reintento recupera | DS-01 | HTTP | Propuesto IA | Aceptado |
| ESC-09 | AC-10, AC-01, AC-05 | UAT manual | Ambiente de revisión local (`review:v4`) | Recorrer primera sesión, menú, edición y agente en escritorio y 390px con teclado | Flujo completable y legible; evidencia con capturas | DS-01, DS-02 | UAT | Propuesto IA | Aceptado |
| ESC-10 | AC-12, AC-13 | positivo | Ana con Producto y QA; Backend activa; Dana sin áreas; persona deshabilitada | 1. Configurar áreas: agregar Backend, quitar QA, Aplicar, Guardar 2. Volver a agregar QA 3. Dana entra: se abre Configurar áreas; Ahora no; nueva sesión: elige QA 4. Guardar como deshabilitada | Solo cambian las áreas propias; Dana sin registro al posponer y con QA al guardar; deshabilitada 403 | DS-01 | HTTP + browser | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Directorio sintético: 4 áreas (3 activas + 1 archivada), 3 actores con binding (nuevo sin membresía, pospuesto, con membresía A/B) y 1 actor sin binding; personas example.com | Simulado IA | 4 áreas, 4 actores | BR-01..BR-04, AC-01..AC-06, AC-09, AC-10 | Si | «ok con lo recomendado» 2026-12-01 |
| DS-02 | Expediente sintético con sesión de chat y worker Hermes stub que devuelve operaciones `team.my-areas` (válida propia, de tercero, con área archivada) | Simulado IA | 1 caso, 3 operaciones | BR-05, BR-06, AC-07, AC-08 | Si | «ok con lo recomendado» 2026-12-01 |

### DS-01 - Directorio sintético (resumen)

| Elemento | Valor | Nota |
|---|---|---|
| Áreas | product (activa), backend (activa), qa (activa), legacy (archivada) | BR-03 |
| Actor nuevo | persona P1 ↔ actor A1, sin membresía, sin marca | AC-01 |
| Actor pospuesto | P2 ↔ A2, marca "pospuesto" | AC-04 |
| Actor con membresía | P3 ↔ A3, áreas product+backend, principal product | AC-05 |
| Actor sin binding | A4 (en identity-roles, sin persona) | AC-06, FA-02 |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01, ESC-09 | DS-01 | cubierto |
| AC-02 | ESC-02 | DS-01 | cubierto |
| AC-03 | ESC-01 | DS-01 | cubierto |
| AC-04 | ESC-03 | DS-01 | cubierto |
| AC-05 | ESC-04, ESC-09 | DS-01 | cubierto |
| AC-06 | ESC-05 | DS-01 | cubierto |
| AC-07 | ESC-06, ESC-09 | DS-02 | cubierto |
| AC-08 | ESC-07 | DS-02 | cubierto |
| AC-09 | ESC-08 | DS-01 | cubierto |
| AC-10 | ESC-09 | DS-01, DS-02 | cubierto |
| AC-11 | ESC-04 | DS-01 | cubierto |
| AC-12 | ESC-10 | DS-01, DS-02 | cubierto |
| AC-13 | ESC-10 | DS-01 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Seguridad | Autoservicio autorizado solo por binding de sesión validado en servidor; SSO/Origin/revision/confirm vigentes; sin cambios de roles ni grants |
| NFR-02 | Integridad | Escritura atómica existente de People; recibos idempotentes con `clientRequestId` en el camino V4 si aplica |
| NFR-03 | Stack | Vanilla JS sin CDN; CSP `script-src 'self'`; archivos nuevos en lista blanca de estáticos y en `check:v4` |
| NFR-04 | Accesibilidad | Flujo completable con teclado; sin desbordamiento horizontal a 390px; foco y etiquetas |
| NFR-05 | Privacidad | Sin datos reales en fixtures; nombre/email solo tras SSO, como hoy |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles:** nombre y email del SSO (ya presentes); membresías de área.
- **Abuso:** la operación self con personId ajeno o sin binding se rechaza en servidor
  (AC-06); el agente no puede referir a terceros (AC-08); `apply` sigue exigiendo el clic
  del humano dueño de la sesión.
- **Casos borde:** sin áreas activas en el catálogo (modal informativo, sin guardar); dos
  pestañas editando a la vez (conflicto de revisión, AC-09); proyección desactualizada al
  entrar (recarga por `load()` en cada operación, vigente); persona deshabilitada en People.
- **Mensajes de error:** causa + acción ("Tu usuario aún no está vinculado: pide acceso al
  coordinator"), sin detalles internos.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Datos | ¿Dónde vive la marca de onboarding (completado/pospuesto)? | En la persona de People (único escritor, sobrevive multi-dispositivo), escrita por la misma acción self | Modal repetido o nunca mostrado | **Si** | PO | Según lo recomendado: en la persona de People («ok con lo recomendado», 2026-12-01) | Respondida |
| Q-02 | Pregunta | Flujo | ¿"Ahora no" permitido y reaparece cada sesión hasta completar? | Sí; el coordinator puede igualmente asignar desde Equipo y eso también cierra el onboarding | Fricción o personas sin área para siempre | No | PO | Según lo recomendado: permitido y reaparece («ok con lo recomendado», 2026-12-01) | Respondida |
| Q-03 | Pregunta | Flujo | Actor autenticado sin binding en People: ¿mensaje "pide acceso al coordinator" sin alta automática? | Sí, sin alta automática (People no hace altas; igual que historia Equipo) | Altas duplicadas o personas fantasma | **Si** | PO | Según lo recomendado: mensaje, sin alta automática («ok con lo recomendado», 2026-12-01) | Respondida |
| Q-04 | Supuesto | Seguridad | El agente solo cambia áreas del propio interlocutor; nunca de terceros (ni siquiera coordinator) en v1 | Mantenerlo así; terceros siguen por Equipo | Escalada de permisos vía chat | **Si** | PO | Según lo recomendado: solo áreas propias («ok con lo recomendado», 2026-12-01) | Validado |
| Q-05 | Pregunta | Alcance | ¿El menú del nombre incluye también "Cerrar sesión"? (el endpoint existe y hoy no hay botón) No se agrega sin pedirlo (regla "no decidir lo no pedido") | Incluirlo: costo mínimo y cierra un hueco; decisión del PO | Menú con una sola opción vs alcance extra | No | PO | Según lo recomendado: se incluye "Cerrar sesión" en el menú («ok con lo recomendado», 2026-12-01); ver AC-11 | Respondida |
| Q-06 | Pregunta | Arquitectura | ¿El frontend V4 llama directo a la API de People (misma cookie `/dashboard`) o V4 hace de proxy? | Directo a People con la acción self (conserva un solo escritor y evita duplicar validaciones); confirmar CORS/Origin entre bases | Doble validación o acoplamiento innecesario | No | Arquitectura | Según lo recomendado: directo a People con acción self; si el Origin entre bases lo impide, se decide proxy en CP3 y se registra | Respondida |
| Q-07 | Pregunta | Agente | ¿La propuesta del agente puede crearse desde cualquier expediente abierto (el chat solo existe por expediente)? | Sí en v1; un chat global queda como mejora futura | Expectativa de "pedirlo donde sea" no cumplida | No | PO | Según lo recomendado: desde el chat de un expediente abierto; chat global como mejora futura («ok con lo recomendado», 2026-12-01) | Respondida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Bindings persona↔actor existentes y actualizados | Caso sin binding cubierto (FA-02, AC-06) | Coordinator |
| Riesgo | Tocar el contrato del chat y el perfil Hermes (lista fija de skills validada por el worker) | Actualizar `profile.json` + worker + AGENTS.md en el mismo cambio; prueba de capacidades | Backend |
| Riesgo | Despliegue: People escribe y V4 lee por montajes separados (rw/ro) | Sin cambio de montajes; solo republicación existente | DevOps |
| Riesgo | Trabajo sin commitear en la rama actual (V4/People untracked) | Coordinar con el flujo de publicación vigente antes de mezclar | PO |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `self_areas_first_login_saves_membership_and_republishes` | HTTP (node:test) | DS-01 |
| ESC-02 | `self_areas_primary_rules_and_archived_excluded` | unit | DS-01 |
| ESC-03 | `onboarding_modal_shown_only_for_pending_actor` | HTTP + browser | DS-01 |
| ESC-04 | `identity_menu_my_areas_edits_preloaded_membership` | browser | DS-01 |
| ESC-05 | `self_action_rejects_foreign_person_and_missing_binding` | HTTP | DS-01 |
| ESC-06 | `chat_proposal_team_my_areas_validates_and_applies` | integración | DS-02 |
| ESC-07 | `chat_proposal_rejects_third_party_and_archived_area` | integración | DS-02 |
| ESC-08 | `revision_conflict_and_publish_failure_keep_truth` | HTTP | DS-01 |
| ESC-09 | UAT manual con capturas (escritorio + 390px + teclado) | UAT | DS-01, DS-02 |

Comandos: `npm run test:v4`, `npm run test:people`, `npm run check:v4`. Cada comportamiento
nuevo con evidencia RED → GREEN en `cp4-validation.md`.

## 20. Documentacion A Producir

- [ ] Manual de usuario: primera sesión, "Mis áreas" y pedírselo al agente
- [ ] Actualización de la referencia del contrato del chat (nueva operación)
- [ ] Nota de operación: marca de onboarding y resolución de casos sin binding

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** Multi-capa (backend People + backend V4/chat + frontend V4), contrato nuevo en
  el chat y en la acción de People, autenticación/autorización y perfil del agente.
- **Estimacion gruesa:** M (2–4 días con harness e IA)
- **Siguiente paso:** feature `work/features/2026-12-01-onboarding-v4-mis-areas/` (CP0
  creado); CP1–CP3 tras resolver Q-01, Q-03, Q-04 y aprobar este expediente.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** solicitante, responsable del producto (PO)
**Fecha de aprobacion:** 2026-12-01
**Evidencia de aprobacion (cita y canal):** «ok con lo recomendado» — conversación con el
agente (Claude Code), tras el paquete de revisión con las preguntas Q-01..Q-07, los AC/ESC/DS
propuestos y el diseño descrito. Aprueba las recomendaciones: marca de onboarding en la
persona de People (Q-01), "Ahora no" reaparece (Q-02), sin alta automática para actores sin
binding (Q-03), agente solo sobre áreas propias (Q-04), "Cerrar sesión" en el menú (Q-05),
llamada directa a People (Q-06) y propuesta del agente desde el chat de expediente (Q-07).
Autoriza la implementación de este alcance; no autoriza cambios de roles, permisos ni áreas
de terceros.
**Version aprobada:** v4 (v2 «ok con lo recomendado»; v3 «1.- Si me gusta el plan a»; v4 «A , pero ahorita todos pueden configurar sus areas solo la de ellos , y detectar si no tiene area al hacer login para mostrar el popup para que lo seleccionen», conversación, 2026-12-01/02)

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-01 | Creacion | Solicitud del responsable del producto en conversación |
| v2 | 2026-12-01 | Decisiones Q-01..Q-07 aplicadas; AC-11 (logout) agregado por Q-05; diseño con artefactos en design/; aprobación del PO registrada; Readiness LISTA | «ok con lo recomendado» del PO |
| v3 | 2026-12-01 | Plan a: el autoservicio solo confirma, quita o elige la principal entre áreas asignadas por coordinación; deshabilitados bloqueados; AC-01 ajustado, AC-12 nuevo | Hallazgo de seguridad M1 (la membresía habilita reclamar/confirmar preguntas). Decisión del PO: «1.- Si me gusta el plan a» (conversación, 2026-12-01) |
| v4 | 2026-12-02 | «Configurar áreas» (ventana con todas las áreas activas y buscador) para todas las personas, solo sobre sus áreas; sin áreas al iniciar sesión se abre la selección; AC-01 y AC-12 ajustados, AC-13 nuevo. Se reabre M1 como riesgo aceptado por el PO | Decisión del PO: «A , pero ahorita todos pueden configurar sus areas solo la de ellos , y detectar si no tiene area al hacer login para mostrar el popup para que lo seleccionen» (conversación, 2026-12-02) |

## 24. Estimacion Para Cotizacion

No aplica (carril Contrato interno; sin cotización solicitada).
