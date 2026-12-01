# Revisión del arreglo y seguimiento Hermes

Revisión de cierre por el agente principal. Los agentes de diagnóstico aportaron métricas y causa raíz; su revisión independiente de implementación no terminó por límite del servicio, por lo que no se presenta como aprobada.

- Layout: contexto y pregunta dentro del desplazamiento de conversación; wrap de cadenas largas, panel adaptable a altura y compositor/cerrar accesibles. Cinco viewports verificados en Chrome con geometría e hit testing.
- Resultados: actividad proviene de respuestas HTTP y jobs existentes. Generar no se confunde con incorporar; el resumen de guardado compara antes/después confirmados.
- Estado: trabajos no duplicados entre diagnóstico/grafo, resultados terminales no regresan por lectura tardía, red incierta separada de error confirmado.
- Aislamiento: estado por caso, limpieza y epoch por identidad, retorno tardío de otra identidad ignorado.
- Navegación: espera diálogos/edición, conserva borrador y evita reaperturas por polling. Una respuesta de chat abre en el texto de la respuesta.
- Seguridad: texto escapado, sin nuevos endpoints/permisos/dependencias. No se guardan credenciales ni imágenes de expedientes reales.
- API: observación de la respuesta existente; no se repiten escrituras, no hay inferencias para generar avisos. Pruebas reales aisladas del almacén productivo.
- Contrato: frontend exclusivamente. Nuevos metadatos de UI son locales y no cambian payloads entre capas.

Una prueba previa esperaba reabrir directamente el popup de propuesta en móvil después de incorporar. La nueva solicitud exige abrir Hermes con la explicación de esa incorporación. La prueba ahora verifica esa explicación, cierra Hermes como usuario y comprueba el mismo popup sin generar otra propuesta. Es actualización explícita de recorrido autorizado, no relajación del resultado esperado.
