# Historia Enriquecida: Guía del agente al iniciar sesión en V4

**Readiness:** LISTA
**ID:** HU-V4-GUIA-INICIO
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Agente IA (Claude) — harness Ecosistema 360
**Fecha:** 2026-12-02
**Version:** v2

> Plan aprobado por el PO en conversación: «ok , con la recomendacion» (2026-12-02). Las
> recomendaciones aprobadas fueron:
> - (1) la guía aparece al iniciar sesión y queda disponible con el botón «Mi siguiente paso»;
> - (2) escribir «importar» importa directamente solo si hay un único resultado en pantalla;
> - (3) primero F1 y F2 con reglas, sin modelo de IA, y la conversación libre con Hermes (F3)
>   después;
> - (4) la lista de pendientes propuesta.
>
> Este expediente concreta ese plan en criterios, escenarios y datos que el PO acepta aquí.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** al entrar a V4, un panel de guía detecta el estado de la persona
  (expedientes y tareas que le tocan), le sugiere el siguiente paso con acceso directo y, si
  no hay pendientes o lo pide, la acompaña a traer un requerimiento de Azure. Pide el número o
  el link, lo busca, muestra el resultado y lo importa con su confirmación. Después de importar
  sigue guiando dentro del expediente.
- **Por que ahora:** hoy cada persona debe descubrir sola qué le toca: preguntas, revisiones,
  aceptación, importar. El modal «Traer un requerimiento de Azure» está escondido en la
  bandeja.
- **Costo de no hacerlo:** pendientes bloqueantes olvidados, requerimientos sin importar y
  dependencia de que coordinación avise.
- **Alternativa mas barata considerada:** solo un contador de pendientes en la bandeja. No
  guía ni resuelve la importación asistida pedida.

## 2. Historia

Como **integrante del equipo que entra a V4**, quiero que **el agente me diga en qué estoy y
qué me toca, y me ayude a traer un requerimiento de Azure con su número o link**, para
**avanzar sin buscar dónde está cada cosa**.

- **Problema actual:** no hay vista de «mis pendientes» priorizada, y la importación solo
  existe como modal en la bandeja «Equipo».
- **Metrica de exito:** desde el login, la persona llega al elemento pendiente o al expediente
  importado en un clic o con una frase («importar»). La medición de uso real queda para
  después (Q-04).

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Mensaje del PO 2026-12-02 y captura del modal «Traer un requerimiento de Azure» | usar |
| Diseno | No | — | proponer wireframe (sección 9) y producir `design/wireframe.html` y `design/flow.svg` |
| Criterios de aceptacion | No | — | proponer (Propuesto IA) |
| Escenarios de prueba | No | — | proponer (Propuesto IA) |
| Datos de prueba | No | — | simular (Simulado IA) |
| Reglas de negocio | Parcial | Permisos por expediente en `src/onboarding-v4/model.js` (`caseView`: `answerQuestions`, `reviewCriteria`, `canDecideFunctional`, `nextActions`, `blockers`) | reutilizar |
| Contratos o integraciones | Si | `GET /api/azure/search?q=`, `POST /api/cases/import-azure` (idempotente por `clientRequestId`; retoma el expediente si el ticket ya fue importado) | reutilizar; agregar `GET /api/guide/state` y `POST /api/guide/azure/lookup` |

### Fuentes De Contexto

**Modo de contexto:** workspace (Hermes deshabilitado en el perfil local)

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Repo `dashboardma` | repo workspace | Si | rama `feat/v4-mis-areas-20261201`, commit `72ec3b1` | `server.js`: listado de casos y «mine», búsqueda e importación Azure. `model.js`: `caseView`. `integrations.js`: validación de consulta (ID numérico o 2–120 caracteres). `onboarding-v3/azure-links.js`: forma del link `org/project/_workitems/edit/{id}` |
| Historia Mis áreas | doc | Si | `work/stories/2026-12-01-onboarding-v4-mis-areas.md` | El modal de áreas se muestra antes que la guía |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | `caseView` calcula por actor: preguntas que debe responder, criterios que puede revisar, si puede decidir la versión funcional, bloqueos y siguientes acciones | `model.js:124-127` | - |
| Hecho | Buscar e importar de Azure exige rol `editor`; la importación es idempotente y retoma el expediente existente del mismo ticket | `server.js` (`/api/azure/search`, `/api/cases/import-azure`) | - |
| Hecho | La política de Azure (proyecto e IDs permitidos) la aplica el conector existente; V4 no la amplía | `integrations.js`, `onboarding-v2/azure-intake.js` | - |
| Hecho | El chat de Hermes hoy solo existe dentro de un expediente | historia Mis áreas, Q-07 | - |
| Supuesto | «Importar» desde el agente usa el mismo endpoint y permisos que el botón actual; el agente no ejecuta nada por su cuenta (es una regla del sistema, no del modelo) | Recomendación aprobada (3) | Bajo: si el PO quisiera IA en F1/F2, cambia el alcance |
| Supuesto | Un link válido tiene la forma `https://dev.azure.com/{org}/{project}/_workitems/edit/{id}` (o `{org}.visualstudio.com/{project}/_workitems/edit/{id}`) y debe coincidir con la organización y el proyecto configurados | `azure-links.js` | Medio: links de otro formato no se reconocerían (Q-02) |

## 5. Alcance

**Incluye (F1 y F2):**

- **Panel de guía** global en V4: se abre al iniciar sesión, después del modal de Mis áreas;
  luego queda disponible desde el botón «Mi siguiente paso». Se puede ocultar durante la
  sesión.
- **`GET /api/guide/state`:** resumen del actor, solo con lo que le corresponde. Conteos por
  tipo de pendiente y hasta 5 elementos con expediente, pestaña de destino y texto.
- **Reglas de prioridad** de sugerencias (BR-01).
- **Asistente de Azure en el panel:** pide el número o el link y lo interpreta (BR-03).
  - `POST /api/guide/azure/lookup` reutiliza la búsqueda existente y marca si ya hay un
    expediente para ese ticket.
  - Muestra una tarjeta con «Importar este requerimiento» y «Buscar otro».
  - «importar», «sí» o «si» escritos con un único resultado equivalen al botón.
- **Después de importar:** abre el expediente y la guía muestra su siguiente paso.
- Pruebas (unitarias, HTTP y navegador con Azure simulado), manual y publicación (solo V4).

**No incluye:**

- F3, conversación libre con Hermes en el panel: se hará después (Diferida, Q-03).
- Que el modelo de IA decida o ejecute acciones.
- Notificaciones fuera de V4 (correo, Teams).
- Cambios en la política o el alcance de Azure, o escritura en Azure.
- Cambios en permisos o roles.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Cualquier integrante autenticado | Ver su guía y sus pendientes; ir a cada uno | Ver pendientes o expedientes de otras personas |
| Editor | Además: buscar e importar de Azure desde la guía | Importar fuera del proyecto o los IDs permitidos |
| Sin rol editor | Ver la guía sin la opción de importar (se le explica) | Buscar o importar (403 como hoy) |

## 7. Flujos

**Flujo principal (con pendientes):**

1. Login → (modal Mis áreas, si aplica) → se abre el panel «Tu siguiente paso».
2. El panel saluda y lista hasta 3 sugerencias priorizadas con botón «Ir».
3. «Ir» abre el expediente en la pestaña correcta. El panel sigue disponible con «Mi
   siguiente paso».

**Flujo Azure (sin pendientes o a pedido):**

1. El panel ofrece «Traer un requerimiento de Azure» y pide «número del ticket o link».
2. La persona escribe `901` o pega `https://dev.azure.com/OrgEjemplo/ProyectoEjemplo/_workitems/edit/901`.
3. El panel busca y muestra una tarjeta: «Fuente sintética Azure · #901 · ProyectoEjemplo».
   Ofrece «Importar este requerimiento» y «Buscar otro», o «Ya lo tienes: abrir» si ya
   existe.
4. Pulsa importar o escribe «importar» → se importa → se abre el expediente → la guía dice
   «Siguiente: revisa el Contexto y completa la ficha funcional».

**Flujos alternos y de error:**

- FA-01: varios resultados (búsqueda por título) → lista para elegir. «importar» escrito
  responde «¿Cuál? Elige uno de la lista» y no importa.
- FA-02: sin resultados → «No encontré ese ticket en el proyecto permitido. Revisa el
  número.»
- FA-03: link de otra organización o proyecto → «Ese link no pertenece al proyecto
  configurado.» Sin búsqueda.
- FA-04: Azure no configurado → «La lectura de Azure no está disponible» y se ofrece crear el
  requerimiento manualmente.
- FA-05: sin rol editor → la opción de importar no se muestra; si se pide, se explica.
- FA-06: entrada inválida (texto de 1 carácter, número 0) → mensaje y nuevo intento.
- FA-07: la persona oculta la guía → no reaparece al navegar en esa sesión; vuelve en la
  siguiente.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Prioridad de sugerencias (orden fijo, máximo 3 visibles): 1) sin áreas; 2) preguntas **bloqueantes** que debe responder (`answerQuestions` con `blocking` y sin confirmación); 3) criterios por revisar (`reviewCriteria` sin decisión vigente); 4) decisión funcional pendiente (`canDecideFunctional` en `in-review`); 5) expedientes donde es responsable funcional con bloqueos (`blockers`); 6) propuestas de Hermes del actor pendientes de revisar; 7) nada pendiente → Azure o crear | Plan aprobado (4) | DS-01 |
| BR-02 | La guía solo incluye expedientes donde el actor tiene un rol (responsable, aprobador, revisor de criterio o dueño de pregunta, igual que el filtro «mine» actual) | `server.js` (filtro «mine») | DS-01 actor sin rol en el caso C4 |
| BR-03 | La entrada se interpreta como número entero positivo o como link `dev.azure.com/{org}/{project}/_workitems/edit/{id}` / `{org}.visualstudio.com/{project}/_workitems/edit/{id}`; org y proyecto deben coincidir con la configuración; otro texto de 2–120 caracteres se busca por título | Plan aprobado; `azure-links.js`; `integrations.js` | DS-03 |
| BR-04 | «importar», «sí», «si» o «importa» escritos importan solo si hay exactamente un resultado visible y no importado; con 0 o varios se pide elegir | Recomendación aprobada (2) | ESC-08 |
| BR-05 | La importación usa `POST /api/cases/import-azure` con `clientRequestId` nuevo por intento confirmado; si el ticket ya existe, se retoma ese expediente (no se duplica) | Contrato vigente | ESC-09 |
| BR-06 | Buscar e importar requieren rol `editor`; la búsqueda es de solo lectura | Contrato vigente | ESC-10 |
| BR-07 | Límite de frecuencia del asistente de Azure: máximo 10 búsquedas por minuto por actor (429 con mensaje) | Plan aprobado (F2) | ESC-11 |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe textual de esta sección, aprobado por el PO con la historia
(«apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02)). Artefactos: `work/features/2026-12-02-onboarding-v4-guia-inicio/design/wireframe.html`
(5 marcos con estados) y `design/flow.svg`, con los tokens de V4.

| Pantalla / componente | Existe en el diseno | Estados cubiertos | Observaciones |
|---|---|---|---|
| Panel «Tu siguiente paso» (lateral derecho; hoja inferior en móvil) | No | cargando, con pendientes, sin pendientes, error, oculto | Saludo, hasta 3 tarjetas de sugerencia (icono, texto, expediente, «Ir»), enlace «Ver todos (N)», «Traer de Azure», «Crear requerimiento», «Ocultar por ahora» |
| Asistente Azure dentro del panel | No | pidiendo entrada, buscando, 1 resultado, varios, sin resultados, ya importado, link ajeno, sin permiso, Azure no disponible, importando, importado | Campo «Número o link del ticket»; tarjeta igual a la del modal actual («Título · #id · proyecto», botón «Importar este requerimiento») más «Buscar otro»; la caja acepta «importar» |
| Botón «Mi siguiente paso» | No | normal, con contador | En la barra superior, con un contador de pendientes |

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| `GET /api/guide/state` | nuevo | `{actor, needsAreas, counts:{blockingQuestions,criteriaToReview,decisions,ownedWithBlockers,proposals}, suggestions:[{type,caseId,caseTitle,tab,text}]≤5, canImport, azureAvailable}` | Backend V4 |
| `POST /api/guide/azure/lookup` | nuevo | `{input}` → `{kind:'id'|'link'|'title', items:[{id,title,project,existingCaseId|null}]}`; 400 si es inválido; 422 si el link es ajeno; 429 si se supera el límite; 503 si Azure no está disponible | Backend V4 |
| `/api/azure/search`, `/api/cases/import-azure` | lectura/uso | Sin cambios (reutilizados) | — |
| Frontend V4 | nuevo | `public/onboarding-v4/guide.js` y su CSS; agregarlos a la lista blanca de estáticos y a `check:v4` | Frontend |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un actor autenticado, cuando entra a V4 (y cierra el modal de Mis áreas si aparece), entonces se abre el panel «Tu siguiente paso» con saludo y hasta 3 sugerencias; el botón «Mi siguiente paso» lo reabre en cualquier momento | positivo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-02 | Propuesto IA | Dado un actor con pendientes de varios tipos, cuando se abre la guía, entonces las sugerencias siguen el orden de BR-01 y el contador muestra el total | positivo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-03 | Propuesto IA | Dada una sugerencia, cuando pulsa «Ir», entonces se abre su expediente en la pestaña correcta (Preguntas, Revisión, Funcional o Contexto) | positivo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-04 | Propuesto IA | Dado un expediente donde el actor no tiene rol, cuando se calcula su guía, entonces ese expediente no aparece ni cuenta (BR-02) | negativo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-05 | Propuesto IA | Dado que el actor oculta la guía, cuando navega en la misma sesión, entonces no reaparece sola; en una sesión nueva sí | borde | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-06 | Propuesto IA | Dado un actor sin pendientes y con rol editor, cuando se abre la guía, entonces ofrece «Traer un requerimiento de Azure» y «Crear requerimiento» | positivo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-07 | Propuesto IA | Dado el asistente de Azure, cuando escribe un número o un link válido del proyecto configurado, entonces se muestra la tarjeta del resultado con título, #id y proyecto, y los botones «Importar este requerimiento» y «Buscar otro» (o «Ya lo tienes: abrir» si existe) | positivo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-08 | Propuesto IA | Dado exactamente un resultado no importado en pantalla, cuando escribe «importar» (o «sí»), entonces se importa igual que con el botón; con 0 o varios resultados, no se importa y se pide elegir | borde | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-09 | Propuesto IA | Dado que se importó (o se retomó) el expediente, cuando termina, entonces se abre ese expediente y la guía muestra su siguiente paso; repetir la orden no crea duplicados | positivo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-10 | Propuesto IA | Dado un link de otra organización o proyecto, una entrada inválida, Azure no disponible o un actor sin rol editor, cuando intenta buscar, entonces recibe el mensaje correspondiente (FA-02 a FA-06) y nada se importa | negativo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-11 | Propuesto IA | Dado más de 10 búsquedas en un minuto del mismo actor, cuando busca otra vez, entonces recibe «Demasiadas búsquedas; espera un momento» (429) | negativo | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| AC-12 | Propuesto IA | Dado teclado y móvil (390px), cuando se recorre la guía y el asistente, entonces todo es alcanzable, con foco visible y sin desbordamiento | accesibilidad | Aceptado | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-02 | positivo | Ana con pendientes de los tipos 2, 3 y 5 | Entrar a V4 | Panel abierto; orden: pregunta bloqueante (C1), criterio (C2), expediente con bloqueos (C3); contador 3 | DS-01 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | unit | Combinaciones de pendientes | Calcular sugerencias | Orden BR-01; máximo 3 visibles y 5 en el estado | DS-01 | unit | Propuesto IA | Aceptado |
| ESC-03 | AC-03 | positivo | Panel con sugerencias | «Ir» en la pregunta de C1 | Abre C1 en la pestaña Preguntas | DS-01 | browser | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | negativo | C4 sin rol de Ana | GET `/api/guide/state` | C4 ausente; conteos sin C4 | DS-01 | HTTP | Propuesto IA | Aceptado |
| ESC-05 | AC-05 | borde | Panel abierto | Ocultar, navegar, recargar; abrir pestaña nueva | No reaparece en la sesión; reaparece en una sesión nueva; el botón siempre funciona | DS-01 | browser | Propuesto IA | Aceptado |
| ESC-06 | AC-06, AC-07 | positivo | Bruno, editor sin pendientes; Azure simulado | Guía → Traer de Azure → `901` | Tarjeta «Fuente sintética Azure · #901 · ProyectoEjemplo» con Importar y Buscar otro | DS-02, DS-03 | browser | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | positivo | Igual | Pegar el link válido de #901; luego el de #902 ya importado | El link se resuelve a #901; #902 muestra «Ya lo tienes: abrir» | DS-02, DS-03 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-08 | AC-08 | borde | 1 resultado; luego búsqueda «sintética» con 2 resultados | Escribir «importar» en cada caso | Con 1: importa. Con 2: «¿Cuál? Elige uno de la lista» y no importa | DS-02, DS-03 | browser | Propuesto IA | Aceptado |
| ESC-09 | AC-09 | positivo | #901 importado | Repetir «importar» del mismo resultado; importar #902 existente | Un solo expediente por ticket; abre el existente; la guía muestra el siguiente paso | DS-02 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-10 | AC-10 | negativo | Varias condiciones | Link de otro proyecto; `0`; `a`; Azure apagado; Carla sin rol editor | 422, 400, 400, 503 con opción manual; Carla no ve importar (403 si lo intenta) | DS-02, DS-03 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-11 | AC-11 | negativo | Bruno | 11 búsquedas en menos de un minuto | La 11.ª devuelve 429 con mensaje | DS-03 | HTTP | Propuesto IA | Aceptado |
| ESC-12 | AC-12, AC-01, AC-07 | UAT manual | Ambiente de revisión | Recorrer la guía y la importación en escritorio y 390px con teclado | Flujo completable; capturas | DS-01..03 | UAT | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Actores y expedientes sintéticos con cada tipo de pendiente | Simulado IA | 3 actores, 4 expedientes | BR-01, BR-02, AC-01..AC-06 | Si | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| DS-02 | Azure simulado (stub, sin red) con tickets sintéticos | Simulado IA | 3 tickets | BR-03..BR-06, AC-07..AC-10 | Si | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |
| DS-03 | Entradas de la persona: números, links válidos y ajenos, textos inválidos | Simulado IA | 8 entradas | BR-03, BR-04, BR-07 | Si | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |

### DS-01 - Actores y expedientes

| Elemento | Valor | Nota |
|---|---|---|
| Ana (`editor`) | dueña de la pregunta bloqueante Q-01 sin confirmar en C1; revisora de AC-01 en C2 (en revisión); responsable funcional de C3 con bloqueos | Pendientes de tipo 2, 3 y 5 → orden C1, C2, C3 |
| Bruno (`editor`) | sin rol en ningún expediente | Sin pendientes → Azure o crear (AC-06) |
| Carla (`reviewer`) | sin rol editor | Ve la guía, pero no la opción de importar |
| C4 | expediente donde Ana no tiene rol | No debe aparecer (AC-04) |

### DS-02 - Azure simulado

| ID | Título | Proyecto | Estado en V4 | Nota |
|---|---|---|---|---|
| 901 | Fuente sintética Azure | ProyectoEjemplo | no importado | Camino feliz |
| 902 | Detalle sintético importado | ProyectoEjemplo | ya importado (C3) | «Ya lo tienes: abrir» |
| 903 | Fuente sintética secundaria | ProyectoEjemplo | no importado | Con 901, la búsqueda «sintética» da 2 resultados (FA-01) |

### DS-03 - Entradas

| Entrada | Esperado | Regla |
|---|---|---|
| `901` | id 901 | BR-03 |
| `https://dev.azure.com/OrgEjemplo/ProyectoEjemplo/_workitems/edit/901` | id 901 | BR-03 |
| `https://orgejemplo.visualstudio.com/ProyectoEjemplo/_workitems/edit/902` | id 902 (ya importado) | BR-03 |
| `https://dev.azure.com/OtraOrg/OtroProyecto/_workitems/edit/5` | 422 link ajeno | BR-03 |
| `sintética` | búsqueda por título → 2 resultados | BR-03, BR-04 |
| `0` | 400 | BR-03 |
| `a` | 400 (mínimo 2 caracteres) | BR-03 |
| 11 entradas en menos de 60 s | 429 en la 11.ª | BR-07 |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01, ESC-12 | DS-01 | cubierto |
| AC-02 | ESC-01, ESC-02 | DS-01 | cubierto |
| AC-03 | ESC-03 | DS-01 | cubierto |
| AC-04 | ESC-04 | DS-01 | cubierto |
| AC-05 | ESC-05 | DS-01 | cubierto |
| AC-06 | ESC-06 | DS-02, DS-03 | cubierto |
| AC-07 | ESC-06, ESC-07, ESC-12 | DS-02, DS-03 | cubierto |
| AC-08 | ESC-08 | DS-02, DS-03 | cubierto |
| AC-09 | ESC-09 | DS-02 | cubierto |
| AC-10 | ESC-10 | DS-02, DS-03 | cubierto |
| AC-11 | ESC-11 | DS-03 | cubierto |
| AC-12 | ESC-12 | DS-01..03 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Seguridad | Guía filtrada por rol en el servidor (BR-02); Azure solo lectura, con la política vigente, solo editores y límite de 10/min; Origin en los POST |
| NFR-02 | Rendimiento | `GET /api/guide/state` < 500 ms con 200 expedientes sintéticos (los casos se leen de disco como hoy) |
| NFR-03 | Stack | Vanilla JS sin CDN, CSP self, estáticos en la lista blanca, `check:v4` |
| NFR-04 | Accesibilidad | Teclado completo, foco visible, `aria-live` para resultados; 390px sin desbordamiento |
| NFR-05 | Privacidad | Fixtures sintéticos; ningún ticket real en pruebas o documentación |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles:** títulos de expedientes y tickets (ya visibles hoy para quien tiene
  acceso).
- **Abuso:** búsquedas masivas a Azure (BR-07); importar sin rol (403); links a otros
  proyectos (422). El texto «importar» nunca dispara una acción sin un resultado único en
  pantalla.
- **Casos borde:** cero expedientes; más de 5 pendientes («Ver todos»); expediente borrado
  entre el estado y el clic; Azure lento (estado «buscando» con cancelar); sesión expirada
  (401 → login).
- **Mensajes:** siempre causa y acción, sin detalles técnicos.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Alcance | Sin pendientes, ¿ofrecer «Crear requerimiento» además de Azure? | Sí, ambos | Camino manual escondido | No | PO | Según lo recomendado: sí, ambos («apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02)) | Respondida |
| Q-02 | Supuesto | Integración | Formatos de link: `dev.azure.com` y `*.visualstudio.com` con `_workitems/edit/{id}` | Aceptarlos; otros formatos se buscan como texto | Links no reconocidos | No | PO | Según lo recomendado: aceptados («apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02)) | Validado |
| Q-03 | Diferida | Alcance | F3: conversación libre con Hermes en la guía | Historia aparte después de F1/F2 | — | No | PO | Diferida por la recomendación aprobada (3) | Diferida |
| Q-04 | Diferida | Éxito | Medir uso (clics en «Ir», importaciones desde la guía) | Después, con eventos de auditoría | Sin evidencia de valor | No | PO | | Diferida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Modal de Mis áreas (v4, aún sin publicar) | La guía espera a que se cierre ese modal; se publican juntos o en orden | Dev |
| Riesgo | Rendimiento al recorrer todos los expedientes en cada login | Medición NFR-02; caché por revisión si hiciera falta | Backend |
| Riesgo | La política de Azure rechaza un link válido de otro proyecto permitido | Usar la configuración real del conector para comparar | Backend |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-02 | `guide_suggestions_follow_priority_and_limits` | unit | DS-01 |
| ESC-01, ESC-04 | `guide_state_lists_only_actor_pending_in_priority_order` | HTTP | DS-01 |
| ESC-07, ESC-10 | `guide_azure_lookup_parses_id_and_links_and_rejects_foreign` | unit + HTTP | DS-02, DS-03 |
| ESC-11 | `guide_azure_lookup_rate_limits_per_actor` | HTTP | DS-03 |
| ESC-09 | `guide_import_is_idempotent_and_resumes_existing` | HTTP | DS-02 |
| ESC-01, 03, 05, 06, 08 | `guide_browser_flow` | browser | DS-01..03 |
| ESC-12 | UAT manual con capturas | UAT | DS-01..03 |

## 20. Documentacion A Producir

- [ ] Manual: sección «Tu siguiente paso y traer de Azure» en `docs/onboarding-v4/README.md` y en el manual interactivo
- [ ] Referencia técnica de `/api/guide/*`

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** API nueva, cambios de interfaz y comportamiento de importación asistida.
- **Estimacion gruesa:** F1 ~2 días; F2 ~2 días (con IA y el harness).
- **Siguiente paso:** al aprobarse, diseño (`design/`), CP1–CP3 y pares TDD, en una rama
  nueva desde `72ec3b1`.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** solicitante, responsable del producto (PO)
**Fecha de aprobacion:** 2026-12-02
**Evidencia de aprobacion (cita y canal):** «apruebo la historia de la guía con lo recomendado» — conversación con el agente (Claude Code), tras el paquete de revisión con la prioridad de sugerencias (BR-01), el asistente de Azure (BR-03 a BR-07), el diseño, los datos simulados y las recomendaciones para Q-01 y Q-02. El plan previo se aprobó con «ok , con la recomendacion». Autoriza F1 y F2; F3 (Hermes conversacional) queda diferida.
**Version aprobada:** v2

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-02 | Creacion | Plan aprobado por el PO: «ok , con la recomendacion» |
| v2 | 2026-12-02 | AC, escenarios, datos, diseño y Q-01/Q-02 aceptados; Readiness LISTA | «apruebo la historia de la guía con lo recomendado» (conversación, 2026-12-02) |

## 24. Estimacion Para Cotizacion

No aplica (sin cotización solicitada).
