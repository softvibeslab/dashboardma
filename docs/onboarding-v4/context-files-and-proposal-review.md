# Contexto, grafo y revisión de propuestas V4

Publicado en V4 el 2026-11-27; lista compacta y selección explícita corregidas el mismo día. Entrega: [CP5](../../work/features/2026-11-27-onboarding-v4-proposal-review/cp5-closure.md); evidencia: [CP4](../../work/features/2026-11-27-onboarding-v4-proposal-review/cp4-validation.md). Diseño de la corrección: [wireframe compacto](../../work/features/2026-11-27-onboarding-v4-proposal-review/design/compact-context.html) y [flujo](../../work/features/2026-11-27-onboarding-v4-proposal-review/design/compact-context-flow.md).

## Preparar la propuesta

1. Abre el requerimiento en V4 con Microsoft y entra en Contexto.
2. En **Adjuntos de Azure**, pulsa **Abrir** para consultar el archivo en el visor existente. La lista reúne solo los adjuntos; comentarios y campos permanecen en la información de Azure. Si hay muchos archivos, desplázate dentro de la lista.
3. Debajo, **Añade fuentes al requerimiento** permite **Adjuntar archivos** o **Añadir enlace**. El archivo se lee automáticamente; registrar una URL no consulta la red: pulsa después **Leer enlace**.
4. Cada fuente nueva muestra nombre, estado y **Agregar al contexto**. Una carga nueva no se envía a Hermes hasta que pulses esa acción. Después muestra **En contexto** y **Quitar del contexto**, que conserva el original. Las selecciones anteriores siguen vigentes. Reemplazar una fuente elegida conserva su incorporación con la versión nueva; reemplazar una fuente excluida mantiene su exclusión.
5. Abre **Detalles** para versiones, descarga y cobertura/OCR; **Formatos y límites** contiene las restricciones de lectura. Los errores y trabajos activos continúan visibles. **Ver grafo** abre la evidencia y **Analizar contexto** actualiza su análisis.
6. Elige **Resumir contexto** o **Enriquecer funcional** y pulsa **Generar propuesta**. Para incorporar un resumen revisado al enriquecimiento, primero revisa la última versión contra su fuente. Cambiar el contexto seleccionado invalida su vigencia.

Una fuente extraída no significa que Hermes haya leído todos sus fragmentos. La cobertura distingue lo disponible, recuperado y leído. Si la selección contiene fuentes incompletas, la persona debe aceptar explícitamente trabajar con cobertura parcial. El análisis conserva esa limitación.

Si cambias de requerimiento mientras cargas varios archivos, el lote se detiene y muestra los pendientes; vuelve al requerimiento original para seleccionarlos de nuevo. Si la respuesta de una carga es incierta, consulta las fuentes antes de volver a adjuntarla.

## Revisar y asignar

La generación muestra el estado registrado de Hermes. Puedes continuar trabajando; el resultado de esa ejecución se abre una vez al terminar en la pestaña que la inició. Si otro diálogo está abierto, queda disponible para abrirlo después. **Ver resultado** permite reabrirlo.

El popup presenta el resultado y los puntos por revisar, agrupados por área propuesta. Selecciona los puntos que necesitas e incorpóralos a **Preguntas**. Cada punto crea o reutiliza una pregunta, sin confirmar una respuesta ni aceptar el funcional. Después asigna área y persona con el mismo flujo de Preguntas. Las asignaciones pendientes se conservan si un guardado encuentra conflicto.

Después de incorporar puntos, la propuesta deja de corresponder al contexto funcional vigente. Los puntos ya incorporados siguen disponibles para asignar; genera una propuesta nueva para incorporar otros puntos con el contexto actualizado. Las propuestas antiguas sin clasificación por área continúan visibles con sus acciones anteriores.

## Leer el grafo

Las relaciones continuas representan procedencia o asignaciones guardadas. Las discontinuas representan citas o áreas sugeridas por IA. Una cita no certifica que una conclusión sea correcta. Las personas aparecen por asignaciones humanas guardadas, nunca por una inferencia de Hermes.

El grafo histórico es inmutable. Cambiar preguntas o asignaciones produce una proyección nueva y puede dejar la inferencia anterior obsoleta. El aviso **Grafo anterior** indica que se necesita analizar el contexto para actualizar la inferencia. La lista y el grafo se paginan; reducir el dibujo no recorta el conjunto de fragmentos que se puede recuperar.

## Formatos y alcance

- Texto UTF-8: TXT, MD, SQL, CSV y JSON.
- Documentos: PDF, DOCX y XLSX. Las fórmulas se leen como texto; no se ejecutan ni recalculan.
- OCR español/inglés: PNG, JPEG, WebP y páginas PDF sin texto nativo utilizable. No describe imágenes ni interpreta diagramas sin texto.
- URLs públicas HTTP/HTTPS: HTML legible o descarga de un formato compatible. No ejecuta JavaScript de la página ni utiliza cookies o credenciales corporativas. Un enlace que requiere iniciar sesión queda marcado **Requiere acceso**.

Por expediente: 20 fuentes propias entre archivos y URLs, 60 versiones/capturas, 200 MiB de originales. Cada original admite hasta 20 MiB. La extracción se limita a 500.000 caracteres/2 MiB de texto y 800 fragmentos. PDF: hasta 200 páginas, con OCR de hasta 50 dentro del presupuesto de 120 segundos; extracción total hasta 180 segundos. La cobertura registra lo omitido.

Los adjuntos Azure conservan el visor existente y el texto extraído por su intake. Esta entrega no descarga automáticamente sus PDF, Office o imágenes para OCR. Puedes cargar una copia explícitamente como fuente propia de V4.

## Operación

El [control de salida de red](context-egress.md) agrega reglas por IP de contenedor al capturador V4, independientes del filtro de URL de la aplicación. Conserva las reglas ajenas y usa un recibo privado para reaplicación/rollback.

El nuevo servicio `onboarding-v4-extractor` comparte originales de V4 en solo lectura y responde por socket Unix privado. Se ejecuta sin red, sin credenciales y sin privilegios, con un trabajo activo, límite de 512 MiB, una CPU y temporales de 256 MiB. El servidor V4 valida hashes, pertenencia al expediente y permisos antes de servir originales o publicar la extracción.

La cola de archivos es acotada. Una interrupción marca el trabajo como interrumpido; no repite automáticamente una captura o inferencia. El reintento de extracción fallida es una acción explícita. Una URL se vuelve a capturar como versión nueva.

El origen público de V4 queda denegado como destino de captura. `V4_CONTEXT_URL_DENIED_HOSTS` agrega hosts de administración/servicios separados por coma; se conserva explícitamente en el archivo privado de despliegue y no se envía al navegador.

Aplicar `deploy/onboarding-v4-context.override.yml` antes de `onboarding-v4-people-directory.override.yml`. Para cambios del runtime, ambas imágenes deben corresponder al mismo commit de entrega. La corrección de UI/selección ce3534d conserva el extractor ee15c66 sin reiniciarlo: el preflight verifica que su código, dependencias y configuración no cambiaron, y fija su imagen en un override privado. Verificar salud del extractor antes de cambiar V4. Mantener el volumen de datos y las rutas privadas existentes; el rollback cambia imágenes y conserva los datos actuales.

El despliegue requiere comprobar trabajos de archivos, diagnósticos, documental, chat y Hermes en reposo, respaldar el volumen y configuración privada, comprobar hashes y salud, y verificar que Equipo, V2 y V3 no se reiniciaron. Los comandos y resultados exactos se registran en el expediente de la entrega.
