# CP3 propuesto — perfil Hermes y chat contextual V4

**Aprobación vigente (2026-11-27):** «Apruebo el contrato y la historia; implementa y publica» — solicitante/PO, conversación de Codex. Contrato e historia v1 aprobados; implementación y publicación autorizadas. Los textos de planificación de abajo se conservan como línea base; la ejecución y su evidencia se registran en CP4/CP5.

Fecha: 2026-11-27.
Estado histórico del plan: planificación. Estado de ejecución vigente: componentes implementados y candidato validado; evidencia en CP4, publicación en CP5. **No iniciar implementación hasta aprobar [CP2](cp2-spec.md) y completar el gate de historia correspondiente.**
Plan de pruebas: [chat-test-plan.md](chat-test-plan.md). Contrato normativo complementario: [dominio, catálogo y herramientas](chat-domain-contract.md). Alcance general y RK-001: [plan.md](plan.md).

## Resultado esperado

Un perfil Hermes dedicado a onboarding-v4 atiende consultas y propuestas desde un botón flotante inferior derecho. El chat captura el ámbito y la versión del expediente, respeta RK-001 y utiliza las fuentes disponibles sin fingir OCR o bóveda ya integrados. Pedir completar/enriquecer genera una propuesta; pedir aplicar cambios inequívocos guarda la selección mediante el dominio de V4 y actualiza su interfaz conservando los borradores.

Esta planificación no declara perfil creado, rutas publicadas, servicio conectado, pruebas ejecutadas ni automatizaciones activas. Las rutas y contratos definitivos están en CP2; CP3 organiza su implementación, no los amplía.

## Repo Paths y responsabilidades por capa

| Capa | Repo Paths propuestos | Responsabilidad y vínculo contractual |
|---|---|---|
| Perfil/runtime | `integrations/hermes/onboarding-v4/SOUL.md`, `AGENTS.md`, `skills/*`, `profile.example.yaml` | Identidad y comportamiento versionados, skills/capacidades del perfil y configuración de ejemplo sin secretos. RC-001/RC-007. |
| Backend — contratos | `src/onboarding-v4/chat-contract.js` | Validación de envelopes, ámbito, contexto, evidencia, propuestas y selección explícita según CP2. RK-001, RC-003/RC-004/RC-005. |
| Backend — catálogo y acceso | `src/onboarding-v4/knowledge-catalog.js`; `knowledge-catalog.json` en almacenamiento privado fuera del árbol público | Validar catálogo, bindings de expedientes/proyectos/clientes, grants y fuentes; resolver el ámbito sin derivar acceso a proyectos del rol global V4. El JSON privado es configuración de operación, no un asset ni datos reales versionados. RK-001, RC-003. |
| Backend — orquestación | `src/onboarding-v4/chat-service.js`, `hermes-profile-client.js` | Resolver el ámbito autorizado, invocar el perfil efectivo, controlar ejecuciones y convertir resultados en respuestas/propuestas/eventos verificables. RC-001/RC-003/RC-004/RC-006/RC-007. |
| Mediador/runtime | `scripts/onboarding-v4-hermes-broker.py`, `scripts/onboarding-v4-hermes-worker.py` | Mediador privado sobre Unix socket y núcleo `AIAgent` programático del runtime fijado en CP2. Cargar explícitamente SOUL/skills del perfil y restringir capacidades a la solicitud autorizada. RC-001/RC-003/RC-006. |
| Backend — persistencia | `src/onboarding-v4/chat-store.js` | Sesiones, mensajes, ejecuciones, eventos y recibos aislados por actor/caso; recuperación e idempotencia. RC-006. |
| Backend — integración | `src/onboarding-v4/server.js`, `model.js`, `store.js`, `integrations.js`, `runtime-config.js` | Enlazar endpoints del CP2, identidad, aplicación de cambios y configuración con el dominio existente. Evitar duplicar reglas de revisión, permisos o escritura de expedientes. RC-005/RC-008. |
| Frontend | `public/onboarding-v4/chat.js`, `chat.css`, `app.js`, `index.html` | Launcher/popup, conversación, contexto visible, propuestas, selección/aplicación y sincronización sin pérdida de borradores. RC-002 a RC-006. |
| DevOps/runtime | `deploy/onboarding-v4-hermes.service.example`, `deploy/onboarding-v4-knowledge-catalog.example.json`, `scripts/onboarding-v4-hermes-preflight.js`, receta V4 vigente | Preflight, servicio dedicado, configuración privada fuera de Git, disponibilidad y publicación reversible. El ejemplo de catálogo contendrá únicamente datos sintéticos y documentará cómo cargar el archivo privado. RC-001/RC-008. |
| QA | `test/v4-chat-*.test.js`, `test/v4-hermes-profile.test.js`, fixtures sintéticos de soporte | Casos y niveles del plan de pruebas; nada de datos corporativos o respuestas de proveedor presentadas como fixtures reales. |
| Documentación | Carpeta de esta feature y `docs/onboarding-v4/` | Contrato, decisiones, trazabilidad, evidencia de CP4 y operación/cierre de CP5. |

`skills/*` comprende las skills concretas que describa CP2; no habilita cualquier herramienta instalada en el VPS. `profile.example.yaml` es una plantilla de configuración del producto, no una afirmación de que esa extensión/ruta sea el formato nativo exacto de todas las versiones de Hermes. La implementación deberá validar el mecanismo efectivo de selección del perfil en el runtime fijado por el contrato.

La integración prevista usa el núcleo Hermes programático del puente candidato sobre un mediador Unix propio; no presupone una API REST de sesiones disponible en la instalación actual. Solo V4 publica los endpoints de chat definidos en CP2. El navegador no accede a un endpoint Hermes genérico ni recibe una credencial del mediador.

## Orden de ejecución y pares de tareas

Ninguna casilla está hecha. Una tarea `-test` termina únicamente al observar RED por el comportamiento ausente o incorrecto; una tarea `-impl` termina al observar GREEN en la misma prueba y las regresiones pertinentes.

| Par | Tarea de prueba primero | Tarea de implementación | Capa y escenarios cubiertos | Dependencias |
|---|---|---|---|---|
| T01 | **T01-test:** escribir y observar RED en selección efectiva del perfil, detección de perfil ausente/ajeno y denegación de herramientas o argumentos no autorizados. | **T01-impl:** preparar SOUL, instrucciones, skills y cliente/preflight del perfil dedicado conforme al runtime de CP2; sellar el catálogo de herramientas de solo lectura y sus argumentos, sin herramienta de aplicar/escribir; informar capacidades y disponibilidad reales. | Runtime/backend; AC-CHAT-003, AC-CHAT-020. | CP2 e historia aprobados. |
| T02 | **T02-test:** demostrar acceso indebido o ausencia del orden primario/complementario con DS-CHAT-002/DS-CHAT-003 antes del resolver; cubrir grants ausentes/revocados aunque siga vigente el rol editor y bindings manual/Azure ausentes o contradictorios. | **T02-impl:** implementar knowledge-catalog.js y su configuración privada validada; resolver ámbito y fuente desde identidad, bindings y grants del servidor; aplicar RK-001 antes de consultar cada índice, grafo, memoria o repositorio. | Backend; AC-CHAT-001, AC-CHAT-002. | T01; catálogo y bindings definidos en CP2 y su contrato de dominio. |
| T03 | **T03-test:** comprobar RED para contexto capturado, evidencia incompleta, localizadores inválidos y envío automático de borrador. | **T03-impl:** validar manifiesto de contexto/fuentes y propuesta; registrar versión/hash/localizador/ámbito/cobertura; permitir únicamente la inclusión de borrador explícita que describa CP2. | Backend/frontend; AC-CHAT-007 a AC-CHAT-009, AC-CHAT-011. | T02. |
| T04 | **T04-test:** reproducir fuga de sesión, duplicación de solicitud/evento y pérdida de estado tras reinicio usando almacenamiento temporal. | **T04-impl:** implementar store de chat con sesiones por actor/caso/ámbito, journal de ejecuciones/eventos y recibos; recuperación de estados inciertos según CP2. | Backend/datos; AC-CHAT-004, AC-CHAT-014, AC-CHAT-018, AC-CHAT-019. | T02/T03. |
| T05 | **T05-test:** observar RED para consulta y órdenes completar/enriquecer sin modificación de la ficha, incluyendo caso manual y convergencia de los botones existentes con el chat. | **T05-impl:** conectar chat-service y las acciones documentales existentes con el mismo perfil Hermes V4 y las capacidades autorizadas; persistir respuestas/propuestas separadas; validar salida y registrar fallos/límites sin atribuir inferencia real a fixtures. | Backend/runtime; AC-CHAT-009 a AC-CHAT-011, AC-CHAT-020, AC-CHAT-023, AC-CHAT-026. | T01–T04. |
| T06 | **T06-test:** observar RED para aplicación exacta/idempotente, orden ambigua, propuesta obsoleta, permisos insuficientes y compatibilidad de propuestas anteriores; incluir selección incompleta de escenario/criterio nuevo, metadatos protegidos y evidencia externa incompatible con sourceRefs. | **T06-impl:** validar operaciones tipadas, defaults y dependencias; resolver IDs en servidor sin ampliar la selección; aplicar mediante el dominio V4 con orden humana explícita, hashes/versión y recibo, sin invocar al modelo. Conservar metadatos protegidos y evidencia externa en manifiesto/recibo sin falsear sourceSnapshots. Mantener el validador legado. | Backend; AC-CHAT-009, AC-CHAT-012 a AC-CHAT-016, AC-CHAT-020, AC-CHAT-027. | T04/T05; contrato de aplicación de CP2 y su contrato de dominio. |
| T07 | **T07-test:** crear pruebas Chrome RED del botón/popup, teclado, móvil y conservación del mensaje pendiente al renderizar/navegar. | **T07-impl:** construir chat.js/chat.css con contenedor y estado independientes de `#main`, estados accesibles, apertura/cierre y cabecera de contexto. | Frontend; AC-CHAT-005, AC-CHAT-006, AC-CHAT-007. | T03/T04; contratos HTTP/eventos disponibles. |
| T08 | **T08-test:** reproducir respuesta tardía en otro caso, borrador descartado, éxito prematuro y aplicación duplicada desde el navegador. | **T08-impl:** conectar progreso/propuestas/aplicación al popup y al estado V4; reutilizar aceptación de vistas y combinación de borradores; reconciliar por sesión, caso y versión sin recarga destructiva. | Frontend/backend; AC-CHAT-012, AC-CHAT-015, AC-CHAT-017 a AC-CHAT-019. | T05–T07. |
| T09 | **T09-test:** verificar RED de eventos repetidos, cambio de hash, capacidad ausente y agotamiento de presupuesto. | **T09-impl:** habilitar únicamente las automatizaciones y disparadores incluidos en CP2, con identidad, ámbito, idempotencia, límites y estado durable. Declarar pendiente la extracción/bóveda no integrada. | Backend/runtime; AC-CHAT-021 a AC-CHAT-023. | T04/T05; capacidades fuente realmente disponibles. |
| T10 | **T10-test:** recorrido integrado RED de consulta → propuesta → aplicación exacta → ficha actualizada, con dos personas/casos y conflicto concurrente. | **T10-impl:** resolver los defectos de integración sin debilitar expectativas; conservar roles, revisión funcional, preguntas ajenas y evidencia de origen. | QA/todas las capas; AC-CHAT-001, AC-CHAT-004, AC-CHAT-010 a AC-CHAT-018. | T01–T09. |
| T11 | **T11-test:** preflight y smoke en entorno sintético reproducen configuración/perfil/rutas incorrectos, cambio de revisión con jobs activos y reversión incompatible sin tocar producción. | **T11-impl:** completar receta, aislamiento y comprobaciones; exigir ausencia de jobs en curso para conmutar y probar reversión compatible del chat/resto de V4. Construir la revisión candidata y verificarla en el entorno previsto. | DevOps/runtime; AC-CHAT-024, AC-CHAT-025, AC-CHAT-028. | T10 y gates de calidad. |
| T12 | **T12-test:** ejecutar en la revisión candidata las verificaciones de publicación autorizadas por la entrega; registrar fallos reales si existen. | **T12-impl:** publicar únicamente la revisión aprobada cuando corresponda, corregir o revertir según evidencia y comprobar URL/SSO/perfil/chat/persistencia. Registrar límites de verificación y estado final. | DevOps/QA/documentación; RC-008. | CP4 válido y autorización de publicación aplicable; no se ejecuta en esta planificación. |

La publicación/configuración puras pueden usar una `Excepcion TDD` documentada en CP4 cuando no exista un comportamiento de código al que aplicar RED → GREEN. La excepción exige evidencia de validación; no permite inventar un fallo previo ni marcar una publicación como realizada a partir de una receta.

## Integración con V4 existente

- Mantener la identidad SSO y los permisos en servidor. Ni el perfil, ni el mensaje del usuario, ni una llamada de herramienta establecen roles.
- El catálogo privado aporta bindings y grants por proyecto; no se presupone que esos controles ya existan en el modelo actual ni se deducen del rol global editor. Cambios de catálogo obligan a revalidar el ámbito capturado antes de recuperar o aplicar.
- Reutilizar la revisión esperada, las reglas de edición/incorporación y los recibos del dominio. No introducir un escritor paralelo que eluda la serialización del expediente.
- Validar campos y filas con la allowlist tipada del contrato de dominio. Una dependencia de escenario no seleccionada impide guardar; no se incorporan otras operaciones de forma implícita. Metadatos protegidos permanecen bajo control del servidor.
- La evidencia de otra fuente autorizada conserva procedencia en manifiesto/recibo y vínculo al campo; no se transforma en snapshot Azure ni se inserta en sourceRefs cuando el dominio no la admite.
- Las herramientas del LLM son las de solo lectura definidas en el contrato, con nombres y argumentos validados. La aplicación nace en la UI autenticada y pasa por su endpoint; la skill correspondiente no concede una herramienta de escritura al modelo.
- No aplicar una respuesta textual como HTML o como código ejecutable; las acciones usarán el contrato estructurado validado de CP2.
- El panel vive fuera del render destructivo de `#main`, o tiene un mecanismo equivalente probado. La conversación, el compositor y los formularios de la ficha conservan estados separados.
- Para sincronizar una aplicación, reutilizar el flujo de aceptación de vistas y combinación de borradores. No hacer `reload` general ni reemplazar indiscriminadamente `state.draft`.
- Fijar cada respuesta/tarea al expediente y sesión de origen; navegar no cambia retroactivamente ese destino.
- La incorporación modifica los campos seleccionados, conserva trazabilidad y puede invalidar revisiones según las reglas existentes. No acepta funcionales ni completa pruebas por sí sola.
- Los botones existentes de Resumir contexto y Enriquecer funcional usarán el mismo perfil dedicado que el chat tras la conmutación. Las propuestas anteriores mantendrán su presentación y validación legadas; cambiar de perfil no convierte su evidencia en evidencia nueva.

## Límites y dependencias

El contrato inicial de chat debe poder responder sobre la ficha persistida y las fuentes actuales disponibles. La carga binaria, OCR, extracción amplia de Office y construcción completa de la bóveda siguen las entregas del plan general. No se anuncian como incluidas o activas simplemente por instalar un perfil.

El grafo global, las memorias generales de Hermes y los índices existentes no se conectarán indiscriminadamente. La recuperación necesita ámbito autorizado y procedencia antes de usarlos, incluso si ya están presentes en el VPS.

Se mantendrá el servicio documental compartido y V3 dentro de su alcance vigente, sin modificar su broker ni migrar sus memorias. Cualquier cambio necesario a módulos compartidos exige identificar impacto y ejecutar regresiones específicas; no se presupone que el bridge nativo candidato ya esté publicado o cubra el nuevo chat.

## Evidencia que deberá quedar en CP4/CP5

Para cada par: requisito/AC, prueba, comando, revisión exacta, salida RED, salida GREEN y límites. Para navegador: desktop/móvil, conservación de borradores, selección/aplicación y navegación concurrente. Para runtime: perfil efectivo, capacidades y evidencia de integración distinguida de simulación. Para publicación: revisión, configuración comprobada sin secretos, respaldo/reversión, smoke, resultado y operaciones realmente ejecutadas.

No hay evidencia RED/GREEN en este CP3 porque la implementación no ha comenzado. La validación documental de estos planes no sustituye el gate de historia, la aprobación CP2, TRUST 5 de código, UAT ni la verificación del proveedor real.
