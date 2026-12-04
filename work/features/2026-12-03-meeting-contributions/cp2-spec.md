# CP2 · Contrato de aportaciones de reuniones

**Estado:** APROBADO — «que sigue apruebo todo», conversación Codex 2026-12-03
**Version:** v1
**Historia:** work/stories/2026-12-03-meeting-contributions.md

## Requisitos

| ID | Resultado | Contrato detallado | Criterios |
|---|---|---|---|
| REQ-001 | Partir del release reciente sin alterar el checkout del usuario | `cp0-intake.md` | AC-01 |
| REQ-002 | Contexto explícito del propósito y cliente/prospecto, sin ampliar permisos | `contracts/context-sources.md` | AC-02 |
| REQ-003 | Diferenciar registro, recuperación, extracción y cobertura; conexión Graph delegada | `contracts/context-sources.md` | AC-03 |
| REQ-004 | Contradicciones con fuentes enfrentadas y resolución humana | `contracts/context-sources.md` | AC-04 |
| REQ-005 | Reformular una pregunta con comparación y aplicación explícita | `contracts/questions-collaboration.md` | AC-05 |
| REQ-006 | Proponer respuestas desde documentos sin confirmarlas automáticamente | `contracts/questions-collaboration.md` | AC-06 |
| REQ-007 | Fecha y responsable de preguntas, bandeja de vencimientos y avisos | `contracts/questions-collaboration.md` | AC-07 |
| REQ-008 | Acceso externo limitado a preguntas asignadas y confirmación interna | `contracts/questions-collaboration.md` | AC-08 |
| REQ-009 | Publicar reportes para expedientes sin Azure | `contracts/reports-planning.md` | AC-09 |
| REQ-010 | Conservar versiones y vistas coherentes del reporte | `contracts/reports-planning.md` | AC-10 |
| REQ-011 | Revisar WBS, responsables, horas y calendario antes de entregar | `contracts/reports-planning.md` | AC-11 |
| REQ-012 | Reproducir calculadoras vigentes y confirmar escritura Azure | `contracts/reports-planning.md` | AC-12 |

## Criterios de aceptacion

AC-01..AC-12, escenarios ESC-01..ESC-12 y datos DS-01..DS-04 están definidos en la historia.
Cada implementación se habilita solo después de aprobar el contrato aplicable y resolver
sus decisiones bloqueantes. E0 es verificación de la base existente y ya puede ejecutarse.

## Compatibilidad y seguridad

- Mantener las rutas actuales, incluido SFA, y registros existentes sin migraciones destructivas.
- Conservar `expectedRevision`, idempotencia, auditoría y confirmación humana de los servicios existentes.
- Ningún campo comercial o petición de Hermes concede acceso a una fuente.
- No habilitar envío de correo/Teams, permisos Graph, invitados ni escritura Azure en producción
  con datos o credenciales de prueba.
- Aplicar autorización por expediente a lectura, generación e histórico de reportes.
- Los originales se conservan; los cambios en fuentes y preguntas mantienen trazabilidad.

## Requisitos no funcionales

| ID | Requisito verificable |
|---|---|
| NFR-01 | Suite V4 completa y validación sintáctica sin fallas antes de cierre |
| NFR-02 | Reintentos no duplican acciones; una revisión obsoleta no sobrescribe cambios |
| NFR-03 | Estados de error, vacío, carga y éxito visibles; formularios utilizables con teclado y móvil |
| NFR-04 | Datos sintéticos en pruebas, diseño y evidencia; secretos fuera del repositorio |
| NFR-05 | Rechazo verificable de lecturas y escrituras fuera del expediente autorizado |

## Aprobación

El mensaje «hazlo» aprueba el plan previo y permite preparar y ejecutar E0. Este documento
introduce contratos de API, estados y decisiones de acceso que no se habían presentado.
Aprobación posterior registrada en `decision-log.md`: «que sigue apruebo todo». Habilita los contratos y diseños presentados, conservando las dependencias de configuración/fórmulas explícitas.
