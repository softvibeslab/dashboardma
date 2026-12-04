# FTD: Manual de usuario y administración de Onboarding V4

**Status:** complete
**Lane:** FTD
**Author:** Codex
**Date:** 2026-12-01
**Ticket:** Solicitud del usuario en esta conversación

## Claridad

- **Solicitud:** «me puedes ayudar a crear un manual».
- **Entendimiento:** Crear un manual práctico de Onboarding V4 en español, con secciones de uso y administración, basado en el comportamiento implementado. Entregar Markdown editable, HTML navegable y PDF para compartir.
- **Hecho cuando:** Los tres formatos existen, coinciden en contenido, explican el contexto compacto, Hermes, preguntas, aceptación, Equipo y operación; los enlaces, permisos y presentación se verifican con evidencia.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | ¿Para quién será el manual? | «Ambos: secciones de usuario y administración», respuesta del usuario en esta conversación. | Respondida |

## Intencion

Ofrecer una referencia de trabajo que acompañe a los usuarios desde la entrada hasta la entrega, y ayude a coordinación y operación a administrar personas, permisos e incidencias.

## Alcance

- Incluye: manual en tres formatos, diagramas del flujo existente, capturas sintéticas, enlaces desde los índices y corrección de indicaciones documentales anteriores sobre adjuntos y propuestas.
- No incluye: cambios del producto, contratos, configuración productiva, publicación ni inferencias de Hermes.
- Capa: documentación técnica.
- Flujo aplicado: `px-onboarding-mob-gen/skills-neutral/document.md`.

## Escalamiento

- [x] Una sola capa documental.
- [x] Sin cambio de contrato.
- [x] Sin esquema ni migraciones.
- [x] Sin cambio de autenticación, permisos o superficie externa.
- [x] Sin dependencias nuevas del producto.
- [x] Sin decisión que amerite ADR.
- [x] Menos de dos días.

## Checklist

- [x] Contrastar guía existente y etiquetas con código y contratos publicados.
- [x] Redactar tareas de usuario y administración, sin presentar propuestas como decisiones.
- [x] Generar HTML y PDF desde la misma fuente Markdown.
- [x] Verificar enlaces, capturas sintéticas, vista móvil, impresión y contenido PDF.
- [x] Completar revisión independiente; gate de gobernanza registrado abajo.

## Evidencia

Excepcion TDD: documentación y maquetación del manual, sin código productivo. Se validan coherencia con la implementación, enlaces, visualización, extracción de texto del PDF y gobernanza.

| Tarea | Fase | Comando / método | Resultado observado |
|---|---|---|---|
| Relevamiento | Lectura | Código `public/onboarding-v4/`, `src/onboarding-v4/` y documentación de Equipo | Identificada ruta antigua del visor en user-guide.md; la UI vigente usa lista compacta con Abrir. |
| Renderizado | PASS | `node work/features/2026-12-01-onboarding-v4-user-manual/build-manual.mjs` | HTML y PDF generados; 15 secciones, escritorio 1440 px y móvil 390 px; cero imágenes rotas, IDs duplicados, anclas rotas o desbordamientos horizontales. |
| Contenido y enlaces | PASS | `python3 work/features/2026-12-01-onboarding-v4-user-manual/validate-manual.py` | 8 documentos, 194 enlaces locales y 73 fragmentos válidos; PDF de 16 páginas; 382 bloques de texto presentes sin omisiones. |
| Revisión funcional | PASS | Dos revisiones independientes contra interfaz, dominio y operación | Permisos/independencia, popup, incorporación, privacidad y guardado contrastados. Aclarado Abrir original frente a extracción/OCR y descarga de DOCX/XLSX. |
| Revisión visual | PASS | Chrome y `pdftoppm`; capturas y hoja de contacto en `evidence/` | Inspeccionadas las 16 páginas y detalles de operación; corregidas páginas huérfanas. Capturas sintéticas de adjuntos y Equipo, diagrama legible, índice y numeración. |
| Gobernanza | PASS | `bash ../px-onboarding-mob-gen/install/verify-governance.sh ../px-onboarding-mob-gen --profile "$PWD/team-bootstrap/project-profile.local.yml" --feature "$PWD/work/features/2026-12-01-onboarding-v4-user-manual" --strict` | Exit 0: adapters sincronizados (16 agentes, 13 skills, 6 rules, 7 bloques); metodología y plantillas completas. |

Los resultados estructurados están en [render-checks.json](evidence/render-checks.json) y [content-checks.json](evidence/content-checks.json). No se ejecutaron pruebas del producto ni llamadas de inferencia: el cambio es documental. Una apertura transitoria de Chrome falló; el siguiente arranque completó la generación y las verificaciones finales, sin operaciones en producción.

Tamaños y SHA-256 de los tres entregables: [artifacts.json](evidence/artifacts.json). El PDF final pesa 911.818 bytes; el HTML incorpora todas sus imágenes y no requiere recursos visuales externos.

## Entregables y reproducción

- [Manual editable](../../../docs/onboarding-v4/wiki/user-manual.md).
- [HTML navegable](../../../docs/onboarding-v4/wiki/user-manual.html), con capturas y diagrama embebidos.
- [PDF](../../../docs/onboarding-v4/wiki/user-manual.pdf), 16 páginas A4 con índice enlazado.
- [Diagrama](../../../docs/onboarding-v4/wiki/assets/user-manual-flow.svg).
- `build-manual.mjs` y `manual-template.html` generan los formatos desde Markdown; requieren Node, Pandoc y Chrome disponibles localmente.
- `validate-manual.py` comprueba documentos y contenido PDF; requiere Python, Pandoc y pypdf. Son utilidades de esta entrega, sin dependencias del producto.

Se enlazó el manual desde ambos índices. Se corrigieron indicaciones documentales previas en `user-guide.md`, `onboarding-v4-wiki.html`, `technical-reference.md`, `onboarding-equipo.md` y `hermes-chat-operations.md`; se conserva el contenido y la evidencia histórica.

## Fuentes de verdad

- `public/onboarding-v4/app.js`, `context-files-ui.js`, `proposal-review-ui.js`, `question-workspace.js`, `chat.js`: controles y navegación.
- `src/onboarding-v4/model.js`, `question-workflow.js`, `runtime-config.js`: permisos, versiones y configuración.
- `docs/onboarding-v4/context-files-and-proposal-review.md`, `hermes-chat-operations.md`, `deploy.md` y `docs/people/equipo.md`: operación y límites.
- Contratos y cierres: `2026-11-26-onboarding-v4-team`, `2026-11-27-onboarding-v4-context-questions`, `2026-11-27-onboarding-v4-proposal-review`, `2026-11-27-people-simple-v4`.
- Capturas reutilizadas: `docs/onboarding-v4/wiki/assets/screens/`; únicamente fixtures sintéticos de las evidencias previas, identificados como tales.

## TRUST 5

- [x] Tested: revisión funcional, enlaces y renderizado ejecutados; evidencia enlazada.
- [x] Readable: tareas y pasos en español, términos de la interfaz, índice y glosario.
- [x] Unified: identidad visual y referencias de la wiki existente.
- [x] Secured: sin secretos, datos privados ni operaciones productivas; ejemplos y capturas sintéticos.
- [x] Trackable: solicitud, alcance, fuentes, generación y evidencia en esta feature.

## Siguiente

Entregar los enlaces a PDF, HTML y Markdown. El manual no se ha desplegado ni publicado en el sitio; la solicitud actual es su creación.
