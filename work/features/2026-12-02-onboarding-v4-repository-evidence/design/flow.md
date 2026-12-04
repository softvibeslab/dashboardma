# Flujo propuesto · CP3–CP5 con repositorios y evidencia

**Propuesto; no implementado.** Las decisiones humanas conservan los permisos e independencia de V4. Los ejemplos del wireframe son sintéticos.

```mermaid
flowchart TD
    A[Checkpoints · CP3] --> B[Elegir repositorio y capa]
    B --> C[Consultar rama y resolver commit completo]
    C -->|Sin acceso o referencia ausente| D[Mostrar motivo · corregir selección o acceso]
    D --> B
    C -->|Referencia verificada| E[Revisar rutas, contratos, tareas, gates y reversión]
    E --> F[Guardar plan con commits inmutables]
    F --> G[Revisión y aprobación independiente de CP3]
    G --> H[CP4 · Consultar ejecución existente]
    H --> I{¿Repositorio y commit coinciden?}
    I -->|No| J[Desactualizada o ajena al plan · no incorporable]
    J --> H
    I -->|Sí| K[Mostrar resultado y evidencia disponible por categoría]
    K --> L{¿Hay evidencia verificable?}
    L -->|No| M[Sin evidencia · indicar qué falta]
    L -->|Sí| N[Seleccionar pruebas, seguridad o TRUST 5 y revisar]
    N --> O[Incorporar selección y conservar recibo]
    O --> P[Revisión independiente de CP4]
    P -->|Devolver| H
    P -->|Aprobar y demás requisitos completos| Q[CP5 · resumen, relevo y pendientes]
    Q --> R[Aprobación independiente del cierre]
    S[Cambio del plan o base funcional] --> T[Conservar historial y marcar evidencia desactualizada]
    T --> A
```

**Durante la consulta:** indicador de carga con repositorio y ejecución. Si no puede confirmarse el resultado, consultar el estado de esa misma solicitud; evitar una incorporación duplicada. Este flujo nunca ejecuta un pipeline o despliegue.

```mermaid
flowchart LR
    F[Versión funcional y contexto] --> P[Plan CP3 aprobado · huella]
    P --> R1[Repositorio Web · commit completo]
    P --> R2[Repositorio API · commit completo]
    R1 --> C1[Ejecución CI existente]
    R2 --> C2[Ejecución CI existente]
    C1 --> E[Evidencia verificable · tipo, fecha y referencia]
    C2 --> E
    E --> S[Selección e incorporación humana · recibo]
    P --> S
    S --> V[Documento CP4 · huella]
    V --> A[Decisión de aprobador independiente]
    A --> H[CP5 · cierre y relevo]
```

Un estado global verde de CI describe la ejecución; **no demuestra por sí solo** cobertura funcional, seguridad, TRUST 5 ni aceptación. Los faltantes se muestran por categoría, repositorio y commit.
