# Esquema del objeto DATA de la plantilla publicada

La plantilla (`fuentes/discovery-report-template.html`, fork del dashboard de SFA Rutas 2026)
renderiza 7 pestañas desde un objeto `DATA` embebido. El composer
(`fuentes/discovery-data.js → composeDiscoveryData`) lo arma así: **base determinista del
caso** + **análisis Hermes por grupos** (funcional/calidad/plan). Ejemplo dorado completo:
`ejemplos/data-sfa.json` (el DATA real de `/dashboard/enrich/sfa/`).

## Mapa pestaña → datos

| Pestaña | Lee de |
|---|---|
| Resumen | `story.summary/epics/excluded/integrations`, `cps[]` (ruta con gates), `todo[]`, `verify`, KPIs derivados |
| Bloqueantes y preguntas | `story.questions[]` (+`questionAreas`), matriz por área (`areas`) |
| Tareas propuestas | `wbs[]`, `areas`, `phaseNames`, `fase6.planning/gate` |
| Criterios y pruebas | `story.ac/esc/ds/coverage/tests`, `tdd[]` |
| Fases | `phases[]`, `fase6.planning` |
| Reglas, roles y riesgos | `story.rules/roles/nfr/risks` |
| Documento de requerimientos | `story.*` + `doc{header,raci,layers,fields,pdf}`, `flow`, `designScreens`, `revisions` |

## Claves de nivel superior

`generated`, `story{...}`, `cps[]`, `showFutureCps`, `doc{}`, `phases[]`, `tdd[]`,
`fase6{status,planning[],gate[]}`, `wbs[]`, `areas{}`, `phaseNames{}`, `verify{}`,
`links` (null aquí), `board` (null: sin tablero), `v4Case` (null), `docVersions` (null),
`next{title,items[{href?,text,tail?}]}`, `todo[]`, `sources[]`, `texts{}` (rótulos).

`story` contiene: `id, title, lane, readiness, solicitante, po, fecha, design, designNote?,
decision_po, summary, statement, role, epics[], excluded[], integrations[], roles[], rules[],
nfr[], risks[], ac[], esc[], ds[], coverage[], tests[], questions[], questionAreas{},
flow{main,alt}, designScreens[], revisions[]`.

## Garantías de seguridad del render

- Todo texto se pinta con `textContent` (nunca innerHTML): el contenido del análisis no puede
  inyectar marcado.
- El DATA se embebe con `</` escapado (`<\/`), un solo `</script>` en la página.
- La página se sirve tras la sesión corporativa con CSP `default-src 'none'` + script/style
  inline; sin red: por eso `board/docVersions/v4Case` van en null.
