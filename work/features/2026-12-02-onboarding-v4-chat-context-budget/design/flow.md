# Optimización interna del contexto

La interfaz existente se conserva. Flujo aplicado únicamente a la copia de inferencia:

```mermaid
flowchart LR
    A[Pregunta actual y ficha autorizada] --> B[Historial: turnos completos recientes]
    B --> C[Medir JSON completo: instrucciones + historial + herramientas]
    C --> D{Cabe en 40 KB}
    D -- Sí --> E[Hermes]
    D -- No --> F[Reducir ventana anterior y extractos; marcar lectura parcial]
    F --> C
    E --> G[Nueva lectura solicitada]
    G --> C
    E --> H[Respuesta con citas realmente leídas]
```

La pregunta actual y la política del agente no se truncan. Las conversaciones y fuentes guardadas no se modifican. Si la instrucción actual y la política por sí solas no caben, se conserva el error explícito; no se envía una solicitud superior al límite.
