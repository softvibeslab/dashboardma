# Aportaciones de reuniones · Implementación

**Aprobación:** «que sigue apruebo todo», conversación Codex, D-04.
**Estado:** entrega local implementada y validada: V4 632/632 y People 30/30. Activación productiva pendiente.

- [Contrato aprobado](cp2-spec.md) y [historia LISTA](../../stories/2026-12-03-meeting-contributions.md).
- [Evidencia de implementación](cp4-validation.md) y [estado de cierre](cp5-closure.md).
- [Continuación en Cursor y activaciones](runtime-runbook.md).
- [Diseños y recorridos aprobados](design/index.html).
- [Decisiones de contexto](adr-context-bindings.md) y [decisiones de integraciones](adr-integrations.md).
- [Calculadoras y evidencia documental](contracts/calculators.md).

Rama `feat/v4-meeting-contributions-20261203`, base `aaa9605`, en el worktree aislado
`.runtime/v4-meeting-contributions`. El checkout principal conserva sus cambios.

Las conexiones reales de Microsoft, correo/Teams y los destinos Azure requieren configuración
privada. El cálculo automático de calendario y la regla de dependencias 5% no se inventan:
se implementó el subtotal DEV verificado y planificación manual. La escritura Azure permanece
en A1 (borrador local); A2 requiere su contrato de campos/identidades antes de activarse.
