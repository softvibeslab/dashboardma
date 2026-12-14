# ADR — Presentación vigente de asignaciones sobre reportes guardados

**Estado:** propuesto, sujeto al alcance y aprobación de CP2
**Fecha:** 2026-12-04

## Contexto

Los reportes existentes guardan HTML autocontenido con hash. El tablero de responsables ya es dinámico: consulta la API compartida y no constituye una asignación congelada dentro del artefacto. Se necesita ocultar filas sin WBS en el reporte actual sin regenerar análisis ni cambiar su contenido.

## Decisión propuesta

Conservar `readPublished()` intacto: autorización y verificación del hash sobre el artefacto original. Decorar únicamente la respuesta HTTP del reporte actual (alias numérico y ruta actual por caso) con código de presentación propio, constante y sin interpolar contenido del requerimiento.

El adaptador lee las áreas del WBS completo, filtra sólo filas de la tabla de responsables y se suscribe después del render existente mediante `BOARD.on`. No modifica DATA, BOARD.view ni el JSON del API. Se inserta inline, compatible con la CSP vigente; no se amplía CSP ni se crea una ruta pública adicional.

Las URL de versiones explícitas y las copias para cliente conservan sus bytes originales. Las nuevas publicaciones incluyen el filtro en la plantilla. `contentHash` continúa sellando el artefacto guardado; la presentación vigente servida puede añadir este adaptador, documentado y versionado con el código.

## Elegibilidad del respaldo

El manifiesto debe incorporar tareas padre además de hojas para conocer todas las áreas con trabajo. Al publicar el cambio se preparará una actualización verificable del manifiesto actual desde el DATA guardado, conservando preguntas, claves previas y estados/auditoría de asignación. No se cambia el esquema ni se inventan tareas.

## Alternativas

- Volver a generar con Hermes: cambia contenido y consume inferencias para un ajuste de presentación; descartado.
- Modificar HTML guardado y recalcular su hash: rompe la preservación de la versión original; descartado.
- Volver a renderizar todas las pestañas desde DATA histórico: mayor alcance para filtrar una tabla; descartado.

## Verificación

Hash fuente, archivo, DATA, revisiones y auditoría idénticos tras servir; fuente alterada sigue fallando antes de decorar. Prueba HTTP con CSP real y navegador para filtro inicial/actualización/reintento/conflicto. Versiones explícitas y copia cliente sin decoración. Fixtures con cadenas especiales conservan protección XSS existente.
