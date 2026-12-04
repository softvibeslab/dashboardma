# FTD — Paquete documental del Onboarding V4 para el equipo

**Fecha:** 2026-12-01
**Carril:** FTD — entrega documental acotada, sin cambio de código productivo.
**Solicitud textual:** «quier que me ayudes a hacer un informe de todo lo realizado , una wiki , onboarding y manual asi como la descripcion decada caso de uso , diagramas y todo lo necesario para el equipo» — PO, conversación Claude Code, 2026-12-01.

## Claridad

- **Solicitud:** consolidar en documentación para el equipo todo lo realizado en Onboarding V4 (features del 2026-11-26 al 2026-11-27): informe general, wiki, guía de onboarding, manual, descripción de cada caso de uso y diagramas.
- **Entendimiento:** ya existen manuales por feature (`docs/onboarding-v4/wiki/user-guide.md`, `technical-reference.md`, `context-files-and-proposal-review.md`, `docs/people/equipo.md`) y cierres CP5 con evidencia. Falta la capa de consolidación: un informe transversal, un índice de wiki que cubra todas las entregas (el actual se limita a diagnóstico/preguntas), un onboarding para integrantes nuevos, un catálogo de casos de uso y diagramas de arquitectura/flujo. No se reescriben los manuales existentes; se enlazan.
- **Alcance:** solo archivos Markdown bajo `docs/onboarding-v4/wiki/` y este expediente. Sin cambios en `src/`, `public/`, `deploy/` ni pruebas. Sin publicación de servicio.
- **Fuera de alcance:** migrar a una plataforma de wiki externa, capturas nuevas de UI, UAT, y cualquier cambio funcional.
- **Hecho cuando:** existen y están enlazados entre sí: (1) informe de todo lo realizado, (2) índice de wiki actualizado a todas las entregas, (3) onboarding del equipo, (4) catálogo de casos de uso con descripción y diagrama por caso relevante, (5) página de arquitectura con diagramas; todo con distinción explícita entre lo publicado, lo probado localmente y lo pendiente.
- **Preguntas abiertas:** ninguna. La fuente de verdad son los CP0–CP5 y manuales ya aprobados; no se inventa alcance nuevo.

## Checklist

| Tarea | Estado |
| --- | --- |
| T01 Informe general `wiki/informe-2026-11.md` | Hecha |
| T02 Índice de wiki `wiki/README.md` ampliado a todas las entregas | Hecha |
| T03 Onboarding del equipo `wiki/onboarding-equipo.md` | Hecha |
| T04 Catálogo de casos de uso `wiki/casos-de-uso.md` con diagramas | Hecha |
| T05 Arquitectura y diagramas `wiki/arquitectura.md` | Hecha |
| T06 Enlaces cruzados desde `docs/onboarding-v4/README.md` | Hecha |
| T07 Versión HTML autocontenida `wiki/onboarding-v4-wiki.html` (solicitud «generalo en html con un disseño genial», 2026-12-01) | Hecha |
| T08 Dashboard de presentación `wiki/onboarding-v4-dashboard.html` — reorientado a petición del PO: funcionalidades de V4, workflow completo y valor por rol para dejar historias listas para dev (2026-12-01) | Hecha |
| T09 Diagrama-imagen del workflow completo (`wiki/assets/onboarding-v4-diagrama.html/.png`) y presentación de un slide 1920×1080 (`wiki/onboarding-v4-slide.html`, PNG en assets) — solicitud «haz una imagen un diagrama que muestre todo y una presentación de un slide», 2026-12-01 | Hecha |
| T10 Segunda versión del slide con capturas de la UI de V4 (`wiki/onboarding-v4-slide-screens.html`, PNG en assets; 6 capturas sintéticas copiadas de `work/features/*/evidence/` a `wiki/assets/screens/`) — solicitud «haz otra versión donde muestre screenshots», 2026-12-01 | Hecha |
| T11 Slide visual intuitivo, «más imagen y menos texto» (`wiki/onboarding-v4-slide-visual.html`, PNG en assets): narrativa pictográfica contexto disperso → máquina V4 (reunir / IA revisa / equipo decide) → historia LISTA → dev, 2026-12-01 | Hecha |

## Evidencia

| Tarea | Paso | Comando / verificación | Resultado |
| --- | --- | --- | --- |
| T01–T06 | Excepción | `Excepcion TDD: documentación` — contenido Markdown sin código productivo | Validación manual: enlaces relativos revisados contra el árbol `docs/` y `work/features/` existente |
| T07 | Excepción | `Excepcion TDD: documentación/ajuste visual` — HTML estático sin backend | Validación manual con Chrome headless: capturas en modo oscuro y claro, cronología sin recortes, diagrama SVG y tablas legibles a 1440 px; sin recursos externos |
| T08 | Excepción | `Excepcion TDD: documentación/ajuste visual` — dashboard HTML estático sin backend | Versión 2 (feedback del PO: explicar funcionalidades, workflow y valor, no métricas): validación manual con Chrome headless, capturas en modo claro y oscuro a 1440 px; 12 tarjetas de funcionalidad, workflow de 7 pasos con decisiones humanas marcadas, valor por rol; sin recursos externos |
| T09 | Excepción | `Excepcion TDD: documentación/ajuste visual` — SVG/HTML estáticos sin backend | Validación manual con Chrome headless a escala 2×: diagrama 1860×1000 (PNG 3720×2000) y slide 1920×1080 (PNG 3840×2160); tres iteraciones de ajuste (chips desbordados, etiqueta de loop contra flecha, flechas sobre rótulo de banda, pie recortado) verificadas en captura; sin recursos externos |
| T10 | Excepción | `Excepcion TDD: documentación/ajuste visual` — slide HTML estático con imágenes locales | Capturas únicamente sintéticas tomadas de evidencia CP4/CP5 (sin datos de clientes, con nota al pie); bug de truncado de numeración (regla `.cap span` con ellipsis aplicada al número por flex-shrink) reproducido en captura, corregido con `flex:0 0 auto` y verificado en re-render 2×; PNG 3840×2160 exportado |
| T11 | Excepción | `Excepcion TDD: documentación/ajuste visual` — SVG estático sin backend | Validación manual con Chrome headless a 2×: pictogramas e iconografía SVG legibles, sello LISTA, ~40 palabras en total; PNG 3840×2160 exportado; sin recursos externos |

## Siguiente paso

Revisión del PO sobre el paquete documental; si se aprueba, decidir si se migra a una plataforma de wiki (Azure DevOps Wiki u otra) en un incremento posterior.
