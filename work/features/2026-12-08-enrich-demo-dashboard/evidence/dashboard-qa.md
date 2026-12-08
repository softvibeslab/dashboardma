# Validación del dashboard de demo

**Fecha:** 8 de diciembre de 2026. **Resultado del dashboard original:** PASS.

Resultado del corte anterior a la entrada del onboarding real: **303/303** comprobaciones de escritorio con **51 fuentes incluidas** y **10/10** comprobaciones móviles. Gobierno estricto del marco con perfil del producto: PASS. Estos resultados no se extienden automáticamente a la ampliación descrita al final.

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

## Ampliación del dossier: onboarding real

Se añade una entrada explícita al mismo caso autorizado con `liveDemo=1`, ocho pasos y referencias al [FTD del nuevo recorrido](../../2026-12-08-live-demo-onboarding/ftd.md). El inventario incluye sus documentos, logs, JSON, diagramas y capturas sin sustituir las evidencias anteriores. RED histórico, preflight y recibo de release tienen significado separado.

La generación final y la comprobación en navegador del dossier ampliado están pendientes del corte final de evidencias. El onboarding productivo tiene sus propios tests, gates, release y UAT; el PASS documental anterior no los sustituye. Las métricas publicadas de la entrega enrich permanecen rotuladas con ese alcance.

Preparación verificada sin regenerar el HTML: Python compilado en memoria y JavaScript de la plantilla analizado con `vm.Script`, PASS; 35 referencias curadas y cinco referencias estáticas resueltas; 43 hashes de artefactos originales idénticos al inventario anterior. El inventario en memoria contenía 77 archivos, 26 de la nueva feature, en este corte previo a release; puede crecer con el recibo y la UAT. Enlaces relativos de los documentos, clasificación de RED/preflight, exclusión de cachés y `git diff --check`: PASS.

La entrada V4 conserva el UUID/hash y los parámetros existentes, añade `liveDemo=1` mediante `URLSearchParams` y rechaza dominios distintos, HTTP, credenciales en URL, UUID inválido y destinos fuera de las pestañas existentes. El enlace mantiene `_blank` con `noopener noreferrer`; la CSP conserva `connect-src 'none'`.
