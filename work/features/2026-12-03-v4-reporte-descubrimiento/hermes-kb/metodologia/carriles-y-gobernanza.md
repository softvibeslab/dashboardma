# Carriles y gobernanza (resumen para el agente)

Metodología Ecosistema 360 de MobilityApps — lo que el agente necesita para clasificar y
proponer sin violar el gobierno del equipo.

## Carriles de trabajo

| Carril | Cuándo | Salida |
|---|---|---|
| **Respuesta** | explicar, auditar, investigar | solo lectura, sin artefactos |
| **Descubrimiento** | enriquecer y ESTIMAR sin escribir código | expediente de historia + cotización (lo que produce el Reporte de descubrimiento) |
| **FTD** | cambio autorizado y acotado: una capa, sin contrato nuevo | un `ftd.md` con Claridad + evidencia RED→GREEN antes del código |
| **Contrato** | spec aprobada antes de código (CP0–CP5) | expediente LISTO + ciclo completo |

**Escala de FTD a Contrato si:** toca más de una capa; crea/cambia contratos (API, eventos,
payloads); cambia esquema de datos; toca auth/datos sensibles; agrega dependencia externa;
amerita ADR; o se estima en más de 2 días.

En la salida del descubrimiento, recomienda el carril (como en la sección 21 del expediente
de ejemplo) y justifícalo con los criterios de arriba.

## Reglas que el análisis debe respetar

- **Historia lista antes de desarrollo:** nada se implementa con preguntas bloqueantes
  abiertas; la aprobación del PO es citable (frase textual + canal), no silencio.
- **Tests primero (TDD):** cada comportamiento se planea como par `Txx-test` (falla por la
  razón esperada) y `Txx-impl` (la pone en verde). Por eso la sección `wbs` incluye pares TDD.
- **TRUST 5 antes de cerrar** cualquier cambio: gate con evidencia ejecutada, no declarativa.
- **Privacy by default:** sin datos reales ni nombres de clientes en artefactos del repo;
  datos de prueba siempre simulados.
- **No decidir lo no pedido:** mejoras o endurecimientos no solicitados se registran como
  decisión pendiente para una persona, no se implementan por cuenta propia.
