# Historia enriquecida: V4 orientada al trabajo del equipo

**Readiness:** LISTA
**ID:** onboarding-v4-team
**Solicitante:** responsable del producto solicitante
**Product Owner (aprueba):** responsable del producto solicitante
**Enriquecido por:** Codex
**Fecha:** 2026-11-26
**Version:** v1

Solicitud textual: «haz una version 4 enfocada a el equipo», recibida en esta conversación. La iniciativa y el paquete v1 fueron aprobados en intercambios separados; la evidencia citable se registra en la sección 22.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** aplicación V4 interna con bandeja del equipo, varios expedientes persistentes, ficha funcional, preguntas, comentarios, revisión y aceptación previa a la entrega para análisis técnico.
- **Por que ahora:** la reunión identifica retrabajo al ordenar salidas de IA y falta de un acuerdo funcional anterior al trabajo técnico.
- **Costo de no hacerlo:** seguir reconstruyendo documentos y decisiones manualmente; no existe cuantificación económica disponible.
- **Alternativa mas barata considerada:** cambiar etiquetas en V3. No resuelve el expediente único ni una aceptación funcional independiente.

## 2. Historia

Como integrante del equipo interno, quiero encontrar mis pendientes y revisar cada funcionalidad en un expediente compartido, para coordinar el trabajo sobre un alcance funcional aceptado.

- **Problema actual:** mezcla de audiencias, fuentes, preguntas y tareas; falta una señal común de la siguiente acción y la versión aceptada.
- **Metrica de exito:** completar el recorrido de UAT desde creación hasta entrega funcional aceptada, con varios expedientes persistentes e independientes. Meta propuesta, sin afirmar ahorro medido.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Solicitud en conversación y meet/meet1PM.md | Usar |
| Diseno | Parcial | Wireframe de sección 9 | Proponer y revisar |
| Criterios de aceptacion | Parcial | Necesidades en reunión; CP2 propuesto | Concretar como Propuesto IA |
| Escenarios de prueba | No | Sección 12 | Propuesto IA |
| Datos de prueba | No | Sección 13 | Simulado IA |
| Reglas de negocio | Parcial | Reunión, 52:34–58:44 y cierre | Completar como propuesta |
| Contratos o integraciones | Parcial | Código V3 y CP2 | Reutilizar interfaces disponibles según contrato |
| Plantilla consolidada de PM/BA | No | Anunciada en reunión 1:02:07 | Proponer formato provisional explícito |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Reunión | documento | Si | meet/meet1PM.md; 4:49–11:25, 41:02–42:23, 52:34–58:44, 1:01:28–1:02:53 | Necesidades y orden funcional/técnica |
| Código local | repo workspace | Si | Rama feature/onboarding-v3-hermes-agent-bridge, commit 1480139040d42a939149abb60ba0c4e5f0c7e0c5; src/onboarding-v2/model.js, src/onboarding-v3/server.js y continuity.js | Base y límites reales |
| Stream en Chrome | documento | Parcial | Contraste del análisis previo | Solo transcripción disponible; pantallas no verificadas |
| Gobierno | repo workspace | Si | AGENTS.md, plantillas y core del marco del workspace | CP0–CP5, historia y evidencia |
| Hermes | Hermes | No | No consultado | No se atribuye consulta externa |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | Se pidió crear V4 enfocada al equipo | Solicitud textual | - |
| Hecho | La reunión prioriza funcional, luego técnica y tiempos | Cierre 1:01:28–1:02:53 | - |
| Hecho | No se recibió la plantilla consolidada en los insumos revisados | Inventario de fuentes | - |
| Supuesto | El primer incremento será interno y compartido entre identidades autorizadas | Propuesto IA; Q-01 | El acceso externo requeriría otro contrato |
| Supuesto | El formato provisional descrito puede servir al piloto | Propuesto IA; Q-01 | Ajustes futuros al llegar la plantilla |
| Supuesto | Revisor funcional independiente y revisión favorable por criterio son el gate adecuado | Propuesto IA; Q-01 | Cambia el circuito humano si se decide diferente |
| Supuesto | JSON con un único proceso escritor basta para el piloto | ADR propuesto; Q-01 | Multiproceso requeriría otra persistencia |

## 5. Alcance

**Incluye:** V4 funcional con almacenamiento propio, creación manual/importación Azure explícita, bandeja Mi trabajo/Equipo, ficha provisional, fuentes, preguntas, comentarios, revisión por criterio, aceptación funcional, versiones y paquete inmutable para análisis técnico. Asistencia IA solo mediante adaptadores existentes/configurados, con incorporación humana explícita.

**No incluye:** acceso externo, aislamiento multicliente, editor técnico completo, tareas automáticas, calculadoras de estimación, cronograma, escritura Azure, migración V3, ejecución de código por agentes ni despliegue. El resultado termina en el paquete funcional listo para análisis técnico.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Identidad V4 autorizada | Consultar el espacio interno compartido; comentar; responder su pregunta asignada | Obtener permisos por seleccionar una vista |
| editor | Crear y editar ficha; pedir IA; preparar entrega aceptada | Aceptar su propia versión ni asignarse roles |
| coordinator | Asignar responsables/revisores autorizados; preparar entrega aceptada | Conceder roles corporativos desde formularios |
| reviewer asignado | Revisar criterio y aceptar funcional según asignación | Aceptar si es owner/autor o la versión no es vigente |
| qa asignado | Revisar criterios y escenarios, responder preguntas propias | Aceptar funcional sin rol reviewer y asignación específica |

Mi trabajo es un filtro por identidad; todos los integrantes autorizados ven Equipo. No se propone una frontera de autorización por expediente o proyecto. La política exacta y sus comprobaciones están en CP2.

## 7. Flujos

1. Ingresar con identidad autorizada; abrir Equipo o Mi trabajo.
2. Crear/importar una funcionalidad y asignar responsables mediante coordinación.
3. Editar ficha, fuentes y criterios; resolver preguntas asignadas; registrar escenarios planificados.
4. Solicitar revisión con completitud y preguntas bloqueantes resueltas.
5. Revisores asignados revisan criterios; aprobador funcional acepta o devuelve la versión exacta.
6. Preparar/exportar el paquete de una aceptación vigente para análisis técnico.

Alternos: ficha incompleta señala faltantes; actor no autorizado recibe rechazo; guardado obsoleto conserva borrador y pide comparar; cambio funcional exige nueva aceptación; integración ausente informa sin simular resultados; resultado IA tardío queda obsoleto sin sobrescribir.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Cada funcionalidad tiene expediente independiente | Propuesto IA | Editar 104 no modifica 105 |
| BR-02 | Vista no concede permisos | Propuesto IA | Elegir Negocio no habilita aceptación |
| BR-03 | Ficha funcional separada de preparación técnica | Reunión | Criterios completos para negocio |
| BR-04 | Preguntas marcadas bloqueantes sin respuesta/fundamento impiden revisar/aceptar | Propuesto IA | Q-01 bloquea; Q-02 informativa sigue visible |
| BR-05 | Comentar y responder no equivalen a aceptar | Propuesto IA | Respuesta propia no aprueba funcional |
| BR-06 | Revisiones favorables de criterios y aprobador exacto independiente preceden aceptación | Propuesto IA | Otro reviewer no sustituye al asignado |
| BR-07 | Vigencia usa versión monotónica de sujeto y hash; A→B→A no reactiva decisiones | Propuesto IA | Revertir texto requiere nueva aceptación |
| BR-08 | Comentarios, propuestas no incorporadas y handoff no invalidan aceptación por sí mismos | Propuesto IA | Preparar paquete mantiene funcional aceptado |
| BR-09 | Registrar URL/adjunto no demuestra extracción | Reunión y adaptadores | PDF metadata-only se muestra pendiente |
| BR-10 | IA propone; incorporación humana explícita crea nueva versión | Propuesto IA | Generar no modifica ficha |
| BR-11 | Guardado usa revisión esperada y persistencia atómica | Propuesto IA | Segundo editor recibe conflicto |
| BR-12 | V4 opera en almacenamiento propio sin migración silenciosa | ADR propuesto | Archivo V3 centinela permanece igual |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframes textuales propuestos en este documento.

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Bandeja | Si | Carga, vacía, filtros sin coincidencias, lista y error | Contadores reales del conjunto visible |
| Ficha y preguntas | Si | Borrador, guardando, guardado, conflicto y error | Preservar edición |
| Revisión | Si | Pendiente, devuelta, aceptada, obsoleta y sin permiso | Explicar bloqueo |
| Fuentes y entrega | Si | No extraído, extraído, fallo, paquete bloqueado/disponible | Procedencia y versión |

```text
V4 · Equipo                                Identidad interna
Mi trabajo | Equipo                        Nuevo requerimiento
Buscar funcionalidad / ID / responsable     Estado ▾ Responsable ▾
Pendientes: n   En revisión: n   Bloqueadas: n

Funcionalidad         Estado          Responsable    Siguiente acción
Buscar productos      Refinamiento    ba.demo        Responder Q-01
Ver disponibilidad    Revisión        ba.demo        Revisar C-02
Exportar listado      Aceptada        ba.demo        Preparar entrega
```

```text
← Equipo    Buscar productos · Funcional v2
Funcional | Preguntas | Revisión | Entrega técnica | Historial

Necesidad / Alcance y exclusiones / Actores
Proceso / Reglas / Precondiciones y dependencias / Maqueta
Criterios completos [Comentar] / Escenarios planificados
Fuentes y estado de extracción

Guardar borrador | Solicitar revisión
Lateral: responsable, aprobador, bloqueos y próxima acción
```

```text
Q-01 · ¿Se admite coincidencia parcial? · Para: qa.demo · Bloqueante
Respuesta y fundamento [Guardar mi respuesta]
C-02 · Revisión asignada a qa.demo [Aceptar criterio] [Devolver]
Comentario: autor, fecha, versión y elemento [Responder] [Resolver hilo]
Funcional v2 · Aprobador review.demo [Aceptar versión] [Devolver]
```

```text
Entrega técnica · referencia funcional v3 aceptada
Preparar paquete | Descargar documento | Consultar evidencia
Estado: vigente / requiere nueva aceptación
Este incremento entrega el funcional para análisis técnico.
```

En móvil los paneles pasan a una columna. Selección de vista no cambia roles. Controles tienen labels, foco visible y mensajes de error anunciados.

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Expediente, fuentes y ficha | nuevo | JSON propio por expediente; versiones y vínculos | Backend |
| Preguntas, comentarios y revisiones | nuevo | Operaciones asignadas, actor servidor y versiones de sujeto | Backend |
| Aceptación y entrega | nuevo | Decisión exacta y paquete inmutable | Backend |
| UI | nuevo | Bandeja y vistas compartidas | Frontend |
| Azure e IA | reutilización | Adaptadores existentes, origen y límites explícitos | Backend |

Contrato detallado: [CP2](../features/2026-11-26-onboarding-v4-team/cp2-spec.md). Incluye DTOs, rutas, errores, límites, autenticación y semántica de versiones. La preparación técnica no introduce un editor de arquitectura ni contratos nuevos del producto cliente.

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado V4 con configuración propia, cuando arranca y opera, entonces sirve solo su ruta/datos; cookies V3 no son sesiones locales V4; SSO sin secreto no arranca y no hay escritura en V1/V2/V3. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-02 | Propuesto IA | Dados dos expedientes con distintos responsables, cuando dos actores consultan Mi trabajo/Equipo y recargan, entonces ven sus pendientes correctos y se conservan ambos sin reemplazo ni contaminación. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-03 | Propuesto IA | Dado ticket sintético o creación manual, cuando se crea/importa y edita la ficha, entonces original y propuesta/ficha quedan separados; un reintento de importación reutiliza el vínculo y formatos no extraídos se etiquetan correctamente. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-04 | Propuesto IA | Dadas asignaciones inválidas o preguntas bloqueantes sin respuesta/fundamento, cuando se solicita revisión, entonces el servidor rechaza y señala pendientes; el owner exacto puede responder su pregunta aunque no sea editor, sin modificar el resto de la ficha, y completar permite avanzar. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-05 | Propuesto IA | Dado criterio con revisión favorable, escenario planificado e hilo de comentarios, cuando cambia su texto/fuente/revisor, entonces esa revisión deja de ser vigente; criterios no afectados conservan la suya, el hilo permanece anclado y nunca se acepta automáticamente el funcional ni se declara QA ejecutado. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-06 | Propuesto IA | Dada ficha completa y criterios revisados, cuando el aprobador asignado acepta el hash vigente, entonces queda aceptación funcional sin requerir repositorios, tecnologías ni QA ejecutado; otro actor o hash obsoleto es rechazado. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-07 | Propuesto IA | Dadas dos ediciones sobre una revisión, cuando se guardan concurrentemente, entonces solo una aplica y la otra devuelve conflicto sin perder su borrador; reinicio conserva historia/decisiones; el ciclo A→B→A nunca reactiva revisiones/aceptaciones antiguas y comentar o preparar handoff no invalida el sujeto funcional. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-08 | Propuesto IA | Dado adaptador IA/Azure no configurado, fixture válido, fallo o respuesta tardía, cuando el usuario actúa, entonces se muestra el estado real; GET no invoca proveedor; salida es propuesta ligada a un expediente y solo selección humana cambia ficha. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-09 | Propuesto IA | Dado borrador o funcional aceptado, cuando se exporta/prepara handoff, entonces el documento conserva estado/versión; handoff se bloquea sin aceptación y un paquete histórico no cambia tras futuras ediciones. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |
| AC-10 | Propuesto IA | Dado navegador real de escritorio/móvil, cuando se recorre bandeja→edición→revisión→aceptación→entrega con teclado, entonces acciones/bloqueos son legibles, no hay desborde y una salida o conflicto preserva/advierte edición pendiente. | positivo/negativo/regresion | Aceptado | Aprobación integral Q-01 |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | positivo/negativo/regresion | V4 con fixtures y archivo V3 centinela | Iniciar V4 sin secreto SSO; comprobar rechazo. Iniciar revisión local explícita. Solicitar datos sin sesión y con cookie local V3. Crear y editar con sesión V4. | No fallback SSO; solicitudes indebidas rechazadas; archivos V3 intactos. | DS-01, DS-06 | integration | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | positivo/negativo/regresion | Tres expedientes persistidos | Entrar como qa.demo; alternar Mi trabajo/Equipo; buscar 104; filtrar sin coincidencias; editar solo 104; reiniciar. | Filtros y contadores correctos; vacío explícito; los tres expedientes sobreviven y no se mezclan. | DS-01, DS-02 | integration/e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-03 | AC-03 | positivo/negativo/regresion | Conector Azure fixture o creación manual | Importar dos veces el mismo ticket; editar ficha; volver a leer origen; consultar adjunto PDF y URL sin extracción. | Un solo vínculo por ticket; fuente original preservada; ficha humana separada; no se afirma lectura del PDF/URL. | DS-01, DS-03, DS-05 | integration/e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | positivo/negativo/regresion | Ficha incompleta con pregunta bloqueante | Solicitar revisión; responder Q-01 como persona asignada; intentar editar alcance con esa identidad sin editor; completar campos mediante editor y solicitar revisión. | Se explican bloqueos; responder pregunta propia es posible sin editar ficha global; revisión solo avanza al cumplir completitud. | DS-01, DS-03, DS-04 | unit/integration/UAT manual | Propuesto IA | Aceptado |
| ESC-05 | AC-05 | positivo/negativo/regresion | Criterios revisados e hilo sobre C-02 | Comentar C-02; modificarlo; revertir texto; inspeccionar decisiones e hilo; intentar aceptar criterio como autor o no asignado. | Versión del criterio crece; revisión antigua no revive; hilo conserva versión; decisiones indebidas rechazadas; criterios sin cambios conservan su revisión. | DS-01, DS-03, DS-06 | unit/integration/UAT manual | Propuesto IA | Aceptado |
| ESC-06 | AC-06 | positivo/negativo/regresion | Ficha completa y revisiones favorables | Intentar aceptar con Q-01 bloqueante abierta, como autor y como peer.demo no asignado; completar Q-01 y revisar criterio; aceptar como review.demo dejando Q-02 no bloqueante abierta. | Solo aceptación asignada sobre versión/hash vigentes; cero requisitos de staffing técnico o QA ejecutado; Q-02 sigue visible. | DS-01, DS-03, DS-04 | unit/integration/UAT manual | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | positivo/negativo/regresion | Dos editores sobre la misma revisión | Guardar en ambas sesiones; inyectar fallo de escritura; reiniciar; cambiar alcance A a B y volver a A; comentar sin editar alcance. | Segundo guardado en conflicto, editor preservado; estado durable válido; aprobación no revive al revertir; comentar no invalida alcance. | DS-01, DS-03, DS-06 | integration/e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-08 | AC-08 | positivo/negativo/regresion | Adaptadores fixture configurables | Abrir expediente sin IA; solicitar IA explícitamente con fixture; observar propuesta sin adoptar; editar durante inferencia; entregar resultado tardío; simular fallo. | GET no genera; indisponibilidad visible; propuesta separada y ligada al expediente; resultado obsoleto/fallido no sustituye texto humano. | DS-01, DS-05, DS-07 | integration/e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-09 | AC-09 | positivo/negativo/regresion | Borrador y funcional aceptado | Exportar borrador; intentar handoff; aceptar versión completa; crear y descargar paquete; cambiar alcance; volver a consultar paquete. | Borrador rotulado; handoff bloqueado sin aceptación; paquete histórico inmutable con fuente y versión; nueva entrega exige aceptación vigente. | DS-01, DS-03, DS-06 | integration/e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-10 | AC-10 | positivo/negativo/regresion | Navegador real con datos sintéticos | Recorrer Equipo, ficha, preguntas, revisión y entrega con teclado en 1440 px y 390 px; provocar conflicto; intentar salir con edición. | Foco, labels y errores utilizables; sin desborde horizontal; acciones comprensibles; edición se conserva o advierte; no llamadas externas implícitas. | DS-01, DS-02, DS-08 | e2e/UAT manual | Propuesto IA | Aceptado |

Son pruebas previstas, ninguna ejecutada ni aceptada aún por el PO.

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Identidades ficticias y roles | Simulado IA | 6 | BR-02, BR-06; AC-01, AC-04, AC-06 | Si | Sin credenciales reales |
| DS-02 | Tres expedientes independientes | Simulado IA | 3 | BR-01; AC-02, AC-10 | Si | Espacio interno compartido |
| DS-03 | Ficha y versiones | Simulado IA | 3 | BR-03, BR-07; AC-03, AC-05, AC-06, AC-07, AC-09 | Si | Contenido ficticio |
| DS-04 | Preguntas | Simulado IA | 2 | BR-04, BR-05; AC-04, AC-06 | Si | Una bloqueante |
| DS-05 | Fuentes | Simulado IA | 3 | BR-09; AC-03, AC-08 | Si | Adaptador fixture |
| DS-06 | Fallos, revisiones y archivos centinela | Simulado IA | 5 | BR-07, BR-11, BR-12; AC-01, AC-05, AC-07, AC-09 | Si | Solo almacenamiento temporal |
| DS-07 | Respuestas de proveedor | Simulado IA | 4 | BR-10; AC-08 | Si | Sin inferencia pagada |
| DS-08 | Viewports y navegación | Simulado IA | 2 | AC-10 | Si | Navegador de prueba |

### DS-01 — identidades

`ba.demo`: editor+coordinator, autor funcional. `review.demo`: reviewer y aprobador funcional asignado. `qa.demo`: qa y revisor de criterio/pregunta. `dev.demo`: editor, prepara entrega. `peer.demo`: reviewer no asignado. `unknown.demo`: sin alta en archivo de roles V4. Los primeros cinco comparten Equipo; unknown no accede. Cambiar vistas no altera estos permisos.

### DS-02 — expedientes

HU-DEMO-104 «Buscar productos», borrador con Q-01 pendiente; HU-DEMO-105 «Ver disponibilidad», en revisión asignada a qa.demo; HU-DEMO-106 «Exportar listado», funcional v3 aceptada por review.demo, entrega pendiente. Owner de los tres: ba.demo. Los IDs de pantalla son títulos de fixture; UUID de expediente los asigna el servidor.

### DS-03 — contenido

Ficha base: necesidad «encontrar productos»; incluye consulta textual; excluye recomendaciones; actor «usuario interno»; proceso «ingresar consulta → ver coincidencias → mostrar resultado vacío»; regla «ignorar mayúsculas»; precondición «catálogo cargado»; dependencia «catálogo de prueba»; maqueta «campo de búsqueda y lista». C-01: consulta «PAN» encuentra «pan»; C-02: consulta «ZZZ» muestra «Sin resultados». Los datos de estos ejemplos son especificación sintética, no capacidades implementadas del producto. Las versiones A/B/A cambian «coincidencia exacta» por «coincidencia parcial» y revierten; las versiones de sujeto deben crecer aun al recuperar el texto A. Los criterios de V4 revisan documentación, no ejecutan este buscador de ejemplo.

### DS-04 — preguntas

Q-01: «¿Se admite coincidencia parcial?», qa.demo, bloqueante, inicialmente respuesta/fundamento vacíos. Respuesta válida propuesta: «Sí, sobre nombre»; fundamento «Decisión simulada de ejercicio». Q-02: «¿Se incluirá exportación en otro incremento?», review.demo, no bloqueante, puede quedar abierta sin impedir aceptar el alcance actual.

### DS-05 — fuentes

Ticket fixture 104 del proyecto sintético del adaptador; texto MD «La búsqueda usa nombre» con estado extracted; PDF de ejemplo con estado metadata-only; URL https://docs.example.invalid/requisito registrada sin contenido leído. Son tres fuentes de contenido/referencia dentro de un snapshot simulado; no se contacta ese dominio.

### DS-06 — condiciones

Revisión esperada 2 contra actual 3 produce conflicto. Dos operaciones idénticas con el mismo clientRequestId solo mutan una vez. Reversión A→B→A no reactiva decisión vieja. Fallo antes de rename deja archivo válido anterior. Archivo V3 centinela contiene solo {"synthetic":true,"revision":7} y debe conservar bytes idénticos.

### DS-07 — proveedor

Cuatro resultados inyectados: propuesta válida con citas permitidas; proveedor no configurado; timeout; resultado válido que llega después de una edición humana. Cada caso está etiquetado como fixture y tiene su resultado esperado en ESC-08.

### DS-08 — interfaz

Viewports 1440×900 y 390×844; recorrido con Tab, Shift+Tab, Enter y Escape donde corresponda. Sin contenido decorativo presentado como dato de equipo; los contadores se derivan de los expedientes visibles.

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01, DS-06 | Cubierto por diseño; pendiente PO y ejecución |
| AC-02 | ESC-02 | DS-01, DS-02 | Cubierto por diseño; pendiente PO y ejecución |
| AC-03 | ESC-03 | DS-01, DS-03, DS-05 | Cubierto por diseño; pendiente PO y ejecución |
| AC-04 | ESC-04 | DS-01, DS-03, DS-04 | Cubierto por diseño; pendiente PO y ejecución |
| AC-05 | ESC-05 | DS-01, DS-03, DS-06 | Cubierto por diseño; pendiente PO y ejecución |
| AC-06 | ESC-06 | DS-01, DS-03, DS-04 | Cubierto por diseño; pendiente PO y ejecución |
| AC-07 | ESC-07 | DS-01, DS-03, DS-06 | Cubierto por diseño; pendiente PO y ejecución |
| AC-08 | ESC-08 | DS-01, DS-05, DS-07 | Cubierto por diseño; pendiente PO y ejecución |
| AC-09 | ESC-09 | DS-01, DS-03, DS-06 | Cubierto por diseño; pendiente PO y ejecución |
| AC-10 | ESC-10 | DS-01, DS-02, DS-08 | Cubierto por diseño; pendiente PO y ejecución |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Identidad | Cada operación privada exige sesión y asignación/rol cuando aplica |
| NFR-02 | Aislamiento | Cero escrituras V4 en archivos V3 centinela |
| NFR-03 | Persistencia | Reinicio conserva expedientes y decisiones; escritura obsoleta produce conflicto |
| NFR-04 | Contenido y exportación | Fuentes no ejecutan código; exportaciones privadas exigen sesión |
| NFR-05 | Accesibilidad | Recorrido por teclado y sin desborde a 390 y 1440 px |
| NFR-06 | Honestidad de integración | GET no genera IA; fuente sin extracción nunca se muestra leída |
| NFR-07 | Trazabilidad | Actor y fecha los registra servidor; historial de decisiones conservado |

Los NFR detallados y las pruebas de seguridad de CP2 complementan estos criterios.

## 16. Seguridad, Privacidad Y Casos Borde

Documentación interna e identidades de trabajo son datos privados. Esta historia solo contiene fixtures. El servidor resuelve actor y fecha; rechaza decisiones no asignadas, autoaceptación y sujetos obsoletos. Contenido de fuentes/comentarios no se ejecuta. Exportaciones privadas requieren sesión. Límites, repetición, conflictos, vacío, errores y respuestas tardías se comprueban en los escenarios.

Modelo de amenazas: [documento propuesto](../features/2026-11-26-onboarding-v4-team/threat-model.md). Sin concesión de accesos reales ni despliegue en esta preparación.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Aprobación integral | Aprobar o ajustar historia v1, diseño, AC/ESC/datos, CP2 y ADR para V4 interna compartida con formato provisional | Aprobar el primer incremento descrito; acceso externo y calculadoras quedan diferidos | Implementar flujo o permisos no aceptados | Si | Responsable del producto solicitante | Aprobado integralmente: «si», conversación del proyecto, 2026-11-26 | Respondida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| dependencia | Plantilla consolidada no recibida | Aprobar formato provisional explícito mediante Q-01 | Producto/PM/BA |
| riesgo | Confundir presentación con autorización | Pruebas directas del servidor y asignación exacta | Desarrollo/QA |
| riesgo | Reutilizar aprobación antigua | Versiones monotónicas y hash de sujeto | Desarrollo/QA |
| dependencia | Configuración real de integraciones | Fixtures para construcción; configuración explícita del operador para conexiones reales | Operador |
| riesgo | JSON con varios escritores | Piloto de un proceso; decisión posterior si cambia despliegue | Responsable técnico |

## 19. Estrategia De Pruebas TDD

Cada escenario se implementará como par test RED → implementación GREEN después de CP2 aprobado. Se registrará salida observada; no se atribuyen resultados a pruebas aún no escritas.

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `v4 isolates routes sessions and stores` | integration | DS-01, DS-06 |
| ESC-02 | `v4 lists independent team cases and my assignments` | integration/e2e/UAT manual | DS-01, DS-02 |
| ESC-03 | `v4 imports sources without replacing cases or human content` | integration/e2e/UAT manual | DS-01, DS-03, DS-05 |
| ESC-04 | `v4 requires assigned owners and resolved functional blockers` | unit/integration/UAT manual | DS-01, DS-03, DS-04 |
| ESC-05 | `v4 binds criterion reviews and comments to exact subjects` | unit/integration/UAT manual | DS-01, DS-03, DS-06 |
| ESC-06 | `v4 accepts functional scope independently before technical work` | unit/integration/UAT manual | DS-01, DS-03, DS-04 |
| ESC-07 | `v4 preserves history and rejects stale concurrent writes` | integration/e2e/UAT manual | DS-01, DS-03, DS-06 |
| ESC-08 | `v4 keeps cited AI proposals scoped explicit and unapplied` | integration/e2e/UAT manual | DS-01, DS-05, DS-07 |
| ESC-09 | `v4 exports business documents and immutable accepted handoffs` | integration/e2e/UAT manual | DS-01, DS-03, DS-06 |
| ESC-10 | `v4 team journey works across views keyboard and viewport sizes` | e2e/UAT manual | DS-01, DS-02, DS-08 |

## 20. Documentacion A Producir

- [ ] Guía V4 de equipo: refinamiento, preguntas, revisión y entrega.
- [ ] Contrato HTTP, configuración local, límites y estado real de integraciones.
- [ ] Evidencia CP4 con resultados TDD y UAT; cierre CP5 posterior.

## 21. Carril Recomendado

- **Carril:** Contrato CP0–CP5.
- **Razon:** varias capas, persistencia y contrato de decisión funcional.
- **Estimacion gruesa:** no cotizada; alcance multicapa.
- **Siguiente paso:** aprobación integral, verify-story y planificación CP3 con pares TDD.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Usuario solicitante, responsable del producto
**Fecha de aprobacion:** 2026-11-26
**Evidencia de aprobacion (cita y canal):** «si» — conversación del proyecto, 2026-11-26, respuesta a «¿Apruebas este contrato V4 para construirla?» sobre el paquete v1 enlazado.
**Version aprobada:** v1

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-11-26 | Historia, diseño y criterios alineados con CP2; comentarios y preguntas asignadas; versiones monotónicas; espacio interno compartido | Preparar una única revisión integral antes de código |

## 24. Estimacion Para Cotizacion

**Modo de estimacion:** con IA y harness.

No aplica una cotización en esta solicitud; no se inventan horas, tarifas ni fechas. Inventario: UI V4, servidor/modelo/store, proyección de adaptadores existentes, pruebas y documentación. Si se pide estimación, se calculará sobre esta versión aceptada y los escenarios correspondientes. No se presenta una promesa de calendario ni ahorro.
