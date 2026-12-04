# FTD: documento de requerimientos (plantilla marca blanca) en el reporte SFA

**Status:** done (publicado 2026-12-03)
**Lane:** FTD
**Author:** RogerDevAndroid
**Branch:** N/A (el reporte SFA vive en `work/features/2026-12-01-sfa-rutas-2026/dashboard/`, sin versionar)
**Date:** 2026-12-03
**Ticket:** N/A
**Historia (opcional):** N/A (el contenido sale de `work/stories/2026-12-01-sfa-rutas-2026.md`, NO LISTA; el documento lo muestra tal cual)

## Claridad

- **Solicitud:** el PO pidió, el 2026-12-03, «agrega una sección más en
  https://iamobilityappsinc.com/dashboard/enrich/sfa/ donde se muestre este formato aplicado al
  contexto del requerimiento, usa esta plantilla y genera ese documento y que se pueda imprimir en
  pdf». Adjuntó `Plantilla_Marca_Blanca_Documento_de_Requerimientos_v1.1.pdf`.
- **Entendimiento:** se agrega una pestaña «Documento de requerimientos» al reporte. Sigue las
  secciones de la plantilla y se llena con el expediente SFA. Se puede imprimir solo ese documento
  (botón) y descargarlo como PDF ya generado. No cambian las otras pestañas, los datos del
  expediente ni V4.
- **Hecho cuando:** la pestaña aparece publicada en la URL. El documento muestra las secciones
  I (A–D), II (A–B) y III (A–B) de la plantilla con el contenido SFA. «Imprimir / Guardar PDF»
  imprime solo el documento, con el encabezado «Cliente - Proyecto» y «Página X de Y». Además,
  el PDF generado se puede descargar.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | ¿Un documento para todo el requerimiento o uno por épica? | Uno para todo el requerimiento (HU-SFA-2026-001): ID, rol y nombre del expediente, y las 9 épicas del alcance. Supuesto del agente: es la lectura literal de «este formato aplicado al contexto del requerimiento». | Respondida |
| 2 | ¿Marca blanca dentro del reporte de MobilityApps? | El documento no lleva logo ni marca de MobilityApps. Encabezado «El Distribuidor - SFA Rutas 2026», con el cliente anonimizado como en el resto del reporte. Pie como el de la plantilla. | Respondida |
| 3 | ¿Qué pasa con lo que el expediente no trae? | No se inventa. El diagrama de flujo horizontal se dibuja con los 7 pasos del flujo principal (sección 7). La estructura de datos se arma solo con campos que exigen las reglas BR-xx, marcada «Propuesto IA», con tipo y tamaño «Por definir (CP3)». Las firmas usan el RACI de CP2: el aprobador aparece «pendiente de nombrar» y las celdas de firma quedan vacías. | Respondida |

## Intencion

El PO y el cliente reciben el requerimiento SFA en el formato estándar de documento de
requerimientos (marca blanca), sin copiarlo a mano y siempre igual al expediente: se regenera con
`build.py`.

## Alcance

- Incluye:
  - `build.py`: agrega al JSON del reporte el flujo principal, los flujos alternos, la tabla de
    diseño, el RACI y las revisiones. Genera también
    `sfa-rutas-2026-documento-requerimientos.pdf`.
  - `template.html`: pestaña, documento, CSS de impresión del documento y botones.
  - Prueba de navegador.
  - Publicación con respaldo.
- No incluye:
  - cambios al expediente ni a otras pestañas;
  - edición del documento en línea;
  - firmas electrónicas;
  - una versión por épica.
- Capa: reporte estático (frontend).

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva (misma ruta con SSO).
- [x] Sin dependencias nuevas (Chrome headless ya se usa para el PDF del reporte).
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Checklist (tests primero)

Comando: `python3 -I build.py && node --test test/report-requirements-doc.browser.test.mjs` (en `dashboard/`).

- [x] T01-test: pestaña y documento con las secciones de la plantilla y el contenido SFA; impresión
  solo del documento; PDF generado. Hecho cuando la prueba FALLA porque no existe `#t-documento`.
- [x] T01-impl: `build.py` + `template.html`. Hecho cuando la prueba PASA y la prueba de
  asignaciones sigue en verde.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/report-requirements-doc.browser.test.mjs` | `ℹ pass 0 · fail 2`: «falta el PDF del documento» y «pestaña #t-documento: false !== true» (`evidence/t01-red.txt`) |
| T01 | GREEN (intento) | `python3 -I build.py` + idem | `ℹ pass 1 · fail 1`: «sección "A. Diagrama de proceso de negocio" en orden». El encabezado se leía «A.Diagrama» porque el espacio era solo margen CSS; **se corrigió la implementación** (espacio real, como en la plantilla) |
| T01 | GREEN | idem | `ℹ tests 2 · pass 2 · fail 0` (`evidence/t01-green.txt`); `report-assignments.browser.test.mjs` sigue 2/2 |
| T01 | Revisión visual | `pdftoppm` / `pdftotext` del PDF | 7 páginas A4; «El Distribuidor - Sistema de Tareas en Campo (SFA Rutas 2026)» arriba y «Documento de requerimientos \| Versión 1.1 \| Página X de 7» abajo en todas; sin marca MobilityApps; fondo blanco. Ajustes solo visuales tras revisar: fondo de página blanco en modo documento y `nowrap` en los ID |
| Publicación | GREEN | `sha256sum` host y contenedor + `curl` | `index.html` `5719787f…` y PDF `66280f91…` en ambos destinos; reporte y PDF 302 al login; V4 200 |

Excepcion TDD (solo si aplica): N/A

## TRUST 5 (alcance FTD)

- [x] Tested: RED → GREEN arriba; las dos pruebas del reporte en verde (4/4).
- [x] Readable: el documento es un bloque en `template.html` con los helpers existentes (`el`, `isBlocking`, `isOpen`); los datos nuevos tienen funciones con nombre en `build.py`.
- [x] Unified: mismo patrón de pestañas y de PDF con Chrome headless que el resto del reporte.
- [x] Secured: sin secretos; cliente anonimizado («el Distribuidor»); todo el texto con `textContent`; la ruta sigue con SSO (302 sin sesión).
- [ ] Trackable: la carpeta del reporte SFA no está versionada en Git (igual que en las iteraciones anteriores). La trazabilidad está en este FTD y en `dashboard/publication.md` (6).

## Siguiente

Revisión del PO en https://iamobilityappsinc.com/dashboard/enrich/sfa/#documento. Pendientes del
contenido que decide el PO: nombres para las firmas (el aprobador sigue «pendiente de nombrar»),
«Realizado por» en el control de versiones (el expediente no lo registra) y la validación de los
campos «Propuesto IA» de la estructura de datos.
