# SRS (CP1)

**Status:** ratificado
**Ratificación:** Ratificado por el PO el 2026-12-02 en la sesión de Claude Code (respuesta a la pregunta de cierre): «Ratifico y agrega los NFR (Recomendado)».
**Feature:** onboarding-v4-editar-eliminar
**Date:** 2026-12-02

## Problem

No se pueden corregir ni quitar fuentes equivocadas del contexto, ni eliminar requerimientos
creados por error.

## Needs

- NEED-001: Renombrar archivos y enlaces sin alterar su evidencia.
- NEED-002: Reemplazar el contenido (versión de archivo o URL de enlace).
- NEED-003: Retirar fuentes de V4 de forma durable, conservando las citas históricas.
- NEED-004: Editar título e iniciativa desde la lista.
- NEED-005: Que solo quien creó un requerimiento pueda eliminarlo, y que desaparezca de todas las vistas.

## Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Un trabajo tardío publica una fuente retirada | high | Verificar el retiro al publicar (NFR-01) |
| Cambiar el URL altera hashes históricos | med | El URL nuevo crea una captura nueva; las capturas previas conservan el suyo |

## Traceability

NEED-001→AC-01/02; NEED-002→AC-03; NEED-003→AC-04/05/06; NEED-004→AC-07; NEED-005→AC-08/09/10.

## Human Approval

- [ ] Ratificación pendiente.
