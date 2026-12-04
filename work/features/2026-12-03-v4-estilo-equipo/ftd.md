# FTD: estilo Equipo como tema de Onboarding V4

**Status:** done
**Lane:** FTD
**Author:** RogerDevAndroid
**Branch:** `feat/v4-estilo-equipo-20261203` (base: `a7869eb`, el commit desplegado como `V4_RELEASE`)
**Date:** 2026-12-03
**Ticket:** N/A
**Historia (opcional):** N/A (plan aprobado: `docs/plans/plan-onboarding-v4-estilo-equipo.md`)

## Claridad

- **Solicitud:** el solicitante pidió aplicar el estilo del módulo Equipo
  (`public/people/styles.css`, tarjeta de persona con chip «Sin clasificar») al dashboard
  SFA (hecho, FTD `2026-12-03-sfa-dashboard-branding` it. 3) y ejecutar el plan
  `docs/plans/plan-onboarding-v4-estilo-equipo.md` para Onboarding V4 («ejecútalo»,
  2026-12-03).
- **Entendimiento:** cambia solo la presentación (CSS de `public/onboarding-v4/` y el
  bloque de marca del `index.html`): paleta verde/menta → paleta Equipo (azul `#1d4ed8`,
  tinta `#182033`, fondo `#f2f6fb`, bordes `#bfcee3`), sidebar azul marino `#162e50` con
  logo MobilityApps blanco, tipografía Segoe UI/system-ui. No cambian flujos, textos,
  APIs, HTML funcional ni autenticación. Los colores **semánticos** se conservan:
  badge `accepted` (verde), `review` (ámbar), `returned/blocked` (naranja), callout
  `warning`/`error`, mensajes de éxito/error. El **documento de entrega**
  (`.delivery-document` y `report-print.css`) no se toca (decisión 3 del plan).
- **Decisiones del plan, resueltas por recomendación al autorizar la ejecución:**
  1. Sidebar azul marino `#162e50` con texto claro. 2. Logo MobilityApps blanco en lugar
  del cuadrito «MA». 3. Documento de entrega sin cambios. 4. Segoe UI/system-ui en lugar
  de Inter (Inter no se cargaba como webfont; el cambio es nominal).
- **Hecho cuando:** V4 publicado muestra el lenguaje Equipo (sidebar navy con logo blanco,
  fondo `#f2f6fb`, acento `#1d4ed8`, tarjetas blancas con borde azul-gris), los estados
  semánticos conservan su matiz, el documento de entrega queda idéntico, el contraste pasa
  AA y el release sigue el procedimiento de `docs/onboarding-v4/deploy.md` con rollback al
  `V4_RELEASE` anterior (`a7869eb`).

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | ¿Las 4 decisiones del plan? | Por recomendación (ver arriba), autorizadas con «ejecútalo» | Respondida |

## Intencion

Que Equipo, el reporte SFA y Onboarding V4 compartan un solo lenguaje visual de marca.

## Alcance

- Incluye: `public/onboarding-v4/*.css` (excepto `report-print.css` y el bloque
  `.delivery-document` de `styles.css`), bloque de marca del `index.html`, logo
  `mobilityapps-logo-white.png` como recurso estático, evidencia y despliegue.
- No incluye: JS funcional, `src/`, documento de entrega, V2/V3, Equipo (ya es la
  referencia), textos.
- Capa: frontend.

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas (logo local; sin webfonts ni CDNs).
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Checklist (tests primero)

- [x] T01: mapeo de paleta aplicado (tokens + hex por familias) sin tocar el bloque
  delivery ni `report-print.css` (diff lo demuestra).
- [x] T02: capturas del shell, login, lista, estados y vistas principales con el estilo
  Equipo; estados semánticos conservan matiz.
- [x] T03: contraste AA de texto, botones, badges, sidebar navy.
- [x] T04: `npm run check:v4` y servidor de revisión local arriba sin errores.
- [x] T05: release según `deploy.md` (config, build, check-config, up, smoke) con
  rollback documentado.

## Cómo se hizo el mapeo

Script de un solo uso (`/tmp/v4-palette.py`, documentado aquí): mapeos exactos para los
tokens del plan (`--ink #182033`, `--muted #526178`, `--green #1d4ed8`, `--green-dark
#1a3eae`, `--mint #eaf1fc`, `--paper #f2f6fb`, `--line #bfcee3`, focus `#1d4ed8` y los
fallbacks `var(...)` equivalentes) y **rotación de matiz** [60°,200°) → 224° (familia azul
Equipo) para el resto de verdes/mentas **preservando saturación y luminosidad**, de modo
que el contraste previo se conserva. Exclusiones: bloque `.delivery-document` de
`styles.css`, `report-print.css` completo, badge `accepted` (`#eaf5ee/#cce5d7/#27754b`) y
mensaje de éxito (`#e9f3e4/#d6e5cd/#426834`); ámbar/naranja/rojo quedan fuera del rango
rotado. Resultado: 289 colores en 6 CSS. Encima, un bloque legible «Tema Equipo» al final
de `styles.css` para el sidebar azul marino `#162e50`, y en `index.html` el logo
MobilityApps blanco (2.1 KB) incrustado como data URI (la CSP ya permite `img-src data:`;
el server solo sirve js/css/html por allowlist y no se toca `src/`). Los nombres
`--green*` se conservan para no reescribir las referencias en 6 archivos; el valor es el
azul de marca (anotado en el bloque).

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | GREEN | `python3 -I v4-palette.py` + `git diff --stat` | 289 colores cambiados (styles 137, chat 62, question 32, context 25, ecosystem 18, attachment 15); delivery y report-print con 0 diff |
| T02 | GREEN | `npm run review:v4` + Chrome headless (login, Equipo, detalle de caso, móvil 390px) | sidebar navy con logo blanco, acento `#1d4ed8`, tarjetas Equipo; banner de revisión ámbar, bloqueantes ámbar, contador rojo y matices semánticos intactos |
| T03 | GREEN | cálculo WCAG | `#1d4ed8`/blanco 6.7; `#526178`/blanco 6.3; sidebar `#c7d4ea`/`#162e50` 9.1 y `#8fa5c6`/`#162e50` 5.4; nav activo `#142e68`/blanco alto; rotación preserva S/L del resto |
| T04 | GREEN | `npm run check:v4` | exit 0 (los 55 `node --check`); servidor local arriba y API de casos operando |
| T05 | GREEN | `compose config/build/check-config/up` + `v4-deployed-smoke` + captura live | release `4a0e751…` healthy; check-config: SSO, Azure, broker y 11 identidades OK; smoke 7/7; vecinos intactos (`/dashboard/` 302, SFA 302, V3 200, health 200); producción muestra el tema Equipo |

Excepcion TDD: ajuste puramente visual; se valida con diff acotado, capturas, contraste
y el smoke del despliegue.

## TRUST 5 (alcance FTD)

- [x] Tested: diff acotado, capturas de 4 vistas, contraste AA, check:v4, smoke del release.
- [x] Readable: bloque «Tema Equipo» comentado; mapeo documentado en este FTD.
- [x] Unified: mismos tokens que Equipo y que el reporte SFA; semánticos sin cambiar.
- [x] Secured: sin secretos ni datos reales; sin tocar `src/` ni auth; logo inline bajo la CSP existente; identidades de revisión solo sintéticas.
- [x] Trackable: este documento, la rama `feat/v4-estilo-equipo-20261203` y `publication.md` del despliegue.

## Siguiente

Hecho y publicado (ver `publication.md`). Pendiente humano: que una persona con sesión
corporativa recorra las vistas y confirme el look; cualquier ajuste fino entra como
iteración de este FTD.
