# Closure (CP5)

**Status:** publicada (2026-12-02, release `7d097f4`, ver `publication.md`). Faltan solo firmas humanas: acta UAT del PO y ratificación de CP1/CP2
**Feature:** onboarding-v4-mis-areas
**Date:** 2026-12-01

## Resumen del cierre

Se entregó el autoservicio de áreas en V4:

- **Primera sesión:** el modal «Bienvenido» pide áreas y área principal; se puede posponer con «Ahora no».
- **Menú del nombre:** incluye «Mis áreas» y «Cerrar sesión», en escritorio y en móvil.
- **Propuesta de Hermes «Mis áreas»:** solo para las áreas propias; la aplica la persona.

People sigue siendo el único escritor (ADR-005): la nueva acción `person.areas.self` se autoriza por el binding de la sesión y republica la proyección v1 sin cambiar su esquema. No hubo cambios de roles, permisos ni grants.

## Verificación

- `npm run check:v4` OK; `npm run check:people` OK.
- `npm run test:people`: 27/27. `npm run test:v4`: 362/362 (incluye el E2E nuevo en Chrome real).
- Pruebas Python: `v4_team_areas_broker_test.py` PASS y `v4_runtime_contract_test.py` PASS.
- Historia: `verify-story` LISTA.
- Evidencia TDD y UAT automatizada en `cp4-validation.md` y `evidence/uat/`.

## TRUST 5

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
| Tested | Pasa en lo automatizable; falta el acta UAT del PO |
| Readable | Pasa |
| Unified | Pasa (ahora con `SELF_URL` compartido) |
| Secured | Pasa en código; falta la revisión humana |
| Trackable | Pendiente: ratificación de CP1/CP2 y commit/publicación por el flujo del producto |

## Para cerrar formalmente

1. Que el PO recorra el flujo y registre el acta en `cp4-validation.md`.
2. Ratificación explícita de CP1/CP2 por el PO.
3. Revisión de seguridad: se hizo una revisión independiente previa a publicar. El hallazgo medio M1 quedó resuelto con el plan a (decisión del PO); B1 y B2 siguen en el backlog. La revisión humana queda opcional, a criterio del PO.
4. ~~Commit y publicación~~: **hecho**. Commits `a01ffe1` y `7d097f4` en la rama `feat/v4-mis-areas-20261201`, publicados el 2026-12-02 (ver `publication.md`).

## Aprendizajes

- Las pruebas de navegador con capturas a 390px encontraron un defecto (identidad oculta en móvil) que las pruebas HTTP no podían detectar. Conviene que toda UI nueva de V4 incluya una aserción de alcanzabilidad en móvil.
- En este macOS, `npm test` completo se cuelga en las pruebas que lanzan el binario `chromium`, que no existe en el equipo. Las suites `test:v4` y `test:people` sí usan Google Chrome. Es un problema del entorno, previo a esta feature.

## Backlog siguiente

- Desacoplar la disponibilidad de «Mis áreas» de un vínculo roto en `PeopleV4Directory.links()` (obs. 2).
- Chat global fuera de expediente para pedir el cambio de áreas (Q-07).
- Reflejar en el historial del chat el estado «aplicada en tus áreas» tras recargar.
- Ajustar las pruebas `people-browser` y `v3-*-browser` para que usen la misma detección de Chrome que `v4-browser`.
