# CP0 — Responsables relevantes y predeterminados del reporte

**Status:** propuesta, pendiente de aprobación
**Lane:** Contrato CP0-CP5
**Date:** 2026-12-04
**Historia:** work/stories/2026-12-04-v4-report-area-defaults.md
**Base:** de057760ffec551281b839bd9eebf401b72feb57 (código productivo fbce530)

## Solicitud

El usuario pide que «Responsables por área» del reporte generado muestre sólo áreas con tareas o subtareas y asigne por defecto al líder del área; si no existe, a la persona de respaldo indicada por el usuario.

## Alcance propuesto

- Filtrar únicamente la tabla de responsables por presencia de cualquier fila WBS, padre u hoja.
- Conservar el responsable existente del área; aplicar el respaldo configurado cuando nunca se eligió uno.
- Conservar cambios manuales, incluidas desasignaciones explícitas; coherencia entre selector, tareas y KPI.
- Aplicar el comportamiento a reportes existentes y futuros conservando su contenido funcional guardado.

## Contexto verificado

- `discovery-report-template.html` muestra actualmente todas las áreas del tablero, incluso con conteos 0/0.
- El contrato vigente BR-04 define líder como la persona asignada al área dentro del reporte.
- Equipo no declara un líder global por área; no debe inferirse de las membresías ni copiarse de otro reporte.
- La identidad de respaldo solicitada existe y tiene membresía en el directorio. Su identificador se configura privadamente; no se introduce en el código ni en estos ejemplos.
- La tabla del ejemplo tiene tres áreas con trabajo y seis con conteos 0/0.
- Los reportes guardados son HTML con hash de integridad; cambiar la plantilla no modifica por sí solo lo ya publicado.

## Decisión pendiente

Q-01: confirmar si «líder» conserva su significado contractual actual (responsable del área en ese reporte) o si se solicita una fuente de liderazgo global en Equipo. La segunda opción cambia el alcance y exige una propuesta adicional del modelo de Equipo.

## Aprobación

Pendiente. La petición original se registra como solicitud, no como ratificación de este contrato todavía no presentado. No se modificó código productivo.
