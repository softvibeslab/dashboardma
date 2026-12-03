# Historia Enriquecida: archivos y URLs de contexto, grafo y revisión de propuestas

**Readiness:** LISTA
**ID:** HU-V4-PROPOSAL-REVIEW
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Codex
**Fecha:** 2026-11-27
**Version:** v3

Ampliación solicitada el 2026-11-27: adjuntar más archivos antes de generar, analizarlos, relacionarlos en un grafo con el contexto y usarlos al enriquecer. El usuario también exige wireframes y diagramas para cada nuevo flujo o interfaz; la preferencia queda registrada en `AGENTS.md` del producto. Su respuesta posterior «1,2 y tambien links o urls» confirma documentos, OCR de imágenes/PDF escaneados y suma enlaces. Esta revisión v3 reemplaza los paquetes anteriores pendientes; resolver formatos no fue aprobación global. Posteriormente el PO aprobó el diseño completo mediante «hazlo»; se registra la aprobación en la sección22.

## 1. Resumen Ejecutivo

- **Qué se va a hacer:** permitir agregar archivos y URLs al contexto, extraer y analizar texto/Office/PDF e imágenes o escaneos mediante OCR, explorar evidencia en un grafo y generar una propuesta revisable en popup, con puntos por área incorporables y asignables en Preguntas.
- **Por qué ahora:** la sección Tipo de ayuda muestra una línea de estado y propuestas extensas en la página, sin conducir a revisión y asignación.
- **Costo de no hacerlo:** incertidumbre durante la espera y traslado manual de pendientes al equipo.
- **Alternativa menor:** abrir en un popup el diagnóstico existente. No garantiza que los puntos correspondan a la propuesta generada; el resumen tampoco genera diagnóstico actualmente.

## 2. Historia

Como integrante que genera una propuesta, quiero agregar y analizar documentos del requerimiento, ver cómo se conectan con su contexto y revisar los puntos clave por área, para enriquecer con evidencia y distribuir las decisiones pendientes sin duplicar las preguntas del equipo.

- **Problema actual:** el estado y el resultado quedan dispersos; las propuestas documentales no incluyen clasificación por área.
- **Éxito observable:** una generación produce un resultado reabrible; incorporar un lote seleccionado crea o reutiliza preguntas, y sus asignaciones se reflejan en el popup y en Preguntas.

## 3. Insumos Recibidos

| Insumo | Existe | Referencia | Acción |
|---|---|---|---|
| Solicitud | Sí | Conversación Codex 2026-11-27: «cuando le den generar propuesta muestre el estatus de hermes y al finalizar ... resultado en un popup con puntos claves a revisar igual por area ... y que se pueda asignar» | Usar |
| Ampliación | Sí | «antes de generar la propuesta ... adjuntar mas archivos en el contexto ... analizarlo y poderlo en grafo con el contexto para enriqueser» | Añadir ingreso, extracción, grafo y recuperación de evidencia |
| Preferencia de diseño | Sí | «wireframes y diagramas siempre que te pida un nuevo flujo o interfaz» | Registrar y entregar artefactos visuales |
| Formatos y URLs | Sí | Respuesta al formulario: «1,2 y tambien links o urls» | Incluir formatos digitales, OCR y enlaces; cerrar Q-02 |
| Diseño | Parcial | Pantalla Tipo de ayuda actual | Proponer sección 9 |
| Criterios | No | Sección 11 | Propuesto IA |
| Escenarios | No | Sección 12 | Propuesto IA |
| Datos de prueba | No | Sección 13 | Simulado IA |
| Reglas y contratos | Sí | Documental V4 y gestión de preguntas | Reutilizar y extender explícitamente |

### Fuentes De Contexto

**Modo de contexto:** workspace. Perfil local: `knowledge.hermes: disabled` para el enriquecimiento de esta historia; no se invocó el Hermes productivo para investigar.

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | Repo workspace | Sí | Release `.runtime/v4-attachment-release`, rama `feat/v4-attachment-viewer-20261127`, HEAD `0b28408d325b50e20c41a47431142ae52dd41f38` | Base publicada y pruebas |
| UI V4 | Código | Sí | `public/onboarding-v4/app.js`, `context.js`, `question-workspace.js` | Generación, polling, propuestas y asignaciones |
| Servicios V4 | Código | Sí | `src/onboarding-v4/server.js`, `profile-documentary.js`, `question-workflow.js` | Estados reales, salida documental, permisos y adopción |
| Contrato vigente | Documento | Sí | `work/features/2026-11-27-onboarding-v4-context-questions/cp2-spec.md` | Áreas, preguntas gestionadas y contexto compartible |
| Perfil producto | Configuración | Sí | `team-bootstrap/project-profile.local.yml` | Node ESM; HTML/CSS/JS; check:v4 y test:v4 |
| Ecosistema 360 | Gobierno | Sí | Repo hermano: `AGENTS.md`, `skills-neutral/enrich.md`, plantilla de historia y verify-story | Contrato y aprobación antes de desarrollo |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Base | Riesgo si es falso |
|---|---|---|---|
| Hecho | La ejecución documental expone in-progress, completed, failed, obsolete e interrupted. | server.js | — |
| Hecho | La propuesta documental tiene preguntas y referencias, pero no áreas ni puntos de revisión estructurados. | profile-documentary.js | — |
| Hecho | Diagnóstico y Preguntas ya permiten área, responsable, bandeja del área y confirmación humana. | question-workflow.js | — |
| Hecho | Enriquecer obtiene diagnóstico vigente antes de generar; resumir no lo hace. | server.js | — |
| Supuesto | Los puntos seleccionados deben vivir como preguntas existentes, no como otra lista de tareas. | Solicitud «igual ... preguntas»; recomendación IA | Q-01: cambia el modelo de seguimiento |
| Supuesto | Se acepta una clasificación IA propuesta; Sin área cuando no haya clasificación válida. | Reutilización de áreas configuradas | Q-01 |
| Hecho | V4 no tiene upload propio, extracción PDF/Office/OCR ni motor de grafo operativo. | server.js, knowledge-catalog.js y cierre knowledge-vault | — |
| Hecho | El visor Azure sirve originales; abrirlos no implica que Hermes los haya leído. | Entrega de attachment-viewer | — |
| Hecho | El usuario pide ambas opciones de formatos: documentos digitales y OCR para imágenes/PDF escaneados, además de links/URLs. | «1,2 y tambien links o urls» | — |

## 5. Alcance

**Incluye:** carga propia de archivos y registro/captura de URLs antes de generar; originales/capturas y versiones; extracción PDF digital, DOCX, XLSX y texto; OCR de PNG/JPEG/WebP y PDF escaneados o mixtos; localizadores y cobertura; análisis explícito del contexto; grafo navegable y lista equivalente con procedencia y propuestas IA identificadas; selección de fuentes y recuperación de fragmentos para enriquecer; ambos tipos de ayuda; estado verificable; popup; puntos por áreas incorporables a Preguntas y asignación; errores, obsolescencia, permisos, borradores; pruebas, manual y preparación de publicación. Wireframes y diagramas visuales forman parte de esta entrega de diseño.

**No incluye:** nueva colección de tareas, asignación automática a personas, aceptación automática, notificaciones, escritura en Azure, áreas inventadas ni búsqueda global entre proyectos. No presupone un servicio Graphify desplegado ni extractores/OCR instalados. Las URLs se capturan explícitamente; no se rastrea automáticamente todo el sitio ni se usan las credenciales Azure/V4 para iniciar sesión en un sitio distinto. Un enlace que requiere acceso se conserva como tal, sin afirmar que fue leído. Los adjuntos Azure conservan su visor y procedencia; no se copian todos sus binarios automáticamente.

## 6. Usuarios, Roles Y Permisos

| Rol | Puede | Restricción |
|---|---|---|
| Editor autorizado | Generar, revisar su propuesta vigente, seleccionar e incorporar puntos | Incorporar no confirma ni asigna automáticamente |
| Coordinador autorizado | Asignar preguntas incorporadas a área o persona elegible | No concede acceso al expediente |
| Miembro del área | Tomar una pregunta libre según permisos vigentes | No toma preguntas ajenas ni amplía permisos |
| Responsable de pregunta | Preparar y confirmar respuesta con el flujo actual | La propuesta IA no es su confirmación |
| Lector autorizado | Consultar lo que la vista actual permita | Sin acciones de mutación |

## 7. Flujos

Antes de los pasos de generación:

1. En Contexto, pulsar Adjuntar archivos o Añadir enlace. Mostrar transferencia/captura real y conservar original o captura versionada bajo el expediente autorizado. Una URL inaccesible informa Requiere acceso/No disponible sin inventar contenido.
2. Mostrar Guardado, tipo y versión; encolar extracción y, cuando corresponda, OCR. Cada fuente informa Listo/Parcial/No compatible/Falló y localizadores de páginas, secciones, celdas o captura web. Analizar contexto seleccionado inicia el diagnóstico de Hermes sobre la evidencia disponible.
3. Explorar el grafo: requerimiento, archivos/versiones y fragmentos; hallazgos y puntos/preguntas citan esos fragmentos; preguntas se vinculan a sus áreas/responsables guardados. Abrir una relación muestra sus referencias; una cita IA no es una confirmación humana ni demuestra por sí sola que el hallazgo sea verdadero.
4. Revisar las fuentes elegidas y las omisiones. Generar fija sus versiones y utiliza fragmentos originales recuperados mediante el grafo y búsqueda textual; adjuntar no equivale a leerlo completo.

Generación y revisión:

1. Elegir Resumir contexto o Enriquecer funcional. Mostrar la opción de incluir resumen revisado solo al enriquecer, conservando su validación exacta actual.
2. Pulsar Generar propuesta; conservar previsualización y decisión de envío existentes.
3. Mostrar la ejecución activa: «Hermes está generando el resumen» o «Hermes está preparando el enriquecimiento», tiempo transcurrido y estado real; impedir solicitudes duplicadas mientras corre.
4. Cuando esa ejecución termine, abrir el popup con Resultado y Puntos por revisar. No abrir otra propuesta ni una de otro expediente.
5. Leer el resultado, fuentes y límites; filtrar puntos por Todas, Mi área o Sin área. Cada tarjeta muestra tipo, texto, motivo, área propuesta y si requiere decisión.
6. Seleccionar puntos y pulsar Incorporar puntos seleccionados. Guardar un lote; mostrar preguntas creadas/reutilizadas.
7. En las tarjetas incorporadas, elegir área y/o persona y Guardar asignación según permisos. Las mismas entidades aparecen en Preguntas.
8. Cerrar y volver a abrir con Ver resultado; devolver foco y conservar la ficha y los borradores.

Alternos: error/interrupción permite un nuevo intento explícito; una ejecución obsoleta no se presenta como lista para incorporar. Si el usuario cambia de expediente o abre otro diálogo, el resultado queda disponible sin sustituir ese trabajo. Cerrar el seguimiento no cancela el trabajo. La pérdida de red se distingue de un fallo confirmado de Hermes. Los puntos no seleccionados quedan como propuesta histórica después de incorporar el lote; se requiere una propuesta nueva para incorporar más si el contexto ya cambió.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo sintético |
|---|---|---|---|
| BR-01 | Mostrar solamente estados observados, sin progreso porcentual simulado. | Requisito y estados existentes | in-progress no afirma haber terminado de leer fuentes |
| BR-02 | El resultado corresponde al executionId solicitado y abre una sola vez automáticamente. | Propuesto IA | Consultar varias veces completed no reabre el popup |
| BR-03 | Área IA es propuesta y pertenece al catálogo activo; ausencia válida queda Sin área. | Contrato actual + propuesta | No inventar el área «Datos avanzados» |
| BR-04 | Incorporar requiere selección humana y crea/reutiliza preguntas con trazabilidad al punto. | Propuesto IA | Un criterio «Dos intentos» produce «Revisar: Dos intentos» |
| BR-05 | Preguntas ya gestionadas conservan responsable, respuestas e historial; duplicados reutilizan su ID. | Contrato actual | Dos propuestas sobre la misma pregunta no borran una respuesta |
| BR-06 | Asignar y confirmar son decisiones distintas; se reutilizan permisos actuales. | Contrato actual | Área QA sin persona queda en su bandeja |
| BR-07 | Los nuevos resultados compartibles se generan solo con ficha y fuentes del expediente autorizadas. | Contrato de preguntas actual | No compartir conclusiones de un chat privado |
| BR-08 | El resumen revisado conserva su vínculo exacto a fuente, versión y hash. | Contrato actual | Un resumen anterior no habilita inclusión como revisado |
| BR-09 | Propuesta vigente se valida una vez al incorporar el lote; después se asignan sus preguntas guardadas. | Propuesto IA | La revisión funcional nueva no invalida el seguimiento ya incorporado |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframes visuales autocontenidos en `work/features/2026-11-27-onboarding-v4-proposal-review/design/wireframes.html`, capturas en la misma carpeta y diagramas en `design/diagrams.md`; componentes y estilos actuales V4.

Las tres vistas son Preparar contexto, Grafo de contexto y Resultado/asignación. La vista móvil permite alternar grafo/lista sin depender de arrastrar nodos. Los botones de los wireframes simulan acciones con datos ficticios y no acceden a archivos ni servicios reales. El esquema textual siguiente conserva el detalle del popup del paquete anterior.

```text
Tipo de ayuda
  [ Resumir contexto ] [ Enriquecer funcional ]
  Incluir resumen revisado (solo al enriquecer; estado de revisión visible)
  [Ver contexto que se enviará] [Generar propuesta]

Hermes · Generando resumen…       Tiempo transcurrido 00:18
La solicitud continúa aunque cierres este seguimiento.

┌ Resultado de Hermes · Resumen                           [Cerrar] ┐
│ Propuesta disponible · fecha · fuentes y límites                 │
│ [Resultado] [Puntos por revisar (3)]                             │
│ Resultado: necesidad / alcance / criterios / preguntas           │
│                                                                 │
│ Puntos: [Todas] [Mi área] [Producto] [QA] [Sin área]              │
│ [✓] QA · Criterio por revisar · Área propuesta                   │
│ Revisar: Permitir dos intentos                                   │
│ Motivo y referencias                                            │
│ [ ] Sin área · Pregunta pendiente                                │
│ ¿Quién autoriza la excepción?                                    │
│ [Incorporar puntos seleccionados]                               │
│                                                                 │
│ Después de incorporar: Pregunta Q-… · Pendiente de asignar        │
│ Área [QA] Persona [Bandeja del área] [Guardar asignación]         │
│ [Ver en Preguntas]                                               │
└─────────────────────────────────────────────────────────────────┘
```

Estados cubiertos: envío, ejecución, disponible, sin puntos, fallo, sin conexión, interrumpido, obsoleto, histórico, incorporado, sin permiso y conflicto. Diálogo con nombre accesible, foco contenido, Escape, retorno del foco, desplazamiento propio y ancho móvil de 390 px. El polling no reconstruye formularios ni borra selección o borradores.

## 10. Datos, Contratos E Integraciones

Todos los cambios siguientes son **propuestos**, no APIs existentes.

| Elemento | Cambio propuesto | Responsable |
|---|---|---|
| Salida documental V4 | Versión v2 con selección de puntos vinculados a campos del propio resultado y área propuesta | Backend |
| Persistencia de propuesta | Guardar puntos canónicos con ID estable, texto/referencias derivados de salida validada | Backend |
| Adopción de puntos | Endpoint de lote con revisión optimista y recibo que relaciona punto y pregunta | Backend |
| Preguntas y asignaciones | Reutilizar modelo, permisos, estados y endpoints existentes | Backend/frontend |
| Estado de ejecución | Reutilizar estados documentales existentes; no afirmar fases no expuestas | Frontend |
| Popup y controles | Seguimiento por executionId; resultado e incorporación/asignación reabribles | Frontend |
| Archivos propios | Ingreso autenticado, originales por versión, deduplicación por contenido y selección de contexto | Backend/frontend |
| Extracción y análisis | Trabajos observables, fragmentos con localizadores y cobertura; extracción aislada | Backend |
| Grafo y recuperación | Proyección de procedencia, hallazgos y asignaciones; recuperar texto autorizado para el contexto | Backend/frontend |
| Dependencias | Archivos/versiones/selección forman parte de hashes y dependencias de propuestas y respuestas | Backend |

Contrato propuesto: `work/features/2026-11-27-onboarding-v4-proposal-review/cp2-spec.md` y `context-files-graph-contract.md`. PDF/Office necesitan un extractor no disponible actualmente; la elección y verificación técnica se documentará antes de código en CP3/ADR, sin presentarla como integración existente. Historial antiguo legible; no inventar puntos/áreas para versiones sin esa información.

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Proporcionado | Dada una generación admitida, cuando Hermes está en proceso, entonces se muestra el estado visible asociado a esa ejecución. | positivo | Aceptado | — |
| AC-02 | Proporcionado | Dada la ejecución de esta pantalla, cuando finaliza correctamente, entonces abre una vez el popup con su resultado y puntos por revisar. | positivo | Aceptado | — |
| AC-03 | Proporcionado | Dados puntos con área válida o sin área, cuando se revisan, entonces se agrupan y filtran por las áreas del equipo. | positivo | Aceptado | — |
| AC-04 | Propuesto IA | Dada una propuesta vigente, cuando se incorpora un lote seleccionado, entonces crea/reutiliza preguntas gestionadas trazables sin incorporar otros puntos. | positivo | Aceptado | — |
| AC-05 | Proporcionado | Dado un coordinador y un punto incorporado, cuando guarda área o persona elegible, entonces popup y Preguntas muestran la misma asignación. | positivo | Aceptado | — |
| AC-06 | Propuesto IA | Dado un reenvío idéntico o pregunta duplicada, cuando se incorpora, entonces no duplica preguntas ni borra decisiones previas. | borde | Aceptado | — |
| AC-07 | Propuesto IA | Dados fallo, interrupción, obsolescencia, pérdida de red o falta de permiso, cuando se consulta/actúa, entonces se informa el estado real y no se declara guardado o éxito inexistente. | negativo | Aceptado | — |
| AC-08 | Propuesto IA | Dados borradores, navegación o cierre/reapertura, cuando llega una actualización, entonces conserva texto/foco y no abre resultados de otro expediente. | regresión | Aceptado | — |
| AC-09 | Propuesto IA | Dados resultados viejos o contexto privado externo, cuando se usa el flujo nuevo, entonces conserva lectura histórica y solo comparte puntos generados con contexto autorizado del expediente. | seguridad | Aceptado | — |
| AC-10 | Propuesto IA | Dado Enriquecer funcional, cuando se incluye resumen revisado, entonces exige la revisión exacta vigente; Resumir contexto no ofrece ese control. | regresión | Aceptado | — |
| AC-11 | Proporcionado | Dado un editor autorizado, cuando adjunta archivos al contexto, entonces conserva el original y su versión, muestra el estado real y evita duplicados exactos dentro del caso. | positivo | Aceptado | — |
| AC-12 | Proporcionado | Dados archivos de formatos aprobados, cuando se analizan, entonces se obtienen texto/fragmentos citables con página, sección o celda y se informa cobertura completa, parcial o fallida. | positivo | Aceptado | — |
| AC-13 | Proporcionado | Dado el contexto analizado, cuando se abre el grafo o su lista equivalente, entonces muestra relaciones navegables entre fuentes, fragmentos, hallazgos y preguntas, distinguiendo evidencia registrada de propuesta IA. | positivo | Aceptado | — |
| AC-14 | Proporcionado | Dados archivos y versiones seleccionados, cuando se genera/enriquece, entonces el contexto contiene evidencia recuperada de esas fuentes y el resultado cita lo realmente consultado; una condición relevante al final del documento puede recuperarse. | positivo | Aceptado | — |
| AC-15 | Propuesto IA | Dada una fuente usada por una propuesta o confirmación, cuando se reemplaza o excluye del contexto, entonces se actualizan dependencias y se marca obsoleta o requiere revisión, conservando historial. | regresión | Aceptado | — |
| AC-16 | Propuesto IA | Dado un archivo corrupto, cifrado, demasiado grande o una extracción interrumpida, cuando se procesa, entonces se informa su estado y no se afirma contenido leído ni se bloquea permanentemente el expediente. | negativo | Aceptado | — |
| AC-17 | Propuesto IA | Dado un usuario sin acceso a otro caso, cuando intenta obtener archivos, fragmentos, nodos o relaciones de ese caso, entonces no recibe contenido ni metadatos; el análisis no ejecuta código activo del archivo. | seguridad | Aceptado | — |
| AC-18 | Proporcionado | Dada una imagen o PDF escaneado/mixto admitido, cuando se analiza, entonces se extrae texto mediante OCR con localizador y advertencias de cobertura/calidad sin presentarlo como transcripción humana verificada. | positivo | Aceptado | Formatos confirmados; detalle propuesto pendiente |
| AC-19 | Proporcionado | Dada una URL accesible admitida, cuando se añade al contexto, entonces se captura su contenido/versionado, se extrae según formato y aparece en el grafo y enriquecimiento con URL, fecha y fragmento citados. | positivo | Aceptado | — |
| AC-20 | Propuesto IA | Dada una URL que cambia, redirige o requiere acceso, cuando se captura/actualiza, entonces se conserva el historial o se informa la limitación; no se envían credenciales ajenas ni se leen destinos internos no autorizados. | negativo | Aceptado | — |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondición | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-02 | positivo | Editor genera resumen | Admitir; observar proceso; completar; repetir polling | Estado y popup correctos una vez | DS-01 | integration/e2e | Propuesto IA | Aceptado |
| ESC-02 | AC-03, AC-04 | positivo | Resultado con tres puntos | Filtrar QA; seleccionar dos; incorporar lote | Dos preguntas, una tarjeta sin incorporar | DS-02 | unit/integration/e2e | Propuesto IA | Aceptado |
| ESC-03 | AC-05 | positivo | Coordinador y preguntas incorporadas | Asignar QA sin persona; asignar miembro QA; abrir Preguntas | Misma área/persona en ambas vistas | DS-03 | integration/UAT manual | Propuesto IA | Aceptado |
| ESC-04 | AC-06 | borde | Pregunta idéntica con historial | Adoptar; repetir solicitud; consultar historial | ID e historial preservados, sin duplicado | DS-04 | unit/integration | Propuesto IA | Aceptado |
| ESC-05 | AC-07 | negativo | Ejecución con estado terminal adverso | Simular failed/interrupted/obsolete; cortar red; consultar | Mensajes diferenciados, sin generación automática | DS-01 | integration/e2e | Propuesto IA | Aceptado |
| ESC-06 | AC-05, AC-07, AC-09 | seguridad | Editor sin rol coordinador, identidad ajena y fuente privada | Intentar asignar; alterar IDs; generar puntos | Rechazo de mutaciones indebidas, contexto caseOnly | DS-03, DS-05 | integration | Propuesto IA | Aceptado |
| ESC-07 | AC-08 | regresión | Borrador y diálogo en uso | Poll; cerrar; cambiar de caso; completar; volver; abrir | Texto conservado, sin popup en caso ajeno | DS-01 | e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-08 | AC-09, AC-10 | regresión | Propuesta antigua y resumen revisado | Consultar histórico; cambiar fuente; incluir resumen; alternar tipo | Histórico legible, inclusión obsoleta impedida | DS-05 | unit/integration/e2e | Propuesto IA | Aceptado |
| ESC-09 | AC-02, AC-08 | accesibilidad | Vista 390 px y teclado | Abrir resultado; Tab/ShiftTab/Escape; reabrir | Contenido legible, foco contenido y restaurado | DS-02 | e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-10 | AC-11 | positivo | Editor de caso A | Cargar dos archivos; repetir mismos bytes; consultar | Originales/versiones y sin duplicado del repetido | DS-06, DS-09 | integration/e2e | Propuesto IA | Aceptado |
| ESC-11 | AC-12 | positivo | Archivos admitidos guardados | Analizar PDF/DOCX/XLSX/texto; abrir fragmentos | Texto y localizadores coinciden con fixtures | DS-06 | unit/integration | Propuesto IA | Aceptado |
| ESC-12 | AC-13 | positivo | Análisis con referencias | Abrir grafo; pulsar relación; alternar lista; filtrar área | Procedencia trazable, sugerencias distinguidas, teclado utilizable | DS-06 | e2e/UAT manual | Propuesto IA | Aceptado |
| ESC-13 | AC-14 | borde | Documento largo, regla al final | Seleccionar archivo; buscar regla; generar | Regla final recuperada y citada o limitación explícita si fuera del límite aprobado | DS-07 | integration/e2e | Propuesto IA | Aceptado |
| ESC-14 | AC-15 | regresión | Respuesta confirmada basada en versión1 | Cargar versión2; excluir fuente; consultar propuesta/pregunta | Evidencia obsoleta/reconfirmación e historial preservado | DS-09 | integration | Propuesto IA | Aceptado |
| ESC-15 | AC-16 | negativo | Archivos problemáticos | Exceder tamaño; analizar cifrado/corrupto; interrumpir | Estados concretos y reintento explícito, sin lectura ficticia | DS-08 | unit/integration | Propuesto IA | Aceptado |
| ESC-16 | AC-17 | seguridad | Identidad ajena y archivo con contenido activo | Alterar IDs de archivo/nodo; extraer contenido activo | Sin acceso cruzado ni ejecución de macros/scripts | DS-08, DS-09 | integration | Propuesto IA | Aceptado |
| ESC-17 | AC-12, AC-18 | positivo | Imagen legible y PDF mixto | Extraer página digital y página escaneada; abrir localizador | Texto OCR identificado y cobertura por página | DS-10 | unit/integration/UAT manual | Propuesto IA | Aceptado |
| ESC-18 | AC-13, AC-14, AC-19 | positivo | Web HTML y URL directa PDF | Añadir; capturar; analizar; abrir grafo; enriquecer | Evidencia de captura seleccionada citada | DS-11 | integration/e2e | Propuesto IA | Aceptado |
| ESC-19 | AC-15, AC-20 | negativo | URL cambia, exige login o redirige a destino rechazado | Actualizar; capturar; revisar estado/historial | Nueva versión o estado concreto, sin exfiltración ni acceso interno | DS-11 | integration | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripción | Origen | Registros | Por qué aplica | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Ejecuciones controladas | Simulado IA | 2 casos, 5 estados | AC-01/02/07/08 | Si | Sin llamadas reales |
| DS-02 | Resultado con clasificación | Simulado IA | 3 puntos, 2 áreas | AC-03/04 | Si | Dos seleccionados; uno omitido |
| DS-03 | Roles y elegibilidad | Simulado IA | 4 identidades | AC-05/07/09 | Si | Sin datos corporativos |
| DS-04 | Duplicado e historial | Simulado IA | 1 pregunta previa, 1 recibo repetido | AC-06 | Si | Conservación exacta |
| DS-05 | Versiones y fuentes | Simulado IA | 2 propuestas, 2 fuentes | AC-09/10 | Si | Contexto ajeno excluido |
| DS-06 | Documentos legibles | Simulado IA | PDF, DOCX, XLSX y texto | AC-11/12/13 | Si | Localizadores conocidos |
| DS-07 | Documento largo | Simulado IA | PDF de12 páginas con regla en la12 | AC-14 | Si | Recuperación fuera del primer extracto |
| DS-08 | Archivos adversos | Simulado IA | Exceso de límite, corrupto, cifrado y contenido activo | AC-16/17 | Si | Sin datos reales |
| DS-09 | Versiones, duplicado y aislamiento | Simulado IA | 2 versiones,1 duplicado,2 casos | AC-11/15/17 | Si | Trazabilidad exacta |
| DS-10 | OCR | Simulado IA | PNG claro, imagen borrosa y PDF mixto2 páginas | AC-12/18 | Si | Texto generado, sin datos personales |
| DS-11 | URLs controladas | Simulado IA | HTML, PDF, cambio, login y redirección | AC-13/14/15/19/20 | Si | Servidor de pruebas aislado; sin sitios reales |

### Datos concretos

- DS-01: caso A `CASE-DEMO-A`, caso B `CASE-DEMO-B`; ejecuciones summary/enrich en in-progress/completed/failed/obsolete/interrupted. La respuesta tardía de A no abre en B.
- DS-02: áreas `product`/Producto y `qa`/QA. P1 pregunta «¿Quién autoriza la excepción?» área product, bloqueante; P2 criterio «Permitir dos intentos», área qa, informativo; P3 ambigüedad «No está definido el horario», sin área. Seleccionar P1/P2 crea dos preguntas; P3 permanece sin incorporar.
- DS-03: `coord-demo` editor+coordinator; `editor-demo` editor; `qa-demo` miembro QA con acceso; `outside-demo` sin acceso. Solo los tres primeros son elegibles según su rol; no inferir permisos por pertenencia.
- DS-04: pregunta existente con texto normalizado de P1, responsable editor-demo, respuesta confirmada y dos eventos. Incorporar reutiliza ID y conserva los dos eventos y la confirmación; una reasignación posterior sigue la invalidación vigente.
- DS-05: propuesta v1 histórica sin puntos y propuesta v2 vigente; fuente A del expediente y fuente B privada de otro proyecto. La generación v2 no recibe B. Cambiar fuente A invalida inclusión del resumen revisado anterior.
- DS-06: `reglas-demo.pdf`, página4 «La reserva dura10 minutos»; `decisiones-demo.docx`, sección2 «Consultar a Producto antes de cambiar la vigencia»; `casos-demo.xlsx`, hoja Casos, fila2 «Reserva vencida»; `reglas-demo.sql` contiene SELECT como texto, sin ejecución. Nombres y contenido ficticios.
- DS-07: `manual-largo-demo.pdf`,12 páginas; página12 «La excepción permite25 minutos con autorización». El requisito consultado pide esa excepción; los primeros fragmentos no la contienen. La extracción de la página12 debe estar dentro del límite aprobado para exigir recuperación positiva.
- DS-08: archivo de20 MiB+1 byte si se aprueba ese tope; PDF cifrado; DOCX malformado; archivo con secuencia de script/macros que debe tratarse como contenido no ejecutable o tipo no admitido.
- DS-09: fuente FILE-DEMO-A v1 «10 minutos» y v2 «15 minutos», duplicado idéntico de v2; caso A autorizado y caso B inaccesible. La evidencia de v1 conserva su localizador y se marca anterior al cambiar selección/versionado.
- DS-10: PNG con texto «La reserva vence a los10 minutos»; variante borrosa para advertencia; PDF de2 páginas, primera con texto digital y segunda con raster de «La excepción requiere autorización». Las pruebas no requieren una cifra de confianza si el motor no la expone.
- DS-11: URL ilustrativa `https://example.org/politica-reservas`; transporte simulado devuelve HTML v1/v2, PDF directo,401/403 y redirección a destino no permitido. La simulación no hace solicitudes a redes internas ni sitios privados.

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01 | cubierto propuesto |
| AC-02 | ESC-01, ESC-09 | DS-01, DS-02 | cubierto propuesto |
| AC-03 | ESC-02 | DS-02 | cubierto propuesto |
| AC-04 | ESC-02 | DS-02 | cubierto propuesto |
| AC-05 | ESC-03, ESC-06 | DS-03, DS-05 | cubierto propuesto |
| AC-06 | ESC-04 | DS-04 | cubierto propuesto |
| AC-07 | ESC-05, ESC-06 | DS-01, DS-03, DS-05 | cubierto propuesto |
| AC-08 | ESC-07, ESC-09 | DS-01, DS-02 | cubierto propuesto |
| AC-09 | ESC-06, ESC-08 | DS-03, DS-05 | cubierto propuesto |
| AC-10 | ESC-08 | DS-05 | cubierto propuesto |
| AC-11 | ESC-10 | DS-06, DS-09 | cubierto propuesto |
| AC-12 | ESC-11 | DS-06 | cubierto propuesto |
| AC-13 | ESC-12 | DS-06 | cubierto propuesto |
| AC-14 | ESC-13 | DS-07 | cubierto propuesto |
| AC-15 | ESC-14 | DS-09 | cubierto propuesto |
| AC-16 | ESC-15 | DS-08 | cubierto propuesto |
| AC-17 | ESC-16 | DS-08, DS-09 | cubierto propuesto |
| AC-18 | ESC-17 | DS-10 | cubierto propuesto |
| AC-19 | ESC-18 | DS-11 | cubierto propuesto |
| AC-20 | ESC-19 | DS-11 | cubierto propuesto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Accesibilidad | Popup operable con teclado y 390 px, foco contenido/restaurado, estado anunciado sin repetir todo el resultado |
| NFR-02 | Integridad | Revisión optimista, UUID idempotente, sin duplicados ni pérdida de borradores |
| NFR-03 | Ejecución | Conservar presupuestos Hermes vigentes; una sola generación por acción explícita |
| NFR-04 | Privacidad | No enviar fuentes ajenas al expediente a la nueva generación compartible; no exponer borradores privados |
| NFR-05 | Compatibilidad | Propuestas anteriores legibles; V2/V3 y datos existentes sin migración destructiva |

## 16. Seguridad, Privacidad Y Casos Borde

- Datos: mismos documentos funcionales, identidades y asignaciones del expediente; fixtures sintéticos.
- Permisos: validar en servidor lectura de fuente, autoría/vigencia de propuesta, edición y coordinación; el cliente no decide elegibilidad.
- Bordes: cero puntos, área archivada, persona sin acceso, doble clic, recibo repetido, misma pregunta, otro usuario editando, otra pestaña, modal abierto, respuesta tardía y sesión caducada.
- Errores: distinguir «Sigue en proceso», «No pudimos consultar el estado», «No se pudo generar», «Ejecución interrumpida» y «El contexto cambió».

## 17. Puntos Abiertos

| ID | Tipo | Categoría | Pregunta o supuesto | Recomendación IA | Impacto si se decide mal | Bloquea | Para quién | Respuesta / decisión | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Flujo y contrato | Aprobar diseño v3: archivos y URLs, extracción/OCR y grafo antes de generar; puntos seleccionados como preguntas asignables. | Reutilizar Preguntas y fuentes versionadas; grafo con evidencia y relaciones IA explícitas. | Modelo y alcance distintos de lo esperado | Si | PO | «hazlo» — PO solicitante, conversación Codex 2026-11-27; aprobación del paquete v3 mostrado | Respondida |
| Q-02 | Pregunta | Formatos y extracción | Incluir también imágenes y PDF escaneados mediante OCR. | Incluir ambas opciones solicitadas y URLs. | Afecta extractor, despliegue y calidad de lectura | Si | PO | «1,2 y tambien links o urls» — respuesta al formulario Codex2026-11-27. Se incorpora OCR y se añade ingreso de enlaces. | Respondida |

## 18. Dependencias Y Riesgos

| Tipo | Descripción | Mitigación | Responsable |
|---|---|---|---|
| Dependencia | Directorio de Equipo y permisos actuales | Consumir IDs/activos/elegibilidad existentes | Backend |
| Riesgo | Puntos distintos del resultado visible | Derivarlos por referencias a campos canónicos de esa propuesta | Backend |
| Riesgo | Incorporar un lote cambia la versión funcional | Recibo permite seguir asignando lo incorporado; no incorporar restos obsoletos | Backend/UI |
| Riesgo | Popup/poll borra texto o roba foco | Seguimiento por caso/ejecución, actualización parcial y pruebas navegador | Frontend |
| Riesgo | Información externa en puntos compartidos | Captura caseOnly antes de generar v2 | Backend |
| Dependencia | Extractor PDF/Office no instalado en V4 | Evaluar componente aislado, fijar versión y límites antes de implementar | Backend/DevOps |
| Riesgo | Archivo leído parcialmente o extracción defectuosa | Cobertura por unidad y cita al fragmento, sin afirmación de lectura completa | Backend/QA |
| Riesgo | Grafo decorativo sin aporte a la propuesta | Prueba de recuperación de evidencia y cita desde versiones seleccionadas | Backend/QA |
| Riesgo | OCR defectuoso o enlace que no devuelve el documento | Texto marcado como OCR, cobertura y estado concreto; relectura del original/captura | Backend/QA |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba prevista | Nivel | Fixture |
|---|---|---|---|
| ESC-01, ESC-05 | proposal-generation-progress-and-terminal-states | integration/e2e | DS-01 |
| ESC-02, ESC-04 | proposal-points-adoption-idempotency | unit/integration | DS-02, DS-04 |
| ESC-03, ESC-06 | proposal-point-assignment-permissions | integration | DS-03, DS-05 |
| ESC-07, ESC-09 | proposal-modal-drafts-navigation-focus | e2e | DS-01, DS-02 |
| ESC-08 | proposal-history-and-reviewed-summary | unit/integration/e2e | DS-05 |
| ESC-10/11 | context-file-ingestion-and-extraction | unit/integration/e2e | DS-06, DS-09 |
| ESC-12/13 | evidence-graph-navigation-and-retrieval | integration/e2e | DS-06, DS-07 |
| ESC-14 | context-file-version-dependencies | integration | DS-09 |
| ESC-15/16 | context-file-limits-and-isolation | unit/integration | DS-08, DS-09 |
| ESC-17 | context-image-and-mixed-pdf-ocr | unit/integration | DS-10 |
| ESC-18/19 | context-url-capture-and-versioning | integration/e2e | DS-11 |

Antes de código: historia LISTA y CP2 aprobado. Después: pares RED→GREEN; build/lint `npm run check:v4`, suite `npm run test:v4`, TRUST 5 y gobierno estricto. En este turno solo se redactó documentación; no se ejecutaron pruebas de funcionalidad nueva ni se modificó producción.

## 20. Documentacion A Producir

- [ ] Manual del flujo Generar propuesta, estado, resultado y asignaciones.
- [ ] Referencia de contratos, formatos heredados y recibos.
- [ ] Evidencia CP4, TRUST 5 y publicación CP5 tras implementación autorizada.
- [x] Wireframes visuales y diagramas del flujo/relaciones propuestos, con datos simulados.
- [x] Preferencia permanente de diseño en AGENTS.md del producto.
- [ ] Manual de carga, formatos/cobertura, grafo, selección de contexto y nuevas versiones.

## 21. Carril Recomendado

- **Carril:** Contrato CP0–CP5.
- **Razón:** frontend, backend y procesamiento de archivos; almacenamiento, extracción, grafo y contratos compartidos.
- **Estimación gruesa:** L frente a la revisión v1; incluye OCR, extractor y capturador de URLs. No es cotización ni promesa de duración.
- **Siguiente paso:** aprobar paquete v3; gate de historia; CP3 y TDD.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Solicitante, responsable del producto (PO)
**Fecha de aprobacion:** 2026-11-27
**Evidencia de aprobacion (cita y canal):** «hazlo» — respuesta del PO en conversación Codex 2026-11-27, posterior al diseño, wireframes, diagramas y contrato v3; aprueba su implementación.
**Version aprobada:** v3

## 23. Revisiones

| Versión | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-11-27 | Historia, diseño y contrato propuestos | Solicitud de estado Hermes, popup y puntos asignables |
| v2 | 2026-11-27 | Archivos propios, extracción, grafo conectado al contexto y wireframes/diagramas | Ampliación explícita del usuario; ninguna implementación previa aprobada |
| v3 | 2026-11-27 | OCR incluido y URLs/capturas como fuentes versionadas | Respuesta del usuario «1,2 y tambien links o urls»; falta aprobación del diseño global |

## 24. Estimacion Para Cotizacion

No aplica: no se solicitó cotización. El inventario técnico, dependencias y riesgos están en secciones 10 y 18; el plan por capas se concretará en CP3 tras aprobación.

## Corrección posterior de usabilidad

El PO solicitó lista simple de adjuntos Azure, carga debajo y Agregar al contexto explícito; después del plan reportó «se ve igual». Se retoma la implementación/publicación ya autorizada dentro de esa corrección. Alcance, AC-C01…C05, escenarios simulados y diseño: `work/features/2026-11-27-onboarding-v4-proposal-review/compact-context-correction.md`. No cambiar datos reales como parte de pruebas.
