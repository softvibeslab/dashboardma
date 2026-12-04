# FTD: branding MobilityApps en el reporte SFA

**Status:** done
**Lane:** FTD
**Author:** RogerDevAndroid
**Branch:** N/A (artefacto de `work/`, publicado por copia)
**Date:** 2026-12-03
**Ticket:** N/A
**Historia (opcional):** N/A (el reporte pertenece a `work/features/2026-12-01-sfa-rutas-2026/`)

## Claridad

- **Solicitud:** el PO pidió analizar el branding de `https://mobilityappsinc.com/` y aplicar
  la misma marca y los mismos colores a `https://iamobilityappsinc.com/dashboard/enrich/sfa/`
  (2026-12-03).
- **Entendimiento:** cambia solo la presentación del dashboard (`template.html`) y del PDF
  (`report-template.html`): logo, paleta, tipografía, encabezado y botones. No cambian los
  datos, las secciones, los enlaces a Azure/V4, la ruta ni la protección por SSO.
- **Hecho cuando:** el dashboard y el PDF publicados muestran el logo MobilityApps, el
  encabezado negro y azul marino con halo azul, el azul de marca `#0277f6`/`#1570dd`, Lato y
  Open Sans, y botones tipo píldora; la ruta sigue respondiendo 302 al SSO sin sesión.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la solicitud es clara. | — | Respondida |

## Análisis de marca (fuente: CSS del tema `mobilityapps-v2`)

| Elemento | Valor en mobilityappsinc.com | Uso en el reporte |
|---|---|---|
| Barra superior | `#000`, logo blanco «MobilityApps™ MA» | barra superior del dashboard y franja de la portada del PDF |
| Hero | degradado `rgb(0 0 0/.8)` → `rgb(10 22 40/.85)` + halo radial `rgb(2 119 246/.15)` | banda del título |
| Azul primario | `#0277f6` (botones, puntos activos), `#1570dd` (títulos) | acento, títulos, enlaces, pestaña activa |
| Botón | píldora, degradado `#0277f6` → `#0156b3`, hover `#0156b3` → `#013d82` | «Descargar PDF» |
| Tipografía | Lato 400/700/900 (títulos y texto), Open Sans 400/600 (botones y descripciones) | se incrustan las fuentes (OFL) para no depender de CDNs tras el SSO |
| Texto | `#333` sobre blanco | texto principal en modo claro |

## Intencion

Que el reporte que se comparte con ejecutivos, comercial y técnicos se vea como un entregable
de MobilityApps y no como una herramienta genérica.

## Alcance

- Incluye: estilos y encabezado de `template.html` y `report-template.html`, recursos de
  marca en `dashboard/brand/` (logo y fuentes) incrustados por `build.py`, regenerar
  `index.html`, `report.html` y el PDF, y republicar en la misma ruta.
- No incluye: cambios de contenido, de datos ni de estructura; la paleta secuencial del mapa
  de calor (ya es azul y está validada); V4 ni el resto de dashboards.
- Capa: frontend (artefacto estático).

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva (misma ruta tras SSO).
- [x] Sin dependencias nuevas (las fuentes se incrustan; no se cargan CDNs).
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Checklist (tests primero)

- [x] T01: build regenera `index.html`, `report.html` y el PDF sin errores.
- [x] T02: capturas del dashboard (claro y oscuro) y del PDF con la marca aplicada.
- [x] T03: contraste AA del texto y de los botones con la nueva paleta.
- [x] T04: publicación con hashes nuevos y 302 al SSO sin sesión.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | captura `index.html` (claro) | «Descargar PDF» con texto azul sobre el botón azul (`.viz-root a` le ganaba a `.btn-primary`); título en fuente del sistema (`--font-head` no definido en `body`) |
| T01 | GREEN | `python3 -I build.py` + capturas | OK index/report/PDF; botón con texto blanco; Lato aplicada; claro, oscuro y portada del PDF revisados |
| T03 | GREEN | cálculo WCAG | `#1570dd`/blanco 4,78; botón `#1570dd`→`#0156b3` con blanco 4,78–7,04; `#5b6779`/blanco 5,74; oscuro `#5aa5ff`/`#0a1628` 7,13, `#9fb0c8`/`#0a1628` 8,22 |
| T04 | GREEN | `sha256sum` en host y contenedor + `curl` | `50660f36…` / `7a5661c3…` en ambos; reporte y PDF 302 al login; V4 200; health 200 |

Excepcion TDD: ajuste puramente visual de un artefacto estático. Se valida con el build, las
capturas comparadas contra el sitio de marca, el cálculo de contraste y el smoke de la
publicación.

## TRUST 5 (alcance FTD)

- [x] Tested: build, capturas, contraste y smoke.
- [x] Readable: tokens de marca como variables CSS, sin estilos duplicados.
- [x] Unified: mismo patrón de build y publicación que el reporte original.
- [x] Secured: sin secretos ni datos reales; misma ruta tras SSO; fuentes incrustadas, sin CDNs.
- [x] Trackable: este documento y `publication.md` del dashboard.

## Siguiente

Que una persona con sesión corporativa abra la URL y confirme el look. Nota: la paleta
secuencial del mapa de calor no se tocó (ya era azul); el botón usa `#1570dd` en vez de
`#0277f6` como inicio del degradado para cumplir contraste AA con texto blanco.

## Iteración 2 (2026-12-03): estilo blanco, orden del resumen y bloqueantes por área

**Solicitud del PO:** estilo más limpio en blanco con botones azul MobilityApps; en #resumen,
KPIs arriba y después «Qué se va a construir», «Integraciones y contratos», «Qué falta para
arrancar desarrollo», «Pendientes de verify-story por tipo» y «Ruta del ciclo CP0 → CP5»; en
#bloqueantes, categorizar por área y por prioridad (bloqueante o no) con filtros.

**Fuera de este FTD (escala a Contrato):** asignar responsable en #bloqueantes y en #tareas
(incluida la asignación masiva por área). El PO pidió guardado compartido en servidor,
reutilizable en Onboarding V4 y con los maestros de áreas y personas de Equipo: es un API
nuevo con datos persistentes y permisos. Expediente:
`work/stories/2026-12-03-asignacion-responsables-compartida.md`.

Cambios:
- Encabezado blanco con el logo en negro, títulos en azul marino `#0a1628`, acentos `#1570dd`,
  botón principal azul y botón secundario con contorno azul; portada del PDF también en blanco.
- #resumen en el orden pedido; la tarjeta «pasar a Azure y a V4» queda al final.
- #bloqueantes: área de seguimiento por pregunta (Propuesto IA, nueva tabla en la sección 17
  del expediente; no cambia `verify-story`, sigue en 38), prioridad Bloqueante/No bloqueante,
  matriz área × prioridad que filtra al hacer clic, filtros por área, prioridad, tema,
  estado, quién responde y texto, y agrupación por área con las bloqueantes primero.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| I2 | GREEN | `python3 -I build.py` + `node` (sintaxis) + capturas | OK; resumen en el orden pedido; matriz 6 bloqueantes / 10 no bloqueantes en 8 áreas; PDF con portada blanca |
| I2 | GREEN | `sha256sum` host y contenedor + `curl` | `aa301987…` / `19671d5d…` en ambos; reporte 302 al login; V4 200; health 200 |

Excepción TDD: ajuste visual y de presentación de un artefacto estático; validado con build,
capturas y smoke. Respaldo previo: `/root/.config/sfa-report-backups/20261203-blanco/`.

## Iteración 3 (2026-12-03): estilo Equipo como tema por defecto

**Solicitud:** adoptar como estilo por defecto del dashboard el del módulo Equipo
(`public/people/styles.css`, captura de la tarjeta de persona con chip «Sin clasificar»).

Cambios (solo `template.html`; el PDF `report-template.html` no se tocó):
- Tokens Equipo: fondo `#f2f6fb`, superficies blancas con borde `#bfcee3`, tinta `#182033`,
  secundario `#526178`, acento `#1d4ed8` con pista `#d8e5fa`; `::selection` `#caddff`.
- Barra de marca azul marino `#162e50` con el logo blanco (sin filtro), como el header de Equipo;
  el encabezado de la historia queda sobre el fondo claro.
- Tipografía Segoe UI/system-ui; se dejó de incrustar Lato/Open Sans en el dashboard
  (la página pasó de ~0.9 MB a 135 KB; el PDF las conserva). `build.py` sin cambios:
  el reemplazo de `__BRAND_FONTS__` simplemente ya no aplica al template del dashboard.
- Botones rectos (radio 6 px): primario azul sólido `#1d4ed8` (hover `#1a3eae`), secundario con
  borde `#8b9bb1` y hover `#e6eefb`; foco visible 3 px como en Equipo.
- Tarjetas con radio 8 px y borde `#bfcee3`; chips estilo Equipo (fondo `#eef3fa`, borde,
  radio 4 px); `h2` en tinta oscura; tiles con peso 700.
- Claro por defecto: se eliminó el oscuro automático por `prefers-color-scheme`; el oscuro
  queda disponible solo con el botón «Tema» (toggle corregido para partir de claro).
- La paleta secuencial del mapa de calor y los colores semánticos de pills no cambian
  (ya validados).

**Pendiente de decisión (PO):** aplicar el mismo estilo Equipo a la portada y páginas del PDF
(`report-template.html`). Recomendación: sí, por consistencia; es un cambio equivalente al de
esta iteración. → Resuelta: el solicitante autorizó continuar con la recomendación
(«sigue», 2026-12-03); ejecutado en la iteración 4.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| I3 | GREEN | `python3 -I build.py` + capturas (claro, oscuro, #bloqueantes) | OK index/report/PDF; look Equipo fiel a la captura del solicitante; oscuro operable vía botón |
| I3 | GREEN | cálculo WCAG | `#1d4ed8`/blanco 6.7; `#526178`/blanco 6.3; chip `#526178`/`#eef3fa` 5.6; logo/tag `#d7e3f6` sobre `#162e50` 10.5 — todo AA |
| I3 | GREEN | `sha256sum` host y contenedor + `curl` | `51341185…` / `0f6468b9…` en checkout y contenedor; reporte y PDF 302 al login; V4 200; health 200 |

Excepción TDD: ajuste puramente visual de un artefacto estático; validado con build, capturas,
contraste y smoke. Respaldo previo: `/root/.config/sfa-report-backups/20261203-estilo-equipo/`
(contiene la versión `aa301987…`/`19671d5d…`).

## Iteración 4 (2026-12-03): estilo Equipo también en el PDF

**Solicitud:** cerrar la decisión pendiente de la iteración 3 — el solicitante autorizó
continuar con la recomendación («sigue»). Cambia solo `report-template.html`; el dashboard
(`template.html`) no se tocó y el `index.html` desplegado (`22715815…`, con los responsables
compartidos de la iteración 4 de `publication.md`) quedó intacto.

Cambios:
- Tokens Equipo en el PDF: tinta `#182033`, secundario `#526178`, acento `#1d4ed8`, bordes
  `#bfcee3`/`#dbe4f0`, fondos suaves `#eef3fa`, navy `#162e50`; la regla degradada termina
  en `#142e68`.
- Portada con banda azul marino `#162e50` (radio 8 px): logo blanco sin filtro, título en
  blanco, kicker y resumen en `#c7d4ea`, subrayado `#5aa5ff`.
- Tipografía Segoe UI/system-ui; se dejó de incrustar Lato/Open Sans también en el PDF
  (se quitó `__BRAND_FONTS__` del template; `build.py` sin cambios).
- Títulos `h2` en navy; tiles con borde `#bfcee3`, radio 8 px y peso 700, como las tarjetas
  Equipo.
- Sin cambios: semáforos good/warning/critical, paleta secuencial del mapa de calor,
  contenido, datos y estructura.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| I4 | GREEN | `python3 -I build.py` + revisión visual de las 6 primeras páginas del PDF | portada navy con logo blanco, acentos y títulos Equipo; semáforos y heatmap intactos; `index.html` regenerado solo difiere en el timestamp `generated` (verificado con diff contra el desplegado) |
| I4 | GREEN | contraste WCAG | portada `#c7d4ea`/`#162e50` 9.1 y blanco/`#162e50` 13.6; `#1d4ed8`/blanco 6.7; `#526178`/blanco 6.3 — AA |
| I4 | GREEN | `sha256sum` host y contenedor + `curl` | PDF `6c61a240…` en checkout y contenedor; `index.html` sin tocar (`22715815…`); reporte y PDF 302 al login; V4 200; health 200 |

Excepción TDD: ajuste puramente visual de un artefacto estático; validado con build, revisión
visual del PDF, contraste y smoke. Respaldo previo:
`/root/.config/sfa-report-backups/20261203-pdf-equipo/` (PDF `dae67cf5…`). Rollback: copiar
ese PDF a ambos destinos.
