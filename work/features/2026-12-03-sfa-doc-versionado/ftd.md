# FTD: versionado del documento de requerimientos SFA con detección de novedades de V4

**Status:** done
**Lane:** FTD
**Author:** RogerDevAndroid
**Branch:** N/A (artefacto y tooling de `work/`, publicado por copia)
**Date:** 2026-12-03
**Ticket:** N/A
**Historia (opcional):** N/A (plan aprobado: `docs/plans/plan-sfa-documento-versionado.md`)

## Claridad

- **Solicitud:** que `#documento` del dashboard SFA tenga versionamiento, y que se genere
  otra versión cuando haya actualización del contexto en Onboarding V4, preguntas resueltas
  o cualquier cosa que aporte valor a la historia. El solicitante pidió ejecutar el plan
  con las recomendaciones ya propuestas («sigue con tus recomendaciones y ejecutalos»,
  2026-12-03).
- **Decisiones del plan, resueltas por recomendación:**
  1. Eventos que suben versión: tabla del plan (pregunta respondida/confirmada, cambio de
     `contextDependencyHash`, subida de `functionalVersion`, edición del expediente) — todas
     menores salvo cambio de alcance.
  2. Automatización: detección automática (banner al abrir el dashboard) + **emisión
     asistida** con aprobación humana. El cron notificador de F4 queda FUERA: no hay canal
     de notificación definido — decisión pendiente registrada abajo.
  3. Archivo de versiones: carpeta `versions/` junto al dashboard, mismo mecanismo de
     publicación y respaldo.
  4. Caso V4: NO puedo crearlo yo — el alta en Azure está diseñada como paso humano («nada
     se crea hasta que alguien pulsa Guardar») y producción V4 exige sesión SSO corporativa.
     El vínculo queda implementado en modo latente: campo `**Caso V4:**` en el expediente;
     al llenarlo con el id del caso y sellar el digest, el banner se activa solo.
- **Entendimiento:** todo vive en el artefacto estático y su tooling
  (`work/features/2026-12-01-sfa-rutas-2026/dashboard/`): `build.py` gana lógica de
  versiones (manifiesto `doc-versions.json`, archivo en `versions/`, aborta si el contenido
  cambió sin fila nueva en la sección 23), `template.html` muestra la versión vigente, el
  historial con PDFs archivados y el banner de novedades de V4 (lectura con la sesión SSO
  del usuario, mismo patrón que el tablero ADR-012), y un script `v4-digest.py` calcula y
  sella el digest desde el `functional-export` de V4. **No se toca el servidor de V4, ni
  `src/`, ni auth, ni esquemas**: solo lecturas de APIs existentes desde el navegador.
- **Hecho cuando:** el documento publicado muestra «Plantilla v1.1 · Documento vN» y el
  historial de versiones con sus PDF; `build.py` se niega a publicar contenido cambiado sin
  fila en la sección 23 y archiva el PDF anterior al subir de versión; el banner detecta
  (contra un V4 real de prueba) preguntas respondidas, contexto actualizado y subida de
  versión funcional respecto al digest sellado; evidencia RED→GREEN de la lógica nueva.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | ¿Decisiones 1–4 del plan? | Por recomendación (ver arriba), autorizadas con «ejecutalos» | Respondida |

## Intencion

Que el documento de requerimientos deje rastro de versiones citables y que el equipo vea,
al abrir el dashboard, si la historia avanzó en V4 desde la última versión emitida.

## Alcance

- Incluye: `build.py` (versionado, manifiesto, archivo, sellado de digest, campo Caso V4),
  `template.html` (versión visible, historial, banner V4), `v4-digest.py` (digest desde el
  export de V4 + comparación), `doc-versions.json` y `versions/`, campo `**Caso V4:**` en el
  expediente, tests (python + browser contra un V4 real local), publicación.
- No incluye: código del servidor V4, creación del caso en Azure/V4 (paso humano), cron
  notificador (decisión pendiente), regeneración/publicación sin humano.
- Capa: frontend (artefacto estático + tooling del reporte).

## Escalamiento

- [x] Una sola capa (artefacto estático y su tooling; V4 solo se lee por APIs existentes).
- [x] Sin cambio de contrato (no se crea ni cambia ningún endpoint; verificado que la vista
  del caso y la proyección de contexto ya exponen lo necesario).
- [x] Sin cambio de esquema ni migraciones (el manifiesto es un archivo del artefacto).
- [x] Sin auth, autorización, datos sensibles ni superficie externa nueva (misma ruta tras
  SSO; el banner usa la sesión existente del usuario).
- [x] Sin dependencias nuevas (stdlib de Python, `crypto.subtle` del navegador).
- [x] Sin decisión que amerite ADR (el patrón navegador→API V4 ya tiene ADR-012).
- [x] Menos de 2 días.

## Checklist (tests primero)

- [x] T01-test/T01-impl: lógica de versiones en `build.py` (`decide_version`): sin cambio →
  no versiona; cambio sin fila 23 → aborta; cambio + fila nueva → versión nueva; primera
  corrida → siembra el manifiesto desde la sección 23.
- [x] T02-test/T02-impl: digest V4 (`v4_digest.py` + hash de contexto): mismo resultado en
  Python y en el navegador para las mismas fuentes; preguntas abiertas = sin `answer`.
- [x] T03-test/T03-impl: UI — versión vigente visible en `#documento` y en el pie del PDF,
  historial con enlaces a los PDF archivados.
- [x] T04-test/T04-impl: banner contra un V4 real local (`createV4Server`): sin novedades →
  sin banner; pregunta respondida / contexto nuevo / versión funcional subida → banner con
  el detalle; sin sesión o sin caso → silencio.
- [x] T05: publicación con hashes, respaldo y smoke (302 al SSO, vecinos intactos).

## Decisiones registradas durante la ejecución

- **`doc-versions.json` no se publica en la ruta estática.** Al publicarlo respondió **200
  sin sesión** (el estático solo protege HTML/PDF), mientras todo lo demás da 302 al SSO.
  Como el dashboard lleva `docVersions` embebido en DATA y nadie consume el JSON en runtime,
  se retiró del servidor y del contenedor (404 verificado); el manifiesto vive solo en el
  repo. Los PDF archivados de `versions/` sí se publicarán cuando existan (son `.pdf` y van
  tras SSO como los demás).

## Decisiones pendientes (las decide una persona)

1. **Cron notificador (F4):** requiere definir canal (correo, Teams, otro). Recomendación:
   evaluarlo cuando el caso V4 exista y el banner lleve uso real.
2. **Alta del caso en Azure/V4:** paso humano de «Siguientes pasos» del reporte. Al hacerlo:
   poner el id en `**Caso V4:**` del expediente, bajar del caso el `functional-export?format=json`
   y la proyección `/context`, correr `python3 -I v4_digest.py <export.json> --context <context.json> --seal`
   y `python3 -I build.py`, y publicar `index.html` + PDFs (sin `doc-versions.json`, ver
   decisión registrada).

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01/T02 | RED | `python3 -I test/doc-versions.test.py` | `ModuleNotFoundError: No module named 'v4_digest'` — las unidades bajo prueba (`decide_version`, `v4_digest`) no existían |
| T01/T02 | GREEN | `python3 -I test/doc-versions.test.py` | `Ran 10 tests … OK` (seed, none, aborto sin fila 23, versión nueva + archivo, sección 23 obsoleta, preguntas abiertas, hash de contexto con filtrado/orden, digest) |
| T03/T04 | RED | `node --test test/report-doc-versions.browser.test.mjs` contra el artefacto previo (`5719787f…`) y durante la implementación | contra el index previo el arnés quedó esperando `[data-doc-version]` (inexistente; corrida detenida y arnés endurecido con cleanup en `finally`); última corrida en rojo observada: `✖ doc_tab_shows_versions_and_v4_news_banner — AssertionError: metadatos fuera del PDF del documento` (fail 1; faltaba emular media print en el test) |
| T03/T04 | GREEN | `node --test test/report-doc-versions.browser.test.mjs` | `2/2 pass`: manifiesto sembrado y embebido; chip «Documento v1» e historial; metadatos ocultos en el PDF (media print); banner contra V4 real (`createV4Server`, identidades sintéticas): silencio sin sesión, silencio sin novedades, y con sellado atrasado detecta `Q-99 respondida`, `contexto actualizado` y `versión funcional -1→0`; sin excepciones JS |
| build | GREEN | `python3 -I build.py` (x2) | 1.ª corrida `documento: v1 (seed…)` crea `doc-versions.json`; 2.ª corrida `documento: v1 (none…)` — idempotente; pie del PDF «Plantilla v1.1 · Documento v1 · Página 1 de 7» verificado visualmente; captura de la pestaña con chip e historial |
| regresión | GREEN | `node --test test/report-requirements-doc.browser.test.mjs` | 2/2 pass (el documento sigue fiel a la plantilla) |
| T05 | GREEN | `scp` + `docker cp` + `sha256sum` + `curl` | `index.html fe3688fb…` y PDF del documento `7095bd9f…` en checkout y contenedor; smoke: reporte y PDF 302 al SSO, `/dashboard/` 302, V4 200, health 200; reporte PDF (`6c61a240…`) y manifiesto del tablero (`c9756cff…`, sin cambios) no se tocaron |

## TRUST 5 (alcance FTD)

- [x] Tested: RED→GREEN en unitarias Python (10) y browser (2, contra un V4 real local);
  regresión del documento 2/2; build idempotente; smoke del publicado.
- [x] Readable: lógica de versiones en funciones puras documentadas (`decide_version`,
  `doc_payload`); `v4_digest.py` con docstring de uso; bloque del template comentado.
- [x] Unified: misma plantilla marca blanca, mismos patrones del repo (manifiesto JSON,
  arnés de pruebas browser, publicación por copia con respaldo, patrón ADR-012 para leer V4).
- [x] Secured: sin secretos ni tokens (los JSON de V4 los baja una persona con su sesión);
  banner solo lee con la sesión del usuario y calla ante 401; `doc-versions.json` retirado
  del publicado al detectar exposición sin SSO; identidades de prueba sintéticas.
- [x] Trackable: este documento, `doc-versions.json`, la sección 23 del expediente y
  `publication.md` (actualización 7).

## Siguiente

Hecho y publicado (actualización 7 de `publication.md` del dashboard). El banner queda
latente hasta que una persona cree el caso en Azure/V4 y selle el digest (pendiente 2).
La primera versión nueva real (v2) se emitirá cuando el expediente cambie con su fila en
la sección 23 — build.py archivará entonces el PDF de v1 en `versions/v1/`.
