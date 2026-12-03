# Diagramas — contexto con archivos y URLs, grafo y revisión

**Diseño v3 propuesto, pendiente de aprobación.** Datos y nombres ilustrativos; no representa capacidades ya desplegadas. La carga, captura de URLs, extracción/OCR y grafo son nuevas capacidades; el visor Azure y el seguimiento de Preguntas ya existen. El usuario confirmó los formatos y añadió URLs mediante «1,2 y tambien links o urls».

## Flujo de la persona

```mermaid
flowchart TD
  A[Contexto del requerimiento] --> B[Adjuntar archivos]
  A --> URL[Añadir URL]
  URL --> WEB[Capturar contenido accesible y versión]
  WEB --> D
  B --> C[Guardar original y versión]
  C --> D[Extraer texto y aplicar OCR cuando corresponda]
  D --> E{Resultado de lectura}
  E -->|Completo| F[Fragmentos con página, sección o celda]
  E -->|Parcial| G[Mostrar partes leídas y omitidas]
  E -->|No se pudo leer| H[Explicar el problema y permitir reintento]
  G --> F
  F --> IA[Analizar contexto seleccionado con Hermes]
  IA --> I[Grafo de contexto y evidencia]
  I --> J[Revisar fuentes y selección para enriquecer]
  H --> J
  J --> K[Generar propuesta con fuentes disponibles]
  K --> L[Mostrar estado real de Hermes]
  L --> M[Popup: resultado y puntos por área]
  M --> N[Seleccionar puntos e incorporarlos a Preguntas]
  N --> O[Asignar área o responsable]
  O --> P[Responder y confirmar con evidencia]
```

La rama de error permite continuar explícitamente sin el archivo fallido; nunca marca su contenido como leído. La persona revisa las omisiones antes de generar. La selección y las versiones quedan fijadas para cada ejecución.

## Relaciones del grafo

```mermaid
flowchart LR
  R[Requerimiento] -->|contiene| A[Archivo · versión 2]
  R -->|incluye| W[URL · captura con fecha]
  W -->|texto capturado| WF[Fragmento · sección web]
  R -->|vincula| Z[Fuente Azure · revisión 7]
  A -->|texto extraído| F[Fragmento · página 4]
  Z -->|texto leído| X[Fragmento · descripción]
  F -->|citado por| H[Hallazgo]
  X -->|citado por| H
  F -. citado por punto IA .-> P[Punto por revisar]
  WF -. citado por punto IA .-> P
  P -. área propuesta .-> AP[Área sugerida]
  P -->|incorporación humana| Q[Pregunta del equipo]
  Q -->|asignación guardada| AR[Área]
  Q -->|responsable guardado| U[Persona]
```

Línea continua: procedencia o acción registrada. Línea discontinua: cita de un punto propuesto por IA. Una cita demuestra procedencia, no verdad ni aceptación. Hallazgo y punto pueden citar el mismo fragmento; no se inventa una relación directa entre ambos. Cada relación derivada conserva las referencias y versiones. Un archivo sin texto no genera supuestas citas de su contenido.

## Preparación del contexto y generación

```mermaid
sequenceDiagram
  actor Persona
  participant V4 as V4
  participant Almacen as Originales y versiones
  participant Web as Capturador de URLs
  participant Lector as Extracción aislada
  participant Grafo as Fragmentos y relaciones
  participant Hermes
  Persona->>V4: Adjuntar archivo o añadir URL
  opt Fuente URL
    V4->>Web: Capturar URL seleccionada con destino autorizado
    Web-->>V4: Contenido/fecha/URL final o estado de acceso
  end
  V4->>Almacen: Guardar original o captura y huella del caso
  V4-->>Persona: Guardado; pendiente de análisis
  V4->>Lector: Originales/capturas; extracción y OCR por formato
  Lector-->>V4: Fragmentos, localizadores, cobertura y errores
  V4-->>Persona: Extracción lista o parcial
  Persona->>V4: Analizar contexto seleccionado
  V4->>Hermes: Diagnóstico con fragmentos autorizados
  Hermes-->>V4: Hallazgos y preguntas citados
  V4->>Grafo: Registrar procedencia y relaciones propuestas
  V4-->>Persona: Estado y grafo con evidencia navegable
  Persona->>V4: Generar propuesta con selección revisada
  V4->>Grafo: Recuperar fragmentos relevantes autorizados
  Grafo-->>V4: Evidencia, versiones y límites
  V4->>Hermes: Contexto acotado con fuentes citables
  Hermes-->>V4: Resultado y puntos propuestos por área
  V4-->>Persona: Popup de revisión; nada incorporado aún
  Persona->>V4: Incorporar selección y luego asignar
  V4-->>Persona: Preguntas guardadas; asignación compartida
```

El grafo participa en la recuperación de evidencia: las relaciones ayudan a encontrar fragmentos pertinentes, pero no sustituyen su texto ni autorizan fuentes ajenas. No se envía el grafo completo como si todo hubiera sido leído.

## Estados distintos que verá la persona

| Estado | Significado |
|---|---|
| Subiendo | Transferencia de bytes; aquí sí puede mostrarse un porcentaje real |
| Guardado | Original conservado; todavía no implica extracción |
| Captura disponible | Contenido obtenido de una URL y conservado con fecha y versión |
| Requiere acceso | El enlace está registrado, pero su contenido no pudo leerse con el acceso disponible |
| Extrayendo | Trabajo de lectura confirmado en ejecución |
| Aplicando OCR | Texto obtenido de imagen/escaneo, sujeto a límites y revisión de calidad |
| Listo / Parcial | Texto utilizable y cobertura conocida |
| Analizando contexto | Trabajo de análisis admitido; sin porcentaje inventado |
| Consultado por Hermes | Lectura atribuida a una ejecución concreta y su traza |
| Propuesta disponible | Resultado listo para revisión humana |
| Incorporado / Asignado | Acción humana persistida en Preguntas |

Formatos incluidos en el diseño: PDF con texto, DOCX, XLSX, TXT/MD/CSV/JSON/SQL, PNG/JPEG/WebP y PDF escaneado/mixto mediante OCR. Las URLs aportan texto web o documentos directos procesables mediante el mismo flujo. Un enlace registrado no se cuenta como leído hasta obtener y procesar contenido; una página que exige login se muestra con su limitación. No se ha implementado este incremento.
