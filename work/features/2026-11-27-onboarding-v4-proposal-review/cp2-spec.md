**Aprobación v3:** «hazlo» — PO solicitante, conversación Codex 2026-11-27, después de presentar diseño y contrato. Las notas previas se conservan como línea base; implementación autorizada.

# CP2 — Propuesta de contrato v3

**Status:** approved.
**Feature:** onboarding-v4-proposal-review
**Product:** dashboardma
**Owner:** Product Owner solicitante
**Date:** 2026-11-27
**Historia:** work/stories/2026-11-27-onboarding-v4-proposal-review.md

Este documento propone contratos nuevos; no describe capacidades ya desplegadas. La revisión v3 incorpora el anexo normativo `context-files-graph-contract.md` y los diseños `design/wireframes.html` y `design/diagrams.md`, con OCR y URLs solicitados explícitamente. No habilita CP3 hasta aprobación citable y gate de historia LISTA. La versión del paquete (v3) no equivale a la versión de las schemas API propuestas.

## 1. Problema y resultado

La generación documental queda indicada por una línea y el resultado largo dentro de la página. El usuario requiere agregar y analizar archivos propios, conectarlos mediante un grafo al contexto y después generar con seguimiento visible, popup y revisión por área/asignación. Se entregará un resultado reabrible con puntos seleccionables que se incorporan como las mismas preguntas gestionadas del expediente.

## 2. Flujo y requisitos funcionales

- REQ-001: conservar selección Resumir/Enriquecer, preview y envío explícito. Incluir resumen revisado solo aparece para Enriquecer; mantiene la validación actual de fuente/versión/hash.
- REQ-002: conservar executionId antes del POST y seguir ese trabajo con la lectura actual del caso. El estado se muestra durante la ejecución, incluso con conflictos locales sin resolver. No mezclar actualizaciones con el guardado de la ficha.
- REQ-003: mostrar in-progress/completed/failed/obsolete/interrupted en español. Tiempo transcurrido desde `at` es tiempo, no porcentaje. No afirmar fases de lectura/validación no informadas por el servidor. Error de red significa estado desconocido, no fallo confirmado de Hermes.
- REQ-004: abrir el resultado completed una sola vez para la ejecución iniciada en esa pestaña y mismo caso; propuesta identificada por proposalId/executionId. Con otro modal/chat móvil/visor activo, diferir y mostrar disponibilidad sin sustituirlo. Navegación a otro caso no abre un resultado ajeno. Ver resultado permite reapertura explícita e historial.
- REQ-005: mostrar Resultado y Puntos por revisar, con fuentes/límites y estado de propuesta. Los puntos pertenecen a la salida de esa misma generación, agrupados por área activa o Sin área, con filtros Todas/Mi área/área. Mantener texto IA como propuesta pendiente de revisión.
- REQ-006: incorporar explícitamente un lote de puntos seleccionados en preguntas gestionadas del expediente. Mostrar cuáles son nuevas o reutilizadas; no copiar automáticamente el resto del resultado ni confirmar respuestas.
- REQ-007: tras incorporar, usar las mismas tarjetas/estado de pregunta y endpoints existentes para área/persona, bandeja, toma y navegación a Preguntas. Permisos existentes se mantienen.
- REQ-008: preservar borradores, selección, foco, scroll y reanudación del resultado; no generar ni adoptar de nuevo como consecuencia de polling o refresh.
- REQ-009: admitir archivos propios antes de generar, conservar original y versiones dentro del caso y mostrar transferencia real, duplicados y errores.
- REQ-010: analizar PDF/texto/Office y OCR de imágenes/escaneos mediante extracción aislada; producir fragmentos con página/sección/celda/región y cobertura explícita. Identificar texto obtenido mediante OCR y sus advertencias reales, sin confianza inventada.
- REQ-011: representar el contexto como grafo y lista equivalente: fuentes/versiones, fragmentos, hallazgos, puntos/preguntas y asignaciones. Distinguir procedencia registrada y relaciones propuestas por IA.
- REQ-012: usar ese grafo y un índice textual de fragmentos para recuperar evidencia autorizada al enriquecer; enviar una captura fija de fuentes/versiones seleccionadas dentro de los presupuestos actuales. El grafo no sustituye las fuentes.
- REQ-013: nuevas versiones o exclusiones actualizan dependencias y obsolescencia de propuestas, grafo y confirmaciones, preservando historial.
- REQ-014: controlar tamaño, tipo, extracción fallida/cifrada/parcial, desconexión y reinicio sin anunciar lectura completa ni reintentar inferencias inciertas automáticamente.
- REQ-015: validar autorización por caso antes de archivos, fragmentos, nodos/aristas y resultados; no exponer metadatos de otros casos ni ejecutar contenido activo de archivos.
- REQ-016: añadir URLs como fuentes; capturar contenido accesible HTML o documentos directos, extraer/OCR según tipo, conservar URL original/final, fecha, huella y fragmentos citables. No rastrear el sitio completo ni usar credenciales V4/Azure en otros destinos.
- REQ-017: actualizar captura de URL explícitamente; guardar versión nueva si cambia, reflejar obsolescencia y conservar historial. Un enlace protegido/no disponible muestra su estado y no se cuenta como leído. Validar destino y redirecciones en el lector de servidor según anexo.

El anexo de archivos/grafo concreta APIs, selección y captura de versiones que amplían los payloads documentales de este contrato. Estos campos deben integrarse a preview/generate/diagnosis, a los hashes de vigencia y a las dependencias de preguntas; no basta con dibujar las relaciones en frontend.

## 3. Contrato documental V4 v2 propuesto

Nueva schema `onboarding.v4.profile-documentary.v2`, exclusiva de V4. Versiones anteriores conservan validadores y lectura. No modificar el contrato compartido V2/V3.

Toda generación v2 obtiene contexto mediante `catalog.capture(...,{caseOnly:true})` y revalida acceso antes de guardar/adoptar. El resumen completo y sus puntos se generan en la misma llamada con ese contexto; no se añadirá una segunda llamada para clasificar. La guía humana y el resumen revisado conservan su carácter derivado, sin convertirse en evidencia independiente.

Mantener las formas de salida summary/enrich existentes; añadir `output.reviewPoints`, de 0 a 6 elementos:

```json
{
  "target": "criterion:0",
  "areaId": "qa",
  "reason": "Confirmar el número de intentos permitido.",
  "blocking": false
}
```

`target` referencia un campo de la propia salida: `need`, `scope:N`, `criterion:N`, `ambiguity:N`, `question:N`, `constraints` o `limitation:N`, según propósito y existencia. `need` corresponde a businessNeed en summary y context en enrich. Indices enteros desde cero; targets inexistentes/duplicados inválidos. `areaId` es null o un ID de área activa suministrada al modelo; no puede crear áreas. `reason` es texto de 1–400 caracteres. `blocking` booleano; el prompt pide reservar true para decisiones que impiden avanzar y no para cualquier recomendación.

El servidor crea `proposal.reviewPoints` canónicos:

```text
{id, target, kind, text, questionText, reason, areaId, blocking, sourceRefs}
```

- `id`: derivado estable de proposalId y target; el modelo no decide IDs.
- `kind`: question/criterion/ambiguity/need/scope/constraint/limitation derivado de target.
- `text` y `sourceRefs`: extraídos del campo validado, nunca enviados libremente por el cliente.
- `questionText`: texto original si kind=question; en otros tipos, `Revisar: ` más el texto. Esta transformación queda visible antes de incorporar.
- Campo sin referencias explícitas conserva lista vacía y UI «Sin referencia adicional»; no inventar citas.
- Los puntos se ligan a outputHash, functionalBinding, sourceHash, derivados, directorio y contexto compartible. Guardar revisión del directorio usado; un cambio requiere revalidar áreas antes de adoptar.
- Los presupuestos de entrada/salida e inferencias actuales no aumentan. Los puntos referencian texto, sin duplicarlo en la salida del modelo. Salida inválida produce fallo explicable, no clasificación ficticia.

El punto expresa algo que revisar, no una respuesta confirmada. `suggestion` de la nueva pregunta es unknown; no fabricar respuestas a partir del texto del punto.

## 4. Adopción HTTP y persistencia propuestas

Base existente `/dashboard/onboarding-v4/api`.

```text
POST /cases/:id/ai/review-points/adopt
{
  expectedRevision: integer,
  clientRequestId: UUID,
  proposalId: string,
  outputHash: string,
  selection: [pointId]
}
-> 200 vista completa actual, incluida la proyección autorizada del recibo
```

Exact fields; selección única, no vacía, máximo seis y perteneciente a esa propuesta. No admitir texto, usuario, área ni URL arbitrarios en este endpoint. Autenticación/Origin, ámbito del expediente, rol editor, autoría de propuesta y validadores vigentes antes de toda mutación. La elegibilidad de asignación se verifica separadamente por los endpoints actuales.

Operación serializada y atómica:

1. Resolver recibo idempotente vigente por actor, caso y clientRequestId; mismo payload devuelve resultado actual autorizado; otro payload con mismo ID produce409. No repetir diagnóstico o adopción al reenviar.
2. Verificar expectedRevision, schema v2, outputHash/derivados íntegros, fuente y contexto vigentes, directorio y puntos canónicos.
3. Preparar candidatos para el núcleo de `applyQuestionAction(...adopt...)`: questionText, reason, área propuesta, blocking, referencias compartibles; suggestion unknown.
4. Adoptar el lote una vez. Duplicados exactos normalizados reutilizan ID; preguntas gestionadas conservan su responsable, respuesta, confirmación e historial. Preguntas nuevas quedan sin persona y en el área sugerida o Sin área. Legadas se activan con el comportamiento vigente del dominio; no borrar su respuesta previa.
5. Guardar en la misma escritura un recibo aditivo `proposalReviewAdoptions` con actorId, proposalId, outputHash, selection, mapping de pointId→questionId y created/reused, clientRequestId, fecha y revisión. Límite coherente con los 100 recibos de adopción existentes; rechazar desbordamiento con mensaje.
6. Conservar eventos e invalidación funcional actuales; el reanálisis posterior usa la automatización existente sin nueva generación documental ni bucles. Un fallo del reanálisis no deshace la incorporación guardada.

GET de caso proyecta recibos visibles para su autor junto a su propuesta; después de compartir, los demás autorizados ven las preguntas mediante questionWorkspace, no el historial privado de propuestas de otro actor.

Después del lote la versión funcional cambia. El recibo permite reabrir y asignar los puntos incorporados; los restantes no se pueden adoptar desde una propuesta obsoleta. No se introduce una excepción silenciosa para adopciones incrementales. La UI informa «Los puntos seleccionados ya están en Preguntas; genera una propuesta nueva para revisar el contexto actualizado».

Errores:401 autenticación,403 permisos,404 entidad inaccesible según política actual,400 selección/carga inválida,409 revisión/propuesta/directorio/recibo incompatible y límites; errores proveedor durante generación conservan códigos actuales. El cliente mantiene selección/borradores ante conflicto y requiere una decisión explícita para reintentar.

## 5. Asignación e identidad compartida

Reutilizar `/questions/:qid/assign`, `/claim`, `/draft`, `/confirm` y la proyección `questionWorkspace`. Solo coordinador asigna; solo personas ya elegibles, áreas activas o conservación explícita de una archivada según reglas existentes. Sin responsable individual queda bandeja de área. Una sugerencia IA no concede roles ni asigna automáticamente a una persona.

Popup y página comparten estado por caseId/questionId. Evitar dos formularios editables simultáneos del mismo recurso y restauración de foco por un selector global ambiguo. Las selecciones de puntos se guardan por caseId/proposalId; las respuestas/asignaciones por pregunta. El diálogo muestra cambios concurrentes y el conflicto vigente sin sobrescribir texto local.

El wireframe ofrece Guardar asignaciones para varias tarjetas. Su implementación usa las acciones existentes por pregunta en secuencia, con la revisión devuelta por cada guardado; muestra resultado por tarjeta y conserva las pendientes ante fallo/conflicto. No se promete una operación de lote atómica ni se repiten automáticamente acciones ya guardadas. Puede detenerse en el primer conflicto y permitir reanudar explícitamente lo pendiente.

## 6. Requisitos no funcionales

- NFR-001: diálogo de 390 px y escritorio, teclado, Escape, foco contenido/restaurado y aria-live para estado; no renderizar repetidamente todo el contenido durante polling.
- NFR-002: conservar límites nativos actuales: entrada real40KB, salida2000 tokens/32KB, tres inferencias, cuatro herramientas y deadline60s por ejecución nativa. No inventar SLA global: enriquecer puede incluir diagnóstico previo.
- NFR-003: un ID por acción explícita; ante respuesta POST perdida consultar el mismo ID, no enviar una nueva inferencia automática. Persistencia de seguimiento en sesión del navegador sin tokens ni contenido privado extra.
- NFR-004: frontend conserva borradores; backend conserva revisión optimista y escritura/recibo atómicos. Estado de ejecución observable separado de aplicación de vista funcional.
- NFR-005: compatibilidad aditiva; propuestas v1 siguen visibles con acciones previas válidas, sin fabricar puntos por área. La asignación desde este nuevo flujo requiere una propuesta v2.

## 7. Seguridad

Superficie nueva de escritura y datos compartidos: validar fuente, ámbito, autoría, rol y hashes en servidor; revalidar antes de persistir. Capturar caseOnly antes de inferir. Mantener código externo escapado como texto y CSP actual. No copiar prompts, tokens ni contenido real a logs/evidencias. Mantener aislados borradores y conversaciones privadas. Pruebas negativas de IDs cruzados, ACL revocada, salida manipulada, área retirada, replay diferente y referencias privadas.

## 8. RACI y capas

Accountable: PO solicitante. Responsible: backend/frontend/QA con Codex. Consulted: seguridad por proyección compartible y permiso de adopción. Informed: operación del producto. Capas del perfil: backend Node ESM, frontend HTML/CSS/JavaScript.

## 9. Repo Paths y decisión

Backend: `src/onboarding-v4/profile-documentary.js`, `server.js`, `question-service.js`, `question-state.js`, `knowledge-catalog.js`, núcleo existente `question-workflow.js`; módulos V4 de archivos, extracción, fragmentos y grafo según anexo. Frontend: `public/onboarding-v4/app.js`, `context.js`, `question-workspace.js`; controles de archivos, grafo/lista y módulo/estilo de diálogo. Pruebas: `test/v4-proposal-*.test.js`, archivos/grafo y regresiones generación/preguntas. Manual: `docs/onboarding-v4/wiki/user-guide.md`, referencia técnica.

Decisión propuesta ADR-007: resultados documentales compartibles v2 y puntos como preguntas gestionadas, sin colección paralela. Detalle en `adr-007-proposal-review-points.md`.

## 10. Pruebas y criterios

Los AC-01…AC-20, ESC-01…ESC-19 y DS-01…DS-11 de la historia son parte del contrato v3; todos aprobados por el posterior «hazlo». La decisión de formatos/OCR y de incluir URLs está confirmada en Q-02. Trazabilidad:

| Requisito | Criterios | Prueba prevista |
|---|---|---|
| REQ-001 | AC-10 | proposal-history-and-reviewed-summary |
| REQ-002/003 | AC-01, AC-07 | proposal-generation-progress-and-terminal-states |
| REQ-004 | AC-02, AC-08 | proposal-modal-drafts-navigation-focus |
| REQ-005/006 | AC-03/04/06 | proposal-points-adoption-idempotency |
| REQ-007 | AC-05/07 | proposal-point-assignment-permissions |
| REQ-008, NFR-001/004 | AC-08 | proposal-modal-drafts-navigation-focus |
| NFR-003/005 y seguridad | AC-06/09 | proposal-points-adoption-idempotency; proposal-history-and-reviewed-summary |
| REQ-009/010 | AC-11/12 | context-file-ingestion-and-extraction |
| REQ-011/012 | AC-13/14 | evidence-graph-navigation-and-retrieval |
| REQ-013 | AC-15 | context-file-version-dependencies |
| REQ-014/015 | AC-16/17 | context-file-limits-and-isolation |
| REQ-010 | AC-18 | context-image-and-mixed-pdf-ocr |
| REQ-016/017 | AC-19/20 | context-url-capture-and-versioning |

TDD RED→GREEN por comportamiento; ejecutar `npm run check:v4`, `npm run test:v4`, navegador sintético, TRUST5 y gobierno estricto antes de cierre. Si se publica, actualizar solo V4 con respaldo/drenaje/rollback y comprobación pública; documentar por separado qué fue validado mediante sesión humana y qué mediante pruebas técnicas.

## Gate CP2 → CP3

- [x] Requisitos, diseño textual, contratos y datos simulados propuestos.
- [x] Trazabilidad de criterios y pruebas previstas; revisión técnica independiente.
- [x] Decisión de formatos/OCR y URLs: «1,2 y tambien links o urls».
- [x] Aprobación explícita del PO del paquete v3 con wireframes y diagramas: «hazlo».
- [ ] Historia LISTA y verify-story PASS.
- [ ] CP3 con pares de tareas y evidencia TDD antes de implementación.

## Acceptance Criteria

Los criterios AC-01 a AC-20 de la historia aprobada son normativos para esta entrega; están trazados por los REQ de este documento y sus escenarios de validación.

## Corrección de presentación y selección explícita

La solicitud posterior del PO y su aplicación se concretan en [compact-context-correction.md](compact-context-correction.md). Prevalece en altas nuevas y presentación compacta; mantiene APIs, permisos y selección existente.
