# Contexto, grafo y revisión de propuestas V4

Publicado en V4 el 2026-11-27. Entrega: [CP5](../../work/features/2026-11-27-onboarding-v4-proposal-review/cp5-closure.md); evidencia: [CP4](../../work/features/2026-11-27-onboarding-v4-proposal-review/cp4-validation.md). Diseño aprobado: [wireframes](../../work/features/2026-11-27-onboarding-v4-proposal-review/design/wireframes.html) y [diagramas](../../work/features/2026-11-27-onboarding-v4-proposal-review/design/diagrams.md).

## Preparar la propuesta

1. Abre el requerimiento en V4 con Microsoft y entra en Contexto.
2. Usa **Adjuntar archivos** para cargar documentos al expediente. También puedes registrar una URL con nombre y después solicitar **Capturar**. Registrar el enlace por sí solo no lee su contenido.
3. Revisa el estado de cada fuente: lista, parcial, sin texto, requiere acceso, fallida o interrumpida. La barra de carga refleja bytes enviados; la extracción/OCR informa únicamente las unidades disponibles del trabajo real.
4. Selecciona las fuentes que deseas incluir y guarda la selección. Las versiones anteriores conservan sus originales. Reemplazar un archivo o actualizar una URL crea una versión nueva.
5. Pulsa **Analizar contexto**. Revisa fuentes, fragmentos, hallazgos y preguntas en el grafo o en la lista accesible. Al abrir una fuente aparecen sus fragmentos; selecciona uno para leer su texto y localizador.
6. Elige **Resumir contexto** o **Enriquecer funcional** y pulsa **Generar propuesta**. Para incorporar un resumen revisado al enriquecimiento, primero debes revisar la última versión contra su fuente. Cambiar fuentes invalida su vigencia.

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

Aplicar `deploy/onboarding-v4-context.override.yml` antes de `onboarding-v4-people-directory.override.yml`. Ambas imágenes deben corresponder al mismo commit de entrega. Verificar salud del extractor antes de cambiar V4. Mantener el volumen de datos y las rutas privadas existentes; el rollback cambia imágenes y conserva los datos actuales.

El despliegue requiere comprobar trabajos de archivos, diagnósticos, documental, chat y Hermes en reposo, respaldar el volumen y configuración privada, comprobar hashes y salud, y verificar que Equipo, V2 y V3 no se reiniciaron. Los comandos y resultados exactos se registran en el expediente de la entrega.
