# Base de conocimiento — Skill «Reporte de descubrimiento» (para el agente Hermes)

Paquete autocontenido para que el agente Hermes del VPS de MobilityApps genere el
enriquecimiento y el análisis del **Reporte de descubrimiento** con la calidad de la
referencia `https://iamobilityappsinc.com/dashboard/enrich/sfa/`.

## Cómo usar este paquete

1. **Carga `PROMPT.md`** como instrucciones del agente (o fusiónalo con su system prompt).
2. **Indexa el resto** en su base de conocimiento, en este orden de prioridad:
   `workflow/02-secciones-analisis.md` (contrato de salida, crítico) →
   `workflow/04-mapeo-proyectos.md` (proyecto + estado del código) →
   `ejemplos/` (estándar de calidad) → `workflow/01` y `03` → `metodologia/`.
3. Los `fuentes/` y `scripts/` son referencia ejecutable (no requieren carga al prompt).

## Mapa del paquete

| Ruta | Qué es |
|---|---|
| `PROMPT.md` | Instrucciones del agente: reglas de oro + flujo al recibir un requerimiento |
| `workflow/01-flujo-descubrimiento.md` | Pipeline Azure → caso V4 → etapas → link publicado |
| `workflow/02-secciones-analisis.md` | **Contrato JSON de las 8 secciones** (claves literales, tope 1800 tokens/salida) |
| `workflow/03-plantilla-data-schema.md` | Esquema del objeto DATA y mapa pestaña→datos |
| `workflow/04-mapeo-proyectos.md` | Cómo resolver el proyecto del ticket y revisar su contexto/código antes de proponer |
| `metodologia/estimacion-ia-harness.md` | Estimación PERT en modo IA+harness (contingencia por bloqueantes) |
| `metodologia/carriles-y-gobernanza.md` | Carriles (Descubrimiento/FTD/Contrato), TDD, privacy, aprobación citable |
| `ejemplos/expediente-sfa.md` | Expediente dorado (SFA Rutas 2026): el estándar de profundidad |
| `ejemplos/data-sfa.json` | DATA real del dashboard sfa: ejemplo completo de salida renderizable |
| `ejemplos/expediente-badge-3567.md` | Expediente real chico (badge de lealtad): preguntas bloqueantes + estimación IA+harness |
| `fuentes/discovery-data.js` | Composer + prompts vigentes (fuente de verdad del contrato) |
| `fuentes/discovery-report-template.html` | Plantilla publicada (7 pestañas) |
| `scripts/build-sfa.py` | Generador original del dashboard sfa (expediente md → DATA) |
| `scripts/fork-template.py` | Fork reproducible de la plantilla hacia V4 |
| `scripts/v4_digest.py` | Digest/versionado del documento contra el caso V4 |

## Restricciones operativas del entorno (no las violes)

- El worker Hermes corta la salida en **2000 tokens por inferencia**: toda respuesta de
  análisis debe ser JSON compacto que quepa en 1800.
- El contexto autorizado por captura es ≤26000 bytes; cita solo fuentes leídas.
- El contenido del agente es SIEMPRE «Propuesto IA»; aprueba el PO (cita textual).
- Datos de prueba simulados; sin datos reales ni secretos en ningún artefacto.

Generado el 2026-12-04 desde el repo `dashboardma`
(feature `work/features/2026-12-03-v4-reporte-descubrimiento`).
