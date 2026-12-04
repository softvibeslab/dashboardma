# Historia Enriquecida: `<titulo corto de la historia o requerimiento>`

**Readiness:** BORRADOR
**ID:** `<HU-xxx o referencia del backlog>`
**Solicitante:** `<rol de quien pidio el requerimiento>`
**Product Owner (aprueba):** `<rol>`
**Enriquecido por:** `<persona o agente>`
**Fecha:** `<yyyy-mm-dd>`
**Version:** v1

> Expediente unico de la historia: todo lo necesario para decidir **que** se va a construir
> antes de escribir codigo. Enriquecer **no autoriza implementacion**. El desarrollo solo
> inicia cuando `Readiness: LISTA` y el verificador lo confirma:
> `install/verify-story.sh <este-archivo>` (o `.ps1`). Guia y banco de preguntas:
> `docs/story-readiness.md`.
>
> Valores controlados (el verificador los lee; escribelos tal cual):
> - Readiness: `BORRADOR` | `EN REVISION` | `LISTA` | `BLOQUEADA`
> - Origen: `Proporcionado` (lo dio el solicitante) | `Propuesto IA` (lo construyo el agente) |
>   `Propuesto Hermes` (lo propuso la base de conocimiento; igual requiere aceptacion del PO)
> - Estado PO: `Pendiente` | `Aceptado` | `Ajustar` | `Rechazado` | `Descartado`
> - Validado PO (datos): `Pendiente` | `Si` | `Ajustar` | `No`
> - Tipo de punto abierto: `Pregunta` | `Supuesto` | `Diferida`
> - Estado de punto abierto: `Abierta` | `Respondida` | `Validado` | `Descartada` | `Diferida`
>
> Privacy by default: sin datos reales, secretos ni nombres de clientes. Los datos de prueba
> son simulados o anonimizados.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** `<una o dos frases en lenguaje de negocio>`
- **Por que ahora:** `<problema o oportunidad, con evidencia si existe>`
- **Costo de no hacerlo:** `<que pasa si no se construye>`
- **Alternativa mas barata considerada:** `<proceso manual, configuracion, nada... y por que no basta>`

## 2. Historia

Como `<actor>`, quiero `<capacidad>`, para `<valor de negocio>`.

- **Problema actual:** `<dolor concreto>`
- **Metrica de exito:** `<indicador observable y meta, o N/A con razon>`

## 3. Insumos Recibidos

Que entrego el solicitante y que construye el agente para que el PO lo acepte.

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | `<Si/No/Parcial>` | `<ruta o referencia>` | `<usar / completar>` |
| Diseno (mockup, prototipo, wireframe) | `<Si/No/Parcial/No aplica>` | `<ruta o referencia>` | `<usar / proponer wireframe / pedir diseno>` |
| Criterios de aceptacion | `<Si/No/Parcial>` | `<ruta o referencia>` | `<usar / proponer (Propuesto IA)>` |
| Escenarios de prueba | `<Si/No/Parcial>` | `<ruta o referencia>` | `<usar / proponer (Propuesto IA)>` |
| Datos de prueba | `<Si/No/Parcial>` | `<ruta o referencia>` | `<usar / simular (Simulado IA)>` |
| Reglas de negocio | `<Si/No/Parcial>` | `<ruta o referencia>` | `<usar / proponer>` |
| Contratos o integraciones | `<Si/No/No aplica>` | `<ruta o referencia>` | `<usar / preguntar>` |

### Fuentes De Contexto

**Modo de contexto:** `<workspace+hermes | workspace>`

Solo cuenta como consultada la fuente que efectivamente se leyo (repos del workspace) o que
Hermes declara como consultada en su respuesta; un HTTP 200 no prueba consulta.

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| `<repo o servicio>` | `<repo workspace / Hermes / documento>` | `<Si/No/Parcial>` | `<ruta, rama y commit, o request_id de Hermes>` | `<que aporto o por que no>` |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | `<algo dicho o documentado>` | `<fuente>` | - |
| Supuesto | `<algo inferido que nadie confirmo>` | `<por que se asume>` | `<impacto>` |

Todo supuesto con impacto alto se registra tambien como punto abierto (seccion 17).

## 5. Alcance

**Incluye:**

- `<que entra>`

**No incluye:**

- `<que no entra y por que>`

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| `<rol>` | `<acciones>` | `<restricciones>` |

## 7. Flujos

**Flujo principal:**

1. `<paso>`

**Flujos alternos y de error:**

- `<FA-01: condicion -> comportamiento esperado>`

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | `<regla verificable>` | `<hecho o decision>` | `<caso concreto>` |

## 9. Diseno

**Estado del diseno:** `<Aprobado | Borrador | No existe | No aplica>`
**Fuente del diseno:** `<enlace o ruta, version del design system, o "wireframe propuesto en este documento">`

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| `<pantalla>` | `<Si/No>` | `<estados>` | `<faltantes o dudas>` |

Si el diseno no existe y la historia tiene interfaz, el agente propone aqui un wireframe
textual (estructura, campos, acciones, mensajes) para que el PO lo apruebe; mientras no se
apruebe, la historia no puede quedar LISTA. Si no hay interfaz, usa `No aplica`.

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| `<entidad, API, evento, archivo, servicio externo>` | `<lectura/escritura/nuevo/cambio>` | `<que cambia>` | `<rol o equipo>` |

## 11. Criterios De Aceptacion

Cada criterio es binario y observable. Los que construye el agente van como `Propuesto IA`
hasta que el PO los acepte.

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | `<Proporcionado/Propuesto IA>` | Dado `<contexto>`, cuando `<accion>`, entonces `<resultado observable>` | `<positivo/negativo/borde>` | Pendiente | `<comentario>` |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

Escenarios que QA automatiza y que el PO ejecuta en la prueba de usuario (UAT). Cada uno
cubre criterios y usa un set de datos de la seccion 13.

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | `<positivo/negativo/borde/regresion>` | `<estado inicial>` | `<1. ... 2. ...>` | `<resultado observable>` | DS-01 | `<unit/integration/e2e/UAT manual>` | `<Proporcionado/Propuesto IA>` | Pendiente |

## 13. Datos De Prueba

Si el solicitante no entrega datos, el agente los **simula** aqui mismo para que el PO
valide que aplican. Nunca datos reales.

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | `<que representa>` | `<Proporcionado PO/Simulado IA>` | `<n>` | `<BR-xx / AC-xx que ejercita>` | Pendiente | `<comentario>` |

### DS-01 - `<nombre del set>`

| `<campo>` | `<campo>` | `<campo>` | Nota |
|---|---|---|---|
| `<valor>` | `<valor>` | `<valor>` | `<por que este registro>` |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01 | `<cubierto / HUECO>` |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | `<rendimiento/seguridad/accesibilidad/offline/i18n/auditoria/...>` | `<umbral verificable o "No aplica" con razon>` |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** `<cuales o ninguno>`
- **Permisos y abuso:** `<que pasa si un usuario sin permiso intenta la accion>`
- **Casos borde:** `<vacio, uno, muchos, maximo, duplicado, concurrente, expirado, sin red, sin permisos>`
- **Mensajes de error al usuario:** `<texto o criterio>`

## 17. Puntos Abiertos

Solo lo que cambia el resultado. Cada pregunta trae la recomendacion del agente para que el
PO decida rapido. Un punto que bloquea y sigue `Abierta` impide pasar a desarrollo.

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | `<Pregunta/Supuesto/Diferida>` | `<categoria del banco>` | `<pregunta concreta>` | `<opcion recomendada y por que>` | `<impacto>` | `<Si/No>` | `<rol>` | `<respuesta>` | Abierta |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| `<dependencia/riesgo/bloqueo>` | `<detalle>` | `<accion>` | `<rol>` |

## 19. Estrategia De Pruebas TDD

Como los escenarios aceptados se convierten en pruebas antes del codigo
(`rules-neutral/workflow-tdd.md`). El plan detallado lo produce `/test-plan`.

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `<nombre de la prueba>` | `<unit/integration/e2e>` | DS-01 |

## 20. Documentacion A Producir

- [ ] `<manual de usuario / notas de version / documentacion de API / runbook / ninguna (razon)>`

## 21. Carril Recomendado

- **Carril:** `<FTD | Contrato CP0-CP5 | Contrato ai-specs>`
- **Razon:** `<criterios de escalamiento que aplican o no (rules-neutral/workflow-lanes.md)>`
- **Estimacion gruesa:** `<S/M/L o dias>`
- **Siguiente paso:** `<scaffold-feature --ftd | /intake | scaffold-ai-spec>`

## 22. Aprobacion Del Product Owner

La aprobacion es un intercambio aparte, despues del ultimo cambio. Responder una pregunta
o el silencio no es aprobacion: se cita textualmente.

**Decision del PO:** Pendiente
**Aprobado por (nombre y rol):** `<nombre y rol>`
**Fecha de aprobacion:** `<yyyy-mm-dd>`
**Evidencia de aprobacion (cita y canal):** `<"texto exacto" - canal (reunion, correo, ticket)>`
**Version aprobada:** `<v1>`

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | `<yyyy-mm-dd>` | Creacion | `<origen>` |

## 24. Estimacion Para Cotizacion

Obligatoria en el carril Descubrimiento (`/estimate`); opcional en los demas. Estima sobre
lo que la historia sabe y declara lo que no: cada punto abierto bloqueante sube la
contingencia y queda como supuesto de la cotizacion.

**Modo de estimacion:** con IA y harness

Por defecto las horas suponen desarrollo asistido por IA con este harness: el enriquecimiento
ya hecho (`/enrich`), pruebas generadas desde ESC-xx y DS-xx, codigo con el agente y TDD,
documentacion con `/document` y validacion con `/qa-validate`. Las decisiones humanas (PO,
datos, contratos, aprobaciones) no se aceleran con IA: se estiman aparte. Solo si el equipo
no trabaja con IA, cambia el modo a `tradicional` y justificalo.

### Inventario de cambios (base de la estimacion)

Cada hora sale de un cambio concreto ubicado en el codigo o en la historia; lo que no esta en
el inventario no se estima.

| Componente | Cambio concreto | Evidencia |
|---|---|---|
| `<app, servicio, datos, pruebas>` | `<que se modifica: archivos, consultas, endpoints, escenarios>` | `<ruta, seccion o pregunta Q-xx>` |

- **Version de la historia estimada:** `<v1>`
- **Readiness al estimar:** `<BORRADOR | EN REVISION | LISTA>`
- **Puntos abiertos bloqueantes al estimar:** `<n (Q-xx, Q-yy)>`

| Actividad | Rol | Optimista (h) | Probable (h) | Pesimista (h) | PERT (h) | Nota / supuesto |
|---|---|---|---|---|---|---|
| Refinamiento y analisis | `<rol>` | `<o>` | `<p>` | `<pe>` | `<(o+4p+pe)/6>` | `<nota>` |
| Diseno UX/UI | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<No aplica si no hay UI>` |
| Desarrollo `<capa>` | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<una fila por capa>` |
| Pruebas automatizadas (TDD) | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<escenarios ESC-xx>` |
| QA funcional | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<nota>` |
| Prueba de usuario (UAT) con PO | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<nota>` |
| Documentacion | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<seccion 20>` |
| Despliegue y release | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<nota>` |
| Gestion y coordinacion | `<rol>` | `<o>` | `<p>` | `<pe>` | `<pert>` | `<nota>` |

- **Total PERT:** `<h>`
- **Contingencia:** `<%>` solo sobre el PERT (con IA y harness: 10 % base + 1 % por punto abierto bloqueante, maximo 20 %; tradicional: 10 % + 5 %, maximo 40 %)
- **Total con contingencia:** `<h>` - **Rango:** `<suma de optimistas>` a `<suma de pesimistas>` h (sin contingencia: no se cuenta dos veces)
- **Duracion estimada y equipo:** `<semanas, roles y dedicacion; indica que el equipo usa IA y el harness>`
- **Supuestos de la cotizacion:** `<lista; incluye cada supuesto de la seccion 4 que afecte el esfuerzo>`
- **Exclusiones:** `<lo que la cotizacion no cubre>`
- **Riesgos que cambian el precio:** `<riesgo -> impacto en horas>`
- **Re-estimar si:** `<se responde Q-xx distinto a la recomendacion, cambia el alcance, ...>`
- **Validez de la estimacion:** `<fecha o condicion>`
