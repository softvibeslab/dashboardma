# Corrección de visibilidad de Hermes

Propuesta visual con datos simulados. Conserva el flujo existente y sus permisos.

```mermaid
flowchart LR
    A[Abrir Hermes] --> B[Leer la respuesta o desplazar la conversación]
    B --> C[Escribir y enviar con controles visibles]
    C --> B
    C --> D[Cerrar o volver al requerimiento]
```

- El área central contiene el contexto, la pregunta enfocada, mensajes y propuestas.
- El texto largo se ajusta al ancho disponible.
- Cabecera, cierre, estado y compositor permanecen alcanzables.
- Los mensajes anteriores se consultan mediante desplazamiento; cerrar conserva la conversación según el comportamiento existente.
- Este wireframe no ejecuta peticiones ni guarda en V4.

[Wireframe](wireframe.html) · [Diagrama SVG](flow.svg).
