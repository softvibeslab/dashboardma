# CP1 — necesidades del asistente contextual

**Aprobación vigente (2026-11-27):** «Apruebo el contrato y la historia; implementa y publica» — solicitante/PO, conversación de Codex. Contrato e historia v1 aprobados; implementación y publicación autorizadas. Los textos de planificación de abajo se conservan como línea base; la ejecución y su evidencia se registran en CP4/CP5.

**Estado:** borrador para revisión, no aprobado formalmente.
**Historia:** [expediente](../../stories/2026-11-27-onboarding-v4-hermes-chat.md).

## Problema

El equipo necesita consultar y refinar un requerimiento sin salir de su ficha ni repetir el contexto en otra herramienta. Las acciones de IA actuales generan respuestas documentales aisladas y no representan un perfil Hermes especializado ni una conversación persistente sobre el trabajo visible.

## Usuarios y necesidades

| Usuario | Necesidad |
|---|---|
| Integrante autorizado | Preguntar por la ficha y sus fuentes, con límites de acceso claros |
| Editor funcional | Pedir propuestas para completar o enriquecer y aplicar una selección explícita |
| Revisor/QA | Entender fuentes y faltantes sin que una conversación sustituya sus decisiones |
| Coordinación | Mantener relación entre proyecto, cliente, fuentes y tareas observables |

## Requisitos funcionales

| ID | Necesidad verificable |
|---|---|
| RC-001 | Disponer de un perfil Hermes real dedicado a V4, con SOUL, configuración, skills y contexto de producto versionados |
| RC-002 | Conversar desde un botón inferior derecho y popup accesible, sin abandonar la ficha |
| RC-003 | Usar contexto del expediente/versiones y aplicar RK-001, aislando conversaciones y borradores |
| RC-004 | Consultar, resumir, completar y enriquecer mediante respuestas o propuestas citables |
| RC-005 | Guardar una selección únicamente por orden explícita del usuario autorizado |
| RC-006 | Reflejar estados y resultados persistidos sin pérdida de borradores, duplicados o sobrescritura concurrente |
| RC-007 | Organizar automatizaciones del perfil para fuentes, trabajos e índices con cobertura y estado reales |
| RC-008 | Publicar el incremento en la V4 existente con evidencia de conexión real, compatibilidad y reversión |

RK-001 es normativo: primero el proyecto actual; luego proyectos accesibles del mismo cliente y biblioteca común aprobada. Ningún ámbito de memoria, grafo o herramienta elude esa regla.

## Reglas confirmadas

- «Completa»/«enriquece» produce propuesta; «aplica estos cambios» guarda.
- El chat trata el expediente que muestra explícitamente. Si cambia la navegación, una tarea anterior sigue vinculada a su expediente original.
- Las propuestas no equivalen a aceptación funcional ni a pruebas QA ejecutadas.
- La bóveda mantiene originales; la conversación muestra qué fuentes están disponibles, pendientes o parcialmente leídas.

## Resultado observable

Una persona abre el chat, obtiene una respuesta con fuentes, pide completar criterios, revisa la propuesta y ordena aplicarla. Solo los campos elegidos cambian, se muestra la versión guardada y otros borradores permanecen. Otra persona o expediente no recibe su conversación privada.

## Límites y decisión siguiente

La implementación se regirá por [CP2](cp2-spec.md), con criterios trazados al [plan de pruebas](chat-test-plan.md). No se promete análisis de formatos todavía no extraídos, acceso a proyectos no vinculados ni consultas globales por defecto. El perfil dedicado requiere permisos efectivos en el mediador; SOUL no sustituye esos controles.
