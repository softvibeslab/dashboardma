# CP0 · Aportaciones de reuniones al enriquecimiento V4 y reportes

**Status:** plan autorizado; contrato detallado en revisión
**Fecha:** 2026-12-03
**Carril:** Contrato CP0–CP5
**Historia:** work/stories/2026-12-03-meeting-contributions.md
**Producto:** dashboardma
**Herramienta del equipo:** Cursor

## Solicitud y autorización

El solicitante pidió analizar las reuniones del 1 y 3 de diciembre e integrar sus aportaciones
en el reporte SFA y Onboarding V4. Tras recibir el plan de seis entregas, respondió **«hazlo»**
en esta conversación Codex, el 2026-12-03. Esto autoriza ejecutar el plan presentado.
No se atribuye a esa respuesta la resolución de las decisiones que el propio plan dejó abiertas.

## Alcance del programa

1. Consolidar la base publicada y validar los recorridos existentes.
2. Contexto de negocio explícito, cobertura real de fuentes y SharePoint/OneDrive.
3. Reformulación de preguntas y revisión de respuestas obtenidas de documentos.
4. Responsables, vencimientos, avisos y colaboración externa acotada.
5. Reportes para prospectos sin Azure y publicaciones versionadas por expediente.
6. Planning revisado, dos calculadoras existentes y entrega confirmada a Azure.

## Base técnica

- Rama de trabajo aislada: `feat/v4-meeting-contributions-20261203`.
- Base: `aaa9605`, actas del release `ca8b6d5`; no se parte del checkout antiguo `7d70c4a`.
- El checkout principal conserva sus modificaciones y archivos no versionados.
- Backend Node ESM; frontend HTML/CSS/JavaScript. Perfil local copiado sin modificarlo.
- No hay instalación completa del harness en el producto. Se usan los verificadores del
  workspace central sin guardar allí decisiones del producto.

## Fuentes

Transcripciones originales en `dashboardma/meetings/`, sin copiarlas al expediente por contener
información real. Cobertura transcrita: 53:46 (1 dic) y 1:03:06 (3 dic), con duplicados.
Código, pruebas y actas del release son la referencia para determinar lo ya construido.

## Decisiones pendientes

Ver `decision-log.md`. Los contratos y diseños elaborados después de «hazlo» son propuestas
concretas para CP2, no evidencia de una aprobación adicional inexistente.
