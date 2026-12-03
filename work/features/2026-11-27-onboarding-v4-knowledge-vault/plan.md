# Plan V4 — bóveda documental y asistente Hermes integrado

**Avance 2026-11-27:** primer incremento de perfil Hermes y chat contextual implementado y publicado en V4. El mismo perfil atiende resumen y enriquecimiento; la aplicación requiere una orden explícita. [Entrega y evidencia CP5](cp5-closure.md). La bóveda, OCR y generación completa de grafos permanecen como siguientes entregas. El catálogo de cliente/proyectos/permisos está pendiente de información autoritativa; mientras tanto se usa la ficha y sus fuentes vinculadas, sin búsqueda global.

**Administración del equipo publicada 2026-11-27:** la vista alterna [Equipo](https://iamobilityappsinc.com/dashboard/equipo/) conserva Personas y la copia Azure; permite varias áreas, principal y catálogo de áreas, y publica las membresías vinculadas al directorio V4. Se preservaron once asignaciones y nueve áreas. [Entrega CP5](../2026-11-27-people-simple-v4/cp5-closure.md) · [Manual](../../../docs/people/equipo.md). Esta entrega organiza el área prioritaria de las preguntas; no amplía accesos ni implementa la bóveda o los grafos pendientes.

**Segundo incremento 2026-11-27:** diagnóstico de suficiencia, preguntas por área, sugerencias, asignación, confirmación y chat de pregunta publicados. [Cierre y pruebas](../2026-11-27-onboarding-v4-context-questions/cp5-closure.md) · [Base de wiki/manual](../../../docs/onboarding-v4/wiki/README.md). Las membresías reales por área requieren configuración explícita; no se infieren de roles.

Fecha: 2026-11-27.
Carril: Contrato — plan general; los incrementos publicados se describen arriba.
Estado: RK-001 y el flujo propuesta → aplicación confirmados; el contrato y la historia del perfil/chat fueron aprobados antes de su implementación. La bóveda y los grafos conservan su alcance pendiente. [Contrato de perfil/chat](cp2-spec.md).

## Objetivo

Unificar los adjuntos importados de Azure y los cargados en requerimientos manuales en una bóveda propia de V4. Hermes organiza y analiza las fuentes; Graphify representa relaciones; la recuperación selecciona fragmentos citables para resumir o enriquecer. Codebase Memory aporta conexiones con repositorios. Los originales y sus versiones se conservan completos.

Crear un perfil Hermes exclusivo `onboarding-v4`, con SOUL, contexto, skills, conocimiento y automatizaciones propios. Integrarlo en un botón flotante inferior derecho que abre una conversación sobre el expediente activo. Las tareas de completar o enriquecer generan propuestas revisables; la orden explícita «aplica estos cambios» guarda la selección y actualiza la interfaz.

Destino del incremento: https://iamobilityappsinc.com/dashboard/onboarding-v4/. El perfil y el chat están publicados; el estado de cada incremento y sus límites se encuentra en los cierres enlazados arriba.

## RK-001 — orden y alcance de consulta de Hermes

**Requisito confirmado por el usuario:**

> Hermes debe buscar primero en el proyecto del requerimiento. Después puede consultar otros proyectos del mismo cliente a los que la persona tenga acceso y una biblioteca común de conocimiento aprobado para reutilización. No debe consultar por defecto todos los proyectos internos del equipo.

Fuente: instrucción del solicitante en la conversación del proyecto, 2026-11-27: «agregalo al plan».

1. **Ámbito primario: proyecto del requerimiento.** Consultar primero su contexto, adjuntos procesados, requerimientos y documentación vinculada, respetando los permisos de la persona. El proyecto actual es la base del análisis.
2. **Ampliación permitida: mismo cliente.** Después de la búsqueda primaria, Hermes puede buscar contexto complementario en otros proyectos del mismo cliente, únicamente entre aquellos a los que la persona tenga acceso.
3. **Biblioteca común.** También puede consultar conocimiento marcado como aprobado para reutilización. Un documento o una propuesta generada no adquiere esa aprobación automáticamente.
4. **Exclusión por defecto.** No recorrer todos los proyectos internos, proyectos de otros clientes ni proyectos sin acceso. Un índice o grafo global existente no concede autorización para consultar todo su contenido.

Los puntos 2 y 3 forman el ámbito complementario; no se establece prioridad entre ellos. La ampliación es una posibilidad posterior a la consulta primaria, no una búsqueda global obligatoria en cada solicitud.

El servidor resolverá proyecto, cliente e identidad autenticada y construirá el conjunto de fuentes permitido antes de buscar. La política se aplicará igualmente a fragmentos, grafos, wiki, memoria y consultas a repositorios. Hermes no podrá ampliar ese conjunto por decisión propia. Una clasificación de proyecto/cliente pendiente no habilitará una búsqueda global.

Cada propuesta conservará el registro de fuentes utilizadas y distinguirá su procedencia: proyecto actual, otro proyecto autorizado del mismo cliente o biblioteca común aprobada. Las relaciones inferidas seguirán siendo sugerencias revisables.

## Flujo propuesto

Azure o creación manual → guardar original y versión → extraer texto/tablas/OCR → fragmentar con localizadores → construir grafo e índice → recuperar contexto conforme a RK-001 → generar propuesta con citas → revisión e incorporación humana.

Hermes elegirá la clasificación lógica por proyecto, módulo y tipo de documento dentro de una raíz administrada. Ubicación propuesta, todavía no creada: `/srv/mobilityapps/knowledge/`. Separar originales, extracciones, wiki e índices; conservar identificadores, versiones y huellas del contenido.

Se procesará el contenido por fragmentos. Cada generación recibirá una selección relevante y acotada, con cobertura declarada. La aplicación permitirá seguir editando mientras se analiza; el enriquecimiento utilizará fuentes listas o una selección parcial explícita.

## Perfil Hermes y chat contextual

| Requisito | Comportamiento solicitado |
|---|---|
| RC-001 | Perfil real `onboarding-v4`: identidad/SOUL versionados, contexto de producto, skills, configuración, conocimiento autorizado y automatizaciones propias. El chat y las acciones IA de V4 usan ese perfil. |
| RC-002 | Botón flotante inferior derecho; popup de conversación en escritorio y presentación adaptable en móvil. Abrir/cerrar conserva el texto pendiente y la conversación. |
| RC-003 | Contexto del expediente, proyecto, cliente, sección, versión y adjuntos. El borrador visible se distingue de lo guardado; consultarlo no lo guarda. RK-001 rige también el historial y la memoria. |
| RC-004 | Preguntar devuelve explicaciones con fuentes. «Completa» o «enriquece» genera una propuesta; no modifica por sí solo la ficha. |
| RC-005 | «Aplica estos cambios» o la acción equivalente en la tarjeta guarda una propuesta identificada y sus campos seleccionados, con los permisos del usuario y sin una confirmación genérica repetida. |
| RC-006 | Mostrar progreso, propuesta, cambios guardados, errores y conflictos. Actualizar la ficha sin recargar toda la página ni perder borradores; una respuesta tardía permanece vinculada al expediente original. |
| RC-007 | Automatizaciones de ingreso de adjuntos, análisis e índices incrementales, actualización del contexto y detección de evidencia obsoleta. Trabajos propios de V4, observables, reanudables cuando sea seguro y sujetos a RK-001. |
| RC-008 | Publicar perfil, mediador y chat en la V4 existente tras pruebas de conexión real y de interfaz. Conservar V3, los perfiles ajenos y las decisiones humanas de aceptación. |

La identidad del perfil será común al producto, pero las conversaciones se separarán por persona, cliente, proyecto y expediente. Los recuerdos privados de expedientes no entrarán en un `MEMORY.md` compartido. El backend comprobará el acceso antes de recuperar contexto y antes de aplicar cualquier cambio.

Hermes propondrá criterios, preguntas y contenido funcional utilizando acciones delimitadas de V4. Las escrituras pasarán por sus servicios de dominio y control de versiones; el agente no editará directamente los JSON de expedientes. Completar una ficha no equivale a aceptarla funcionalmente ni a declarar QA ejecutado.

El popup tendrá estado propio, separado del render de la ficha. Mostrará el requerimiento activo, mensajes, fuentes, estado de tareas y tarjetas de propuesta con selección de cambios. «Ver cambios» permitirá comparar; «Aplicar selección» y la orden equivalente en chat tendrán el mismo resultado. Ante varias propuestas o un conflicto se pedirá resolver únicamente esa ambigüedad.

Diseño del perfil y borrador de SOUL: [hermes-profile-design.md](hermes-profile-design.md). Requisitos, contratos, despliegue y límites: [CP2](cp2-spec.md). Pruebas previstas: [chat-test-plan.md](chat-test-plan.md). Tareas por capa: [cp3-chat-implementation-plan.md](cp3-chat-implementation-plan.md).

El [anexo de dominio](chat-domain-contract.md) concreta el catálogo de clientes/proyectos/permisos que V4 todavía necesita, las herramientas permitidas y los campos tipados de cada propuesta. La [historia con wireframe](../../stories/2026-11-27-onboarding-v4-hermes-chat.md) registra las preferencias confirmadas y lo pendiente de aprobación. La [validación documental](contract-validation.md) separa los checks ejecutados de las pruebas funcionales futuras.

## Herramientas y responsabilidades

| Componente | Responsabilidad propuesta |
|---|---|
| Bóveda de V4 | Originales, versiones, pertenencia al proyecto y acceso |
| Extracción y OCR | Texto y tablas con página, sección o celda; cobertura y fallos visibles |
| Hermes `onboarding-v4` | Asistente contextual y tareas del producto; perfil dedicado, sesiones acotadas y procesamiento documental separado de la interacción |
| Graphify | Entidades y relaciones documentales con procedencia |
| Recuperación de V4 | Selección de fragmentos y relaciones conforme a RK-001 y al presupuesto de contexto |
| Codebase Memory | Conexiones con módulos, funciones, APIs y dependencias de repositorios autorizados |
| LLM Wiki / Obsidian | Conocimiento editable del equipo, en una etapa posterior |
| Understand Anything | Exploración visual de la wiki ya extraída |
| Graphify Memory / GBrain | Memoria de trabajo o decisiones curadas; no sustituyen la bóveda ni RK-001 |

## Entregas propuestas

1. **Contrato y catálogo.** Vincular proyectos de negocio, cliente, Azure y repositorios; formalizar RK-001 y RC-001…RC-008, diseño, datos, límites y pruebas. Es el entregable de esta vuelta.
2. **Perfil y mediador Hermes.** Crear identidad y recursos propios, conexión nativa, sesiones delimitadas, permisos y estado de disponibilidad verificable.
3. **Chat y acciones de V4.** Botón/popup, consultas, propuestas, aplicación explícita y actualización de la ficha con recuperación de conflictos. Habilitar expedientes manuales y Azure.
4. **Bóveda e ingreso unificado.** Azure y carga manual, versiones, deduplicación y estados guardado/extrayendo/analizando/listo/parcial/fallido; conectar sus eventos al perfil.
5. **Extracción, grafo y enriquecimiento conectado.** PDF, Office, imágenes/OCR, localizadores, índices incrementales y conexiones autorizadas. El chat declarará la cobertura disponible en cada etapa; no anunciará lectura de archivos pendientes.
6. **Wiki y piloto.** Páginas de procesos/reglas/decisiones, exploración opcional, validación del conjunto y despliegues trazables.

## Criterios de aceptación que debe incorporar CP2

- La traza demuestra que Hermes consulta el proyecto del requerimiento antes de ampliar el contexto.
- Puede recuperar información pertinente de otro proyecto del mismo cliente cuando la persona tiene acceso.
- Un proyecto del mismo cliente sin acceso queda fuera de la consulta y de sus resultados, incluidas relaciones y metadatos.
- Un proyecto de otro cliente no entra en la búsqueda por defecto, aunque exista en el grafo global.
- La biblioteca común aporta únicamente conocimiento aprobado para reutilización; los borradores y propuestas pendientes quedan excluidos de ese ámbito.
- El contexto y la propuesta identifican de qué ámbito procede cada evidencia.
- Se recupera y cita una condición situada al final de un documento largo; se declaran páginas o archivos no procesados.
- Cambiar una fuente genera una nueva versión y evita reutilizar silenciosamente evidencia obsoleta.
- El perfil cargado es realmente `onboarding-v4`, incluyendo SOUL y skills verificados; cambiar una etiqueta en la UI no cumple el requisito.
- Consultas y tareas de completar/enriquecer no guardan cambios; la orden explícita de aplicar modifica únicamente la propuesta y selección identificadas.
- Se conservan conversaciones, borradores y control de versiones al guardar, cambiar de pestaña o recibir respuestas tardías.
- El popup funciona con teclado y en móvil, y distingue propuesta disponible de cambios efectivamente guardados.
- La misma identidad de perfil atiende el chat y las acciones de resumen/enriquecimiento de V4, sin compartir sesiones ni memoria privada entre personas o expedientes.

## Decisiones confirmadas en esta ampliación

Fuente: respuestas del solicitante en esta conversación, 2026-11-27.

- Comportamiento de las tareas: «Mostrar una propuesta para revisar; “aplica estos cambios” la guarda».
- Alcance de esta vuelta: «Preparar también el contrato detallado para implementar y publicar el perfil y el chat».

Estas respuestas fijan intención y alcance documental. El detalle nuevo de CP2 y sus criterios quedan presentados para revisión, sin atribuir aprobación a contenido que todavía no se había mostrado.

## Alcance de esta actualización

Documentación del plan ampliado, historia, contrato de perfil/chat, diseño y pruebas previstas. La preparación solicitada no se presenta como código implementado ni como despliegue ejecutado.

Excepcion TDD: actualización documental, sin código productivo. La verificación corresponde a fidelidad de la política, rutas, formato y gobierno; no se ejecutan inferencias ni se alteran servicios o índices del VPS.

Verificación ejecutada el 2026-11-27: estructura, 66 enlaces locales, 28 AC/escenarios, 11 datasets y 12 pares de tareas: PASS documental. `verify-governance.sh` sobre el marco con el perfil del producto y `--strict`: exit 0. `verify-story.sh` reconoce el expediente pero lo mantiene NO LISTA por revisión/aprobación pendientes; no se atribuye una aprobación inexistente. Detalle y TRUST 5 proporcional en [contract-validation.md](contract-validation.md).
