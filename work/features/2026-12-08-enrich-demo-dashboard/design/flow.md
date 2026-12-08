# Diseño del dashboard de presentación

Autorizado por la solicitud directa del usuario de reunir todo el material en un dashboard dinámico. Reutiliza el alcance y flujo de producto aprobados. [Wireframe visual](wireframe.svg).

```mermaid
flowchart LR
  A[Resumen: qué se publicó y con qué evidencia] --> B[Recorrido interactivo del enrich]
  A --> C[Arquitectura: fuentes, reporte, guía y decisión humana]
  A --> D[Guion: 9:30 y notas por escena]
  A --> E[Evidencia: búsqueda, filtros y lectura integrada]
  A --> F[Materiales: capturas y prototipo rotulado]
  B --> E
  C --> E
  D --> F
  E --> G[Fuente original con fecha y hash]
```

Diseño: navegación lateral en escritorio y navegación adaptable en móvil; superficies claras, acentos azul/verde, contraste alto. El visor diferencia resultados vigentes de documentos de preparación e intentos anteriores. Todos los documentos y las imágenes se incluyen en el HTML para consulta offline. Los enlaces productivos se abren sólo por acción del usuario.
