# Plan: estilo Equipo como tema de Onboarding V4

**Fecha:** 2026-12-03
**Estado:** ejecutado el 2026-12-03 (FTD `work/features/2026-12-03-v4-estilo-equipo/`,
release `4a0e751…`); decisiones 1–4 tomadas por recomendación al autorizar la ejecución
**Carril previsto:** FTD frontend (una capa, sin cambio de contrato); escala a Contrato solo
si se decide rediseñar los documentos de entrega (ver decisiones pendientes).
**Referencia visual:** módulo Equipo (`public/people/styles.css`) — ya aplicado al reporte SFA
(`work/features/2026-12-03-sfa-dashboard-branding/ftd.md`, iteración 3).

## Objetivo

Que `https://iamobilityappsinc.com/dashboard/onboarding-v4/` use el mismo lenguaje visual que
el módulo Equipo y el reporte SFA: fondo `#f2f6fb`, superficies blancas con borde `#bfcee3`,
tinta `#182033`, acento azul `#1d4ed8`, header/sidebar azul marino `#162e50`, chips
rectangulares y foco visible azul. Sin cambiar estructura, textos, flujos ni APIs.

## Estado actual

- V4 usa una paleta verde/menta propia (Inter; acento `#216d50`, fondos `#f7f8f4`/`#f0f3ec`).
- Los estilos viven solo en CSS (ningún hex en JS ni en `index.html`): `styles.css` (~140
  líneas minificadas, el grueso), `chat.css`, `context-workspace.css`,
  `question-workspace.css`, `ecosystem-ui.css`, `attachment-viewer.css`.
- Problema real del cambio: `:root` define pocos tokens (`--ink`, `--green`, `--paper`,
  `--line`…) pero hay **~330 valores hex distintos hardcodeados** (menta de fondos, verdes de
  hover, grises verdosos de texto, estados de badge). Un buscar/reemplazar del acento no
  alcanza; hay que mapear familias de color a tokens.
- Despliegue: imagen Docker `dashboardma-onboarding-v4:${V4_RELEASE}` anclada a un commit
  revisado (`deploy/onboarding-v4.compose.yml`). Es un release, no una copia de archivos.

## Mapeo de tokens (verde → Equipo)

| Token / familia V4 | Hoy | Pasa a |
|---|---|---|
| `--ink` (texto principal) | `#192e29` | `#182033` |
| `--muted` (secundario) | `#68746f` | `#526178` |
| `--green` (acento, botones, enlaces, tabs) | `#216d50` | `#1d4ed8` |
| `--green-dark` (hover primario) | `#164f3b` | `#1a3eae` |
| `--mint` (realce suave, selección) | `#e8f3eb` | `#eaf1fc` |
| `--paper` (fondo de página) | `#f7f8f4` | `#f2f6fb` |
| `--line` (bordes) | `#dfe5de` | `#bfcee3` (bordes de tarjeta) / `#dbe4f0` (divisores) |
| Fondo sidebar | `#f0f3ec` | `#162e50` con texto blanco (header Equipo) **o** `#eef3fa` claro — decisión PO |
| Nav activo | `#dfeadc` / `#224d36` | `#eaf1fc` / `#142e68` |
| Hovers menta (`#e5ece1`, `#f0f5ed`, `#f1f5ed`…) | varios | `#e6eefb` |
| Fondos de panel suaves (`#f6f8f3`, `#fafbf7`, `#fbfcf9`…) | varios | `#f5f8fe` / `#eef3fa` |
| Focus ring | `#5d9e7e` | `#1d4ed8` (3px, offset 3px) |
| Badge `accepted` | verde | se conserva semántico (verde), ajustado a AA |
| Badge `review` (ámbar) y `returned/blocked` (naranja/rojo) | — | sin cambio de matiz; solo armonizar bordes/fondos |
| `--amber`, `--rose` | `#8a5f12`, `#9b3f3c` | sin cambio (estados, no marca) |

Regla general: los colores **semánticos** (aceptado/en revisión/bloqueado, callouts warning y
error, avatar de identidad) conservan su matiz; solo la **marca** (verdes/mentas neutros)
migra a la familia azul.

## Fases

1. **F1 — Tokenizar (sin cambio visual).** Ampliar `:root` con los tokens que faltan
   (`--surface-2`, `--hover`, `--selected`, `--nav-active`, `--focus`…) y sustituir los ~330
   hex hardcodeados por `var(...)` conservando los valores verdes actuales. Diff grande pero
   mecánico y verificable: captura por vista antes/después debe ser idéntica (diff de píxeles).
2. **F2 — Cambiar la paleta.** Un solo commit que cambia los valores de los tokens al mapeo
   Equipo. Ajustes puntuales donde el azul pida otro peso (brand-mark del sidebar, journey
   steps, segmented control).
3. **F3 — Validación.** Capturas de las vistas: lista de casos, detalle con tabs, journey de
   enriquecimiento, chat Hermes, context workspace, question workspace, mis áreas, guía
   «Tu siguiente paso», login, estados vacíos y diálogos. Contraste AA de texto, botones,
   badges y focus. `@media print` del documento de entrega **sin cambios de diseño**
   (es formato documento, Arial, neutral — fuera de alcance). Responsive 720/1150 px.
4. **F4 — Release.** Rama `feat/v4-estilo-equipo-<fecha>`, FTD con evidencia, revisión,
   nuevo `V4_RELEASE`, build de imagen y despliegue con el compose. Rollback: volver al
   `V4_RELEASE` anterior.

## Validación y evidencia (va al ftd.md de la feature)

- F1: diff visual por vista = 0 (misma captura antes/después de tokenizar).
- F2/F3: tabla de contraste (objetivo AA 4.5:1 texto normal; ya calculado para la base:
  `#1d4ed8`/blanco 6.7, `#526178`/blanco 6.3, `#eaf1fc`+`#142e68` alto).
- Smoke publicado: `/dashboard/onboarding-v4/` 200, flujo de login intacto, health 200.
- Excepción TDD declarada: ajuste puramente visual; la evidencia son capturas + contraste.

## Decisiones pendientes (las decide el PO antes de F2)

1. **Sidebar:** ¿azul marino `#162e50` con texto blanco (como el header de Equipo y del
   reporte SFA) o claro `#eef3fa` con tinta oscura? Recomendación: azul marino, para que las
   tres superficies (Equipo, SFA, V4) compartan header de marca.
2. **Brand-mark:** ¿se mantiene el cuadrito «MA» verde del sidebar o se usa el logo
   MobilityApps (como en el reporte SFA)? Recomendación: logo MobilityApps en blanco.
3. **Documento de entrega** (`.delivery-document`): se propone NO tocarlo (formato documento
   impreso/compartible). Si el PO quiere rediseñarlo, eso escala a su propio expediente.
4. **Tipografía:** ¿migrar de Inter a Segoe UI/system-ui (lo que usa Equipo) o conservar
   Inter? Recomendación: Segoe UI/system-ui, cero dependencias y consistente con Equipo.

## Estimación gruesa

F1 0.5–1 día (mecánico, el riesgo es el volumen), F2 0.5 día, F3 0.5 día, F4 0.5 día →
**1.5–2.5 días**. Si supera 2 días con los ajustes del PO, se escala a Contrato según la
regla de carriles.
