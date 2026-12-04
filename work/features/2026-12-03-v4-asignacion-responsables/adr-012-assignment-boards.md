# ADR-012 — Tableros de asignación en V4 con manifiesto instalado y asignadores privados

**Estado:** accepted.

**Numeración:** se ratificó como ADR-011; se renumeró a ADR-012 el 2026-12-03 porque `work/features/2026-12-03-v4-azure-import-enriquecimiento-inicial/adr-011-analisis-documental-por-formato.md` ya usaba ese número (hallazgo de TRUST 5). El contenido no cambió.

**Ratificación:** Ratificado por el PO el 2026-12-03 en la sesión de Claude Code: «ratifico CP1, CP2 y ADR-011».

## Contexto

El PO pidió guardar en el servidor quién atiende cada área de tareas y cada pregunta de un
reporte de descubrimiento, con las áreas y personas de Equipo, y poder reutilizarlo en V4.

Hoy:

- el reporte SFA es estático y lo sirve el dashboard principal;
- V4 ya tiene sesión SSO, el directorio de equipo publicado por Equipo y el patrón `mutate`
  (revisión, recibos, auditoría);
- reconstruir el dashboard principal publicaría cambios ajenos que siguen sin desplegar.

## Decisión

1. **El recurso vive en V4.** Rutas `GET /api/assignment-boards/{boardId}` y
   `POST /api/assignment-boards/{boardId}/actions`.
   - Almacén `dataDir/assignment-boards/{boardId}.json`, con escritura atómica y serializada
     por tablero, y el mismo esquema de recibos y auditoría que los casos.
   - Se despliega con la receta web de V4, sin reconstruir el dashboard principal.
2. **Manifiesto del tablero, de solo lectura para la API.** Va en
   `dataDir/assignment-boards/manifests/{boardId}.json` con el esquema
   `onboarding.v4.assignment-board-manifest.v1`.
   - Contiene `boardId`, `title`, `areas` (código del WBS → id de área de Equipo y etiqueta)
     e `items` (`question:Q-xx` o `task:<id>` con su área).
   - Lo genera `build.py` junto con el reporte y lo instala el despliegue.
   - No contiene personas.
3. **Asignadores en configuración privada.** Van en
   `dataDir/assignment-boards/access/{boardId}.json` (`assigners: [actorId…]`).
   - Se instala en el servidor y no se versiona: los ids de actor pueden ser correos.
   - Sin ese archivo, el tablero es de solo lectura para todos.
4. **El dueño efectivo se calcula en el servidor.**
   - Tarea: `areaOwners[área]`.
   - Pregunta: `itemOwners[clave]` (cambio manual) o, si no hay, `areaOwners[área]`, marcado
     como `source: 'area-leader'` o `'manual'`.
   - Quitar el cambio manual (`actorId: null`) devuelve la pregunta al líder.
   - Las tareas no aceptan dueño propio: responden 400 `item-follows-area`.
5. **Personas.** Las personas elegibles son los actores con membresía en el directorio de
   equipo, con el nombre de la identidad V4. La API no devuelve correos.
   - Una asignación cuyo actor ya no está en el área mapeada se conserva y se marca
     `inArea: false`.
   - Si el actor desaparece del directorio, también se conserva y se marca
     `inDirectory: false`.
6. **Ítems retirados del manifiesto.** Se omiten en la vista y se conservan en el almacén y
   la auditoría.

## Alternativas

- **Endpoint en el dashboard principal:** obliga a reconstruir su imagen, y hoy hay dos JS
  sin publicar en ese servidor. Además no reutiliza el directorio ni la sesión de V4.
- **Guardar en el navegador y exportar:** el PO lo descartó porque quiere un guardado
  compartido.
- **Asignadores por rol `editor`:** el PO pidió una lista nominal que incluye a alguien sin
  rol de edición (Álvaro).
- **Validar los ítems sin manifiesto (solo por forma):** permitiría basura y no deja calcular
  «todas las tareas del área».

## Consecuencias

- V4 gana un recurso genérico por `boardId`, que después pueden usar los casos de V4 (Q-07).
- El despliegue instala tres cosas: el código, el manifiesto y la lista privada.
- La lista de asignadores se cambia editando el archivo privado. No hay pantalla para eso en
  esta versión.
- El markdown de la Fase 6 deja de ser la fuente de personas (Q-05).
