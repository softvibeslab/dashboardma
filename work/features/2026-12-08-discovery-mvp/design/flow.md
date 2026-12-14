# Flujo propuesto · Discovery MVP

[Escritorio](wireframe-desktop.svg) · [Móvil](wireframe-mobile.svg) · [Decisiones de diseño](README.md) · [Contrato CP2](../cp2-spec.md).

Diseño previo a implementación, con datos sintéticos. El recorrido tiene tres pasos; la selección y la atención individual son dos estados del paso Preguntas.

```mermaid
flowchart TD
    A[Análisis en curso, publicación nueva o reapertura manual] --> B{Sesión y expediente autorizados}
    B -->|No| C[Explicar acceso; no mostrar datos privados]
    B -->|Sí| D{Edición, chat o diálogo activo}
    D -->|Sí| E[Esperar; conservar el trabajo y permitir retomar]
    D -->|No| F[1 · Equipo: áreas y responsables sugeridos]
    F --> G[Guardar participación con acción explícita]
    G --> H[Participación independiente del contenido analizado]
    F --> I{Estado real del reporte}
    H --> I
    I -->|En curso| J[Mostrar fase; seguir preparando equipo]
    J --> F
    I -->|Fallo o datos inválidos| K[Explicar y reconsultar; no generar ni inventar preguntas]
    I -->|Publicado| L[2 · Preguntas de la versión exacta]
    L --> M{Existe incorporación de esa versión}
    M -->|Sí| N[Retomar mapping y preguntas actuales]
    M -->|No| O{Vigente y con permiso de incorporar}
    O -->|No| P[Consulta limitada; explicar estado o permisos]
    O -->|Sí| Q[Seleccionar y revisar un lote de hasta 40 preguntas]
    Q --> R[Incorporar explícitamente; reutilizar equivalentes]
    R --> N
    L -->|Sin preguntas| S[Consultar resumen y fuentes; no fabricar preguntas]
    N --> T[Una pregunta a la vez: responder, asignar o tomar]
    T --> U[Guardar borrador o confirmar con permisos vigentes]
    T --> V[Invitar contacto externo activo]
    V --> W[Mostrar preguntas invitadas en este caso y alcance adicional]
    W --> X[Crear un enlace personal; advertir revocación de anteriores]
    X --> Y[Copiar y compartir de forma explícita; sin envío automático]
    Y --> Z[Aportación externa pendiente de revisión interna]
    Z --> AA[Llevar a borrador o descartar; confirmación separada]
    U --> AB[3 · Resumen operativo con pendientes]
    AA --> AB
    Y -->|Puede volver sin esperar respuesta| AB
    T -->|Puede volver sin resolver todo| AB
    S --> AB
    AB --> AC[Abrir planeación existente]
    AB --> AD[Abrir Hermes con consulta preparada]
    AD --> AE[La persona decide si envía; ninguna aprobación automática]
    AB --> AF[Volver al dashboard del expediente]
```

## Relación entre datos y acciones

```mermaid
flowchart LR
    A[Participación: área y responsable sugerido] -->|Sugerencia visible| B[Asignación explícita de cada pregunta]
    A -. No modifica hashes del contenido .-> C[Generación del reporte]
    C --> D[Reporte inmutable: versión y hash]
    D --> E[Preguntas exactas del snapshot]
    E -->|Selección confirmada una vez| F[Recibo y mapping al expediente]
    F --> G[Preguntas actuales y sus respuestas]
    G --> H[Coordinación de contacto externo]
    H --> I[Enlace personal por persona]
    I --> J[Aportación pendiente de revisión]
    J --> G
    G --> K[Resumen operativo y planeación]
    K --> L[Hermes: consulta preparada, sin envío]
```

La participación no concede acceso, cambia el directorio ni asigna preguntas de forma silenciosa. Tras la incorporación, el reporte conserva la procedencia histórica y el recorrido usa la revisión actual de las preguntas; sus propias ediciones no invalidan el avance.

## Pausar, retomar y responder a cambios

- **Cerrar y retomar:** conservar acciones guardadas y volver al estado vigente del mismo actor, expediente y reporte. Si hay una edición sin guardar, usar sus controles de guardar o descartar; no prometer persistencia de texto no guardado fuera del comportamiento existente.
- **Publicación durante una edición:** actualizar el estado del reporte y habilitar la continuación; no saltar de pantalla ni perder la edición del equipo.
- **Vacío:** reporte sin preguntas, sin contactos activos o sin áreas disponibles se explica con el siguiente destino válido; no crear datos de sustitución.
- **Error o conflicto:** conservar texto y selección; permitir reconsultar. Una escritura requiere acción explícita y no se repite a ciegas.
- **Respuesta externa pendiente:** visible en Preguntas y Resumen; no impide volver al dashboard. La confirmación interna sigue pendiente.
- **Cambio de actor, caso o reporte:** desestimar respuestas tardías del ámbito anterior y reconstruir el recorrido desde el estado autorizado.
- **Móvil:** una columna, acciones apiladas y navegación del paso visible; coordinación e invitación se muestran completas en el ancho disponible.

El panel externo enumera sólo las preguntas de este caso que el actor puede conocer. Incluye literalmente: «El enlace también permite consultar otras preguntas a las que esta persona ya esté invitada». No promete un listado global exhaustivo ni requiere explorar otros expedientes.
