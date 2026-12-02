# Base de conocimiento del equipo — Onboarding V4

Este conjunto documenta el diagnóstico de contexto, las preguntas por área y la confirmación humana del requerimiento. Los archivos Markdown son la base para una futura wiki y un manual de usuario; no requieren publicar una plataforma documental adicional.

**Alcance de esta edición:** funcionalidad aprobada el 27 de noviembre de 2026. Su estado de pruebas y publicación se consulta en [CP4](../../../work/features/2026-11-27-onboarding-v4-context-questions/cp4-validation.md) y [CP5](../../../work/features/2026-11-27-onboarding-v4-context-questions/cp5-closure.md). Este manual no constituye evidencia de despliegue.

| Necesidad | Página |
| --- | --- |
| Seguir porcentajes, bloqueantes, ruta crítica, enriquecimiento completo y CP0–CP5 | [Ecosistema 360 — usuario y administración](../ecosystem.md) |
| Analizar, enriquecer, responder y confirmar | [Guía de usuario](user-guide.md) |
| Modelo, permisos, API, configuración y operación | [Referencia técnica](technical-reference.md) |
| Entender V4 y su revisión funcional | [Introducción de V4](../README.md) |
| Operar el perfil Hermes y su mediador | [Operación de Hermes](../hermes-chat-operations.md) |
| Revisar alcance y decisiones aprobadas | [CP2](../../../work/features/2026-11-27-onboarding-v4-context-questions/cp2-spec.md) · [ADR-004](../../../work/features/2026-11-27-onboarding-v4-context-questions/adr-004-question-confidence.md) |

## Recorrido

```mermaid
flowchart TD
    A[Importar de Azure o crear requerimiento] --> B[Guardar contexto y revisar fuentes]
    B --> C[Hermes analiza suficiencia]
    C --> D{Resultado del diagnóstico}
    D -->|Contexto suficiente| E[Continuar revisión humana]
    D -->|Se puede enriquecer| F[Generar propuesta de enriquecimiento]
    D -->|Faltan decisiones| G[Revisar preguntas y sugerencias]
    D -->|Fuentes parciales| H[Completar información disponible]
    H --> B
    F --> I[Seleccionar e incorporar cambios]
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

## Diseño y mantenimiento

El [mockup aprobado](../../../work/features/2026-11-27-onboarding-v4-context-questions/design/approved-mockup.png) muestra la intención visual. Las [capturas sintéticas de escritorio](../../../work/features/2026-11-27-onboarding-v4-context-questions/evidence/screenshots/questions-desktop-synthetic.png) y [móvil](../../../work/features/2026-11-27-onboarding-v4-context-questions/evidence/screenshots/questions-mobile-synthetic.png) documentan el recorrido validado durante desarrollo; no contienen datos de clientes.

Cada cambio futuro debe actualizar la guía afectada, su contrato y la evidencia correspondiente. Al migrar a una wiki, conservar enlaces entre páginas, fecha de edición, referencia a la feature y distinción entre comportamiento publicado, probado localmente y pendiente.

La entrega actual no incorpora una bóveda automatizada, construcción de grafos, OCR ni extracción nueva de PDFs. Un adjunto registrado puede seguir sin contenido procesable. La integración futura de esas capacidades deberá documentar lectores, permisos, procedencia y límites por separado.
