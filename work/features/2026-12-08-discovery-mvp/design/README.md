# Diseño del MVP de Discovery

**Estado:** diseño propuesto previo al código, derivado del [contrato CP2 aprobado](../cp2-spec.md). Las imágenes usan datos sintéticos y no describen una publicación realizada. La autorización y trazabilidad viven en la historia y CP2; estos archivos no afirman una aprobación independiente del wireframe.

[Wireframe de escritorio](wireframe-desktop.svg) · [Wireframe móvil](wireframe-mobile.svg) · [Diagrama de flujo y relaciones](flow.md).

## Tres pasos

| Paso | Qué ve la persona | Acciones explícitas | Estado visible |
|---|---|---|---|
| Equipo | Áreas participantes y responsables sugeridos mientras el reporte se prepara. | Añadir o retirar una fila y guardar participación con permisos de coordinación. | Fase real de generación; participación guardada o edición pendiente. |
| Preguntas | Primero las preguntas exactas de una versión; después una pregunta incorporada por vez. | Revisar e incorporar el lote, responder, guardar borrador, confirmar, asignar/tomar o invitar. | Procedencia, responsable actual, confirmación, espera externa y revisión pendiente. |
| Resumen | Participación, preguntas y pendientes operativos del expediente. | Volver a preguntas, abrir planeación, abrir Hermes o volver al dashboard. | Decisiones que faltan, sin confundir recorrido con aprobación. |

El escritorio incluye cuatro vistas porque el paso Preguntas tiene dos momentos: selección previa y trabajo individual. El móvil muestra los tres pasos principales y las variantes de selección, invitación y estados. No se añade un cuarto paso al producto.

## Comportamientos que el diseño hace explícitos

1. **Equipo durante la carga.** Guardar participación usa su revisión independiente. No cambia el contenido analizado, permisos, directorio ni preguntas. Área y persona son sugerencias para la coordinación posterior. La publicación del reporte no interrumpe una edición abierta.
2. **Selección ligada al reporte exacto.** Se muestra versión y enlace al origen. Antes de la primera incorporación se confirma vigencia y permiso; máximo 40 seleccionadas y un lote por versión. Preguntas equivalentes reutilizadas conservan sus respuestas. Después se muestra el mapping vigente y se continúa con las preguntas actuales, sin tratar las propias respuestas como un reporte obsoleto.
3. **Una pregunta a la vez.** Respuesta y fundamento permanecen juntos. Guardar borrador y confirmar son acciones distintas. Asignar o tomar utiliza permisos existentes y nunca aplica silenciosamente al responsable sugerido del paso Equipo.
4. **Un enlace personal por persona.** Se elige un contacto externo activo, se guardan sus preguntas invitadas mediante coordinación y se muestra el alcance conocido de este caso. El aviso adicional dice: «El enlace también permite consultar otras preguntas a las que esta persona ya esté invitada». Crear uno nuevo advierte que revoca los anteriores de esa persona. La caducidad conserva el límite existente de siete días. La creación y copia son explícitas; no hay envío automático ni un enlace por pregunta.
5. **Revisión de aportaciones externas.** Una respuesta recibida se etiqueta Pendiente de revisión. Llevar a mi borrador o descartar no equivale a confirmar. Los pendientes externos permanecen visibles y permiten volver al resumen/dashboard sin esperar.
6. **Planeación con Hermes.** El resumen abre la planeación existente o prepara una consulta contextual. Abrir Hermes no envía mensajes, cambia planeación ni aprueba el requerimiento. La persona decide si envía la consulta desde el chat existente.

## Estados y continuidad

El encabezado conserva el paso actual y «Cerrar y retomar». Los contadores se derivan de estados reales: incorporada, asignada, confirmada, espera externa y revisión pendiente. No se inventa un porcentaje de carga ni se declara un expediente completado por visitar pantallas.

Sin preguntas se ofrece consultar fuentes y continuar al resumen. Sin permiso se explica el motivo y se mantiene la lectura autorizada. Error de snapshot/hash, fallo de generación o versión no incorporable no se sustituyen por otra propuesta. Ante error de guardado o conflicto se conservan texto y selección; no se reintenta una escritura automáticamente.

Cerrar o cambiar de paso respeta la edición pendiente y los controles existentes. Retomar reconstruye acciones guardadas del mismo ámbito. El asistente no compite con chat, diálogos ni borradores; la guía anterior queda disponible como consulta manual y la demo de ocho escenas sigue siendo una presentación distinta.

## Estilo y accesibilidad

Se reutiliza la paleta de V4: tinta `#182033`, texto secundario `#526178`, acción `#1d4ed8`, fondo `#f2f6fb`, superficies blancas y borde `#bfcee3`; Segoe UI/sistema y radios de 8–15 px. Los estados usan texto además del color.

Los controles principales tienen al menos 44 px de altura. El móvil se diseña a 390 px, en una columna y sin tablas horizontales. Preguntas largas, avisos de alcance y errores deben envolver su texto. Foco visible, etiquetas de campo, Escape y retorno al control de origen conservan los patrones del producto; ninguna acción depende de coordenadas.

## Archivos y validación del diseño

- `wireframe-desktop.svg`: Equipo; selección exacta; pregunta individual e invitación; resumen; estados vacío/error/acceso.
- `wireframe-mobile.svg`: tres pantallas de 390 px y variantes de selección, invitación, error y revisión externa.
- `flow.md`: flujo principal, vínculos entre datos y reglas de continuidad.

**Excepcion TDD:** artefactos de diseño estáticos, sin código productivo. Se valida sintaxis SVG/XML, destinos relativos y consistencia con CP2 antes de entregarlos. Los tests de comportamiento comienzan con la implementación bajo los pares de tareas de CP3.
