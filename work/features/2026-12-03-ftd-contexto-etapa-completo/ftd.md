# FTD — Contexto de etapa completo y legible (ecosistema V4)

**Carril:** FTD — bug acotado a la capa de contexto/enriquecimiento de V4, sin cambio de contrato.
**Fecha:** 2026-12-03 · **Solicitante:** Rogelio Garcia («si arranca», plan Fase 0, sesión Claude Code)
**Insumo:** informe de prueba E2E con el ticket #3675 (pegado por el solicitante) + verificación en el
caso real de producción `795af1bf` (ticket 3567).

## Claridad

**Solicitud.** Hermes "no hizo bien el análisis": el reporte E2E detectó que la historia llega completa
de Azure pero Hermes la lee recortada, y que el campo de criterios llega solo como marcado HTML.

**Entendimiento (verificado en producción).** Dos defectos en el armado del contexto por etapa:

1. **Presupuesto asfixiado.** `EcosystemService.payload` captura con `maxBytes:14000`, el más bajo de
   todos los consumidores (chat 22000, documental 18000, diagnóstico 16000), cuando el tope real del
   worker es 40000 por petición y el gate del payload 34000. En el caso `795af1bf` cada etapa quedó
   `partial:true` con 20 fuentes omitidas (incluido el adjunto PDF de la bóveda), comentarios en
   rebanadas de 200 caracteres y el fragmento del PDF en 515.
2. **Criterios en HTML crudo.** `azureContextSourceRecords` expone descripción/criterios/comentarios
   tal como vienen de Azure (HTML), gastando presupuesto en marcado y degradando la lectura.

**Hecho cuando:**
- La captura de etapa usa `maxBytes:26000` (26000 contexto + ≤6000 prompt + sobre del payload < 34000)
  y, con un ticket espejo realista (descripción ~2.8 KB + 4 comentarios largos + adjunto extraído),
  la descripción y los comentarios entran completos y ninguna fuente Azure/bóveda queda omitida.
- Las fuentes Azure de texto enriquecido llegan como texto plano legible (sin etiquetas HTML, con
  saltos de línea preservados), manteniendo la procedencia y el `contentHash` sobre el texto expuesto.
- Evidencia RED→GREEN abajo; regresión V4 completa en verde.

**Preguntas:** ninguna abierta. Nota: al cambiar el texto expuesto de fuentes azure cambian sus
`contentHash`, por lo que diagnósticos previos quedarán `diagnosis-stale` y pedirán re-análisis — es el
comportamiento honesto del manifiesto, no un defecto.

## Alcance

- `src/onboarding-v4/ecosystem-service.js` (solo `maxBytes` de la captura de etapa).
- `src/onboarding-v4/context-state.js` (HTML→texto en fuentes azure de texto).
- Test nuevo `test/v4-stage-context-budget.test.js`.
- Fuera de alcance: carriles/estimación en la metodología, reintento automático de etapa (si se pide,
  FTD aparte), cualquier cambio de UI.

## Evidencia RED → GREEN

| Tarea | Fase | Comando | Salida observada |
|---|---|---|---|
| T01-test (presupuesto) | RED | `node --test test/v4-stage-context-budget.test.js` | `fail` por aserción vía `EcosystemService.payload` real: «descripción completa, no recortada (quedó **397** caracteres)» de 2810 |
| T01-impl | GREEN | ídem | `pass` — descripción 2810/2810 completa, 4 comentarios ≥1000, cero fuentes Azure omitidas, criterios presentes (captura de etapa a 26000) |
| T02-test (HTML→texto) | RED | ídem | `fail` por aserción: «sin etiquetas HTML: `<div>Como <b>promotor</b>…`» |
| T02-impl | GREEN | ídem | `pass` — `azurePlainText`: etiquetas fuera, `&aacute;`→á, bloques en líneas separadas, hash estable sobre el texto expuesto |
| Regresión | GREEN | `npm run test:v4` | `tests 529 / pass 529 / fail 0` (2026-12-03) |

## Siguiente paso

Fase 1 del plan: agente Hermes «Reporte de descubrimiento» (iniciativa
`2026-12-03-v4-reporte-descubrimiento`).
