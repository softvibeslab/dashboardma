# Recorrido de demo con la aplicación real

[Wireframe visual](wireframe.svg). Modo de presentación opcional, iniciado por el usuario.

```mermaid
flowchart TD
 A[Dashboard: Iniciar onboarding en vivo] --> B[V4 con sesión corporativa]
 B --> C{Caso autorizado y sin edición pendiente}
 C -->|Sí| D[Coach y aplicación real visibles]
 C -->|No| E[Explicar requisito; conservar el trabajo]
 D --> F[Contexto → Reporte → Funcional → Preguntas]
 F --> G[Revisión → Entrega]
 G --> H[Guía del reporte: vigencia y permisos existentes]
 H --> I[Hermes: preparar consulta sin enviar]
 D --> J[Minimizar o salir]
 D --> K[Cambio de actor/caso: terminar recorrido anterior]
 I --> L[Recorrido visitado; decisiones del expediente sin cambios]
```

La aplicación prohíbe su incrustación externa mediante CSP. El coach vive en sus assets frontend existentes y mantiene esa protección. Los paneles de guía/chat conservan su espacio; el coach se minimiza para consultarlos. La evidencia extensa sigue en el dossier local.
