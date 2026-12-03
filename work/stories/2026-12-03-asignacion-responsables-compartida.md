# Historia Enriquecida: Asignación compartida de responsables por área (reporte SFA y V4)

**Readiness:** LISTA
**ID:** HU-V4-ASIG-001
**Solicitante:** Responsable del producto (PO del dashboard), sesión del 2026-12-03
**Product Owner (aprueba):** Responsable del producto (PO del dashboard)
**Enriquecido por:** Agente con el harness Ecosistema 360
**Fecha:** 2026-12-03
**Version:** v4

> Expediente único de la historia. Enriquecer no autoriza implementación: el desarrollo
> inicia cuando `Readiness: LISTA` y `install/verify-story.sh` lo confirma.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** guardar en el servidor quién es responsable de cada pregunta de un
  reporte de descubrimiento y qué persona atiende cada área de tareas, usando las áreas y
  las personas que ya administra Equipo. Lo ve todo el equipo y Onboarding V4 lo puede
  reutilizar después. El primer tablero es el reporte SFA Rutas 2026.
- **Por que ahora:** el reporte SFA tiene 16 preguntas (6 bloqueantes) y 112 subtareas sin
  responsable. El gate de la Fase 6 exige nombrar personas por área, y hoy eso vive en
  conversaciones.
- **Costo de no hacerlo:** las asignaciones quedan en chats u hojas sueltas, sin auditoría y
  desalineadas con Equipo; nadie sabe quién da seguimiento a cada bloqueante.
- **Alternativa mas barata considerada:** guardar en el navegador y exportar para republicar.
  El PO la descartó el 2026-12-03 («Ahorita compartido en el servidor, para que después lo
  pueda igual usar en onboarding-v4»).

## 2. Historia

Como coordinador del descubrimiento, quiero asignar un responsable a cada pregunta y una
persona a cada área de tareas, con la gente registrada en Equipo, para que todo el equipo
vea quién da seguimiento y el gate de personas por área quede cubierto.

- **Problema actual:** el reporte es estático y no puede guardar nada. La columna «Persona»
  de la Fase 6 se llena a mano en markdown.
- **Metrica de exito:** las 6 áreas con tareas en F0 tienen persona asignada y las 6
  preguntas bloqueantes tienen responsable interno, vistos igual por cualquier usuario con
  sesión.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Conversación del 2026-12-03 (FTD `work/features/2026-12-03-sfa-dashboard-branding/ftd.md`, iteración 2) | usar |
| Diseno (mockup, prototipo, wireframe) | No | — | proponer wireframe (sección 9) |
| Criterios de aceptacion | No | — | proponer (Propuesto IA) |
| Escenarios de prueba | No | — | proponer (Propuesto IA) |
| Datos de prueba | No | — | simular (Simulado IA) |
| Reglas de negocio | Parcial | «asignar solo por área y que todas las tareas o subtareas del área se asignen a la persona» | usar y completar |
| Contratos o integraciones | Si | `src/onboarding-v4/team-directory.js`, `src/people/v4-directory.js` | usar (lectura) |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | repo workspace | Si | `src/onboarding-v4/team-directory.js`, `src/onboarding-v4/server.js`, `src/people/server.js`, `src/people/v4-directory.js` (rama `feature/onboarding-v4-team`) | Directorio de áreas y personas, roles `editor`/`coordinator`/`reviewer`, patrón de sesión |
| Directorio de equipo en producción | servicio | Si | contenedor `dashboardma-onboarding-v4`, archivo de `V4_TEAM_DIRECTORY_FILE` (revisión 2) | 10 áreas activas, 11 membresías; no existe área UX |
| Reporte SFA | documento | Si | `work/features/2026-12-01-sfa-rutas-2026/dashboard/` | Preguntas con área (Propuesto IA), WBS de 140 filas y 9 áreas |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | V4 lee un directorio de equipo (`onboarding.v4.team-directory.v1`) con áreas y membresías persona → áreas, publicado por Equipo | `team-directory.js`, `v4-directory.js` | - |
| Hecho | Producción tiene las áreas IA/Lead, Backend, Datos, DevOps, Negocio, Frontend, Móvil / Android, Product Manager / Product Owner, QA y Seguridad; no hay UX | directorio en producción, revisión 2 | - |
| Hecho | El reporte SFA es un HTML estático servido por el dashboard principal en `/dashboard/enrich/sfa/`; V4 vive en `/dashboard/onboarding-v4/` en el mismo dominio | publicación del 2026-12-02 | - |
| Hecho | V4 ya distingue los roles `editor`, `coordinator` y `reviewer` | `src/onboarding-v4/*.js` | - |
| Hecho | De los seis asignadores, cinco ya tienen identidad en V4 (con roles coordinator y editor); Álvaro Becerra no tiene identidad en V4 | identidades V4 en producción (2026-12-03) | - |
| Hecho | Iván Román está en el directorio de Azure pero no tiene identidad en V4; el directorio de V4 solo incluye personas con identidad vinculada | `src/people/v4-directory.js`, identidades V4 en producción | - |
| Supuesto | La sesión del login corporativo es válida para la API de V4 cuando la llama la página del reporte (misma cookie y mismo `/dashboard/auth/login`; Equipo y V4 usan `getSession` de `src/auth.js`) | lectura de código; no se verificó con un request real | La página no podría guardar; habría que servir el reporte desde V4 (Q-04) |
| Supuesto | Las subtareas heredan siempre la persona del área; no hay excepciones por subtarea en esta versión | pedido del PO («solo por área») | Retrabajo si luego se piden excepciones (Q-06) |

## 5. Alcance

**Incluye:**

- API en V4 para tableros de asignación: lectura del tablero (áreas y personas del
  directorio, asignaciones vigentes y último cambio) y acciones para asignar o quitar.
- Manifiesto del tablero SFA (`sfa-rutas-2026`): preguntas y tareas con su área, generado por
  `build.py` e instalado con el despliegue (solo lectura para la API).
- Reporte SFA #bloqueantes: responsable por pregunta, filtro «Responsable» (incluye «Sin
  responsable»).
- Reporte SFA #tareas: tabla «Responsables por área» con una persona por área, que asigna
  automáticamente todas las tareas y subtareas del área; la columna «Persona» del WBS y el
  KPI «Subtareas con persona» se leen del servidor.
- Auditoría de cada cambio (actor, fecha, antes, después).

**No incluye:**

- Pantallas nuevas dentro de V4 (la API queda lista para reutilizarse; su UI es otra historia).
- Asignar una subtarea a una persona distinta de la de su área (no se pidió; Q-06).
- Notificaciones o correos al asignar.
- Horas, validación de subtareas o fechas.
- Cambios en Equipo (crear o renombrar áreas, altas de personas).
- Escribir en Azure DevOps.
- Reescribir el markdown del expediente con las asignaciones (Q-05).

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Asignador (lista nominal del PO, Q-02): Mauricio Solano, Luis Alejandro Herrera, Carolina Franco Espinosa, Estrella Medina Solano, Rogelio Garcia y Álvaro Becerra | Asignar y quitar responsables de preguntas y personas de áreas | Modificar el directorio de Equipo o el manifiesto |
| Usuario con sesión que no está en la lista | Ver asignaciones y filtrar | Asignar (selectores deshabilitados; la API responde 403) |
| Sin sesión | Nada (el reporte ya redirige al login) | Leer o escribir asignaciones (401) |

## 7. Flujos

**Flujo principal:**

1. El usuario abre el reporte; la página pide el tablero `sfa-rutas-2026` a V4.
2. En #tareas, el editor elige una persona para un área (por ejemplo, Backend).
3. La API guarda la asignación con la revisión esperada y devuelve el tablero actualizado.
4. Todas las tareas y subtareas de Backend muestran a esa persona; el KPI se actualiza.
5. En #bloqueantes, Q-05 (Backend) muestra como responsable al líder de Backend asignado en
   el paso 2. Un asignador puede cambiarlo por cualquier persona de Equipo; la lista muestra
   primero a las personas de Backend.
6. Otro usuario abre el reporte y ve las mismas asignaciones.

**Flujos alternos y de error:**

- FA-01: el área no tiene personas en Equipo → el selector dice «Sin personas en esta área
  de Equipo» y ofrece el resto de personas.
- FA-02: otro editor guardó antes → 409 `stale-revision`; la página recarga el tablero y
  avisa «Alguien actualizó las asignaciones; revisa y vuelve a intentar».
- FA-03: V4 no responde o no hay sesión → el reporte se muestra completo, con las
  asignaciones en «No disponible» y los selectores deshabilitados.
- FA-04: una persona sale del área en Equipo → la asignación se conserva y se marca «Fuera
  del área en Equipo».
- FA-05: se quita la persona de un área → todas sus tareas quedan «Sin responsable».

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Solo puede ser responsable una persona con membresía en el directorio de Equipo | pedido del PO (maestros de Equipo) | Un id inexistente se rechaza con 400 |
| BR-02 | Asignar una persona a un área asigna todas las tareas y subtareas (padres y hojas) de esa área en el tablero | pedido del PO | Backend → 27 tareas con la misma persona |
| BR-03 | Cambiar la persona de un área reasigna todas sus tareas; quitarla las deja sin responsable | consecuencia de BR-02 | Cambio de A a B en Android: 37 filas pasan a B |
| BR-04 | Líder de área = persona asignada al área en #tareas. Cada pregunta toma como responsable al líder de su área, salvo que un asignador lo cambie en esa pregunta (cualquier persona de Equipo; la lista muestra primero a las del área). Si cambia el líder, las preguntas sin cambio manual lo siguen y las cambiadas conservan su responsable; «Volver al líder del área» quita el cambio manual | decisión del PO (Q-03) | Q-05 muestra a la líder de Backend; si se cambia a Persona B, queda Persona B aunque cambie la líder |
| BR-05 | Cada área del WBS corresponde a un área de Equipo según el manifiesto: PM → product, IN → devops, DA → data, BE → backend, FE → frontend, AN → mobile, QA → qa, SE → security, UX → nueva área «UX/UI» (Q-01) | directorio en producción + decisión del PO | AN se muestra como «Móvil / Android» |
| BR-06 | Cada cambio guarda actor, fecha, valor anterior y nuevo | gobierno | «Asignó Backend a Persona A; antes: sin responsable» |
| BR-07 | Las acciones llevan revisión esperada; si no coincide, se rechazan con 409 | patrón `mutate` de V4 | Dos editores a la vez: uno gana y el otro recarga |
| BR-08 | Repetir la misma acción con el mismo `clientRequestId` devuelve el mismo resultado sin duplicar auditoría; con otro contenido, 409 `request-conflict` | patrón `mutate` de V4 | Doble clic en «Asignar» |
| BR-09 | La API no escribe en el directorio de Equipo ni en el manifiesto | separación de responsabilidades | — |
| BR-10 | Solo los asignadores de la lista nominal pueden asignar; la lista se guarda como identidades (no nombres) en la configuración del tablero | decisión del PO (Q-02) | Un editor de V4 fuera de la lista recibe 403 |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe propuesto en este documento (estilo blanco MobilityApps del reporte)

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| #tareas · tarjeta «Responsables por área» | No (wireframe abajo) | carga, vacío, error, éxito | Se agrega arriba del mapa de calor |
| #tareas · columna «Persona» del WBS | Si (existe, hoy desde markdown) | éxito, sin responsable | Pasa a leerse del servidor |
| #bloqueantes · campo «Responsable» en cada tarjeta | No (wireframe abajo) | carga, vacío, error, éxito | — |
| #bloqueantes · filtro «Responsable» | No (wireframe abajo) | — | Junto a los filtros actuales |

Wireframe propuesto:

```
#tareas · Responsables por área
┌───────────────────────────────────────────────────────────────────────────┐
│ Área (Fase 6)   Área en Equipo        Persona                 Tareas  Sub │
│ Android         Móvil / Android       [ Persona A        ▾ ]     37    29 │
│ Backend         Backend               [ Sin responsable  ▾ ]     27    21 │
│ UX/UI           (sin área en Equipo)  [ — Q-01 —         ▾ ]      8     6 │
│ …                                                                         │
│ Última modificación: Persona C · 2026-12-03 10:41                         │
└───────────────────────────────────────────────────────────────────────────┘
#bloqueantes · tarjeta
  Q-05 · Integración                          [Bloqueante] [Abierta]
  (Backend)
  ¿Versión de JD Edwards y mecanismo de integración…?
  Responsable interno: [ Persona A · líder del área ▾ ]   (cambiar · volver al líder)
  · último cambio: Persona C, 2026-12-03
Mensajes: «Guardado» (éxito) · «No se pudo guardar: <motivo>» (error) ·
«Asignaciones no disponibles; vuelve a intentar» (sin conexión) ·
«Solo lectura: no estás en la lista de asignadores de este tablero» (sin rol)
```

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| `GET /dashboard/onboarding-v4/api/assignment-boards/{boardId}` | nuevo | Devuelve áreas y personas del directorio (id, nombre, áreas), ítems del manifiesto, asignaciones vigentes, último cambio por ítem y revisión | backend V4 |
| `POST /dashboard/onboarding-v4/api/assignment-boards/{boardId}/actions` | nuevo | `{expectedRevision, clientRequestId, action: 'set-area-owner' \| 'set-item-owner', areaCode \| itemKey, actorId \| null}`; errores `{error:{code,message}}` | backend V4 |
| Directorio de equipo V4 | lectura | Sin cambio | Equipo |
| Manifiesto `sfa-rutas-2026` (preguntas y tareas con área, mapeo de áreas) | nuevo | Generado por `build.py`, instalado en el directorio de datos de V4 con el despliegue | backend V4 / reporte |
| Almacén de asignaciones en el directorio de datos de V4 | nuevo | Archivo por tablero con revisión y auditoría, escritura atómica | backend V4 |
| Reporte SFA (`template.html`) | cambio | Lee y escribe por la API; sin API queda en solo lectura | reporte |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un usuario con sesión, cuando abre #bloqueantes o #tareas, entonces ve las asignaciones guardadas en el servidor, iguales para todos los usuarios | positivo | Aceptado | |
| AC-02 | Propuesto IA | Dado un editor, cuando asigna responsable a una pregunta, entonces se guarda y otro usuario lo ve al recargar | positivo | Aceptado | |
| AC-03 | Propuesto IA | Dado un área con líder asignado, cuando se ve una pregunta de esa área sin cambio manual, entonces su responsable es el líder (marcado «líder del área»); un asignador puede cambiarlo por cualquier persona de Equipo, con las del área primero, y volver al líder | positivo | Aceptado | |
| AC-04 | Propuesto IA | Dado #bloqueantes, cuando filtra por responsable (incluido «Sin responsable»), entonces solo ve esas preguntas, combinable con los filtros actuales | positivo | Aceptado | |
| AC-05 | Propuesto IA | Dado un editor en #tareas, cuando asigna una persona a un área, entonces todas las tareas y subtareas de esa área muestran a esa persona y el KPI «Subtareas con persona» se actualiza | positivo | Aceptado | |
| AC-06 | Propuesto IA | Dado un área con persona, cuando el editor la cambia o la quita, entonces todas sus tareas pasan a la nueva persona o a «Sin responsable» | positivo | Aceptado | |
| AC-07 | Propuesto IA | Dado un usuario con sesión que no está en la lista de asignadores, cuando abre el reporte, entonces ve las asignaciones con selectores deshabilitados, y la API responde 403 `forbidden` si intenta guardar | negativo | Aceptado | |
| AC-08 | Propuesto IA | Dado que no hay sesión o V4 no responde, cuando se carga el reporte, entonces el resto del reporte funciona y las asignaciones muestran «No disponible» (la API responde 401 sin sesión) | negativo | Aceptado | |
| AC-09 | Propuesto IA | Dado un `actorId` que no está en el directorio, cuando se intenta asignar, entonces la API responde 400 `person-not-in-directory` y no cambia nada | negativo | Aceptado | |
| AC-10 | Propuesto IA | Dado que otro editor guardó antes, cuando se envía una revisión desactualizada, entonces la API responde 409 `stale-revision` y la página recarga y avisa | borde | Aceptado | |
| AC-11 | Propuesto IA | Dado un `clientRequestId` repetido con el mismo contenido, cuando se reenvía, entonces devuelve el mismo resultado sin duplicar auditoría; con otro contenido responde 409 `request-conflict` | borde | Aceptado | |
| AC-12 | Propuesto IA | Dado cualquier cambio, cuando se guarda, entonces la auditoría registra actor, fecha, valor anterior y nuevo, y la interfaz muestra el último cambio por ítem | positivo | Aceptado | |
| AC-13 | Propuesto IA | Dado un ítem o área que no está en el manifiesto del tablero, cuando se intenta asignar, entonces la API responde 400 `item-not-in-board` | negativo | Aceptado | |
| AC-14 | Propuesto IA | Dado una persona que salió del área en Equipo, cuando se ve el tablero, entonces la asignación se conserva y se marca «Fuera del área en Equipo» | borde | Aceptado | |
| AC-15 | Propuesto IA | Dado cualquier acción de asignación, cuando se ejecuta, entonces el directorio de Equipo y el manifiesto no cambian | regresion | Aceptado | |
| AC-16 | Propuesto IA | Dado una pregunta con responsable cambiado a mano, cuando cambia el líder de su área, entonces esa pregunta conserva su responsable y las preguntas sin cambio pasan al nuevo líder | borde | Aceptado | |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-02 | positivo | Tablero sin asignaciones; editor E1 y lector L1 con sesión | 1. E1 asigna Persona A a Q-05. 2. L1 lee el tablero | L1 ve Q-05 → Persona A | DS-01, DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-02 | AC-03 | positivo | Backend con líder Persona A | 1. Ver Q-05. 2. Abrir el selector. 3. Elegir Persona D. 4. «Volver al líder del área» | Q-05 → Persona A (líder); lista con Persona A y B primero, luego el resto; Persona D; de nuevo Persona A | DS-01, DS-02 | integration + e2e | Propuesto IA | Aceptado |
| ESC-03 | AC-04 | positivo | Q-05 con Persona A, Q-01 sin responsable | 1. Filtrar «Persona A». 2. Filtrar «Sin responsable» | Solo Q-05; luego solo Q-01 | DS-02 | e2e | Propuesto IA | Aceptado |
| ESC-04 | AC-05 | positivo | Área BE sin persona | 1. E1 asigna Persona A a BE | Las 5 tareas BE del manifiesto muestran Persona A; KPI 5/7 | DS-01, DS-02 | integration + e2e | Propuesto IA | Aceptado |
| ESC-05 | AC-06 | positivo | BE con Persona A | 1. Cambiar a Persona B. 2. Quitar | Todas a Persona B; luego todas «Sin responsable» | DS-02 | integration | Propuesto IA | Aceptado |
| ESC-06 | AC-07 | negativo | L1 con sesión, fuera de la lista de asignadores | 1. L1 abre #tareas. 2. L1 envía POST | Selectores deshabilitados; 403 `forbidden` | DS-03 | integration + e2e | Propuesto IA | Aceptado |
| ESC-07 | AC-08 | negativo | Sin sesión / V4 caído | 1. GET sin cookie. 2. Abrir reporte con API caída | 401; reporte completo con «No disponible» | DS-03 | integration + e2e | Propuesto IA | Aceptado |
| ESC-08 | AC-09, AC-13 | negativo | Tablero DS-02 | 1. Asignar `actorId` inexistente. 2. Asignar `itemKey` Q-99 | 400 `person-not-in-directory`; 400 `item-not-in-board`; sin cambios | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-09 | AC-10 | borde | E1 y E2 con la revisión 3 | 1. E1 guarda. 2. E2 guarda con revisión 3 | E1 OK (revisión 4); E2 409 `stale-revision` | DS-04 | integration | Propuesto IA | Aceptado |
| ESC-10 | AC-11 | borde | — | 1. Enviar dos veces la misma acción. 2. Reusar el id con otro contenido | Mismo resultado y una entrada de auditoría; luego 409 `request-conflict` | DS-04 | integration | Propuesto IA | Aceptado |
| ESC-11 | AC-12 | positivo | — | 1. Asignar y luego cambiar Q-05 | Auditoría con 2 entradas (antes/después); la tarjeta muestra el último cambio | DS-02 | integration + e2e | Propuesto IA | Aceptado |
| ESC-12 | AC-14 | borde | Persona A asignada a BE; el directorio la mueve a QA | 1. Leer el tablero | Persona A se conserva con la marca «Fuera del área en Equipo» | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-13 | AC-15 | regresion | Hash del directorio y del manifiesto | 1. Ejecutar ESC-01..ESC-05 | Hashes idénticos al inicio y al final | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-15 | AC-16 | borde | Backend con líder Persona A; Q-05 cambiada a Persona D; Q-12 sin cambio | 1. Cambiar líder de Backend a Persona B | Q-12 → Persona B; Q-05 sigue en Persona D | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-14 | AC-01..AC-06 | positivo | Tablero SFA real publicado | 1. El PO asigna personas a las 9 áreas y responsables a las 6 bloqueantes. 2. Otra persona lo revisa | Se ve igual en dos navegadores; gate de personas por área de la Fase 6 cubierto | DS-05 | UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Directorio simulado con 3 áreas y 4 personas | Simulado IA | 7 | BR-01, BR-04, AC-03, AC-09, AC-14 | Si | |
| DS-02 | Manifiesto reducido: 3 preguntas y 7 tareas en 2 áreas | Simulado IA | 10 | BR-02, BR-03, AC-05, AC-13 | Si | |
| DS-03 | Usuarios y roles: editor, lector y sin sesión | Simulado IA | 3 | AC-07, AC-08 | Si | |
| DS-04 | Dos editores concurrentes y un `clientRequestId` repetido | Simulado IA | 3 | BR-07, BR-08, AC-10, AC-11 | Si | |
| DS-05 | Tablero SFA real para la UAT: manifiesto generado por `build.py` (16 preguntas, 140 tareas, 9 áreas) y personas reales de Equipo; sin datos de cliente adicionales (el cliente sigue anonimizado) | Proporcionado PO | 156 ítems | ESC-14 (UAT) | Si | PO, 2026-12-03: «valido DS-05» |

### DS-01 - Directorio simulado

| actorId | Nombre | Áreas | Nota |
|---|---|---|---|
| actor-a | Persona A | backend | Responsable natural de Backend |
| actor-b | Persona B | backend, data | Dos áreas |
| actor-c | Persona C | product | Editor que asigna |
| actor-d | Persona D | qa | Área sin tareas BE |

### DS-02 - Manifiesto reducido

| itemKey | Tipo | Área WBS | Nota |
|---|---|---|---|
| question:Q-01 | pregunta | PM | Bloqueante |
| question:Q-05 | pregunta | BE | Bloqueante |
| question:Q-12 | pregunta | BE | No bloqueante |
| task:F0.BE-01, F0.BE-01.1, F0.BE-01.2, F1.BE-02, F1.BE-02.1 | tarea | BE | 5 filas (2 padres, 3 hojas) |
| task:F0.QA-01, F0.QA-01.1 | tarea | QA | 2 filas |

### DS-03 - Usuarios y roles

| Usuario | Roles V4 | Sesión | Nota |
|---|---|---|---|
| E1 | (en la lista de asignadores) | Si | Puede asignar |
| L1 | editor (fuera de la lista) | Si | Solo lectura: la lista manda, no el rol |
| — | — | No | 401 |

### DS-04 - Concurrencia

| Actor | Revisión enviada | clientRequestId | Nota |
|---|---|---|---|
| E1 | 3 | req-1 | Gana |
| E2 | 3 | req-2 | 409 `stale-revision` |
| E1 | 4 | req-1 (repetido) | Mismo resultado sin duplicar |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01, ESC-14 | DS-01, DS-02, DS-03, DS-05 | cubierto |
| AC-02 | ESC-01, ESC-14 | DS-01, DS-02, DS-03 | cubierto |
| AC-03 | ESC-02 | DS-01, DS-02 | cubierto |
| AC-04 | ESC-03 | DS-02 | cubierto |
| AC-05 | ESC-04, ESC-14 | DS-01, DS-02 | cubierto |
| AC-06 | ESC-05 | DS-02 | cubierto |
| AC-07 | ESC-06 | DS-03 | cubierto |
| AC-08 | ESC-07 | DS-03 | cubierto |
| AC-09 | ESC-08 | DS-01, DS-02 | cubierto |
| AC-10 | ESC-09 | DS-04 | cubierto |
| AC-11 | ESC-10 | DS-04 | cubierto |
| AC-12 | ESC-11 | DS-02 | cubierto |
| AC-13 | ESC-08 | DS-02 | cubierto |
| AC-14 | ESC-12 | DS-01 | cubierto |
| AC-15 | ESC-13 | DS-01, DS-02 | cubierto |
| AC-16 | ESC-15 | DS-01, DS-02 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | rendimiento | GET del tablero SFA (16 preguntas, 140 tareas, 11 personas) en menos de 300 ms en el servidor |
| NFR-02 | auditoria | 100 % de las acciones con actor, fecha, antes y después |
| NFR-03 | seguridad | Respuestas `Cache-Control: no-store`; verificación de Origin en POST; roles validados en el servidor |
| NFR-04 | accesibilidad | Selectores operables con teclado y con etiqueta; mensajes de estado anunciados (`aria-live`) |
| NFR-05 | consistencia | Escritura atómica del almacén y serializada por tablero; dos acciones concurrentes nunca pierden una |
| NFR-06 | privacidad | La API devuelve solo id, nombre y áreas de cada persona (sin correo) |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** nombres de colaboradores y su área (datos personales internos). No se exponen correos; todo detrás del SSO.
- **Permisos y abuso:** sin sesión 401; sin rol de edición 403; Origin distinto 403; un `actorId` o `itemKey` fuera del directorio o del manifiesto 400.
- **Casos borde:** área sin personas; persona en varias áreas; persona que sale del área; tablero sin asignaciones; dos editores a la vez; doble clic; V4 caído; manifiesto actualizado con tareas nuevas (heredan la persona del área) o retiradas (sus asignaciones se ignoran en la vista y se conservan en auditoría).
- **Mensajes de error al usuario:** «Solo lectura: no estás en la lista de asignadores de este tablero»; «Alguien actualizó las asignaciones; revisa y vuelve a intentar»; «Asignaciones no disponibles; vuelve a intentar»; «La persona no está en Equipo».

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Datos maestros | Equipo no tiene área UX y el WBS tiene 8 tareas UX/UI. ¿Se crea el área «UX/UI» en Equipo o se mapea UX a otra área? | Crear «UX/UI» en Equipo (lo hace un coordinador; no requiere código) y mapear UX → esa área. Mientras no exista, UX se muestra como «Sin área en Equipo» y se puede asignar a cualquier persona | Tareas de diseño sin dueño o asignadas a un área equivocada | Si | PO | PO, 2026-12-03: «Sí crea el área de UX y asigna a Iván Román [correo omitido]». Se crea en Equipo con Iván Román como miembro; para que aparezca en V4 necesita identidad (Q-08) | Respondida |
| Q-02 | Pregunta | Permisos | ¿Quién puede asignar? | Usuarios de V4 con rol `editor` (el mismo permiso que edita expedientes); el resto, solo lectura | Asignaciones hechas por cualquiera o bloqueo de quien coordina | Si | PO | PO, 2026-12-03: «Quién puede asignar: mauricio, ale herrera, carolina, estrella, roger y alvaro». Lista nominal (BR-10); identidades a confirmar en Q-09 | Respondida |
| Q-03 | Pregunta | Reglas | Responsable de una pregunta: ¿solo personas del área de la pregunta o cualquiera de Equipo? | Cualquiera de Equipo, con las del área primero (una pregunta de alcance puede seguirla alguien de PM aunque toque Backend) | Selector demasiado restrictivo o asignaciones fuera de lugar | Si | PO | PO, 2026-12-03: «Asigna al líder del área pero igual que se pueda editar la asignación por los usuarios». Líder = persona del área en #tareas; editable por los asignadores (BR-04, AC-03, AC-16) | Respondida |
| Q-04 | Supuesto | Técnica | La sesión del login sirve para la API de V4 llamada desde `/dashboard/enrich/sfa/` | Verificarlo en CP1 con un request real; si no sirve, servir el reporte desde V4 (`/dashboard/onboarding-v4/reports/sfa/`) | El reporte no podría guardar | No | Agente (CP1) | | Abierta |
| Q-05 | Pregunta | Fuente de verdad | ¿El markdown de la Fase 6 (`Persona (manual)`) se sigue llenando a mano? | No: el servidor pasa a ser la fuente de personas; la columna del markdown se marca «ver tablero» | Dos fuentes que se contradicen | No | PO | | Abierta |
| Q-06 | Diferida | Alcance | Excepciones: asignar una subtarea a alguien distinto de su área | Fuera de esta versión (no se pidió); evaluar tras el piloto | Retrabajo si se necesitan pronto | No | PO | | Diferida |
| Q-07 | Diferida | Alcance | Usar los tableros dentro de la UI de V4 (casos y preguntas) | Historia aparte; la API queda genérica por `boardId` | — | No | PO | | Diferida |
| Q-08 | Pregunta | Permisos | Álvaro Becerra (asignador) e Iván Román (responsable de UX) no tienen identidad en V4. ¿Se les da de alta? | Sí, con identidad V4 **sin** roles de edición: Álvaro solo podrá asignar en tableros (por estar en la lista) e Iván podrá ser asignado y ver el reporte. No se les da permiso para editar expedientes de V4 | Álvaro no podría asignar e Iván no aparecería en el selector de UX | Si | PO | PO, 2026-12-03: «asígnalos, Álvaro es el CEO e Iván es el de UX y diseño». Alta de identidad V4 sin roles de edición (recomendación), como paso del despliegue; Iván en el área UX/UI de Equipo. Identificadores de Entra ID obtenidos el 2026-12-03 con la CLI de Azure del PO (mismo tenant de V4); se aplican solo en la configuración privada del servidor, no en Git | Respondida |
| Q-09 | Pregunta | Datos maestros | Confirmar identidades: «ale herrera» = Luis Alejandro Herrera (laherrera@…com.mx), no Erick Herrera; «roger» = Rogelio Garcia (rgarcia@…com.mx); «alvaro» = Álvaro Becerra (abecerra@…) | Confirmar tal cual (Luis Alejandro y Rogelio ya son coordinadores en V4) | Dar permiso a la persona equivocada | Si | PO | PO, 2026-12-03: «si» | Respondida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| dependencia | Directorio de equipo publicado por Equipo y legible por V4 | Ya existe en producción (revisión 2) | Equipo |
| dependencia | Alta de identidad V4 de Álvaro Becerra e Iván Román (configuración privada; V4 la carga al arrancar) y área UX/UI en Equipo con Iván | Paso del despliegue con respaldo; el área la crea un coordinador en `/dashboard/equipo` | Operación / PO |
| dependencia | Receta de despliegue web de V4 (`deploy/web-deploy.py` de la feature de Descubrimiento) | Reutilizarla: compuerta, respaldo y smoke | Operación |
| riesgo | Sesión no compartida entre el reporte y V4 (Q-04) | Prueba técnica al inicio de CP1; plan B servir el reporte desde V4 | Agente |
| riesgo | El manifiesto se desincroniza del reporte al cambiar el WBS | `build.py` genera ambos a la vez y el despliegue instala los dos | Agente |
| riesgo | Rollback de V4 a una versión sin la API | El almacén es un archivo aparte; una versión anterior lo ignora sin perderlo | Operación |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `board_assignment_is_shared_across_users` | integration | DS-01, DS-02, DS-03 |
| ESC-02 | `question_owner_defaults_to_area_leader_and_is_editable` | integration + e2e | DS-01, DS-02 |
| ESC-03 | `blockers_filter_by_owner_including_unassigned` | e2e | DS-02 |
| ESC-04 | `area_owner_assigns_every_task_of_the_area` | integration + e2e | DS-01, DS-02 |
| ESC-05 | `changing_or_clearing_area_owner_reassigns_all_tasks` | integration | DS-02 |
| ESC-06 | `assignment_requires_editor_role` | integration + e2e | DS-03 |
| ESC-07 | `assignments_require_session_and_degrade_gracefully` | integration + e2e | DS-03 |
| ESC-08 | `assignment_rejects_unknown_person_or_item` | integration | DS-01, DS-02 |
| ESC-09 | `assignment_rejects_stale_revision` | integration | DS-04 |
| ESC-10 | `assignment_is_idempotent_per_request` | integration | DS-04 |
| ESC-11 | `assignment_changes_are_audited` | integration | DS-02 |
| ESC-12 | `assignment_survives_directory_change_and_is_flagged` | integration | DS-01 |
| ESC-13 | `assignment_never_writes_directory_or_manifest` | integration | DS-01, DS-02 |
| ESC-15 | `manual_question_owner_survives_area_leader_change` | integration | DS-01, DS-02 |

## 20. Documentacion A Producir

- [ ] Guía de usuario V4: sección «Responsables por área en reportes de descubrimiento».
- [ ] Contrato de la API en CP2 (rutas, errores, permisos).
- [ ] `publication.md` del reporte SFA con la nueva dependencia de V4.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** crea un contrato nuevo (API de V4), agrega persistencia, toca autorización y
  abarca dos capas (backend V4 y reporte). Aplican varios criterios de escalamiento.
- **Estimacion gruesa:** M (3 a 4 días con IA y harness)
- **Siguiente paso:** aprobación del PO de esta historia; luego `/intake` (CP0) y CP1/CP2 con la prueba técnica de Q-04.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Responsable del producto (PO del dashboard)
**Fecha de aprobacion:** 2026-12-03
**Evidencia de aprobacion (cita y canal):** "apruebo que sigue ? que necesitas de mi" - sesión de Claude Code, 2026-12-03, en respuesta a «Lo que sigue es tu aprobación… apruebo asignación compartida v3 con criterios, escenarios, datos y diseño propuestos»
**Version aprobada:** v3 + DS-05 de v4 validado por el PO («valido DS-05», 2026-12-03)

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-03 | Creacion | Pedido del PO al revisar el reporte SFA (asignación compartida en servidor) |
| v2 | 2026-12-03 | Q-01 y Q-02 respondidas; lista nominal de asignadores (BR-10), área UX/UI (BR-05); nuevas Q-08 y Q-09 | Respuestas del PO |
| v3 | 2026-12-03 | Q-03, Q-08 y Q-09 respondidas; líder de área por defecto y editable (BR-04, AC-03, AC-16, ESC-15) | Respuestas del PO |
| v4 | 2026-12-03 | Corrección estructural tras la aprobación de v3: ESC-14 (UAT) no tenía set de datos; se agrega DS-05 (tablero SFA real). Requiere que el PO valide DS-05 | Hallazgo de `verify-story` |

## 24. Estimacion Para Cotizacion

No aplica: es una mejora interna del dashboard en carril Contrato, sin cotización a cliente.
La estimación gruesa está en la sección 21.
