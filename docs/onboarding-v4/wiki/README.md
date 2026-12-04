# Wiki del equipo — Onboarding V4

Base de conocimiento de V4: informe de lo realizado, onboarding, manuales, casos de uso, arquitectura y referencias de validación. Los archivos Markdown son la wiki; no requieren una plataforma documental adicional. **Edición 2026-12-01**, con el comportamiento publicado al 2026-11-27 (revisión `ce3534d`). El estado probatorio de cada entrega vive en su CP4/CP5; esta wiki no constituye evidencia de despliegue.

## Empieza aquí

| Necesidad | Página |
| --- | --- |
| Seguir porcentajes, bloqueantes, ruta crítica, enriquecimiento completo y CP0–CP5 | [Ecosistema 360 — usuario y administración](../ecosystem.md) |
| Manual completo de uso y administración, listo para compartir | [PDF](user-manual.pdf) · [HTML navegable](user-manual.html) · [Markdown editable](user-manual.md) |
| Saber todo lo que se hizo y qué queda pendiente | [Informe 26–27 nov 2026](informe-2026-11.md) |
| Presentar V4 al equipo: funcionalidades, workflow y valor | [Dashboard de presentación (HTML)](onboarding-v4-dashboard.html) · [wiki navegable (HTML)](onboarding-v4-wiki.html) |
| Mostrar todo en una imagen o un solo slide | [Diagrama del workflow (PNG)](assets/onboarding-v4-diagrama.png) · [slide 16:9 (HTML)](onboarding-v4-slide.html) · [slide (PNG)](assets/onboarding-v4-slide.png) |
| Enseñar la interfaz real en un slide | [Slide con capturas de la UI (HTML)](onboarding-v4-slide-screens.html) · [PNG](assets/onboarding-v4-slide-screens.png) — capturas sintéticas de `evidence/` |
| Explicarlo a cualquiera en un vistazo (más imagen, menos texto) | [Slide visual (HTML)](onboarding-v4-slide-visual.html) · [PNG](assets/onboarding-v4-slide-visual.png) |
| Integrarte al equipo (usuario, dev u operador) | [Onboarding del equipo](onboarding-equipo.md) |
| Entender qué hace cada quién, con diagramas | [Casos de uso](casos-de-uso.md) |
| Usar el diagnóstico, las preguntas y el enriquecimiento | [Guía de usuario](user-guide.md) |
| Cargar fuentes, OCR, grafo y revisar propuestas | [Contexto y propuestas](../context-files-and-proposal-review.md) |
| Administrar áreas y personas | [Manual de Equipo](../../people/equipo.md) |
| Servicios, fronteras, datos y ADRs | [Arquitectura](arquitectura.md) |
| Modelo, permisos, API y errores operativos | [Referencia técnica](technical-reference.md) |
| Introducción, arranque local y configuración | [Guía de V4](../README.md) |
| Desplegar, egress y operación de Hermes | [deploy.md](../deploy.md) · [context-egress.md](../context-egress.md) · [hermes-chat-operations.md](../hermes-chat-operations.md) |

## Recorrido del requerimiento

```mermaid
flowchart TD
    A[Importar de Azure o crear requerimiento] --> B[Guardar contexto y revisar fuentes]
    B --> B2[Añadir fuentes propias y seleccionar contexto]
    B2 --> C[Hermes analiza suficiencia]
    B --> C
    C --> D{Resultado del diagnóstico}
    D -->|Contexto suficiente| E[Continuar revisión humana]
    D -->|Se puede enriquecer| F[Generar propuesta de enriquecimiento]
    D -->|Faltan decisiones| G[Revisar preguntas y sugerencias]
    D -->|Fuentes parciales| H[Completar información disponible]
    H --> B
    F --> I[Seleccionar e incorporar cambios o puntos por área]
    I --> C
    G --> J[Incorporar preguntas seleccionadas]
    J --> K[Asignar área o persona]
    K --> L[Responsable prepara respuesta y fundamento]
    L --> M[Consultar a Hermes si hace falta]
    M --> L
    L --> N[Confirmar respuesta]
    N --> C
    N --> E
    E --> O[Revisar criterios y aceptar versión funcional]
    O --> P[Preparar entrega técnica]
```

El diagnóstico y la sugerencia IA orientan el trabajo. La respuesta confirmada pertenece a una persona, y la aceptación funcional sigue siendo una decisión independiente sobre una versión del requerimiento.

## Entregas que cubre esta wiki

| Entrega (CP5) | Qué aportó |
| --- | --- |
| [Espacio del equipo](../../../work/features/2026-11-26-onboarding-v4-team/cp5-closure.md) | Bandeja, ficha funcional, revisión y aceptación por versión |
| [Equipo/People → V4](../../../work/features/2026-11-27-people-simple-v4/cp5-closure.md) | Áreas y membresías administradas en People, proyectadas a V4 |
| [Perfil Hermes y chat](../../../work/features/2026-11-27-onboarding-v4-knowledge-vault/cp5-closure.md) | Asistente contextual con ámbito RK-001; propone, no escribe |
| [Visor de adjuntos](../../../work/features/2026-11-27-onboarding-v4-attachment-viewer/cp5-closure.md) | Lectura de adjuntos Azure dentro de V4 |
| [Diagnóstico y preguntas](../../../work/features/2026-11-27-onboarding-v4-context-questions/cp5-closure.md) | Suficiencia de contexto y preguntas por área con confirmación humana |
| [Contexto y propuestas](../../../work/features/2026-11-27-onboarding-v4-proposal-review/cp5-closure.md) | Fuentes propias, OCR, grafo de evidencia, puntos por área y UI compacta |

## Diseño y mantenimiento

El [mockup aprobado](../../../work/features/2026-11-27-onboarding-v4-context-questions/design/approved-mockup.png) muestra la intención visual de la edición de preguntas; el [wireframe compacto](../../../work/features/2026-11-27-onboarding-v4-proposal-review/design/compact-context.html) y su [flujo](../../../work/features/2026-11-27-onboarding-v4-proposal-review/design/compact-context-flow.md), la corrección de contexto. Las capturas sintéticas de cada feature viven en su carpeta `evidence/`; no contienen datos de clientes.

Cada cambio futuro debe actualizar la guía afectada, su contrato y la evidencia correspondiente. Al migrar a una plataforma de wiki, conservar enlaces entre páginas, fecha de edición, referencia a la feature y la distinción entre comportamiento **publicado**, **probado localmente** y **pendiente**.

Límites vigentes de esta edición: los adjuntos Azure no se descargan automáticamente para OCR (se puede cargar una copia como fuente propia); no hay bóveda binaria automatizada, grafos Graphify, indexación global ni notificaciones a personas. Registrar una fuente en el catálogo no implementa su lector.
