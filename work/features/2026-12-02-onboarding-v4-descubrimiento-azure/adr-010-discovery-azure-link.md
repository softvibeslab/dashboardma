# ADR-010 — Vincular un ticket Azure a un expediente en Descubrimiento sin anular su aprobación
**Estado:** accepted. Dirección aprobada en Q-01 («apruebo descubrimiento antes de Azure con lo recomendado») y detalle ratificado con CP2 («sigue», 2026-12-02).

## Contexto

En V4 el vínculo con Azure es una fuente `kind: azure` en `sourceSnapshots`. La aceptación
funcional (`currentDecision`) es válida solo si su `functionalHash` coincide con el actual.
`functionalHash` incluye `sources: sourceReferences(s)`, es decir, todas las fuentes.

Hoy, agregar una fuente Azure a un caso con contenido (`source-import` no inicial) hace tres
cosas: crea una nueva versión funcional (`workflowState = draft`), marca
`sourceReconciliationRequired` y cambia la lista de fuentes. Cualquiera de las tres deja la
aceptación sin vigencia.

En el flujo de Descubrimiento, el ticket se crea **después** de aprobar y **a partir** del
contenido aprobado. El PO decidió (Q-01) que vincularlo no debe anular la aprobación.

## Decisión

1. **Acción nueva `source-link-discovery`**, distinta de `source-import`. Solo se permite
   si el caso no tiene fuente Azure y `accepted(s)` es verdadero. Agrega la fuente con la
   marca `origin: 'discovery-link'` y además:
   - no llama a `newFunctionalVersion` y no cambia `workflowState`;
   - no marca `sourceReconciliationRequired`;
   - no cambia las versiones de los criterios (ningún criterio la referencia).
2. **Hash de aprobación sin esa fuente:** `functionalHash` usa las referencias de fuentes
   **excluyendo** las de `origin: 'discovery-link'`. La aceptación sigue vigente porque el
   contenido aprobado no cambió. Lo mismo aplica a `sourceDigest`, la marca que decide si guardar la
   ficha exige reconciliar (hallazgo FND-001 de CP4).
3. **El resto de la trazabilidad sí la incluye:**
   - la entrega (`handoff`) y la vista listan todas las fuentes, incluida la vinculada;
   - la auditoría registra `source.link-discovery` con actor, fecha y `workItemId`;
   - el chat recibe `sourceChanged`, como en `azure-refresh`.
4. **«Actualizar fuente de Azure» no cambia:** la primera actualización posterior agrega
   una fuente normal (sin la marca) con su regla actual: nueva versión, reconciliación y
   reaprobación si el contenido de Azure cambió. Desde ese momento, Azure es una fuente
   viva del expediente.
5. **Unicidad:** dentro de `store.serial`, si otro caso ya tiene una fuente con el mismo
   `root.id`, proyecto y organización, la acción se rechaza con 409 `ticket-linked-elsewhere`
   (id y título del otro caso). Es la misma clave que usa «Traer de Azure».

## Alternativas

- **Reutilizar `source-import` no inicial (regla actual):** obliga a reconciliar y
  reaprobar cada vez. El PO lo descartó en Q-01.
- **Reestampar la aceptación de forma automática:** registraría una aprobación que nadie
  dio. Rompe la evidencia de quién aprobó.
- **Guardar el ID de Azure como campo del caso, fuera de `sourceSnapshots`:** duplica el
  modelo de vínculo y rompe la detección de duplicados de «Traer de Azure», `azure-refresh`
  y los adjuntos, que dependen de la fuente.

## Consecuencias

- La aprobación sobrevive a la vinculación, y la vinculación queda trazada en la fuente, la
  auditoría y la entrega.
- `functionalHash` deja de cubrir una clase de fuente. Es aceptable porque esa fuente no
  aporta contenido al funcional aprobado, y se fija con una prueba (T03): agregar una
  fuente `discovery-link` no cambia `functionalHash`, y agregar una normal sí.
- Los casos existentes no cambian: ninguno tiene fuentes `discovery-link`, así que su
  `functionalHash` es idéntico. Lo fija una prueba de compatibilidad.
- No se agregan dependencias ni permisos de escritura en Azure.
