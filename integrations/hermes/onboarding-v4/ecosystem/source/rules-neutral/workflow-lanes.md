# Carriles de trabajo (siempre activa)

Cada peticion toma UN carril. Decláralo en una linea al empezar, en el idioma del proyecto
(p. ej. `Carril: FTD - bug acotado a una capa, sin cambio de contrato`). Guia: `docs/work-lanes.md`.

1. **Respuesta** - explicar, comparar, investigar, auditar, revisar, proponer. Solo lectura:
   no escribe archivos ni crea artefactos. Si la intencion de cambio es ambigua, pregunta una
   vez y quedate aqui.
2. **Descubrimiento** - enriquecer una historia o requerimiento y estimarlo para una
   cotizacion, sin escribir codigo. Expediente `work/stories/<fecha>-<slug>.md` (skills
   `/enrich` y `/estimate`, plantilla `templates/story-enrichment-template.md`). Termina en un
   expediente para el PO o cliente; si se aprueba, la misma historia pasa a FTD o Contrato.
3. **FTD (Fast-Track Development)** - cambio autorizado y acotado: historia pequena, bug, ajuste.
   Un solo documento `work/features/<fecha>-<slug>/ftd.md` (`install/scaffold-feature.* --ftd`,
   plantilla `templates/ftd-template.md`, skill `/ftd`) escrito ANTES del primer cambio de codigo.
4. **Contrato** - spec aprobada antes de codigo. Formato CP0-CP5 (`core/feature-lifecycle.md`,
   skill `/feature`) por defecto; formato ai-specs para un cambio acotado con contrato claro
   (`docs/cp0-cp5-vs-ai-specs.md`). Multi-capa o > 2 dias: siempre CP0-CP5.

**Escala de FTD al carril Contrato si se cumple CUALQUIERA** (si aparece a mitad de un FTD,
para y escala; el FTD pasa a ser insumo del intake o proposal):

- toca mas de una capa de `active_layers`;
- crea o cambia un contrato: API/OpenAPI, eventos, payloads entre capas;
- cambia esquema de datos o migraciones;
- toca autenticacion, autorizacion, datos sensibles o superficie externa;
- agrega una dependencia o servicio externo;
- requiere una decision que amerita ADR;
- se estima en mas de 2 dias.

El gate lo calcula desde el diff: un cambio que toca rutas delicadas (auth, esquema, contrato
o las de `team-bootstrap/risk-paths.yml`) con un FTD como expediente falla, salvo
`Excepcion Carril: <categoria> - <razon>` en el FTD.

Reglas comunes a todos los carriles que cambian codigo:

- Saber que se construye antes del codigo (regla de historia lista): en FTD, seccion
  `## Claridad` sin preguntas abiertas; en Contrato, historia LISTA (`install/verify-story.*`)
  o `Excepcion Ready: <razon>` aprobada por el PO.
- Tests primero con evidencia RED -> GREEN (regla de TDD).
- TRUST 5 antes de cerrar; en FTD con alcance proporcional, nunca omitido.
- El estado y la evidencia viven en el documento de la feature, no en la conversacion.
- Codigo con expediente: todo cambio de codigo productivo va con su expediente en el mismo
  cambio, o el commit lleva el trailer de git `Feature: <carpeta del expediente>`. El gate del
  PR falla sin ese vinculo.
- La solicitud se guarda como cita textual, no resumida. Si lo pedido cambia, no reescribas el
  documento: agrega una fila en `## Cambios` y reabre solo las tareas afectadas.
- No decidir lo no pedido: una mejora, endurecimiento de seguridad, comportamiento extra o
  cambio de un requisito que nadie solicito NO se implementa por cuenta propia. Se registra en
  el documento de la feature como decision pendiente (que, por que y recomendacion) y la
  decide una persona. Un requisito pedido no se omite "por seguridad": si parece inseguro, se
  dice con el riesgo concreto y se pregunta.
- El usuario puede pedir otro carril; si pide FTD y aplica un criterio de escalamiento,
  explica cual y pide confirmacion antes de seguir.
