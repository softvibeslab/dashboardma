# Closure (CP5)

**Status:** lista para cierre: publicada, con acta UAT del PO y TRUST 5 corrido. Para declararla cerrada falta un solo paso humano: la ratificación de CP1/CP2 por el PO
**Feature:** onboarding-v4-guia-inicio
**Date:** 2026-12-04

## Resumen del cierre

Se entregaron F1 y F2 de la guía «Tu siguiente paso» en V4:

- **F1, guía de inicio:** al iniciar sesión, el botón «Mi siguiente paso» abre un panel con hasta 3 sugerencias, ordenadas por prioridad (BR-01): configurar áreas, pendientes de expedientes y «Traer de Azure». Cada sugerencia tiene «Ir», que abre el expediente en la pestaña correcta, y también se puede ocultar.
- **F2, asistente de Azure:** acepta un link o un número de ticket y muestra una tarjeta con el resultado. Se importa con el botón o escribiendo «importar». Si el ticket ya existe, ofrece «Ya lo tienes: abrir». Rechaza links de otros proyectos (422) y tiene un límite de consultas por persona (429).
- **Hotfix «Ir»** (`97dbdd6`, FTD `../2026-12-02-onboarding-v4-guia-ir-fix/`): el atributo `data-tab` chocaba con el manejador global de pestañas y provocaba «Cannot read properties of null (reading 'case')». Se cambió por `data-guide-tab`.

F3, la conversación libre con Hermes en la guía, quedó diferida (Q-03).

## Publicación

| Release | Fecha (UTC) | Qué | Registro |
|---|---|---|---|
| `3966606` | 2026-12-02 09:05 | Guía F1 y F2, junto con «Configurar áreas» `72ec3b1` | `publication.md` |
| `5e6deb6` (incluye `97dbdd6`) | 2026-12-02 11:31 | Hotfix «Ir», solo la web | `../2026-12-02-onboarding-v4-guia-ir-fix/publication.md` |

Producción el 2026-12-04: `8ffcffd`, publicada por otra sesión, que contiene `8e7370d`, `72ec3b1` y `97dbdd6`.

## Verificación (TRUST 5, 2026-12-04)

| Comando | Resultado |
|---|---|
| `npm run check:v4` | exit 0 |
| `npm run test:people` | 27/27 |
| `node --test --test-concurrency=1 test/v4*.test.js` | 372/373. La única falla es la prueba inestable previa `v4-questions-browser` (ver «Backlog») |
| Pruebas Python del broker y del contrato de runtime | PASS |
| `verify-governance --feature --strict` (guía y FTD) | exit 0 |
| `verify-story` (historia de la guía) | LISTA |
| Acta UAT del PO (ESC-12) | Aceptada el 2026-12-04: «acta OK» (`cp4-validation.md`) |

| Dimensión | Estado |
|---|---|
| Tested | Pasa. Hay pares RED → GREEN de T01 a T06 y la UAT del PO. La prueba inestable previa queda en el backlog |
| Readable | Pasa |
| Unified | Pasa. Reutiliza `azureScope`, la importación idempotente y `showNewCase()` |
| Secured | Pasa. La búsqueda en Azure exige rol `editor`, acepta solo campos permitidos, tiene límite por persona y rechaza links ajenos. No se encontraron secretos ni datos reales |
| Trackable | Pasa, salvo la ratificación de CP1/CP2 por el PO |

No hubo hallazgos de código de severidad alta ni media.

## Para cerrar formalmente

1. ~~Acta UAT del PO~~: **hecha** (2026-12-04).
2. ~~TRUST 5~~: **hecho** (2026-12-04).
3. ~~Publicación~~: **hecha** (2026-12-02).
4. Ratificación explícita de CP1/CP2 por el PO: **pendiente**.

## Aprendizajes

- **Atributos de datos con prefijo propio.** Un atributo `data-*` genérico (`data-tab`) puede activar manejadores globales que no esperan ese contexto. Los componentes nuevos de V4 usan un prefijo propio (`data-guide-*`). La prueba de navegador de «Ir» debe hacer clic de verdad, no llamar la función directamente.
- **Una sola publicación a la vez.** Hay varias sesiones (Claude y Codex) publicando sobre el mismo producto. Cada publicación parte de lo que ya está en producción y verifica las bases antes del cutover.
- **Pruebas de navegador en secuencia.** En paralelo dan falsos negativos; la suite V4 se corre con `--test-concurrency=1`.

## Backlog siguiente

- F3: conversación libre con Hermes en la guía (Q-03, diferida).
- Métricas de uso de la guía (Q-04).
- Agregar la guía al manual interactivo HTML5 (por ahora está documentada en `docs/onboarding-v4/README.md`).
- **Prueba inestable previa:** `test/v4-questions-browser.test.js:103` (`activeElement.name` sale `''` en lugar de `'answer'`). Falla 3 de 9 veces en HEAD y 2 de 6 en la base `7d097f4`, así que no la introdujo esta feature. Dueño y fecha: los asigna el PO. Recomendación: frontend de V4, antes del próximo release de V4.
