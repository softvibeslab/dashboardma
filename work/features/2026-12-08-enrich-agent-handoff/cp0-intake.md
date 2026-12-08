# CP0 — Guía posterior al enrich

**Estado:** APROBADO para implementación; aprobación en historia §22.
**Historia:** ../../stories/2026-12-08-enrich-agent-handoff.md
**Fecha:** 2026-12-08 · **Carril:** Contrato CP0-CP5

Solicitud: al terminar de generarse el enrich del dashboard, mostrar onboarding con el agente y orientar los siguientes pasos; preparar una demo para el 2026-12-09.

El flujo actual concluye con acceso al reporte. V4 ya contiene revisión/incorporación, preguntas, chat contextual, revisión funcional y entrega; la iniciativa conecta esas capacidades con el resultado generado. Publicación, incorporación y aprobación permanecen separadas.

Alcance propuesto: activación por versión vigente, guía contextual en V4, tarjeta hacia el mismo expediente en reportes nuevos, posponer/reabrir y orientación en Hermes. Sin persistencia entre dispositivos, permisos nuevos o cambios en versiones históricas.

Insumos: rama raíz `457e4e3`; base más reciente consultada `.runtime/v4-analysis-scroll` / `de05776`, cambio publicado documentado `fbce530`; perfil Node ESM + HTML/CSS/JavaScript. No se modificó producto ni despliegue.

**Decisión Q-01:** alcance, diseño, trigger, ubicación y datos/escenarios aprobados explícitamente: «sigue  con todo no hay condicion» (Codex, 2026-12-08). Q-02 solo ajusta audiencia/duración; se asume demo de 10 minutos para producto y desarrollo.

Diseño: [prototipo](design/demo.html), [notas y flujo](design/README.md). Contrato: [CP2](cp2-spec.md). No existe excepción Ready ni TDD para implementar antes de aprobar.
