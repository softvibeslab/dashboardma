# QA del dashboard candidato con entrada al onboarding real

**Fecha:** 8 de diciembre de 2026, America/Cancun. **Resultado:** PASS de interfaz documental. La regeneración final con recibo de publicación y UAT corresponde al cierre de la entrega.

Se utilizó Chrome DevTools, contexto aislado `dashboard-live-qa-20261208`, página 45, con red Offline. No se utilizó Chrome MA ni la sesión corporativa; tampoco se abrió el producto desde el CTA. Esta revisión no es una UAT productiva.

## Candidato comprobado

- Archivo: [dashboard.html](../../2026-12-08-enrich-agent-handoff/dashboard.html).
- SHA-256 del candidato: `066f21bb9c269093d740cb2872d3a2346e975b788a5ec77f7b9feca56a4820b1`.
- Tamaño: 1.724.770 bytes; 78 fuentes incluidas, 27 de la nueva feature.
- Estado mostrado: nueva release pendiente; métricas anteriores rotuladas como entrega enrich.
- [Resultados completos](dashboard-live-qa.json): 475/475 comprobaciones de escritorio y 16/16 móviles, sin fallos finales.

El enlace comprobado es exactamente `https://iamobilityappsinc.com/dashboard/onboarding-v4/?liveDemo=1#case/8b45be19-9fe9-432b-8924-fd40d5a92121/context`, con `target="_blank"` y `rel="noopener noreferrer"`. La revisión valida el destino y sus atributos; no afirma que se haya ejecutado el recorrido productivo desde ese enlace.

## Cobertura ejecutada

- Seis secciones visibles por turno y navegación correcta: Resumen, Recorrido, Arquitectura, Guion de demo, Evidencia y Materiales. Sin desbordamiento horizontal a 1440 × 1000 ni a 390 × 844.
- Ocho escenas del nuevo onboarding presentadas y diferenciadas del guion original de diez escenas. Cada escena del guion conserva título, acción y notas completas.
- Seis estados ilustrativos, cuatro nodos de flujo, cuatro pasos operativos y cinco nodos de arquitectura respondieron a la selección.
- Las 78 fuentes se abrieron individualmente: título, ruta, SHA-256, contenido completo, etiqueta histórica, enlace de descarga Blob/data y cierre del visor. Las ocho imágenes embebidas se decodificaron correctamente. No se ejecutó el contenido de los documentos.
- Búsqueda en título, ruta y contenido, filtro histórico, reinicio y estado sin resultados. Todas las referencias visibles resolvieron a fuentes incluidas; sin cachés ni bytecode en el inventario.
- Teclado real: flecha derecha avanzó la presentación; Escape salió y devolvió el foco. Escape cerró el visor y devolvió el foco al enlace de origen.
- Prototipo abierto sólo por acción explícita, con `sandbox="allow-scripts"`; iframe eliminado al cerrar. El prototipo sigue identificado como ilustrativo.
- En móvil: CTA dentro del ancho, visor contenido en la pantalla y cambio claro/oscuro correcto. Capturas de escritorio y móvil inspeccionadas visualmente en la herramienta; no se guardaron archivos de captura de esta revisión.
- Red observada: únicamente archivo local y recursos `data:`; cero solicitudes HTTP externas. Consola: cero errores o advertencias.

## Ajustes del arnés y corte final

Cuatro expectativas iniciales del arnés eran incorrectas: consultaban botones que el diagrama reemplaza al renderizar y suponían que la búsqueda se limitaba a la ruta. Se corrigieron para comprobar los elementos actuales y la búsqueda documentada por contenido. La ejecución final completa pasó; esos intentos no se presentan como fallos de la interfaz.

La emulación móvil recargó la página. Las comprobaciones finales de escritorio se repitieron y conservaron antes de cerrar el contexto.

Después de generar el candidato se corrigieron dos etiquetas del builder: `governance-initial.log` queda como **Histórico**, gate documental inicial superado por `governance-gate.log` PASS, sin atribuirle un RED de TDD; el wireframe se titula **diseño del recorrido**, sin afirmar una aprobación independiente. Ambas reglas pasaron la comprobación en memoria. La regeneración final incorporará estas etiquetas, nuevos recibos y esta acta; sus bytes y recuento serán distintos del candidato aquí identificado.

**Excepcion TDD:** documentación interactiva local y revisión de evidencia. Esta QA no sustituye los tests, gates ni UAT del runtime de V4.
