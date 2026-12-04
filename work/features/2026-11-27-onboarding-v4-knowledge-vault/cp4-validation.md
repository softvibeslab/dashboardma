# CP4 — validación del perfil y chat V4

Fecha: 2026-11-27. Historia: [onboarding-v4-hermes-chat](../../stories/2026-11-27-onboarding-v4-hermes-chat.md). Contrato: [CP2](cp2-spec.md), [dominio](chat-domain-contract.md). Aprobación textual registrada en historia/CP0.

## Evidencia TDD

| Par | Estado | Comando | Resultado observado |
|---|---|---|---|
| T01/T09 | RED | `node --test test/v4-chat-runtime.test.js test/v4-hermes-profile.test.js` | Cliente/perfil y frontera privada ausentes; [registro](evidence/runtime-red.txt). |
| T01/T09 | GREEN | mismo comando + `python3 test-support/v4_runtime_contract_test.py` | Perfil fijado, herramientas selladas, presupuestos y replay; [registro](evidence/runtime-green.txt). |
| T02/T03/T04/T06 | RED | `node --test test/v4-knowledge-catalog.test.js test/v4-chat-contract.test.js test/v4-chat-store.test.js` | 18 aserciones de comportamiento fallan por funcionalidad ausente; [registro](evidence/domain-tdd.txt). |
| T02/T03/T04/T06 | GREEN | mismo comando dentro de `npm run test:v4` | Acceso por ámbito, propuestas tipadas, metadatos, recibos y persistencia pasan; [suite](evidence/v4-suite-green.txt). |
| T05/T06/T10 | RED | `node --test test/v4-chat-http.test.js test/v4-profile-documentary.test.js` | Rutas 404 y adaptador documental ausente; [HTTP](evidence/http-red.txt), [documental](evidence/documentary-red.txt). |
| T05/T06/T10 | GREEN | mismo comando | 11 pruebas pasan: consultar/proponer/aplicar, privacidad, replay, obsolescencia, cancelación y manual; [registro](evidence/http-green.txt). |
| T07/T08 | RED | `node --test test/v4-chat-browser.test.js test/v4-chat-ui.test.js` | Launcher ausente; metadata en borrador; luego se detectó presentación prematura de propuesta; [registro](evidence/frontend-tdd.txt). |
| T07/T08 | GREEN | mismo comando en suite V4 | Chrome desktop/móvil, teclado, borrador, navegación, aplicación parcial y conflictos pasan; [registro](evidence/chat-browser-contract-green.txt). |
| Runtime final | RED | `python3 test-support/v4_runtime_contract_test.py` | Se aceptaba una cita documental sin lectura por herramienta; [registro](evidence/runtime-final-red.txt). |
| Runtime final | GREEN | mismo comando | Citas documentales deben estar leídas y autorizadas; socket obsoleto recuperable, activo/archivo conservados; [registro](evidence/runtime-final-green.txt). |

## Integración y límites de la evidencia

- [Chrome con HTTP real](evidence/chat-e2e.txt): navegador → servidor → almacenamiento real → propuesta → orden explícita → ficha guardada; resumen y enriquecimiento por el mismo adaptador. Solo inferencia simulada en esta prueba.
- [Runtime Linux nativo](evidence/runtime-native-fixture.txt): AIAgent real de Hermes fijado, tres intenciones, dos inferencias simuladas por recorrido y cero solicitudes al proveedor. Verifica siete propiedades de aislamiento. No equivale a inferencia real.
- [Proveedor real](evidence/runtime-real-smoke.txt): ejecución acotada separada, datos y usuario sintéticos, sin escribir expedientes de producción. Estado definitivo en CP5.
- `npm run check:v4`: sintaxis de módulos V4 y nuevos componentes; [salida](evidence/check-v4.txt).
- Pruebas de navegador usan perfil Chrome temporal propio. No prueban un inicio de sesión Azure humano; los controles HTTP SSO existentes y el smoke anónimo cubren autenticación técnica.
- El catálogo productivo se inicializa sin inventar clientes ni grants. En modo `project-unmapped` solo se admite la ficha y fuentes vinculadas de personas autorizadas en el caso. No hay consulta global ni conexión indiscriminada a repositorios/memorias existentes.
- Extracción binaria, OCR, grafo Graphify y bóveda completa no pertenecen a este incremento; los adjuntos sin texto se declaran sin procesar.

Excepcion TDD: archivos de configuración, documentación y ajustes de texto visual se validan mediante preflight, sintaxis, inspección y publicación reversible. No se fabrica un RED para despliegue. El recorrido integrado adicional se escribió después de las pruebas de comportamiento de sus componentes para comprobar la unión de capas.

## TRUST 5

- **Tested:** RED/GREEN anterior, suite V4 y navegador; límites de fixture/inferencia real diferenciados. Resultado final de proveedor y publicación en CP5.
- **Readable:** identificadores en inglés; comportamiento y documentación en español; adaptador documental separado del transporte nativo.
- **Unified:** aplicación por `applyAction` y serialización existente; recibo y caso en una escritura; mismas identidades SSO. V3 no se modifica.
- **Secured:** validación estricta de campos/operaciones, sesiones actor/caso, recaptura de permisos/versiones, fuente autorizada antes de cada resultado/aplicación, CSP local. Credencial solo en configuración privada del mediador/servidor; worker sin red, host HOME ni credenciales.
- **Trackable:** CP0–CP5, ADR-003, historia aprobada y evidencia versionada. Revisión publicada y respaldo en CP5.

## Corrección detectada por proveedor real

| Par | Estado | Comando | Resultado observado |
|---|---|---|---|
| Transporte documental | RED | `python3 test-support/v4_runtime_contract_test.py` | Stream válido con 500 tokens y metadatos SSE de más de 256 KiB rechazado como límite de salida; [registro](evidence/runtime-stream-red.txt). La primera prueba real confirmó `provider-output-limit`. |
| Transporte documental | GREEN | mismo comando | Se distingue presupuesto de transporte SSE (2 MiB) de la salida aprobada (2000 tokens, 32 000 bytes); [registro](evidence/runtime-stream-green.txt). |

La prueba integrada definitiva contra proveedor real se registra en [runtime-real-green.txt](evidence/runtime-real-green.txt). La primera falla no se presenta como éxito; permanece en [runtime-real-smoke.txt](evidence/runtime-real-smoke.txt) y [diagnóstico](evidence/runtime-documentary-diagnostic.txt). La recuperación del socket se verificó al reiniciar el nuevo servicio sin trabajos activos, sin tocar V3 ni el contenedor público V4.

## Resultado candidato

- Suite V4 final: **152/152 PASS**, sin omitidos.
- Sintaxis V4: PASS.
- Gobierno estricto e historia LISTA: PASS con índices compatibles con el verificador neutral; sin cambiar el contenido aprobado.
- Proveedor real: **PASS** para propuesta de chat, aplicación exacta/replay, resumen y enriquecimiento, siete comprobaciones de aislamiento. Cero escrituras en casos productivos. [Evidencia](evidence/runtime-real-green.txt).

El candidato queda validado para publicación autorizada. La validación de la URL pública y revisión de imagen se completa en CP5.

Validación posterior a la conmutación: URL pública, assets exactos, redirect Azure, configuración efectiva, preservación del caso existente y compatibilidad de datos para reversión pasan; detalles en CP5. La reversión se ensayó con archivos sintéticos, no deteniendo la versión pública.
