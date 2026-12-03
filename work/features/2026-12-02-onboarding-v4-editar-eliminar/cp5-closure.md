# Closure (CP5)

**Status:** cerrada
**Feature:** onboarding-v4-editar-eliminar
**Date:** 2026-12-02

## Entregado

- Editar y eliminar fuentes del requerimiento (renombrar, reemplazar archivo, cambiar enlace, eliminar de V4 con retiro lógico) y requerimientos (editar título e iniciativa; borrado lógico solo por quien lo creó).
- Publicado en `a7bd6d0` (`publication.md`); corrección D-02 publicada en `7ec1dfa` (FTD `2026-12-02-onboarding-v4-renombrar-visible`).

## Gates

- [x] Historia LISTA (`verify-story`).
- [x] CP1 y CP2 ratificados por el PO, con NFR-01..03 en CP2.
- [x] TDD RED → GREEN (`cp4-validation.md`).
- [x] TRUST 5: técnico pasa con observaciones (`cp4-validation.md`).
- [x] UAT del PO (ESC-09): aceptada («Lo probé y lo acepto»).
- [x] Decisiones del PO: D-01 dejar así; D-02 corregido y publicado; D-03 registrado con recomendación de no cambiar salvo que se alcance el tope.
- [x] Prueba intermitente `v4-delivery-template-browser` corregida (FTD `2026-12-02-onboarding-v4-prueba-entrega-estable`).

## Fuera de alcance / siguientes

- Hermes sigue viendo el nombre original de una fuente renombrada (preserva la huella del manifiesto y los diagnósticos vigentes).
- SharePoint y adjuntos de Azure (Q-03, diferido).
- Huecos de prueba no bloqueantes señalados por TRUST 5: 409 en delete/replace, verificación de «nada cambió» tras 403, AC-05 por HTTP.
