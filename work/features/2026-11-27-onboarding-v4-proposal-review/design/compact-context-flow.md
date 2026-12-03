# Contexto compacto — diseño de la corrección solicitada

```mermaid
flowchart LR
 A[Adjunto Azure] --> B[Abrir visor existente]
 C[Adjuntar archivo] --> D[Lectura y OCR]
 E[Registrar enlace] --> F[Leer enlace explícitamente]
 D --> G[Agregar al contexto]
 F --> G
 G --> H[Disponible para Hermes y grafo]
 H --> I[Quitar del contexto conservando original]
```

Fuentes adicionales excluidas hasta Agregar. La selección existente y el contexto Azure se conservan. En móvil la acción pasa a segunda línea. Detalles secundarios colapsados; lista Azure de altura acotada y desplazable con teclado.
