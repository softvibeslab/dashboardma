# Validación del dashboard de demo

**Fecha:** 8 de diciembre de 2026. **Resultado:** PASS.

Resultado final: **303/303** comprobaciones de escritorio con **51 fuentes incluidas** y **10/10** comprobaciones móviles. Gobierno estricto del marco con perfil del producto: PASS.

## Comprobaciones ejecutadas

- JavaScript de la plantilla: `node --check`, PASS. Builder Python compilado en memoria, PASS.
- Chrome con el archivo local y emulación de red Offline: seis rutas, seis estados ilustrativos, cuatro nodos del flujo, cuatro pasos operativos y cinco nodos de arquitectura.
- Diez escenas del guion: texto íntegro, avanzar/retroceder, límite de última escena y notas visibles/ocultas.
- Evidencia: catálogo completo, búsqueda por contenido, estado sin resultados, filtros por categoría e histórico. Cada fuente se abrió y se comparó con su contenido embebido completo, hash, ruta, descripción y estado.
- Visor: fuentes como texto, descargas con Blob/data URL y retorno del foco al cerrar. Escape real del navegador cerró el diálogo y devolvió el foco.
- Presentación: flecha derecha real avanzó de escena 1 a 2; Escape salió y devolvió el foco al botón de presentación.
- Prototipo: iframe creado sólo por acción explícita, sandbox `allow-scripts`, contenido simulado identificado y destrucción del iframe al cerrar.
- Escritorio 1440 × 1000 y móvil 390 × 844. Las seis rutas móviles sin desbordamiento; modal visible, tema oscuro y estados del recorrido correctos.
- Sin recursos HTTP automáticos y sin errores/advertencias de consola en la ejecución observada.

Resultados detallados: [escritorio](browser-desktop.json), [móvil](browser-mobile.json).
Capturas inspeccionadas: [resumen](dashboard-desktop.png), [flujo](dashboard-flow.png), [móvil](dashboard-mobile.png).

## Notas del arnés

Una comprobación inicial buscaba una frase en `body.textContent` e incluía el código del propio script; se corrigió para consultar elementos reales `.source-missing`. No fue una falla de la interfaz. La emulación de red se aplicó de nuevo después de recargar, antes de comprobar offline. La salida final se conserva en los JSON enlazados.

El dashboard muestra un corte documental del 8 de diciembre, no consulta el estado productivo en vivo. Las 694 pruebas y 7 comprobaciones de publicación pertenecen al producto original y se enlazan con sus evidencias; no se presentan como nuevas ejecuciones de esta entrega.

**Excepcion TDD:** documento interactivo local, sin modificación al runtime ni a los datos del producto. La verificación proporcional está ejecutada y registrada.
