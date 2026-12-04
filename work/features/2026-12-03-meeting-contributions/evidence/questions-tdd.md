# Evidencia de preguntas, colaboración e invitados

Implementación local en `feat/v4-meeting-contributions-20261203`; contrato CP2 aprobado en el expediente padre. No hay envíos reales, proveedores, credenciales ni publicaciones. Datos de pruebas sintéticos. No commits desde este dominio.

## RED → GREEN observado

| Pares | Comando | RED observado | GREEN observado |
|---|---|---|---|
| Q01–Q02 | `node --test test/v4-meeting-question-contract.test.js` | El contrato rechazaba `questionId + propose`; faltaba proyección propuesta dirigida/historial. [Salida](questions-q01-q06-red.txt) | Conserva ID, respuesta, fundamento, autor, borrador e historial; invalida confirmación; rechaza operaciones fuera del destino. [Salida](questions-q01-q06-green.txt) |
| Q03–Q04 | `node --test test/v4-question-document-responses.test.js` | Faltaba el job/resultados y la revisión con guard de borrador. [Salida](questions-documents-red.txt) | Tres pruebas: coincidencia/ambigüedad/sin evidencia; lecturas ejecutadas; borrador con reemplazo explícito; UUID; resultado tardío obsoleto. [Salida](questions-documents-green.txt) |
| Q05–Q06 | `node --test test/v4-meeting-question-contract.test.js` | Faltaban coordinación y pendientes individuales con vencimiento. [Salida](questions-q01-q06-red.txt) | Fecha/zona sin invalidar aceptación; permisos, fechas inválidas y orden. [Salida](questions-q01-q06-green.txt) |
| Q07 | `node --test test/people-external.test.js test/people-v4-projection.test.js test/people-v4-integration.test.js` | `external.save is supported` era falso; no existían alta/desactivación. [Salida](questions-people-red.txt) | Alta, correo normalizado y único frente a Azure/externos, productor v2, desactivación; bindings Azure intactos; correo no proyectado. [Salida](questions-people-green.txt) |
| Q08–Q09 | `node --test test/v4-guest-access.test.js` | Aserción de enlace con `#token=` falsa; directorio v2 rechazado y coordinación externa no admitida. [Salida](questions-guests-red.txt) | Solo asignación individual; hash/expiración/rotación/revocación; borrador privado, envío atribuido pendiente de revisión, texto funcional intacto, cambio concurrente 409. [Salida](questions-guests-green.txt) |
| Q08 idempotencia | `node --test test/v4-guest-access.test.js` | Reutilizar el UUID de revocación para otra invitación no rechazaba (`Missing expected rejection`). [Salida](questions-guests-idempotency-red.txt) | Conflicto 409; no revoca otro enlace. Incluye HTTP y navegador. [Salida](questions-guests-idempotency-green.txt) |
| Q10 UI interna | `node --test test/v4-meeting-question-ui.test.js` | Faltaban controles de reformulación/documento/fecha y selector externo. [Salida inicial](questions-ui-red.txt), [selector](questions-collaboration-ui-red.txt) | Controles, filtro vencimientos, escape y enlaces solo de asignaciones guardadas. [Salida](questions-collaboration-ui-green.txt) |
| Q10 People navegador | `node --test test/people-external-browser.test.js` | Aserción `external creation is available`: false. [Salida](questions-people-ui-red.txt) | Chrome real: alta, publicación, desactivación, escape, desktop 1440 y móvil 390 sin desbordamiento. [Salida](questions-people-ui-green.txt) |
| Q11–Q13 | `node --test test/v4-question-notifications.test.js` | Evaluar no creaba las dos filas deduplicadas; faltaban estados/recibos. [Salida](questions-notifications-red.txt) | Dos workers; email/Teams independientes; unknown sin retry; simulación; pending-config; reinicio. Regresión añade confirmación antes del envío y retry seguro solo del canal no enviado. [Salida inicial](questions-notifications-green.txt), [regresión](questions-guest-outbox-regression.txt) |
| Q14 + fecha inválida | `node --test test/v4-meeting-question-contract.test.js` | Bandeja sin estados de canales; 30 de febrero se normalizaba a marzo. [Salida](questions-guide-calendar-red.txt) | Proyección reducida de ambos canales; sin receipt/destino; fecha imposible devuelve 400. [Salida](questions-guide-calendar-green.txt) |

La corrida inicial de invitados contiene errores secundarios de pruebas posteriores por la ausencia del enlace/resultado. Esos TypeError no se cuentan como evidencia RED: la evidencia válida es la aserción de URL ausente y el rechazo del comportamiento v2/coordination antes de implementarlos. Los escenarios posteriores se verifican en GREEN y regresión.

Se actualizaron dos expectativas antiguas en `v4-question-chat.test.js` que prohibían toda propuesta dirigida. CP2 la autoriza: ahora admiten `propose` en `questions`, y siguen rechazando otra sección o borrador funcional. La seguridad de una sola operación `set` a la pregunta enfocada se verifica en la suite nueva.

## Integración y visual

- [Regresión de preguntas/chat/guía/invitados](questions-regression.txt): suite completa dirigida, incluida revisión interna de aportación externa, encolado y navegador.
- [People completo](questions-test-people.txt): 30 pruebas, 30 PASS. [check:people](questions-check-people.txt) PASS.
- [Invitado en Chrome](questions-guest-browser.txt): flujo real HTTP de fragmento→sesión→preguntas; no texto del caso completo/otra pregunta; guardado privado, envío a revisión, 409 conserva texto, actualización explícita y revocación. Desktop 1440×900 y móvil 390×844; cero excepciones de runtime y cero scroll horizontal.
- Capturas sintéticas revisadas visualmente: [invitado desktop](guest-desktop.png), [invitado móvil](guest-mobile.png), [contacto desktop](external-desktop.png), [contacto móvil](external-mobile.png). El diálogo móvil tiene scroll vertical; las acciones siguen dentro del diálogo. No se presenta simulación como entrega externa.
- Excepcion TDD: HTML/CSS y adaptación visual de la página invitada son presentación; se validaron con navegador real. El adaptador de UI invitada se verificó por integración contra el servicio (no se atribuye una corrida RED separada a ese adaptador). Las reglas de acceso/mutación tienen RED de servicio y GREEN unitario/HTTP/browser.

## Interfaces para integración

- `questions.documents.start(caseId, actor, input)` y `.job(...)`: `kind: document-responses`; jobs en `questionWorkspace.jobs`, estados queued/in-progress/completed/obsolete/failed/interrupted. `.review(...)` acepta propuestas documentales y externas, copia al borrador del responsable y nunca confirma.
- `QuestionNotificationService`: `evaluate`, `dispatch`, `recover`, `retrySafe`, `reconcile`, `project`. Writer común de `CaseStore`; adaptadores/destinos inyectados; default disabled. El binding productivo no está incluido.
- `QuestionGuestService`: `invite`, `revoke`, `exchange`, `questions`, `respond`. Almacén privado `guest/invitations` y `guest/sessions`, 0600; token 256 bits con hash. `exchange` entrega el token de sesión únicamente al servidor para cookie restringida; la respuesta HTTP lo omite. `questions` nunca llama a `view` interno.
- `expectedQuestionVersion` público es un sello opaco SHA256 de texto/asignación/respuesta y versión, devuelto en `questionVersion`. El invitado lo devuelve sin interpretarlo: también detecta cambios de preguntas legacy sin contador administrado. El contador interno de `questionDetails.questionVersion` sigue siendo entero.
- People conserva Azure como productor de usuarios internos; `external.save`/`external.disable` son acciones del escritor canónico. `team-directory.v1` sigue válido; v2 añade `externalPeople` sin correo ni tid/oid inventados.
- El servidor debe quitar `questionDetails` (incluye borradores privados de invitados) y `questionNotificationOutbox` de la vista general. Se proyectan solo aportaciones enviadas y estados reducidos.

## Límites y dependencias

No hay configuración productiva de correo, Teams ni destino; no se usan credenciales ambientales como autorización. El worker debe invocarse explícitamente y conservar disabled hasta el binding de despliegue. Unknown requiere reconciliación o revisión y no se reenvía. El acceso invitado necesita que People publique v2 válido; no hay catálogo paralelo ni alta manual de roles. Proxy/cookies/rutas en el despliegue siguen dentro del gate del expediente padre; estas pruebas se ejecutaron en loopback local.

## Revisión independiente de integración y correcciones

La revisión de los hooks finales encontró seis defectos dentro del alcance aprobado. El PO técnico de la ejecución autorizó corregirlos sin cambiar los contratos:

1. Llevar una propuesta al borrador ignoraba una edición local sin guardar: el servidor guardaba la propuesta, la pantalla seguía mostrando el texto local y avisaba “copiada”. Ahora compara edición local, borrador persistido y propuesta; cancelar conserva todo, y confirmar consume solo la edición local revisada. Texto escrito durante la solicitud permanece como edición local y el aviso lo distingue.
2. `coordination` y `response-proposals/.../review` no usaban la recuperación de revisión obsoleta. Ahora un 409 `stale-revision` carga el estado vigente, conserva los formularios (incluidos varios invitados) y requiere repetir explícitamente la acción.
3. El filtro “Por revisar” estaba en la lógica de filtrado pero faltaba el control. Está integrado al manejador existente de filtros.
4. Un editor distinto del responsable podía descartar por API, pero la UI lo deshabilitaba. La proyección añade `canDismissResponses` con la misma regla backend (editor o responsable); copiar/confirmar sigue limitado al responsable.
5. Sin perfil Hermes, la proyección desactivaba toda la colaboración. Ahora fechas, invitados y revisión humana funcionan sin IA. Las acciones de IA quedan deshabilitadas. Las preguntas no administradas conservan el selector y acción de respuesta legacy hasta activar explícitamente seguimiento mediante borrador; la lectura no cambia versiones ni transforma respuestas antiguas en confirmadas.
6. La guía omitía una aportación pendiente en pregunta informativa sin fecha. La incluye como “Aportación por revisar” sin modificar el estado de confirmación.

**RED ejecutado:** [questions-integration-review-red.txt](questions-integration-review-red.txt), 13 tests, 4 fallos por aserciones (modal local ausente, workspace manual desactivado, filtro ausente y aportación informativa omitida). **GREEN:** [questions-integration-review-green.txt](questions-integration-review-green.txt), 13/13. Prueba navegador integrada: `test/v4-meeting-question-review-browser.test.js`.

La regresión general detectó que habilitar el workspace cambiaba la UI legacy. Se añadió prueba antes del ajuste: [questions-manual-legacy-red.txt](questions-manual-legacy-red.txt). [GREEN](questions-manual-legacy-green.txt): 6/6, incluida la prueba completa `v4-browser.test.js` de edición, respuestas, aceptación y entrega. No se ampliaron permisos backend.

Regresión final de integración: [questions-integration-regression.txt](questions-integration-regression.txt). `git diff --check` y `node --check public/onboarding-v4/app.js public/onboarding-v4/question-workspace.js` (cada archivo por separado) correctos.

**Superficie revisada:** rutas guest se ejecutan antes de auth interna y usan cookie propia Path guest; la cookie no autentica `/api`. El servidor elimina `questionDetails` y outbox bruto de la vista. El scheduler no inicia si `notifications.mode === disabled`; no hay proveedor inferido ni envío en las pruebas. Estos guards permanecieron intactos.

### Estabilización del fixture de recuperación 409

La suite global (`final-tests-v4.txt`, 631 tests) expuso una carrera del fixture navegador: incrementaba la revisión antes del POST, de modo que un GET incidental podía refrescar la UI y convertir el envío en válido. No era un fallo del comportamiento productivo.

Se cambió únicamente `test/v4-meeting-question-review-browser.test.js`: el fixture incrementa la revisión y devuelve 409 al recibir el próximo POST de coordinación mediante un flag consumible. Un GET intermedio explícito no consume ese rechazo. La prueba exige exactamente un rechazo, dos POST (el segundo solo por acción explícita) y la revisión recuperada en el reintento. El modal usa espera por estado, sin sleep fijo.

- [Ejecución dirigida](questions-review-fixture-deterministic.txt): 1/1 PASS.
- [Contención reproducida](questions-review-fixture-concurrent.txt): 8/8 ejecuciones PASS, hasta 4 Chrome concurrentes, perfiles aislados.
- `git diff --check`: PASS. Sin cambios de código productivo para esta estabilización.

### Carrera real de capacidades del chat

La suite global conservada en `integration-capability-race.txt` mostró que una comprobación de disponibilidad en segundo plano iniciada al abrir el caso podía finalizar después de la carga del popup y sobrescribir su respuesta más reciente. El chat terminaba deshabilitado aunque la carga nueva había verificado disponibilidad. La prueba aislada previa pasaba, confirmando la dependencia del orden de respuestas.

Se añadió `test/v4-chat-capability-order-browser.test.js` con promesas controladas: retiene el probe anterior, completa la carga nueva y libera el probe. **RED por aserción:** [questions-chat-capability-order-red.txt](questions-chat-capability-order-red.txt), botón deshabilitado indebidamente. `chat.js` ahora registra una secuencia de comprobación por expediente; las respuestas de disponibilidad anteriores no pueden reemplazar la comprobación más reciente. La prueba cubre ambos sentidos (indisponible→disponible y disponible→indisponible), y verifica envío/recepción cuando corresponde.

**GREEN y regresión:** [questions-chat-capability-order-green.txt](questions-chat-capability-order-green.txt), 18/18: orden de capacidades, flujo completo del chat, HTTP, layout móvil y preguntas. Sin cambios al servidor, permisos o modelo de preguntas. Sintaxis y `git diff --check` correctos.
