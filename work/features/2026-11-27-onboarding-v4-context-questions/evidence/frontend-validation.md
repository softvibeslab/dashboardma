# Evidencia frontend: contexto y preguntas

Implementación en `public/onboarding-v4/question-workspace.js`, `question-workspace.css`, `app.js`, `chat.js` e `index.html`. Las pruebas usan exclusivamente identidades y requerimientos sintéticos.

## Comportamiento implementado

- «Entender y enriquecer con IA» conserva el resumen de diagnóstico y tres vistas: Diagnóstico, Preguntas del equipo y Propuesta de enriquecimiento. La tercera conserva las herramientas documentales existentes.
- Contexto y la pestaña Preguntas muestran las mismas entidades e identificadores, con filtros compartidos. Área principal primero; sin membresía configurada se muestran Todas y «Sin área asignada». No se deduce área de roles.
- Conteo global y «Ver todas las bloqueantes» permiten consultar pendientes fuera del área visible. El coordinador asigna área/persona; la persona elegible puede tomar preguntas de su área según permisos del servidor.
- Las sugerencias se identifican como propuestas sin confirmar. `supported` muestra referencias; `hypothesis` advierte que la regla requiere validación; `unknown` indica que el equipo debe definirla.
- Usar una sugerencia o una respuesta de chat copia texto al borrador local. Guardar borrador y Confirmar respuesta son acciones separadas. Confirmar necesita respuesta y fundamento. El borrador local tiene aviso visible; el estado Confirmada corresponde a la decisión persistida, no al texto aún editado.
- Preguntas gestionadas conservan edición del texto/bloqueo en la ficha; asignación, borrador y confirmación usan sus rutas propias. La UI avisa de reconfirmación y distingue la confirmación anterior. Las respuestas legadas informan que la primera acción de gestión crea una versión funcional en preparación y requiere renovar la aceptación.
- El diagnóstico distingue fuentes leídas, parciales, disponibles sin consultar y sin procesar. No inventa porcentajes. Los candidatos requieren selección e incorporación explícita; un análisis anterior no permite adoptarlos.
- El polling de diagnóstico actualiza revisión y resultados, conservando formularios locales, foco, selección del texto y filtros. Conflictos funcionales siguen el comparador existente.
- Consultar a Hermes abre un foco por pregunta. El envío captura su ID antes de operaciones asíncronas y siempre usa `ask`, sin borradores funcionales. Respuestas tardías permanecen ligadas a la pregunta de origen; el historial de otra pregunta no se muestra bajo el foco actual. Los textos pendientes del chat se conservan por pregunta y para la conversación general.
- Llevar a mi borrador no guarda ni confirma. Reemplazar una respuesta local pendiente requiere una decisión explícita del usuario; cancelarla conserva el texto. La API vuelve a validar permisos al guardar/confirmar.
- Si `questionWorkspace.enabled` no está activo, se conserva la interfaz anterior.

## TDD y regresión

| Paso | Estado | Evidencia |
|---|---|---|
| Módulo de preguntas/diagnóstico | RED | `frontend-red.txt`: faltaba implementar el renderer, 5 fallos esperados |
| Módulo de preguntas/diagnóstico | GREEN | `frontend-unit-green.txt`: 5/5 iniciales |
| Integración en Contexto | RED | `frontend-browser-red.txt`: la tarjeta Q-Q no aparecía en el panel |
| Integración, filtros, adopción, borrador/confirmación y chat | GREEN | `frontend-browser-green.txt`: recorrido Chrome con contratos sintéticos explícitos |
| Polling mientras se edita una respuesta | RED | `frontend-poll-focus-red.txt`: foco del campo se perdía |
| Polling mientras se edita una respuesta | GREEN | `frontend-poll-focus-green.txt`: conserva respuesta, fundamento, foco y rango seleccionado |
| Cambio de pregunta durante creación de sesión | RED | `frontend-question-capture-red.txt`: enviaba Q-P en lugar del Q-Q capturado |
| Cambio de pregunta durante creación de sesión | GREEN | `frontend-question-capture-green.txt`: conserva Q-Q y aísla respuestas tardías |
| Regresión frontend | GREEN | `frontend-green.txt`: 31/31 pruebas, incluido flujo HTTP real con perfil nativo sintético |

Comando final ejecutado:

```sh
node --test test/v4-ui.test.js test/v4-context-ui.test.js test/v4-chat-ui.test.js test/v4-chat-browser.test.js test/v4-chat-e2e.test.js test/v4-question-workspace-ui.test.js test/v4-questions-browser.test.js
```

`v4-questions-browser` usa respuestas de protocolo simuladas para controlar concurrencia y observar que la UI no guarda al copiar. La validez de autorización, confirmación, vigencia y transiciones se prueba por separado en dominio/HTTP. `v4-chat-e2e` usa HTTP real y un perfil nativo sintético. Ninguna de estas pruebas afirma haber consultado documentos reales ni el proveedor de producción.

## Capturas para wiki/manual

- `screenshots/context-desktop-synthetic.png`: panel y preguntas en escritorio.
- `screenshots/context-mobile-synthetic.png`: adaptación móvil del panel, sin desbordamiento horizontal.
- `screenshots/questions-desktop-synthetic.png`: conversación contextual de pregunta en escritorio.
- `screenshots/questions-mobile-synthetic.png`: conversación móvil y copia al borrador.

Las capturas son ejemplos sintéticos. No contienen casos, nombres ni respuestas de clientes reales. La verificación visual confirmó paneles, tipografía, contraste de estados, controles de respuesta y popup móvil completos. El despliegue y su comprobación pertenecen a la evidencia de entrega principal.

## Ajuste final: responsables elegibles en preguntas nuevas

El selector de responsable de una pregunta manual nueva utiliza exclusivamente `team.eligibleActors`; si falta el nombre proyectado, lo resuelve en el directorio de identidades por ese mismo ID. No ofrece identidades sin acceso previo al proyecto. La interfaz legada desactivada conserva su renderer anterior.

- RED: `frontend-eligible-assignee-red.txt`, el selector incluía `restricted-user` fuera de la lista elegible.
- GREEN: `frontend-eligible-assignee-green.txt`, 21/21 unitarias de workspace e interfaz previa.
- Comando: `node --test test/v4-question-workspace-ui.test.js test/v4-ui.test.js`.

## Recuperación de revisión desactualizada

Las acciones de pregunta (`draft`, `confirm`, `assign`, `claim`) y la generación de propuestas detectan `409/stale-revision`, cargan la vista vigente y conservan los borradores locales. La persona debe revisar el contexto y volver a pulsar la acción: no se repite ningún POST, no se confirma una respuesta y no se crea otro `executionId` automáticamente. Si existen cambios funcionales incompatibles, se abre la comparación existente. Si falla la recarga, el aviso informa que los borradores siguen disponibles.

La recuperación de IA mantiene además el tipo de ayuda elegido (`summary`/`enrich`). El test de concurrencia escribe una guía mientras el POST está pendiente y verifica que sobrevive a la recarga. El siguiente clic explícito usa la revisión actual y un ID de ejecución nuevo.

`questionWorkspace.canEditQuestions` controla editar texto/bloqueante, añadir y guardar preguntas. La respuesta asignada mantiene sus permisos independientes. Si el campo no existe, se conserva el comportamiento compatible anterior.

| Comportamiento | RED | GREEN |
|---|---|---|
| QA guarda respuesta con revisión cambiada por otro actor; vista se actualiza y conserva respuesta/fundamento | `frontend-stale-question-red.txt` | `frontend-stale-question-green.txt` |
| Permiso de edición de preguntas independiente de canEdit genérico | `frontend-stale-question-red.txt` | `frontend-stale-generation-green.txt` |
| Generación recibe 409; recupera vista/guía/tipo y espera otro clic | `frontend-stale-generation-red.txt` | `frontend-stale-generation-green.txt` |

Comando de validación dirigida: `node --test test/v4-question-workspace-ui.test.js test/v4-ui.test.js test/v4-questions-browser.test.js` (23/23). Regresión final en `frontend-final-green.txt`.

Resultado final observado tras estas correcciones: **33/33 pruebas frontend pasan**, sin excepciones de navegador. `node --check` y `git diff --check` de archivos frontend pasan.
