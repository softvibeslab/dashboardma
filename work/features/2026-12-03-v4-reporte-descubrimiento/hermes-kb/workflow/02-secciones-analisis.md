# Contrato de las 8 secciones de análisis (JSON exacto)

La etapa «redactar» pide a Hermes 8 inferencias `intent: ask`, cada una con
`text = JSON.stringify({seccion, task, formato})`. **Cada respuesta es SOLO un objeto JSON
válido y compacto que cabe en 1800 tokens de salida** (el worker corta en 2000). Las claves
son literales: la plantilla las lee tal cual (incluidos espacios y acentos).

La fuente de verdad ejecutable es `fuentes/discovery-data.js` (`analysisRequests()`); este
documento es su descripción. Secciones y claves:

| # | seccion | grupo | Claves que devuelve | Topes |
|---|---|---|---|---|
| 1 | `resumen` | funcional | `summary` (≤900 chars), `statement` (Como/quiero/para), `role`, `design`, `epics[]`, `excluded[]`, `todo[{strong,text}]` | épicas ≤5, exclusiones ≤6, todo ≤5 |
| 2 | `negocio` | funcional | `integrations[{Elemento,Tipo,'Cambio esperado',Responsable}]`, `roles[{Rol,'Que puede hacer','Que no puede hacer'}]`, `rules[{ID,Regla,Fuente,Ejemplo}]`, `nfr[{ID,Atributo,'Requisito medible'}]`, `risks[{Tipo,Descripcion,Mitigacion,Responsable}]`, `flow{main[],alt[]}` | reglas ≤10, resto ≤5, pasos ≤8 |
| 3 | `preguntas` | funcional | `questions[{ID,Categoria,'Pregunta o supuesto','Recomendacion IA','Impacto si se decide mal','Para quien',Bloquea,Estado}]`, `questionAreas{'Q-xx':{area,why}}`, `designScreens[{'Pantalla / componente','Existe en el diseno',Observaciones}]`, `layers[]`, `docFields[{field,type,required,description,rule}]` | preguntas ≤8 |
| 4 | `criterios` | calidad | `ac[{ID,'Criterio (Dado / Cuando / Entonces)',Tipo,'Estado PO'}]`, `coverage[{AC,Escenarios,Estado}]` | AC ≤10 |
| 5 | `escenarios` | calidad | `esc[{ID,'AC cubiertos',Tipo,'Resultado esperado',Datos,'Nivel de prueba','Estado PO'}]`, `tests[{Escenario,'Prueba automatizada prevista'}]` | ≤12; incluir TODOS los del requerimiento |
| 6 | `datos` | calidad | `ds[{ID,Descripcion,Registros,'Validado PO'}]` | ≤8 juegos, SIEMPRE simulados |
| 7 | `fases` | plan | `phases[{Fase,Contenido,'REQ cubiertos',Salida}]`, `phaseNames{F0:..}`, `planning[{Fase,'Horas totales (suma manual)','Fecha inicio','Fecha fin','Hito de salida','Aprobada por PO'}]`, `fase6Status`, `gate[{text,done}]` | fases ≤4 |
| 8 | `wbs` | plan | `wbs[{id,task,area,phase,dep,leaf,parent,hours}]`, `tdd[{ID,'AC / REQ',Tarea}]` | ≤20 subtareas hoja, ≤8 pares TDD |

## Convenciones

- `area` ∈ `PM, UX, IN, DA, BE, FE, AN, QA, SE` (PM/Gobierno, UX/UI, Infra/DevOps, Data,
  Backend, Frontend, Android, QA, Seguridad).
- `'Estado PO'` y `'Validado PO'` siempre `"Propuesto IA"` (el PO los cambia después).
- `Bloquea` ∈ `"Sí" | "No"`; `Estado` de preguntas inicia `"Abierta"`.
- WBS: fila padre `leaf:false,parent:false`; subtarea `leaf:true,parent:true` con `id`
  jerárquico (`1`, `1.1`); `hours` solo en hojas, en modo IA+harness.
- `phases`/`planning` usan prefijo `F0..F4` en `Fase` (p. ej. `"F0 Fundaciones"`).

## Errores comunes que rompen la plantilla

- Devolver markdown o texto alrededor del JSON (el parser lo tolera, pero no lo garantices).
- Cambiar una clave («Criterio (Dado/Cuando/Entonces)» sin espacios ≠ la clave real).
- Exceder el presupuesto de salida: la respuesta llega cortada y la sección entera se pierde
  (`provider-incomplete`). Mejor 8 escenarios completos que 14 truncados.
