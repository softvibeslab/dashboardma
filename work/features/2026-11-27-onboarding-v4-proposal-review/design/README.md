# Diseño para revisión — archivos, URLs, grafo y propuesta

**Paquete v3 propuesto, sin implementación ni publicación.** Se confirmó incluir documentos digitales, OCR de imágenes/escaneos y URLs; falta aprobar este diseño completo.

Abrir [wireframes interactivos](wireframes.html). La demostración funciona localmente, usa datos ficticios y no consulta APIs, sitios ni archivos reales.

| Vista | Captura |
|---|---|
| Añadir archivos y URLs antes de generar | [Escritorio](screenshots/01-preparar-contexto-desktop.png) |
| Grafo y evidencia seleccionada | [Grafo](screenshots/02-grafo-contexto-desktop.png) |
| Resultado y puntos por área | [Popup](screenshots/03-resultado-preguntas-desktop.png) |
| Preparar contexto en móvil | [390 px](screenshots/04-preparar-contexto-mobile.png) |
| Asignar preguntas incorporadas | [Área y responsable](screenshots/05-preguntas-asignacion-desktop.png) |

[Diagramas del flujo, relaciones y secuencia](diagrams.md). [Historia](../../../stories/2026-11-27-onboarding-v4-proposal-review.md). [CP2](../cp2-spec.md). [Contrato de fuentes, OCR, URLs y grafo](../context-files-graph-contract.md).

Para recorrer la demostración: usar las tres pestañas, añadir una fila ficticia o URL de ejemplo, seleccionar fuentes, analizar contexto, generar, incorporar puntos y guardar asignaciones simuladas. La captura del grafo incluye una pregunta anterior ya asignada y un punto con área propuesta; la leyenda los distingue. En producción, esas acciones requerirán las autorizaciones y recibos descritos en CP2.

## Validación del artefacto

Excepcion TDD: diseño visual/prototipo descartable, sin código productivo. Se validaron 13 interacciones/condiciones en Chrome con perfil temporal aislado, sin errores JavaScript, solicitudes HTTP/HTTPS ni desbordamiento móvil. Evidencia: [preview-validation.json](preview-validation.json).

Capturas de escritorio1440×1200 y móvil390×2275. Revisión visual por agente de diseño y por agente raíz de preparación, grafo y asignación: contenido legible y estados distinguidos. Estas comprobaciones validan el prototipo; no prueban extracción, OCR, lectura de URLs o Hermes reales.

TRUST5 proporcional a diseño: Tested mediante evidencia del prototipo; Readable en español y con estados explícitos; Unified con las vistas actuales; Secured con datos ficticios y sin red; Trackable mediante historia, contrato, decisiones y cita de la preferencia de diseño en AGENTS.md. La validación completa de código/producción corresponde a CP4/CP5 después de aprobar e implementar.
