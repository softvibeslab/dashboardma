# ADR-001: Baja lógica con tombstone `active` y asignaciones `projects` en el estado People

**Status:** proposed (se aprueba junto con CP2)
**Date:** 2026-12-04
**Feature:** equipo-proyectos-y-desactivacion
**Deciders:** Product Owner (Rogelio), Dev

## Contexto

Las identidades de Equipo proceden exclusivamente del snapshot Azure (ADR-005 de
2026-11-27-people-simple-v4): el directorio es una copia de solo lectura que se recarga, por lo
que cualquier "borrado" local de una persona se desharía en la siguiente recarga. El solicitante
pidió "eliminar o desactivar persona" y aceptó la recomendación de desactivar («2.- Segun tu
recomendacion», chat 2026-12-04). Además pidió asignaciones persona→proyecto con granularidad
proyecto·apps, más rica que el campo plano `users[].projects` del snapshot.

El registro de persona ya tiene `enabled` ("ficha organizacional habilitada"), ignorado por la
proyección V4 y con semántica de organización, no de vigencia.

## Decisión

1. **Baja lógica, nunca borrado:** nuevo campo `active` (default `true`) en el registro de
   persona del estado `people.v1`, cambiado solo por la acción `person.active`. Es un tombstone
   local: persiste ante recargas del snapshot. `active=false` oculta a la persona de las listas
   activas de Equipo y de la vista completa, y excluye sus membresías de la proyección publicada
   (mismo patrón `continue` que los externos en `v4-directory.js`). Reactivar restaura todo.
2. **`active` es independiente de `enabled`:** semánticas distintas (vigencia vs ficha
   organizacional); ninguna prueba ni código debe acoplarlas.
3. **Proyectos en People, no en el snapshot:** nuevo campo
   `projects: [{project, apps[]}]` (default `[]`) editable con la acción `person.projects`,
   con las mismas invariantes que `person.areas` (rol coordinator, origen, `confirm`,
   `revision`, historial). El `users[].projects` del snapshot sigue siendo informativo.
4. **Sin cambio de esquema en V4:** `team-directory.v1/v2` no transporta proyectos ni estado
   `active`; solo se filtran membresías de personas desactivadas.
5. **Compatibilidad en lectura:** estados previos sin `projects`/`active` cargan con defaults;
   no hay migración de archivo.

## Alternativas consideradas

- **Borrado físico del registro People:** se descartó; reaparecería al recargar el snapshot y
  perdería historial (contra la invariante de auditoría).
- **Reutilizar `enabled` como baja lógica:** se descartó; cambiaría la semántica de un campo ya
  usado por la vista completa y ocultaría la intención.
- **Catálogo CRUD de proyectos (como áreas):** diferido; texto libre con autocompletado basta
  para la necesidad actual (Q-07 validada con la historia v1).
- **Publicar proyectos a V4:** fuera de alcance (Q-06); sería otro contrato.

## Consecuencias

- La proyección se republica en cada cambio de `active`; un fallo deja estado "pendiente de
  aplicar en V4" con reintento (patrón existente), sin perder la decisión.
- Desactivar NO revoca cuenta Microsoft ni roles (`PEOPLE_ROLES_FILE`); la UI y el manual lo
  declaran para evitar falsa sensación de control de acceso.
- El verificador de estado (`store.read`) acepta los campos nuevos como opcionales; las suites
  existentes deben seguir en verde (regresión ESC-11).
