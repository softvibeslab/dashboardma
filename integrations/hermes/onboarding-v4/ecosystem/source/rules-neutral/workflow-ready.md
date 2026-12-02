# Historia lista antes de desarrollo (siempre activa)

Ningun desarrollo inicia sin saber que se va a construir. Guia: `docs/story-readiness.md`.
La exigencia es proporcional al carril:

- **FTD (solicitud rapida):** no requiere expediente. Antes del codigo, la seccion
  `## Claridad` del `ftd.md` deja la solicitud, el entendimiento y el "Hecho cuando"; si algo
  no esta claro, haz las preguntas necesarias ahi y espera la respuesta. Ninguna pregunta
  queda `Abierta` al empezar. Si la solicitud resulta grande o ambigua, escala.
- **Contrato (CP0-CP5 o ai-specs):** expediente de historia LISTA, con las reglas de abajo.

1. **Expediente primero.** Toda historia o requerimiento del carril Contrato tiene
   un expediente `work/stories/<fecha>-<slug>.md` (plantilla
   `templates/story-enrichment-template.md`, skill `/enrich`) con resumen, alcance, estado del
   diseno, criterios de aceptacion, escenarios de prueba, datos de prueba por escenario,
   puntos abiertos y aprobacion del PO.
2. **Lo que falta se construye, no se inventa como hecho.** Si el solicitante no trae
   criterios, escenarios o datos, el agente los propone en el mismo documento (`Propuesto IA`,
   `Simulado IA`) para que el PO los acepte; nunca datos reales.
3. **Gate.** Antes del primer cambio de codigo (CP3 o tasks de ai-specs) corre
   `install/verify-story.* <historia>`. Si no esta LISTA: no implementes; muestra los
   pendientes y vuelve a `/enrich`. La feature cita la historia en `**Historia:**` de
   `cp0-intake.md`. Un FTD puede citarla de forma opcional; si la cita, debe estar LISTA.
4. **Aprobacion citable.** Solo el PO aprueba; responder una pregunta o el silencio no es
   aprobacion. `Readiness: LISTA` se pone tras registrar la cita textual y el canal.
5. **Excepcion declarada, nunca silenciosa.** En Contrato, urgencia productiva:
   `Excepcion Ready: <razon>` en la feature, aprobada por el PO.

Carril Descubrimiento: enriquecer y estimar (`/enrich`, `/estimate`) sin escribir codigo.
