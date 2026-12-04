# Closure (CP5)

**Status:** lista para cierre: publicada (incluye «Configurar áreas»), con acta UAT del PO (2026-12-04) y TRUST 5 corrido de nuevo. Para declararla cerrada falta un solo paso humano: la ratificación de CP1/CP2 por el PO
**Feature:** onboarding-v4-mis-areas
**Date:** 2026-12-01

## Resumen del cierre

Se entregó el autoservicio de áreas en V4:

- **Primera sesión:** el modal «Bienvenido» pide áreas y área principal; se puede posponer con «Ahora no».
- **Menú del nombre:** incluye «Mis áreas» y «Cerrar sesión», en escritorio y en móvil.
- **Propuesta de Hermes «Mis áreas»:** solo para las áreas propias; la aplica la persona.

- **«Configurar áreas» (historia v4, `72ec3b1`):** ventana con todas las áreas activas y buscador, para que cada persona configure solo sus propias áreas. Si alguien no tiene áreas al iniciar sesión, la ventana se abre sola. El riesgo M1 quedó aceptado por el PO.

People sigue siendo el único escritor (ADR-005): la nueva acción `person.areas.self` se autoriza por el binding de la sesión y republica la proyección v1 sin cambiar su esquema. No hubo cambios de roles, permisos ni grants.

## Verificación

- `npm run check:v4` OK; `npm run check:people` OK.
- `npm run test:people`: 27/27. `npm run test:v4`: 362/362 (incluye el E2E nuevo en Chrome real).
- Pruebas Python: `v4_team_areas_broker_test.py` PASS y `v4_runtime_contract_test.py` PASS.
- Historia: `verify-story` LISTA.
- Evidencia TDD y UAT automatizada en `cp4-validation.md` y `evidence/uat/`.

## Publicación

| Release | Fecha (UTC) | Qué | Registro |
|---|---|---|---|
| `7d097f4` | 2026-12-02 07:24 | Mis áreas, plan a (People, Hermes y web) | `publication.md` |
| `3966606` (incluye `72ec3b1`) | 2026-12-02 09:05 | «Configurar áreas», junto con la guía | `../2026-12-02-onboarding-v4-guia-inicio/publication.md` |

Producción el 2026-12-04: `8ffcffd`, publicada por otra sesión, que contiene `7d097f4` y `72ec3b1`.

## TRUST 5 de cierre (2026-12-04)

Se corrió de nuevo, en un contexto aislado, sobre HEAD `87d3bfe`, que contiene esta feature y la guía:

- `npm run check:v4`: exit 0.
- `npm run test:people`: 27/27.
- `node --test --test-concurrency=1 test/v4*.test.js`: 372/373. La única falla es la prueba inestable previa `v4-questions-browser`, que también falla en la base `7d097f4`. Está registrada en el backlog del CP5 de la guía.
- Pruebas Python del broker y del contrato de runtime: PASS.
- `verify-governance --feature --strict`: exit 0. `verify-story`: LISTA.
- Acta UAT del PO: «acta OK», 2026-12-04 (`cp4-validation.md`).

| Dimensión | Estado |
|---|---|
| Tested | Pasa, con la UAT del PO incluida |
| Readable | Pasa |
| Unified | Pasa |
| Secured | Pasa. M1 aceptado por el PO con cita; B1 y B2 en el backlog |
| Trackable | Pasa, salvo la ratificación de CP1/CP2 por el PO |

No hubo hallazgos de código de severidad alta ni media.

## TRUST 5 inicial (2026-12-01)

Ejecutado el 2026-12-01 en un contexto aislado. Resultado: **no pasa todavía**, y solo por pendientes humanos o de trazabilidad. El gate no encontró defectos de severidad alta ni media, y las 7 observaciones de severidad baja se atendieron así:

| Obs. | Estado |
|---|---|
| 1. Propuesta de áreas marcada obsoleta al editar la ficha | Resuelta (RED→GREEN) |
| 2. Un vínculo roto deja a todo el equipo con 503 | Riesgo aceptado y en backlog |
| 3. Catálogo expuesto sin binding | Resuelta (RED→GREEN) |
| 4. Accesibilidad del menú y foco inicial | Resuelta (RED→GREEN) |
| 5. `SOUL.md` y skill sin actualizar | Resuelta |
| 6. Un área archivada se retira al guardar | Documentada en el manual |
| 7. «Ahora no» sobre onboarding completado | Resuelta |

Además, la UAT automatizada encontró y corrigió un defecto propio: el menú de identidad era inalcanzable a 390px.

| Dimensión | Estado |
|---|---|
| Tested | Pasa en lo automatizable; el acta UAT del PO llegó el 2026-12-04 |
| Readable | Pasa |
| Unified | Pasa (ahora con `SELF_URL` compartido) |
| Secured | Pasa en código; falta la revisión humana |
| Trackable | Pendiente: ratificación de CP1/CP2 y commit/publicación por el flujo del producto |

## Para cerrar formalmente

1. ~~Acta UAT del PO~~: **hecha** (2026-12-04, «acta OK», en `cp4-validation.md`).
2. Ratificación explícita de CP1/CP2 por el PO: **pendiente**.
3. Revisión de seguridad: se hizo una revisión independiente previa a publicar. El hallazgo medio M1 quedó resuelto con el plan a (decisión del PO); B1 y B2 siguen en el backlog. La revisión humana queda opcional, a criterio del PO.
4. ~~Commit y publicación~~: **hecho**. Commits `a01ffe1` y `7d097f4` en la rama `feat/v4-mis-areas-20261201`, publicados el 2026-12-02 (ver `publication.md`). «Configurar áreas» `72ec3b1` se publicó con la guía ese mismo día.

## Aprendizajes

- Las pruebas de navegador con capturas a 390px encontraron un defecto (identidad oculta en móvil) que las pruebas HTTP no podían detectar. Conviene que toda UI nueva de V4 incluya una aserción de alcanzabilidad en móvil.
- En este macOS, `npm test` completo se cuelga en las pruebas que lanzan el binario `chromium`, que no existe en el equipo. Las suites `test:v4` y `test:people` sí usan Google Chrome. Es un problema del entorno, previo a esta feature.

## Backlog siguiente

- Desacoplar la disponibilidad de «Mis áreas» de un vínculo roto en `PeopleV4Directory.links()` (obs. 2).
- Chat global fuera de expediente para pedir el cambio de áreas (Q-07).
- Reflejar en el historial del chat el estado «aplicada en tus áreas» tras recargar.
- Ajustar las pruebas `people-browser` y `v3-*-browser` para que usen la misma detección de Chrome que `v4-browser`.
