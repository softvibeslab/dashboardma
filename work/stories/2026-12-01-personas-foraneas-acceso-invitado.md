# Historia Enriquecida: Personas foráneas con acceso invitado por link con token

**Readiness:** LISTA
**ID:** HU-guest-01
**Solicitante:** Coordinación del equipo (Rogelio, sesión interna)
**Product Owner (aprueba):** Product (owner_accountable del perfil)
**Enriquecido por:** Agente Claude (skill /enrich)
**Fecha:** 2026-12-01
**Version:** v2

> Expediente unico de la historia: todo lo necesario para decidir **que** se va a construir
> antes de escribir codigo. Enriquecer **no autoriza implementacion**. El desarrollo solo
> inicia cuando `Readiness: LISTA` y el verificador lo confirma:
> `install/verify-story.sh work/stories/2026-12-01-personas-foraneas-acceso-invitado.md` (o `.ps1`). Guia y banco de preguntas:
> `docs/story-readiness.md`.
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
> Privacy by default: sin datos reales, secretos ni nombres de clientes. Los datos de prueba
> son simulados o anonimizados.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** Permitir que Coordinación dé de alta en `/dashboard/equipo/#personas` a personas foráneas (que no existen en Azure AD), les asigne áreas, y les genere un link dinámico con token para entrar en **modo invitado**: ven únicamente lo que tienen asignado en la etapa de enriquecimiento (Contexto/Preguntas) del onboarding V4.
- **Por que ahora:** El enriquecimiento de requerimientos (p. ej. el expediente "Buscador") necesita respuestas de especialistas externos (cliente, consultores) que no tienen cuenta Azure del tenant; hoy no pueden ver ni responder las preguntas de su área.
- **Costo de no hacerlo:** Las preguntas asignadas a externos se resuelven por correo/chat fuera del expediente; se pierde trazabilidad y el estado vive en la conversación, contra la regla del ecosistema.
- **Alternativa mas barata considerada:** Invitarlos como guests B2B en Azure AD. No basta: requiere administración del tenant por cada invitado, les daría potencialmente visibilidad de todo el dashboard, y el control "solo lo asignado" habría que construirlo igual.

## 2. Historia

Como **coordinador del equipo**, quiero **agregar personas foráneas (sin cuenta Azure) y compartirles un link con token de acceso invitado**, para **que participen en el enriquecimiento del onboarding viendo y atendiendo solo lo que tienen asignado, sin abrirles el resto del dashboard**.

- **Problema actual:** El alta de personas está bloqueada a identidades Azure (`src/people/store.js` rechaza con "Las identidades solo proceden de Azure"); el acceso al dashboard exige SSO Microsoft (`src/auth.js`). Un externo no puede ni entrar ni aparecer como responsable.
- **Metrica de exito:** Un invitado puede abrir su link y ver sus preguntas asignadas sin intervención de TI/Azure; 0 accesos de invitados a contenido no asignado (verificable en pruebas y auditoría).

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Parcial | Mensaje del solicitante en el chat (2026-12-01) + captura de pantalla del expediente "Buscador" en V4 | completar |
| Diseno (mockup, prototipo, wireframe) | No | - | proponer wireframe (seccion 9) |
| Criterios de aceptacion | No | - | proponer (Propuesto IA) |
| Escenarios de prueba | No | - | proponer (Propuesto IA) |
| Datos de prueba | No | - | simular (Simulado IA) |
| Reglas de negocio | Parcial | "solo puedan ver lo que tienen asignado"; "modo invitado"; "link dinamico con token" | usar y proponer |
| Contratos o integraciones | Si | Proyección People→V4 `team-directory.json` (`src/people/v4-directory.js`), bindings y archivo de identidades V4 | usar / preguntar (Q-05) |

### Fuentes De Contexto

**Modo de contexto:** workspace (perfil: `hermes: disabled`, `default_context: workspace`)

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | repo workspace | Si | rama `feature/onboarding-v4-team`, commit `1480139` | Modelo de personas/áreas (`src/people/store.js`), proyección a V4 (`src/people/v4-directory.js`, `src/onboarding-v4/team-directory.js`), auth SSO (`src/auth.js`), server V4 con modos `sso`/`local-review` y sesiones en memoria (`src/onboarding-v4/server.js`), asignación de preguntas por área/persona (`src/onboarding-v4/question-state.js`), UI de Equipo (`public/equipo/app.js`) |
| Captura de pantalla del solicitante | documento | Si | Expediente "Buscador" V4, etapa Contexto, pestaña "Preguntas del equipo" | Confirma que las preguntas tienen "Área responsable" y "Persona responsable" (incl. "Bandeja del área - sin persona"); ahí vería/atendería el invitado |
| docs/estrella (3 PDF) | documento | Si | `dashboardma/docs/estrella/`: plantilla.pdf (documento de requerimientos de cliente v1.1), ID_Estimación DEV_PERT_ Plantilla (.pdf y copia) | Plantillas de requerimientos y estimación PERT de un cliente/prospecto; no son conversaciones. No cambian alcance: confirman colaboración con externos bajo formatos propios y el formato PERT Front/Back (+10 % pruebas, +5 % dependencias) esperado si se cotiza |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | El People store rechaza identidades que no estén en la copia de Azure (`person.save` exige usuario del directorio) | `src/people/store.js:59-66` | - |
| Hecho | La proyección a V4 solo publica membresías de personas con binding a una identidad Azure (tid/oid) del archivo de identidades | `src/people/v4-directory.js:33-45,63-68` | - |
| Hecho | El acceso a `/dashboard` exige sesión SSO Microsoft firmada con `SESSION_SECRET`; el server V4 además tiene un modo `local-review` con sesiones propias en memoria y cookie `v4_session` | `src/auth.js`, `src/onboarding-v4/server.js:137-151` | - |
| Hecho | Las preguntas del enriquecimiento tienen `areaId` y persona responsable; existe la "bandeja del área" sin persona | `src/onboarding-v4/question-state.js:49`, captura del solicitante | - |
| Supuesto | El invitado participa en la etapa de enriquecimiento: además de ver, puede responder (al menos como borrador) las preguntas asignadas a él o a su área | "es en la parte de enriquecimiento del onboarding"; ver solo texto sin poder responder aporta poco | Si solo deben ver, sobra la mitad del alcance (Q-01) |
| Supuesto | El link lo copia y envía el coordinador manualmente (WhatsApp/correo); el sistema no envía correos | No existe infraestructura de correo saliente en el repo | Si se espera envío automático, crece el alcance (Q-06) |
| Supuesto | Un invitado no cuenta contra el cupo/roles de coordinación: nunca obtiene rol `coordinator` ni `editor` global | Principio de mínimo privilegio | Riesgo de seguridad si se asume lo contrario |

## 5. Alcance

**Incluye:**

- Alta, edición y baja lógica de **personas externas** en `/dashboard/equipo/#personas` (nombre, correo, organización/nota), distinguidas visualmente de las personas Azure.
- Asignación de áreas a personas externas con el mismo diálogo que las personas Azure.
- Generación por el coordinador de un **link de invitación con token** por persona externa, con vigencia y revocación.
- **Modo invitado** en onboarding V4: con el link, el invitado entra sin SSO y ve solo el contenido asignado (preguntas de su persona/área en los requerimientos donde participa), con identidad etiquetada "Invitado".
- Bloqueo de todo lo demás para el invitado: Personas/Equipo, otros requerimientos, APIs de coordinación, propuestas de otros actores.
- Auditoría: alta de externo, generación, uso y revocación del link quedan en el historial.

**No incluye:**

- Envío automático de correos/notificaciones al invitado (el coordinador comparte el link).
- Escritura hacia Azure DevOps o Azure AD; los externos jamás se sincronizan a Azure.
- Aprobación/confirmación funcional por invitados (aprobar sigue siendo del equipo interno).
- Acceso de invitados a etapas posteriores (Funcional, Revisión, Entrega) — queda como evolución (Q-02 define el borde exacto).
- Chat con Hermes para invitados.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Coordinador (Azure, rol `coordinator`) | Alta/edición/desactivación de personas externas; asignar áreas; generar, copiar, renovar y revocar links de invitación | Ver el token después de generado (solo se muestra una vez); crear externos sin confirmación explícita |
| Miembro interno (Azure, sin rol coordinator) | Ver personas externas y sus áreas en modo consulta | Gestionar externos ni links |
| Invitado (persona externa con token válido) | Abrir su link; ver los requerimientos y preguntas asignados a su persona o a sus áreas; responder/guardar borrador en sus preguntas (según Q-01) | Ver otros requerimientos, otras preguntas, Personas/Equipo, dashboard general; aprobar/confirmar funcional; usar APIs de coordinación; ver correos/datos del resto del equipo más allá del nombre del autor de su pregunta |
| Invitado con token expirado o revocado | Ver una página de acceso finalizado con mensaje claro | Ver cualquier dato del expediente |

## 7. Flujos

**Flujo principal:**

1. El coordinador abre `/dashboard/equipo/#personas` y pulsa "Agregar persona externa".
2. Captura nombre, correo y organización/nota; confirma. La persona aparece en la lista con la etiqueta "Externa".
3. Le asigna áreas (mismo diálogo de áreas que hoy) y, donde aplique, queda disponible como responsable en las preguntas del enriquecimiento V4.
4. Desde la fila de la persona externa elige "Generar link de invitado"; el sistema muestra el link completo **una sola vez** con su fecha de expiración; el coordinador lo copia y lo comparte por su canal.
5. El invitado abre el link; el sistema valida el token, crea una sesión de invitado (cookie HttpOnly) y lo lleva directo a su vista: lista de requerimientos con preguntas asignadas a él o a sus áreas.
6. El invitado abre un requerimiento y ve solo sus preguntas (etapa Contexto/Preguntas); responde o deja borrador según lo que decida Q-01.
7. El equipo interno ve esas respuestas en el expediente, marcadas con autor invitado, y continúa el flujo normal (confirmar, aceptar).

**Flujos alternos y de error:**

- FA-01: Token expirado o revocado -> página "Tu acceso terminó; pide un nuevo link a tu contacto", sin datos del expediente, HTTP 401/410.
- FA-02: Token inexistente o alterado -> misma página genérica, sin distinguir "no existe" de "revocado" (no se filtra información).
- FA-03: Invitado intenta URL/API fuera de su alcance (otro case, Personas, API de coordinación) -> 403 con mensaje genérico; el intento queda en auditoría.
- FA-04: Coordinador genera un nuevo link para la misma persona -> el anterior queda revocado (un solo link vigente por persona) y así se informa en la UI.
- FA-05: Persona externa desactivada -> sus links quedan revocados de inmediato; sus respuestas históricas se conservan.
- FA-06: Correo duplicado contra otra persona externa o un correo ya presente en el directorio Azure -> rechazo con mensaje claro.
- FA-07: Conflicto de revisión al guardar (igual que hoy) -> "Conflicto de revisión: recarga antes de guardar."

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Una persona externa nunca se crea ni se refleja en Azure; vive solo en el People store con `kind: external` | Solicitud + arquitectura actual | Alta de "Consultora UX" no toca Azure AD ni la copia sincronizada |
| BR-02 | El invitado solo ve contenido asignado: preguntas cuya persona responsable es él, o de un área a la que pertenece, en los requerimientos correspondientes | Solicitud ("solo puedan ver lo que tienen asignado") | Pregunta asignada a "Área comercial" visible para el invitado del área comercial; el resto del expediente no |
| BR-03 | El token se muestra una sola vez al generarlo; en el servidor solo se guarda su hash | Práctica de seguridad estándar | Recargar Personas no vuelve a mostrar el link |
| BR-04 | Todo link tiene expiración; existe revocación manual inmediata; máximo un link vigente por persona externa | Propuesto IA (Q-03 fija la vigencia) | Generar un link nuevo invalida el anterior |
| BR-05 | El invitado jamás obtiene roles internos (`coordinator`, `editor` global); sus permisos se limitan a su alcance asignado | Mínimo privilegio | Un invitado no puede guardar asignaciones de área |
| BR-06 | Solo un coordinador gestiona externos y links; cada cambio exige `confirm: true` y queda en `history` con actor, antes/después y fecha | Patrón existente del People store | Igual que `area.save` hoy |
| BR-07 | Las respuestas de un invitado quedan atribuidas a su identidad externa y marcadas como de invitado; confirmar/aceptar sigue siendo del equipo interno | Supuesto + flujo de preguntas V4 | "Respuesta de María (invitada) — pendiente de confirmación interna" |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe textual propuesto en este documento, aprobado por el PO en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03)

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Equipo · Personas: alta/edición de persona externa | No | propuestos abajo | Reutiliza patrones de diálogo existentes |
| Equipo · Personas: gestión del link de invitado | No | propuestos abajo | Link visible una sola vez |
| V4 · Vista de invitado (lista + requerimiento filtrado) | No | propuestos abajo | Variante restringida de la etapa Contexto/Preguntas |
| Página de acceso inválido/expirado | No | propuestos abajo | Sin datos del expediente |

Wireframe textual (para aprobación del PO):

1. **Personas (`/dashboard/equipo/#personas`)** — junto al buscador, botón `+ Agregar persona externa` (solo coordinación). Cada persona externa se lista como hoy pero con chip `Externa · <organización>` y menú `···` con: `Editar datos`, `Editar áreas`, `Link de invitado`, `Desactivar`.
2. **Diálogo "Agregar persona externa"** — campos: Nombre (requerido, máx. 120), Correo (requerido, formato válido), Organización/nota (opcional, máx. 200); casilla "Confirmo este alta"; botones Guardar/Cancelar; errores inline (duplicado, formato).
3. **Diálogo "Link de invitado"** — estado sin link: texto "Esta persona no tiene un link vigente" + botón `Generar link (vence en N días)`. Al generar: campo de solo lectura con el link completo + botón `Copiar` + aviso "Guárdalo ahora: no volverá a mostrarse" + fecha de expiración. Estado con link vigente: fecha de expiración + botones `Revocar` y `Generar nuevo (revoca el anterior)`.
4. **Vista de invitado (V4)** — cabecera mínima: "MobilityApps · Acceso de invitado — {nombre} ({organización}) · Vence {fecha}", sin navegación del dashboard. Lista "Tus pendientes": requerimientos con conteo de preguntas asignadas. Dentro de un requerimiento: solo el bloque de preguntas asignadas (texto de la pregunta, contexto mínimo citado, su respuesta/borrador según Q-01), estados vacío ("No tienes preguntas asignadas"), carga y error de red.
5. **Página de acceso inválido** — mensaje único: "Este acceso terminó o no es válido. Pide un nuevo link a tu contacto del equipo." Sin login SSO, sin detalles.

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| People store (`data/.../people.json`) | cambio | Nuevo tipo de registro persona externa (`kind: external`, nombre, correo, organización, enabled) + acciones `external.save`/`external.disable`; invariante "solo Azure" se relaja de forma explícita y controlada | Backend |
| Invitaciones (nuevo almacén o sección del People store) | nuevo | Registro por link: personId, hash del token, expiración, estado (vigente/revocado/usado), creado por, timestamps | Backend |
| API Equipo (`/dashboard/equipo/api/*`) | cambio | Acciones nuevas de externo e invitación (generar/revocar), siempre con `revision` + `confirm` | Backend |
| Ruta pública de invitado (p. ej. `/dashboard/guest/{token}` → cookie de sesión de invitado) | nuevo | Canje del token por sesión HttpOnly; el token no se reutiliza en cada request ni queda en URLs internas | Backend |
| API V4 de solo-asignado para invitados | nuevo | Proyección filtrada: requerimientos y preguntas del invitado; sin identidades completas del equipo | Backend |
| Proyección People→V4 (`team-directory.json` + bindings) | cambio | Decidir cómo viajan los externos a V4 sin binding Azure (Q-05): extender el esquema con actores externos o canal paralelo | Backend |
| UI Equipo (`public/equipo/*`) | cambio | Alta/edición de externos, chip "Externa", diálogo de link | Frontend |
| UI V4 invitado (`public/onboarding-v4/*` o página dedicada) | nuevo | Vista restringida de preguntas asignadas | Frontend |
| `requireAuth` (`src/auth.js`) / server V4 | cambio | Las rutas de invitado quedan fuera del SSO pero dentro de su propio guard de sesión de invitado | Backend |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un coordinador en Personas, cuando agrega una persona externa con nombre y correo válidos y confirma, entonces la persona aparece en la lista con etiqueta "Externa", queda en `history`, y no se crea nada en Azure ni en su copia sincronizada | positivo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-02 | Propuesto IA | Dado un correo ya usado por otra persona externa o presente en el directorio Azure, cuando el coordinador intenta guardar, entonces se rechaza con mensaje claro y no se crea el registro | negativo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-03 | Propuesto IA | Dada una persona externa, cuando el coordinador le asigna áreas, entonces se guardan igual que para una persona Azure y la persona queda disponible como responsable en las preguntas del enriquecimiento de V4 | positivo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-04 | Propuesto IA | Dada una persona externa sin link vigente, cuando el coordinador genera el link de invitado, entonces se muestra el link completo una sola vez con su fecha de expiración, y en el servidor solo queda el hash del token | positivo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-05 | Propuesto IA | Dado un link vigente, cuando el invitado lo abre, entonces entra sin SSO con sesión de invitado y ve únicamente los requerimientos y preguntas asignados a su persona o a sus áreas, con su identidad mostrada como invitado | positivo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-06 | Propuesto IA | Dado un token expirado, revocado o inexistente, cuando alguien abre el link, entonces ve solo la página de acceso inválido (mensaje único, sin distinguir causa) y ningún dato del expediente | negativo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-07 | Propuesto IA | Dada una sesión de invitado, cuando intenta acceder a otro requerimiento, a Personas/Equipo o a una API de coordinación, entonces recibe 403 con mensaje genérico y el intento queda auditado | negativo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-08 | Propuesto IA | Dado un link vigente, cuando el coordinador lo revoca (o genera uno nuevo, o desactiva a la persona), entonces el link anterior deja de funcionar de inmediato y la UI lo refleja | positivo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-09 | Propuesto IA | Dada una persona externa con áreas asignadas, cuando se publica la proyección a V4, entonces la publicación de las personas Azure no se rompe ni cambia su contrato, y los externos viajan por el mecanismo que decida Q-05 | borde | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-10 | Propuesto IA | Dado un invitado con una pregunta asignada, cuando responde (según el alcance que fije Q-01), entonces la respuesta queda en el expediente atribuida a su identidad externa, marcada como de invitado y pendiente de confirmación interna | positivo | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| AC-11 | Propuesto IA | Dado cualquier flujo de esta historia, cuando se inspeccionan logs, URLs internas y almacenamiento, entonces el token en claro no aparece en ninguno (solo hash); la cookie de invitado es HttpOnly, Secure y limitada a su ruta | borde | Aceptado | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | positivo | Sesión coordinador; store en revisión N | 1. Abrir Personas 2. "Agregar persona externa" 3. Capturar DS-01/E1 4. Confirmar y guardar | Persona listada con "Externa"; `history` registra el alta; revisión N+1; Azure intacto | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | negativo | Existe externo con correo de DS-01/E1 | 1. Intentar alta con el mismo correo 2. Intentar alta con correo de un usuario Azure (DS-02/U1) | Ambos rechazados con mensaje de duplicado; sin registro nuevo | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-03 | AC-03, AC-09 | positivo | Externo E1 creado; áreas DS-03 activas | 1. Asignar áreas "Comercial" y "UX" a E1 2. Guardar 3. Publicar proyección V4 | Áreas guardadas; proyección de personas Azure publica sin error; E1 disponible como responsable en V4 según Q-05 | DS-01, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | positivo | Externo E1 sin link | 1. Abrir "Link de invitado" 2. Generar 3. Copiar y cerrar 4. Reabrir el diálogo | Link mostrado una vez con expiración; al reabrir solo estado vigente + expiración, nunca el token; en disco solo hash | DS-04 | integration | Propuesto IA | Aceptado |
| ESC-05 | AC-05 | positivo | Link vigente de E1 (DS-04/T1); preguntas DS-05 asignadas | 1. Abrir el link en navegador sin sesión 2. Revisar lista 3. Abrir requerimiento | Sesión de invitado creada; ve solo las 2 preguntas asignadas de DS-05; no ve la pregunta de otra área ni otros requerimientos | DS-04, DS-05 | e2e | Propuesto IA | Aceptado |
| ESC-06 | AC-06 | negativo | Tokens DS-04: T2 expirado, T3 revocado, T4 inventado | 1. Abrir cada link | Los tres ven la misma página de acceso inválido, sin datos ni distinción de causa | DS-04 | e2e | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | negativo | Sesión de invitado activa (T1) | 1. Pedir por URL otro case 2. Pedir `/dashboard/equipo/api/state` 3. Pedir una acción de coordinación | 403 genérico en los tres; intentos auditados; la sesión de invitado sigue limitada | DS-04, DS-05 | integration | Propuesto IA | Aceptado |
| ESC-08 | AC-08 | positivo | Link T1 vigente y sesión de invitado abierta | 1. Coordinador revoca el link 2. Invitado refresca | El invitado pierde acceso de inmediato (sesión invalidada o siguiente request 401); UI de Personas muestra "sin link vigente" | DS-04 | integration | Propuesto IA | Aceptado |
| ESC-09 | AC-10 | positivo | Sesión de invitado; pregunta Q-A asignada a E1 | 1. Invitado escribe respuesta 2. Guarda | Respuesta visible en el expediente interno como "de invitado", pendiente de confirmación interna | DS-04, DS-05 | integration | Propuesto IA | Aceptado |
| ESC-10 | AC-11 | borde | Entorno de prueba con logging activo | 1. Ejecutar ESC-04 y ESC-05 2. Inspeccionar logs, store y cookies | Token en claro ausente de logs/almacenamiento; cookie HttpOnly+Secure con Path restringido | DS-04 | integration | Propuesto IA | Aceptado |
| ESC-11 | AC-01, AC-05, AC-08 | positivo | Despliegue de revisión | Recorrido completo por el PO: alta de externo → áreas → link → vista del invitado en otro navegador → revocación | El PO confirma el flujo de punta a punta y los textos | DS-01..DS-05 | UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Personas externas simuladas | Simulado IA | 3 | BR-01, AC-01/02; incluye límite de longitud | Si | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| DS-02 | Usuario Azure simulado del directorio | Simulado IA | 1 | AC-02 (correo duplicado contra Azure) | Si | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| DS-03 | Áreas de prueba | Simulado IA | 3 | AC-03/09; incluye área archivada | Si | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| DS-04 | Tokens de invitación en 4 estados | Simulado IA | 4 | BR-03/04, AC-04..08, AC-11 | Si | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |
| DS-05 | Requerimiento con preguntas asignadas | Simulado IA | 1 case, 3 preguntas | BR-02, AC-05/07/10 | Si | Aceptado en bloque ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) |

### DS-01 - Personas externas

| Nombre | Correo | Organización | Nota |
|---|---|---|---|
| María Fuentes | maria.fuentes@consultora-demo.test | Consultora UX Demo | Caso base E1 (válida) |
| Pablo Rivas | pablo.rivas@cliente-demo.test | Cliente Demo SA | Segunda externa, sin áreas: prueba estado vacío |
| X…(120 caracteres) | nombre-largo@demo.test | Org Demo | Borde: nombre exactamente en el máximo permitido |

### DS-02 - Usuario Azure simulado

| Nombre | Correo | Origen | Nota |
|---|---|---|---|
| Laura Interna | laura.interna@tenant-demo.test | Copia Azure simulada | Su correo debe rechazar un alta externa duplicada (ESC-02) |

### DS-03 - Áreas

| Área | Activa | Nota |
|---|---|---|
| Comercial | Sí | Área asignada a E1 |
| UX | Sí | Segunda área de E1 (prueba multiárea y área principal) |
| Legacy | No (archivada) | No debe ofrecerse para nuevas asignaciones |

### DS-04 - Tokens de invitación

| Token | Persona | Estado | Expira | Nota |
|---|---|---|---|---|
| T1 | E1 María | Vigente | +7 días | Flujo feliz (ESC-05) |
| T2 | E2 Pablo | Expirado | -1 día | FA-01 (ESC-06) |
| T3 | E1 María (anterior) | Revocado | +5 días | Revocado por regeneración, BR-04 |
| T4 | — | Inexistente | — | Cadena aleatoria válida en formato pero no registrada (FA-02) |

### DS-05 - Requerimiento y preguntas

| Pregunta | Área responsable | Persona responsable | Visible para E1 | Nota |
|---|---|---|---|---|
| Q-A: condiciones de producto comprable | Comercial | María (E1, externa) | Sí | Asignación directa a persona |
| Q-B: comportamiento sin coincidencias | Comercial | Bandeja del área - sin persona | Sí | Visible por pertenencia al área |
| Q-C: estrategia de sinónimos | IA/Lead | Rogelio (interno) | No | Control: no debe verse (AC-05/07) |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01, ESC-11 | DS-01 | cubierto |
| AC-02 | ESC-02 | DS-01, DS-02 | cubierto |
| AC-03 | ESC-03 | DS-01, DS-03 | cubierto |
| AC-04 | ESC-04 | DS-04 | cubierto |
| AC-05 | ESC-05, ESC-11 | DS-04, DS-05 | cubierto |
| AC-06 | ESC-06 | DS-04 | cubierto |
| AC-07 | ESC-07 | DS-04, DS-05 | cubierto |
| AC-08 | ESC-08, ESC-11 | DS-04 | cubierto |
| AC-09 | ESC-03 | DS-01, DS-03 | cubierto (Q-05 respondida: directorio v2) |
| AC-10 | ESC-09 | DS-04, DS-05 | cubierto (Q-01 respondida: responder como borrador) |
| AC-11 | ESC-10 | DS-04 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Seguridad (token) | Token de ≥256 bits de entropía generado con CSPRNG; almacenado solo como hash (SHA-256 o superior); comparación en tiempo constante |
| NFR-02 | Seguridad (sesión) | Cookie de invitado HttpOnly, Secure, SameSite, Path restringido a la superficie de invitado; vida de sesión ≤ vigencia del token |
| NFR-03 | Seguridad (superficie) | Ninguna ruta de invitado comparte handler con APIs de coordinación; listas de acceso por denegación por defecto |
| NFR-04 | Auditoría | 100 % de las operaciones de externos y links en `history`/auditoría con actor y timestamp |
| NFR-05 | Privacidad | La vista de invitado no expone correos ni identidades del equipo interno más allá del nombre mostrado en su pregunta |
| NFR-06 | Abuso | Canje de token con limitación de intentos (p. ej. ≤10/min por IP) para frenar fuerza bruta |
| NFR-07 | Accesibilidad | La vista de invitado y los diálogos nuevos mantienen el nivel de los existentes (roles ARIA, foco, mensajes aria-live) |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** Nombre, correo y organización de personas externas (datos personales); contenido parcial de requerimientos expuesto fuera del SSO corporativo. El token es un secreto de acceso.
- **Permisos y abuso:** Quien tenga el link tiene el acceso — por eso: expiración corta, revocación inmediata, un solo link vigente, token hasheado, rate-limit al canje y auditoría de intentos fallidos. Un miembro interno sin rol coordinator no puede crear externos ni links. El invitado nunca escala a rutas internas (denegación por defecto).
- **Casos borde:** externo sin áreas (vista vacía); link abierto en dos dispositivos (Q-04); revocación con sesión abierta (corta el acceso); persona desactivada con link vigente (revoca); área archivada con externo asignado (se conserva como hoy); requerimiento eliminado o re-escopado (la pregunta desaparece de la vista del invitado); reloj del servidor vs expiración (usar UTC); token truncado al copiar (página de acceso inválido).
- **Mensajes de error al usuario:** Acceso inválido: "Este acceso terminó o no es válido. Pide un nuevo link a tu contacto del equipo." (único para expirado/revocado/inexistente). Fuera de alcance: "No tienes acceso a este contenido." Duplicado: "Ya existe una persona con ese correo."

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Alcance | ¿El invitado solo **ve** lo asignado, o también **responde** sus preguntas del enriquecimiento? | Ver + responder como borrador atribuido a invitado, con confirmación reservada al equipo interno: es lo que hace útil la invitación en el enriquecimiento | Si es solo lectura sobra ~30 % del alcance; si responde sin control, rompe el flujo de confirmación | Si | PO | Ver + responder como borrador; confirma el equipo interno ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) | Respondida |
| Q-02 | Pregunta | Alcance | ¿Qué partes del requerimiento ve el invitado además de sus preguntas: solo el texto de cada pregunta con contexto mínimo, o la etapa Contexto completa del case? | Solo sus preguntas + un resumen mínimo citado del requerimiento; la etapa completa expone adjuntos, comentarios de Azure e identidades internas | Exposición de información interna a externos, difícil de revertir | Si | PO | Solo sus preguntas + contexto mínimo citado ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) | Respondida |
| Q-03 | Pregunta | Reglas | ¿Vigencia del link? | 7 días, renovable generando uno nuevo (revoca el anterior) | Links eternos circulando = riesgo permanente; demasiado cortos = fricción | Si | PO | 7 días, renovable; el nuevo revoca el anterior ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) | Respondida |
| Q-04 | Pregunta | Reglas | ¿El link admite múltiples usos/dispositivos durante su vigencia, o un solo canje? | Multiuso durante la vigencia (el invitado cambia de dispositivo); la seguridad la dan expiración + revocación | Un solo canje genera soporte constante; multiuso sin expiración corta amplía ventana de fuga | No | PO | Multiuso durante la vigencia ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) | Respondida |
| Q-05 | Pregunta | Integraciones | ¿Cómo viajan los externos a V4 para ser asignables como "Persona responsable"? El contrato actual (`team-directory.v1` + bindings) exige identidad Azure (tid/oid) | Extender con un espacio de actores externos (p. ej. `guest:{uuid}`) en una versión v2 del directorio, manteniendo compatibilidad con v1; decisión que amerita ADR en CP2 | Romper la proyección People→V4 afecta a todo el equipo, no solo a invitados | Si | PO + responsable técnico | Directorio v2 con actores externos `guest:{uuid}` + ADR en CP2 ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) | Respondida |
| Q-06 | Supuesto | Alcance | El sistema no envía correos: el coordinador copia el link y lo comparte por su canal | Mantener así en v1; el envío de correo es otra historia | Si se esperaba envío automático, falta un componente completo | No | PO | Confirmado: sin envío de correos en v1 ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) | Validado |
| Q-07 | Pregunta | Privacidad | ¿Qué identidad interna ve el invitado en su vista (autores de preguntas/comentarios)? | Solo nombre de pila o nombre completo sin correo; nunca correos internos | Fuga de directorio interno a externos | No | PO | Nombre sin correo; nunca correos internos ("de acuerdo con todas las recomendaciones" - chat, 2026-12-03) | Respondida |
| Q-08 | Diferida | Alcance | Participación de invitados en etapas posteriores (Funcional, Revisión) y en UAT | Diferir: esta historia cubre solo el enriquecimiento (Contexto/Preguntas) | — | No | PO | Diferida de acuerdo con el PO (chat, 2026-12-03) | Diferida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Riesgo | Relajar la invariante "identidades solo de Azure" del People store puede abrir huecos en validaciones que hoy la asumen | Tipo `kind: external` explícito; revisar cada consumidor del store; tests de regresión sobre `person.save`/proyección | Backend |
| Riesgo | El contrato `team-directory.v1` y los bindings exigen identidad Azure; forzar externos sin diseño rompe la publicación para todos | Q-05 + ADR antes de CP3; versión v2 con compatibilidad | Backend |
| Riesgo | Superficie pública nueva (canje de token) expuesta a internet | NFR-01/02/03/06; revisión del agente `security` en CP4 | Seguridad |
| Dependencia | Definición de Q-01/Q-02 cambia el tamaño de la vista de invitado | Resolver antes de CP2/CP3 | PO |
| Riesgo | Sesiones de invitado en memoria (patrón `sessions` Map actual) se pierden al reiniciar el proceso | Aceptable en v1 (el invitado reabre su link); documentarlo | Backend |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `external-person-create.test.js` — alta válida y registro en history | integration | DS-01 |
| ESC-02 | `external-person-duplicate.test.js` — duplicado externo y contra Azure | integration | DS-01, DS-02 |
| ESC-03 | `external-person-areas.test.js` — asignación de áreas + proyección V4 intacta | integration | DS-01, DS-03 |
| ESC-04 | `guest-invite-token.test.js` — generación única, hash en disco | integration | DS-04 |
| ESC-05 | `guest-view-browser.test.js` — canje y vista filtrada | e2e | DS-04, DS-05 |
| ESC-06 | `guest-token-invalid.test.js` — expirado/revocado/inexistente | integration | DS-04 |
| ESC-07 | `guest-scope-denied.test.js` — 403 en rutas fuera de alcance | integration | DS-04, DS-05 |
| ESC-08 | `guest-revoke.test.js` — revocación inmediata | integration | DS-04 |
| ESC-09 | `guest-answer-draft.test.js` — respuesta atribuida a invitado | integration | DS-04, DS-05 |
| ESC-10 | `guest-token-hygiene.test.js` — ausencia de token en claro; atributos de cookie | integration | DS-04 |

Comandos del perfil: `npm run test:v4` (test) y `npm run check:v4` (build/lint).

## 20. Documentacion A Producir

- [ ] Actualización de `README.md` del dashboard (sección Personas/Equipo: personas externas y links de invitado)
- [ ] Nota operativa para coordinación: cómo generar, compartir y revocar links; buenas prácticas (no publicar el link en canales abiertos)
- [ ] ADR del mecanismo de actores externos en el directorio V4 (resultado de Q-05)

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** Aplican varios criterios de escalamiento: toca autenticación/autorización y superficie externa (acceso de invitados por token); cruza más de una capa (`backend` y `frontend` del perfil); crea/cambia contratos entre capas (directorio V4, nuevas APIs); requiere decisión que amerita ADR (Q-05); estimación > 2 días.
- **Estimacion gruesa:** L (≈ 5-8 días con IA y harness)
- **Siguiente paso:** resolver Q-01..Q-05 con el PO → `/intake` (CP0) citando esta historia

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Rogelio García, PO
**Fecha de aprobacion:** 2026-12-04
**Evidencia de aprobacion (cita y canal):** "Apruebo la historia v2 — Rogelio García, PO" - chat de la sesión (Claude Code), 2026-12-04
**Version aprobada:** v2

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-01 | Creacion | Solicitud en chat de Coordinación (alta de foráneos + link con token en modo invitado) |
| v2 | 2026-12-03 | Respuestas del PO a Q-01..Q-08; AC/ESC/DS aceptados en bloque; wireframe aprobado; fuentes docs/estrella registradas | Respuesta del PO en el chat: "de acuerdo con todas las recomendaciones"; análisis de docs/estrella (plantillas, sin cambio de alcance) |

## 24. Estimacion Para Cotizacion

No aplica todavía: la petición es de desarrollo interno, no de cotización. Si se requiere
cotizar, correr `/estimate` sobre esta historia una vez respondidas Q-01, Q-02 y Q-05 (las
tres cambian el tamaño del alcance). Inventario preliminar para dimensionar:

| Componente | Cambio concreto | Evidencia |
|---|---|---|
| People store | Tipo externo + acciones + invitaciones con hash de token | `src/people/store.js` |
| API Equipo | Endpoints de externo y link (generar/revocar) | `src/people/server.js` |
| Proyección V4 | Actores externos en el directorio (según Q-05, con ADR) | `src/people/v4-directory.js`, `src/onboarding-v4/team-directory.js` |
| Server V4 | Guard y sesión de invitado; vista filtrada por asignación | `src/onboarding-v4/server.js` |
| UI Equipo | Alta de externos + diálogo de link | `public/equipo/` |
| UI invitado | Vista restringida + página de acceso inválido | `public/onboarding-v4/` o nueva |
| Pruebas | 10 suites nuevas (sección 19) | `test/` |
