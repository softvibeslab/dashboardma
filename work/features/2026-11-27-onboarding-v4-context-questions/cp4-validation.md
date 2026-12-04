# CP4 — validación del diagnóstico y preguntas por área

Fecha: 2026-11-27. Historia aprobada: [expediente](../../stories/2026-11-27-onboarding-v4-context-questions.md). Contrato [CP2](cp2-spec.md), decisiones [ADR-004](adr-004-question-confidence.md). Evidencia de implementación en worktree aislado sobre 44d0bc0.

## Evidencia TDD

| Par | Estado | Comando | Resultado observado |
|---|---|---|---|
| T01/T02 | RED | `node --test test/v4-question-domain.test.js` | Ausencia inicial de funciones de directorio/gestión; [dominio](evidence/domain-red.txt). Casos posteriores de invalidación por evidencia, cola de área, legado y revisión de directorio también se reprodujeron antes de corregir. |
| T01/T02 | GREEN | `node --test test/v4-question-domain.test.js test/v4-model.test.js test/v4-chat-contract.test.js test/v4-knowledge-catalog.test.js` | Asignación previa, toma exclusiva, draft separado, confirmación, versionado, legado y hashes; [registro](evidence/domain-green.txt). |
| T03 | RED | `node --test test/v4-diagnosis.test.js test/v4-diagnosis-runtime.test.js` | Servicio/intent diagnóstico ausentes; [contrato](evidence/diagnosis-red.txt), [runtime](evidence/diagnosis-runtime-red.txt). |
| T03 | GREEN | mismo comando y regresiones del perfil/documental | Diagnóstico tipado, IDs estables, fuentes leídas, snapshot estable y protocolo separado; [registro](evidence/diagnosis-green.txt). |
| T04/T07 | RED | `node --test test/v4-questions-http.test.js` | Las rutas de diagnóstico/asignación/confirmación respondían 404; [registro](evidence/http-red.txt). |
| T04/T07 | GREEN | mismo comando | Recorrido diagnóstico → adopción → asignación → borrador → confirmación → reanálisis; replay, carreras, permisos y fallo seguro; [registro](evidence/http-green.txt). |
| T05 | RED | `node --test test/v4-shared-context.test.js` | Captura compartida leía un documento privado del catálogo antes de filtrar; [registro](evidence/shared-context-red.txt). |
| T05 | GREEN | mismo comando | Ninguna lectura externa en modo compartido; [registro](evidence/shared-context-green.txt). |
| T06 | RED | `node --test test/v4-question-workspace-ui.test.js` | Renderizador ausente; [registro](evidence/frontend-red.txt). |
| T06 | GREEN | mismo comando y Chrome con protocolo simulado | Orden por área, filtros, fuente parcial, estados y acciones; [unitarias](evidence/frontend-unit-green.txt). Capturas en [screenshots](evidence/screenshots/). |

El mock HTTP se corrigió para incrementar la revisión del catálogo al añadir lectores y declarar toolTrace de lecturas ejecutadas. Es una corrección de fixture para cumplir contratos existentes; no rebaja expectativas de autorización ni procedencia. La primera ejecución exploratoria del navegador falló por un selector del harness y no cuenta como RED de producto; la evidencia funcional distingue esa corrección.

Excepcion TDD: documentación, mockup y configuración se validan mediante revisión, sintaxis, preflight y publicación observable. Las pruebas integradas adicionales verifican la unión de capas tras los pares RED/GREEN de sus componentes, sin inventar una fase RED.

## TRUST 5

- **Tested:** pruebas negativas y positivas de dominio, HTTP, proveedor simulado, navegador y regresión V4. Proveedor real separado con datos sintéticos y almacén temporal; los resultados definitivos se añaden al cierre.
- **Readable:** módulos separados para estado de preguntas, flujo, trabajos y contrato de diagnóstico. Interfaz y guías en español; identificadores en inglés.
- **Unified:** identidades SSO y CaseStore serializado existentes; la aprobación funcional sigue en el dominio V4. No se crea otra lista de preguntas ni se escribe desde el modelo.
- **Secured:** directorio explícito, elegibilidad calculada antes de asignar, borradores solo del responsable, pregunta/chat vinculados y citas leídas. Captura compartida se limita al caso y fuentes vinculadas; no hereda historial privado general ni concede permisos de proyecto.
- **Trackable:** historia LISTA, CP0–CP5, ADR, recibos idempotentes, hashes/versiones y evidencia enlazada. Manual y referencia técnica preparados en Markdown para futura wiki.

## Límites de verificación

Los usuarios, proyectos y documentos de pruebas son sintéticos. Chrome automatizado usa perfil temporal; no inicia una sesión Azure humana. La membresía real por área queda pendiente de datos del equipo: no se infiere del rol. Los adjuntos sin extracción siguen marcados sin procesar; este incremento no implementa la bóveda/OCR/Graphify pendiente del plan general.


## Revisiones finales de componentes

- [Dominio y compatibilidad](evidence/domain-validation.md): primera adopción de gestión, claves heredadas como `constructor`, fuentes retiradas y monotonicidad del directorio.
- [Interfaz y navegador](evidence/frontend-validation.md): foco/cursor conservados al consultar trabajos, borradores por pregunta y captura de destino antes de crear sesión. Una respuesta tardía no se copia a otra pregunta.
- Chat centrado en pregunta y lecturas ejecutadas: [RED chat](evidence/question-chat-red.txt), [RED lectura](evidence/diagnosis-executed-reads-red.txt), [GREEN combinado](evidence/question-chat-diagnosis-green.txt).
- [Gobierno estricto](evidence/governance.txt): PASS usando el paquete neutral como raíz de gobierno y el expediente del producto como feature; no se guardó documentación del producto en el marco.


| Revisión | RED | GREEN |
|---|---|---|
| Recibo durable offline / identidad de trabajo | [jobs-replay-red](evidence/jobs-replay-red.txt): replay devolvía 503 y actores compartían ID de trabajo | [HTTP](evidence/http-green.txt): replay sin inferencia nueva y trabajos por actor |
| Repetición de adopción | [automatic-replay-red](evidence/automatic-replay-red.txt): repetir recibo relanzaba diagnóstico fallido | [HTTP](evidence/http-green.txt): una ejecución automática por contenido/actor; nuevo intento manual explícito |
| Borrador durante propuesta | [documentary-draft-red](evidence/documentary-draft-red.txt): metadata privada volvía obsoleta una propuesta válida | [HTTP](evidence/http-green.txt): cambios operativos no invalidan contenido funcional; siguen comprobándose fuentes, guía y decisiones |
| Acceso al editar preguntas | [question-scope-red](evidence/question-scope-red.txt): edición/retirada/revocación por ruta funcional permitidas sin acceso previo | [question-scope-green](evidence/question-scope-green.txt): guard de actor y destino antes de mutación, con compatibilidad de otros campos |

El fixture de lectura completa HTTP declara todos los IDs efectivamente entregados por su `authorized_context` simulado. Una captura disponible pero no consultada se registra como parcial; las pruebas de diagnóstico cubren este caso por separado.

## Resultado candidato

- Suite V4 final: **225/225 PASS**, cero omitidos; [registro completo](evidence/v4-suite-green.txt).
- Navegador: 33/33 comprobaciones de interfaz y regresiones; [registro](evidence/frontend-final-green.txt). Conflictos 409 de preguntas e IA refrescan versión conservando borradores y requieren un nuevo clic humano; [evidencia](evidence/frontend-stale-generation-green.txt).
- Carrera al terminar generación: [RED](evidence/generation-race-red.txt) → [GREEN](evidence/generation-race-green.txt). Una lectura anterior al commit se vuelve a leer antes de etiquetar el trabajo como interrumpido; una interrupción real tras reinicio se conserva sin reintentar.
- Diagnóstico obligatorio y cobertura no leída: perfil disponible sin capacidad de diagnóstico ya no permite saltar el paso previo a enriquecer. Una fuente disponible que no se consultó fuerza resultado parcial. [Pruebas combinadas](evidence/question-chat-diagnosis-green.txt).
- Sintaxis y gobierno estricto: PASS. Proveedor real y publicación se verifican en CP5; estos resultados locales no los sustituyen.
