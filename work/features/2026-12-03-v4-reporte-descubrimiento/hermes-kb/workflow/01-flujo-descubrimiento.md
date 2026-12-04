# Flujo completo: de Azure al Reporte de descubrimiento publicado

Cómo se produce `https://iamobilityappsinc.com/dashboard/enrich/<id azure>/` (referencia
visual: `/dashboard/enrich/sfa/`). Sistema: Onboarding V4 (dashboardma), VPS de MobilityApps.

## Pipeline

```
Azure DevOps (work item + comentarios + adjuntos)
   │  «Traer de Azure» (V4) — snapshot r<N>, bóveda extrae PDFs (fragments.json)
   ▼
Caso V4 (expediente vivo: funcional, criterios, escenarios, preguntas, fuentes)
   │  Enriquecimiento del Ecosistema 360 (8 etapas Hermes):
   │  functional-overview · scope · rules · acceptance · business-context ·
   │  quality-security · implementation-handoff · questions
   │  → operaciones PROPUESTAS sobre el funcional (un editor pulsa «Incorporar»)
   ▼
Reporte de descubrimiento (botón «Generar y publicar reporte», pestaña «Reporte ↗»)
   │  Etapas visibles: recolectar → redactar → renderizar → publicar
   │   · recolectar: contexto del caso (captura ≤26000 bytes, catálogo de conocimiento)
   │   · redactar:   8 secciones JSON compactas a Hermes (origen ledger: discovery-report)
   │   · renderizar: objeto DATA → plantilla interactiva (7 pestañas, fork de sfa)
   │   · publicar:   published-reports/<id>/index.html (atómico), servido tras SSO
   ▼
/dashboard/enrich/<id>/  (link estático, misma sesión corporativa del dashboard)
```

## Principios del pipeline

- **Degradación honesta:** si Hermes no responde o una sección no parsea, la página se
  publica igual con la base determinista del caso; el resumen queda «Pendiente», el plan
  vacío, y la etapa registra `skipped`/`partial:<secciones>`. Nada se inventa para rellenar.
- **Separación propuesta/aprobación:** el funcional del caso solo cambia cuando un humano
  incorpora propuestas; el reporte muestra la propuesta completa con sus gates pendientes.
- **Idempotencia:** `clientRequestId` por generación; regenerar sustituye la página en el
  mismo link.
- **Restricción dura del worker:** `max_output_tokens = 2000` por inferencia. Por eso el
  análisis se pide en secciones compactas (ver `02-secciones-analisis.md`).

## Dónde vive cada pieza (repo dashboardma)

| Pieza | Archivo |
|---|---|
| Servicio del reporte (etapas, publicación) | `src/onboarding-v4/discovery-report.js` |
| Composer DATA + prompts por sección | `src/onboarding-v4/discovery-data.js` |
| Plantilla publicada (fork de sfa) | `src/onboarding-v4/discovery-report-template.html` |
| Generador original de sfa (expediente md → DATA) | `work/features/2026-12-01-sfa-rutas-2026/dashboard/build.py` |
| Fork reproducible de la plantilla | `work/features/2026-12-03-v4-reporte-descubrimiento/fork-template.py` |
| Serving del link + SSO + CSP | `src/onboarding-v4/server.js` (rama `/dashboard/enrich/<numérico>/`) |
