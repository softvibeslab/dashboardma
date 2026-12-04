# Validación real posterior a la publicación

**Estado actualizado — 2026-12-02:** el recorrido autenticado completó las ocho etapas de Hermes, la revisión e incorporación selectiva y un diagnóstico vigente. La [auditoría final](<../../../2026-12-02-v4-hermes-finalization-budget/evidence/live-run/README.md>) registra **14 comprobaciones PASS**. El bloqueo inicial de sesión Microsoft quedó resuelto; la aprobación del requerimiento y sus checkpoints sigue siendo humana.

## Resultado posterior verificado

- Caso en revisión 49 / versión funcional 7: pipeline **8/8** e incorporación de **0 campos, 5 apartados y 1 pregunta**.
- Las dos respuestas confirmadas anteriores permanecen idénticas y vigentes.
- Diagnóstico vigente **parcial**: 6 fuentes leídas, 5 parcialmente, 0 sin leer y 0 sin procesar dentro de su captura; sin preguntas nuevas. Esto no acredita lectura completa de todas las fuentes del requerimiento.
- Avance guardado: **Contexto 50% · Funcional 25% · Preguntas 66% · Revisión 20% · Entrega 0%**. Generar e incorporar no aprueba la historia ni completa sus pendientes.
- [Dashboard final](<../../../2026-12-02-v4-hermes-finalization-budget/evidence/live-run/qa-dashboard.html>) · [Resultado de las 14 comprobaciones](<../../../2026-12-02-v4-hermes-finalization-budget/evidence/live-run/final-audit.json>) · [Observaciones de la interfaz](<../../../2026-12-02-v4-hermes-finalization-budget/evidence/live-run/manual-ui-observations.json>).

## Auditoría inicial conservada

Las secciones siguientes describen el estado inicial del **2026-12-02T13:30:44.855Z**, revisión 36 / versión funcional 6. Entonces el recorrido estaba `blocked` por falta de sesión Microsoft, sin waiver. Se conservan la fecha, los resultados y el JSON originales como evidencia histórica; no representan el estado actual ni reabren el CP5 ya entregado del portal.

- [Dashboard QA autocontenido](qa-dashboard.html)
- [Resultado sanitizado](audit-readonly.json)
- [Script reproducible](audit-readonly.mjs)
- [Comprobación pública de la versión](public-smoke.json)
- [Disponibilidad de Hermes y extracción](service-health.json)

## Ejecución inicial observada

El 2026-12-02 se ejecutó el script por entrada estándar dentro del contenedor productivo de Onboarding V4. El identificador del caso se suministró en `AUDIT_CASE_ID`, fuera del archivo versionado. `resolveV4Runtime(process.env)` resolvió configuración y directorio de datos sin imprimir secretos.

No se creó servidor ni sesión. Las clases QuestionService, EcosystemService y ContextFileService se usaron mediante sus métodos de proyección/lectura sin llamar sus constructores: esos constructores recuperan trabajos y pueden escribir. El objeto de almacenamiento rechaza escrituras y el perfil rechaza generación. No se ejecutaron regresiones ni inferencias.

La proyección se calculó para el responsable configurado del caso, en memoria, para verificar las reglas de visibilidad; no representa una autenticación de navegador ni una acción de esa persona. Se incluyeron `questionWorkspace` y la comprobación de vigencia de `diagnosis` antes de calcular el progreso. Esto amplía la proyección de solo lectura realizada durante la publicación.

Resultado: **11 comprobaciones PASS, 0 FAIL**. El caso permanece en revisión 36, versión funcional 6, estado draft. Sus 508547 bytes y SHA-256 coinciden antes y después. El script tampoco mutó el objeto de caso en memoria.

## Hallazgos operativos iniciales

| Etapa | Completado | Requisitos completos | Bloqueantes pendientes |
|---|---:|---:|---:|
| Contexto | 50% | 2/4 | 2 |
| Funcional | 12% | 2/16 | 14 |
| Preguntas | 66% | 2/3 | 1 |
| Revisión | 20% | 1/5 | 4 |
| Entrega | 0% | 0/3 | 3 |

- Hay 54 fuentes seleccionadas: 53 registros Azure y un archivo agregado. Nueve adjuntos Azure no tienen lectura compatible; 45 fuentes están listas. El archivo agregado conserva cuatro fragmentos íntegros.
- Las dos preguntas existentes ya tienen respuestas confirmadas y responsable. Una es bloqueante y está resuelta. Deben conservarse; el 66% refleja un diagnóstico anterior obsoleto, no respuestas pendientes.
- No se ha generado ni incorporado ningún trabajo del pipeline Ecosistema en este caso. Existen un diagnóstico completado y tres fallidos históricos.
- El caso no tiene clasificación de proyecto (`project-unmapped`), tiene una sola persona elegible y carece de aprobador independiente configurado. El acceso del equipo y la aceptación son pendientes reales; no deben resolverse fabricando identidades o permisos.
- CP0 permanece draft y CP1–CP5 pending. Esto describe el requerimiento real, no reabre los checkpoints de construcción del portal.

## Recorrido previsto en la auditoría inicial

### Conexiones verificadas

Se repitieron diez comprobaciones públicas: página/configuración disponibles, acceso privado sin sesión rechazado y siete archivos servidos idénticos al commit publicado. Todas conservaron `Cache-Control: no-store`. El contenedor seguía saludable con la versión publicada.

La consulta de disponibilidad del perfil dedicado `onboarding-v4` respondió disponible, modo `real-provider`, con las capacidades de consulta, propuesta, documentos y diagnóstico. El servicio de extracción independiente también respondió disponible. Esto verifica transporte y capacidades declaradas; no es una nueva inferencia ni una extracción real. OCR/extracción binaria no corresponden al perfil Hermes: se realizan en el extractor separado. La salud del extractor no convierte los nueve adjuntos históricos sin lectura en fuentes leídas.

### Pendientes de acceso y revisión registrados entonces

Con sesión disponible: revisar cobertura, generar ocho etapas, revisar y elegir operaciones sustentadas, incorporar una selección coherente y verificar recibo. Preservar las respuestas confirmadas; actualizar diagnóstico y asignar únicamente nuevas decisiones según responsables reales. Resolver clasificación/acceso y aprobación independiente antes de revisión/entrega.

Una propuesta admite una sola incorporación, incluso parcial. Las operaciones `set` de listas reemplazan su contenido: comparar contra valores existentes. Usar revisión y hashes actuales; ante respuesta incierta recuperar el mismo identificador de solicitud.

CP3–CP5 admiten actualmente registro humano de repositorio/commit/rutas y evidencias; no ejecutan ni ingieren CI automáticamente. La evidencia de 461 pruebas del portal y el smoke de ocho etapas con expediente sintético permanecen separados de las pruebas del producto. Vincular el repositorio correcto y la ejecución verificable es la siguiente fase.

El [descubrimiento del producto](../../../2026-12-02-onboarding-v4-repository-evidence/evidence/repository-discovery.md) localizó seis repositorios y ramas relacionadas. Git CLI falló por autenticación, pero la alternativa REST con la conexión Azure existente confirmó los commits remotos y definiciones de pipelines de Web/MAUI. La existencia y cobertura de resultados CI se distingue de esa disponibilidad. El [intake de la conexión](../../../2026-12-02-onboarding-v4-repository-evidence/cp0-intake.md) conserva el alcance propuesto y las decisiones pendientes.

Las tres consultas de ejecuciones por definición y rama devolvieron HTTP 200 con lista vacía y sin continuación. No se encontró evidencia CI para esos commits en las definiciones consultadas. El repositorio de plantillas devolvió HTTP 404; su existencia/visibilidad y contenido no se pudieron confirmar. No se lanzaron pipelines ni se contó una definición habilitada como prueba aprobada.

## Privacidad y límites

La evidencia contiene conteos, categorías genéricas, estados y hashes de integridad. No contiene identificador del caso, nombres de personas/clientes, texto de fuentes, respuestas ni tokens. No se exportó el expediente generado; solo se comprobó que incluía los 24 apartados. La integridad antes/después acredita este intervalo de lectura; no es un bloqueo transaccional de otros usuarios.

El dashboard distingue el resultado posterior del registro inicial de sesión. Los once controles y los hashes siguientes pertenecen a esta auditoría histórica; los controles posteriores tienen su recibo enlazado arriba. PASS no equivale a aprobación humana ni cierre del requerimiento.

## Validación de los artefactos y TRUST 5

**Excepción TDD:** evidencia operativa, documentación y script de auditoría de solo lectura; sin cambios productivos.

| Pilar | Evidencia observada |
|---|---|
| Tested | Once comprobaciones de proyección/integridad, diez públicas y consulta de disponibilidad de dos servicios. Los pasos interactivos estaban pendientes en esta auditoría inicial; su resultado posterior se enlaza arriba. |
| Readable | Informe y dashboard en español; distinción entre hechos verificados, cobertura incompleta y decisiones pendientes. |
| Unified | Se usaron las proyecciones de dominio publicadas y el diagnóstico vigente/obsoleto; no se calcularon porcentajes con reglas alternativas. |
| Secured | Sin sesión creada, generación ni escrituras; hashes idénticos, evidencia anonimizada y referencias reales de repositorios en almacenamiento privado ignorado por Git. |
| Trackable | Resultados fechados, script reproducible, revisión/versión del caso, hash de integridad y versión pública verificada. |

`node --check` del script de auditoría, parseo JSON, validación estática de HTML y enlaces locales: aprobados. Gobierno estricto ejecutado para la iniciativa del portal con el perfil local: **PASS**, metodología completa y adaptadores sincronizados. El diseño de conexión a CI permanece en descubrimiento; no se declara historia LISTA ni CP2 aprobado para esa nueva integración.
