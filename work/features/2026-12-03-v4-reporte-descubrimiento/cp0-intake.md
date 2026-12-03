# CP0 · Reporte de descubrimiento publicado por requerimiento Azure

**Status:** aprobado para desarrollo por el solicitante («si arranca», plan de 4 fases, sesión Claude
Code 2026-12-03). **Carril:** Contrato (toca backend V4, UI, proxy y flujo Hermes).
**Historia base:** plan aprobado en el chat; insumo: informe E2E #3675 y caso real 795af1bf.

## Solicitud

> «quiero que quede con un link estatico pero el estilo seria por ejemplo (dashboard/enrich/<id de
> azure>/) … un agente especializado en hermes que tenga el workflow de como generar el Reporte de
> descubrimiento con base en el contexto del requerimiento importado de azure y que ejecute todo ese
> proceso y que avise lo que esta haciendo y cuando termine muestre un popup con el link» — solicitante,
> 2026-12-03.

## Contrato

- **Agente/servicio** `DiscoveryReportService`: etapas visibles (recolectar → redactar → renderizar →
  publicar); redacción con una inferencia Hermes (resumen ejecutivo citable); si Hermes no está
  disponible el reporte se publica igual con el resumen marcado pendiente. Consumo al ledger con origen
  `discovery-report`.
- **Contenido**: estilo SFA — resumen ejecutivo, necesidad, alcance/actores/proceso/reglas/criterios/
  escenarios de la PROPUESTA del ecosistema (marcados «Propuesto IA», sin tocar el funcional), detalle
  documental, preguntas abiertas, inventario de fuentes con cobertura. HTML autocontenido e imprimible
  (reusa `artifactHtml`).
- **Publicación**: `data/onboarding-v4/published-reports/<idAzure>/index.html`, servido por V4 en
  `https://iamobilityappsinc.com/dashboard/enrich/<idAzure>/` detrás de la MISMA sesión corporativa
  (decisión A del plan: V4 lo sirve; router nuevo en el proxy solo para ids numéricos, sin tocar
  `enrich/sfa`). Datos reales ⇒ nunca público sin sesión.
- **UX**: botón «Generar y publicar reporte» en la pestaña Reporte, progreso visible, y al terminar
  popup con el link; disparo automático opcional tras el enriquecimiento (toggle en `/admin`,
  apagado por defecto).

## Fuera de alcance

Publicación anónima/sin sesión, edición del reporte publicado, OneDrive (Q-13), carriles en la
metodología.
