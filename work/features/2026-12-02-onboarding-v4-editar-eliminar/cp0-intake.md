# Intake (CP0)

**Status:** draft
**Feature:** onboarding-v4-editar-eliminar
**Product:** dashboardma — onboarding V4
**Owner:** responsable del producto
**Date:** 2026-12-02
**Historia:** `work/stories/2026-12-02-onboarding-v4-editar-eliminar.md` (LISTA)

## 1. Entrada

Conversación con el PO (2026-12-02): «el plan A» y «solo lo puede eliminar el que lo creo».

Resumen: editar y eliminar los archivos y enlaces del requerimiento (retiro lógico) y los
requerimientos de la lista Funcionalidades (eliminar solo quien lo creó; borrado lógico).

## 2. Contexto

- Subir una versión nueva de un archivo ya existe.
- Cada archivo, enlace y requerimiento guarda `createdBy`.
- La historia sharepoint-context conserva la importación de SharePoint y los adjuntos de Azure.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| Historia | doc | `work/stories/2026-12-02-onboarding-v4-editar-eliminar.md` | no |
| Código V4 | repo | `src/onboarding-v4/context-*.js`, `store.js`, `server.js`, `public/onboarding-v4/*` | no |

## 4. Preguntas Abiertas

- Q-03 (adjuntos de Azure): diferida. Q-01 y Q-02 quedaron validadas con la historia.

## 5. No-Goals

- SharePoint, adjuntos de Azure, borrado remoto, papelera en la interfaz y cambios de roles.

## 6. Capas Afectadas

- [x] backend V4
- [x] frontend V4

## 7. Responsables Preliminares

- Accountable: responsable del producto.

## 8. Tamano Estimado

~2–3 días: CP1/CP2 obligatorios.

## Gate CP0 -> CP1

- [x] Contexto y fuentes.
- [x] No-goals.
- [x] Accountable.
- [x] Preguntas registradas.
