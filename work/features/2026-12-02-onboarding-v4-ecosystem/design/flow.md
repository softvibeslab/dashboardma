# Flujo aprobado: Ecosistema 360 y avance por etapa

Diseño propuesto que concreta los wireframes aprobados por el usuario en la conversación del 2026-12-02. Porcentajes y textos de las vistas son sintéticos.

```mermaid
flowchart TD
  A[Azure y fuentes seleccionadas] --> C[Contexto versionado]
  B[Metodología versionada] --> D[Enriquecimiento por etapas]
  P[Botón de etapa, Generar propuesta o Enriquecer funcional del chat] --> Q[Revisar contexto y confirmar generación]
  Q --> D
  C --> D
  D --> E[Propuesta funcional y CP0–CP2]
  E --> F[Revisión e incorporación humana]
  F --> G[Preguntas por área y persona]
  G --> H[Respuestas confirmadas]
  H --> D
  F --> I[Servidor verifica requisitos y dependencias]
  I --> J[Porcentaje y ruta al siguiente hito]
  J --> K[Hermes explica y guía al pendiente]
  I --> L[CP3 con contexto técnico]
  L --> M[CP4 con pruebas reales]
  M --> N[CP5 con cierre humano]
```

## Estados y adaptación

- Carga: etapa e información de progreso, sin porcentaje de avance inventado.
- Vacío: pendiente de evaluar o lista concreta de requisitos.
- Error/desconexión: conservar resultados y consultar/reanudar la misma ejecución.
- Éxito: propuesta revisable; la confirmación de guardado requiere recibo.
- Fuente o versión cambiada: mostrar obsolescencia y los requisitos afectados.
- Móvil: cinco etapas compactas con porcentaje; controles y contenido en una columna, sin desbordamiento.

Vistas: [etapa desktop/móvil](wireframe.html), [resultado](review-wireframe.html).
