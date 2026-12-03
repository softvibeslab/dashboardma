# Verificación de conexiones y llamadas Hermes

Fecha: 2026-12-01. Las inferencias reales usan el perfil configurado de V4, identidad sintética y almacén temporal. No se abren ni se escriben expedientes de producción. Los registros de pruebas no incluyen credenciales ni contenido del proveedor.

| Flujo desde Onboarding | Verificación | Resultado |
|---|---|---|
| Disponibilidad del perfil / capacidades | Socket y clave de la configuración real; `available()` | Disponible, perfil `onboarding-v4`, proveedor real, ask/propose/documentary/diagnose habilitados |
| Chat: propuesta funcional | HTTP local de V4 → perfil real; operación propuesta, adopción explícita y repetición idempotente | PASS; inferencia no modifica ficha, una adopción confirmada |
| Resumir contexto | `/ai/generate`, purpose summary; consulta del job hasta terminal | PASS con proveedor real |
| Enriquecer funcional | `/ai/generate`, purpose enrich; consulta de resultado | PASS con proveedor real, revisión humana requerida |
| Diagnóstico | `/diagnosis` → fuentes autorizadas → resultado | PASS con proveedor real; 14 fuentes leídas en fixture |
| Chat sobre pregunta | Mensaje con questionId → resultado → opción de copiar | PASS con proveedor real; respuesta no guardada automáticamente |
| Confirmación humana y reanálisis | Confirmar respuesta sintética → job automático | PASS; confirmación conservada |
| Analizar contexto y grafo | `/context/analyze` → job diagnóstico → `/context/graphs/:id` | PASS con proveedor real; grafo vigente y nodos presentes |
| Extracción de archivos | Comprobación del socket del extractor configurado | Disponible; servicio separado de Hermes. Esta comprobación real no sube documentos ni ejecuta OCR |
| Polling, eventos, cancelación, errores, aislamiento y conflictos | Suite de dominio/HTTP/navegador con fixtures | Evidencia en la regresión V4; no se interrumpen trabajos reales para simular fallos |
| UI de estados y adopciones | Navegador con frontend real y API sintética; diagnóstico, generación y adopción desde la aplicación | Indicador y registro basados en respuestas existentes; no hay nueva inferencia para explicar cambios |

## Lectura del indicador

- **Analizando / Trabajando:** tarea admitida o solicitud en curso; no implica éxito.
- **Terminado / Ver resultado:** job completado. Un resumen o enriquecimiento se presenta como propuesta por revisar.
- **Incorporación de cambios:** operación de guardado confirmada; compara la ficha previa con la respuesta guardada e informa secciones y preguntas nuevas.
- **Estado por confirmar:** respuesta de red incierta o fallo al consultar una tarea; no genera reintentos de escritura automáticos.
- **No se completó / Cancelado / Interrumpido / Contexto actualizado:** estado terminal informado por el servicio.
- La cabecera muestra la última comprobación de conexión con hora, no una promesa de disponibilidad permanente.

El indicador corresponde al requerimiento abierto. No reabre tareas históricas al entrar ni mezcla identidades. Un resultado tardío no sobrescribe tareas completadas. Al terminar un chat, se muestra la respuesta; al guardar una incorporación, se abre el registro factual. Si otro diálogo está abierto o se está editando fuera del chat, el aviso espera y conserva los borradores.

## Evidencia

- [Conexiones](evidence/live-connections.json).
- [Propuesta, resumen y enriquecimiento reales](evidence/real-profile.json).
- [Diagnóstico, pregunta y reanálisis reales](evidence/real-questions.json).
- [Análisis y grafo reales](evidence/real-graph.json).
- [Estados y recuperación](evidence/activity-green.log).
- [Navegador integrado](evidence/activity-integration-green.log).

Los tests reales verifican estas ejecuciones concretas; no garantizan futuras respuestas del proveedor ni sustituyen los estados y errores visibles en el producto.
