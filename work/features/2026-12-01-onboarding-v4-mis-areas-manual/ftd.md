# FTD: Manual dinámico HTML5 de «Mis áreas»

**Status:** done
**Lane:** FTD
**Author:** Claude (Claude Code)
**Branch:** release de `onboarding-v4-mis-areas`
**Date:** 2026-12-01
**Ticket:** Solicitud del usuario en conversación
**Historia (opcional):** `work/stories/2026-12-01-onboarding-v4-mis-areas.md` (LISTA; sección 20, documentación a producir)

## Claridad

- **Solicitud:** «puedes crear un manual dinámico en html5» con el manual de usuario de `docs/onboarding-v4/README.md` y la nota técnica del autoservicio de `docs/people/equipo.md`.
- **Entendimiento:** Página HTML5 autocontenida e interactiva en `docs/onboarding-v4/wiki/mis-areas-manual.html`, con la identidad visual del manual existente. Incluye la guía para el equipo y la nota técnica, más buscador, filtro por audiencia, simulador del selector de áreas con sus reglas reales, demostración de la propuesta de Hermes, capturas sintéticas escritorio/móvil, preguntas frecuentes, copia de ejemplos e impresión. No cambia el producto.
- **Hecho cuando:** Abre sin red ni dependencias. El simulador aplica las mismas reglas que `my-areas.js`. El buscador y el filtro funcionan. A 390px no hay desbordamiento y no aparecen errores de consola; la verificación en navegador real lo comprueba.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la solicitud es clara | El contenido ya existe y está aprobado (historia LISTA). Se presenta en HTML5 interactivo. | Respondida |

## Intencion

Dar a cada integrante una guía práctica, que pueda probar sin tocar datos reales, de cómo elegir y cambiar sus áreas. Dar a operación la referencia del contrato de autoservicio en el mismo lugar.

## Alcance

- Incluye: `docs/onboarding-v4/wiki/mis-areas-manual.html`, capturas sintéticas en `docs/onboarding-v4/wiki/assets/mis-areas/`, enlace desde `docs/onboarding-v4/README.md` y el script de verificación.
- No incluye: cambios del producto, PDF ni publicación web del wiki (el wiki se versiona en el repositorio).
- Capa: documentación.

## Escalamiento

- [x] Una sola capa (documentación).
- [x] Sin cambio de contrato.
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorización, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas (HTML/CSS/JS sin CDN).
- [x] Sin decisión que amerite ADR.
- [x] Menos de 2 días.

## Checklist (tests primero)

- [x] T01-test: `validate-manual.mjs` comprueba el simulador (reglas de selección, payload), el buscador, el filtro por audiencia, 390px sin desbordamiento y cero errores de consola. Hecho cuando FALLA porque el manual no existe.
- [x] T01-impl: escribir el manual. Hecho cuando `node validate-manual.mjs` PASA.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node work/features/2026-12-01-onboarding-v4-mis-areas-manual/validate-manual.mjs` | `Error: RED: no existe docs/onboarding-v4/wiki/mis-areas-manual.html` |
| T01 | GREEN (1er intento) | idem | `AssertionError: imágenes cargadas`: `loading="lazy"` dejaba sin cargar las capturas de pestañas ocultas; se quitó la carga diferida |
| T01 | GREEN | idem | `"result": "PASS", "checks": 19`: simulador (cero áreas, una, varias sin principal, payload, archivada ausente, Ahora no), Hermes, filtro técnico, buscador con y sin resultados, copia, pestañas, 390px sin desbordamiento, sin recursos externos y sin errores de consola. Capturas en `evidence/` |

Excepcion TDD: N/A (la verificación es automatizada).

## TRUST 5 (alcance FTD)

- [x] Tested: RED→GREEN arriba.
- [x] Readable: español sencillo, secciones por audiencia.
- [x] Unified: identidad visual del manual general (`user-manual.html`).
- [x] Secured: solo datos sintéticos (`example.invalid`), sin secretos ni recursos externos.
- [x] Trackable: entra en el commit de release de `onboarding-v4-mis-areas`.

## Siguiente

Publicado con el release de Mis áreas.
