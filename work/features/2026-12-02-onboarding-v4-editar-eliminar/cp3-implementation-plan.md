# Implementation Plan (CP3)

**Status:** in-progress
**Feature:** onboarding-v4-editar-eliminar
**Date:** 2026-12-02

Rama `feat/v4-editar-eliminar-20261202` desde `5e6deb6` (producción con el hotfix de la guía).

## Pares TDD

| ID | AC | Tarea | Hecha cuando |
|---|---|---|---|
| T01 | AC-08, AC-09, AC-10 | Borrado lógico de requerimientos (store, ruta, `canDelete`, 410, guía e importación) | HTTP RED → GREEN |
| T02 | AC-01..AC-06 | Renombrar, reemplazar URL y retiro lógico de fuentes | HTTP RED → GREEN |
| T03 | AC-01, 03, 04, 05, 07, 08 | Interfaz: menús «⋯», diálogos y «fuente eliminada» | navegador RED → GREEN |
| T04 | AC-11 | UAT | Excepción TDD: validación manual |

## Despliegue

Solo la web V4, con la receta web-only y base `5e6deb6` (requiere el acceso SSH restablecido).
Rollback: recrear la imagen anterior. Los datos retirados o eliminados quedan en el almacén y
se pueden restaurar por operación.
