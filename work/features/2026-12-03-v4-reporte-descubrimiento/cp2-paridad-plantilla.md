# CP2 (extensión) — Paridad del reporte publicado con la plantilla de enrich/sfa

**Solicitud (PO, 2026-12-03):** «si quiero que quede con un link estatico … necesito que siga esta
plantilla y genere todo ese analisis»; alcance elegido por el PO: **«Paridad total con sfa»**.
**Feature base:** `2026-12-03-v4-reporte-descubrimiento` (link estático + agente de etapas, ya en
producción). Esta extensión cambia QUÉ se publica en `/dashboard/enrich/<id>/`, no el cómo.

## Contrato

1. **Plantilla.** La página publicada usa un fork de la plantilla del dashboard de SFA Rutas 2026
   (`work/features/2026-12-01-sfa-rutas-2026/dashboard/template.html`) →
   `src/onboarding-v4/discovery-report-template.html`, generado por edición quirúrgica
   (aserciones por reemplazo; script `fork.py` documentado en cp4). Misma identidad visual
   (Estilo Equipo), mismas 7 pestañas: Resumen, Bloqueantes y preguntas, Tareas (propuestas),
   Criterios y pruebas, Fases, Reglas/roles/riesgos, Documento de requerimientos.
2. **Análisis completo, siempre como propuesta.** La etapa «redactar» pide a Hermes 3 secciones
   JSON (origen `discovery-report` en el ledger): `funcional` (resumen, historia, épicas, roles,
   integraciones, reglas, NFR, riesgos, flujo, preguntas enriquecidas con área/recomendación/
   impacto, campos del documento), `calidad` (AC, escenarios —incluidos los del requerimiento—,
   datos de prueba simulados, matriz de cobertura, pruebas previstas) y `plan` (fases, WBS ≤40
   subtareas hoja con horas en modo IA+harness, pares TDD, planeación por fase). TODO marcado
   «Propuesto IA»; la aprobación es del PO y queda como gate visible en la ruta.
3. **Degradación honesta.** Sin Hermes (o si una sección no parsea) la página se publica igual con
   la base determinista del caso (funcional + propuestas del ecosistema + snapshot Azure); el
   resumen queda «Pendiente», el plan queda vacío (nada se inventa) y la etapa registra
   `skipped`/`partial:<secciones>`.
4. **Fases/Tareas sin plan aprobado.** El desglose y las horas son PROPUESTA de descubrimiento
   para cotizar (carril Descubrimiento); la página lo dice en cada pestaña. No sustituyen un CP3.
5. **Seguridad.** La página necesita su script inline (render por JS como sfa): la CSP del
   endpoint publicado agrega `script-src 'unsafe-inline'` y conserva `default-src 'none'`
   (sin red: el tablero y el versionado quedan apagados, `board/docVersions/v4Case = null`).
   El DATA se embebe con `</` escapado; todo texto se pinta vía `textContent` en la plantilla.
6. **Sin cambios de API ni UI.** Mismo endpoint, mismas etapas visibles, mismo popup con el link.

## Decisiones registradas

- **D-ext-1:** fork estático de la plantilla (commit) en lugar de dependencia en runtime hacia
  `work/features/...`: el paquete V4 queda autocontenido y el deploy no arrastra la carpeta de
  la feature sfa. El fork se regenera con el script documentado si la plantilla origen evoluciona.
- **D-ext-2:** el PDF descargable del documento se omite en esta extensión (no hay Chrome headless
  en el contenedor V4); la pestaña Documento conserva «Imprimir / Guardar como PDF» del navegador.
  Si se quiere el PDF pregenerado, es una decisión pendiente para el PO (coste: Chrome en la imagen).
- **D-ext-3:** el expediente del carril Descubrimiento para el ticket 3567
  (`work/stories/`) se genera tras el primer reporte real y lo aprueba el PO; la página enlaza
  al caso V4 como fuente de verdad del estado.
