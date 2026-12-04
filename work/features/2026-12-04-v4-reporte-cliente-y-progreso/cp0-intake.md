# CP0 · Reporte de descubrimiento: responsables, progreso al importar y link para el cliente

**Status:** en desarrollo
**Lane:** Contrato (CP0-CP5)
**Historia:** `work/stories/2026-12-03-v4-reporte-descubrimiento-por-caso.md` (HU-V4-2026-011, v2, EN REVISION)
**Rama:** `feat/v4-discovery-share-20261204`, desde producción `8ffcffd`
**Fecha:** 2026-12-04

## Solicitud

- 2026-12-03, decisión 1 del PO: «solo para personal pero igual desde esta misma cuenta poder crear
  un link externo para el cliente con lo que comentas de seguridad».
- 2026-12-03, decisión 2 del PO: «Si automaticamente al importar el requerimiento en azure, aca
  necesito que se genere un popup o algo que muestre el progreso de el analisis de lo que hermes
  esta analizando».
- 2026-12-04, tras el análisis de cambios (el reporte por requerimiento ya estaba publicado por
  `2026-12-03-v4-reporte-descubrimiento`) y la propuesta de reducir la historia a tablero, popup y
  link externo: «si hazlo y ya implementalo y publicalo».

## Excepcion Ready

Excepcion Ready: el PO pidió implementar y publicar en el mismo mensaje que aprobó el alcance v2 y
las recomendaciones (Q-04, Q-06, Q-07, Q-08, Q-09). La historia queda EN REVISION. Los criterios
y escenarios `Propuesto IA` se validan con el PO en la UAT (ESC-09) antes de CP5. Autorizado por
el PO: «si hazlo y ya implementalo y publicalo» (chat de Claude Code, 2026-12-04).

## Alcance

A. Tablero de responsables en el reporte publicado. B. Popup de progreso al importar. C. Link
externo para el cliente. El detalle está en `cp2-spec.md` y la decisión de seguridad en
`adr-013-link-externo-cliente.md`.

## Conflicto con la feature anterior

`2026-12-03-v4-reporte-descubrimiento` dejó fuera de alcance la «Publicación anónima/sin sesión»
(«Datos reales ⇒ nunca público sin sesión»). La decisión 1 del PO la habilita solo bajo las
condiciones de ADR-013. Lo demás de esa feature no cambia.
