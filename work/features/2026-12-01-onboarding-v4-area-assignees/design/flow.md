# Flujo · Persona responsable filtrada por área

Diseño de corrección frontend con datos sintéticos. El directorio y los permisos ya llegan en la vista del caso; este flujo no concede acceso ni crea membresías.

```mermaid
flowchart TD
    A[Mostrar área y asignación guardadas] --> B{¿Asignación actual compatible?}
    B -->|No| C[Informar responsable previo fuera del selector]
    B -->|Sí| D[Mostrar persona seleccionada]
    C --> E[Usuario elige área]
    D --> E
    E --> F{¿Área concreta?}
    F -->|Sí| G[Filtrar personas elegibles por pertenencia al área]
    F -->|Sin área| H[Conservar asignación individual con elegibles]
    G --> I{¿Persona elegida pertenece al área?}
    I -->|Sí| J[Conservar elección]
    I -->|No| K[Bandeja del área sin persona]
    H --> L[Elegir persona o dejar pendiente]
    G -->|Sin miembros| M[Informar que no hay personas disponibles]
    M --> K
    J --> N[Guardar asignación explícitamente]
    K --> N
    L --> N
    N --> O[Servidor conserva validación de acceso y revisión]
```

- Una persona multiárea aparece en todas sus áreas asignadas, no únicamente en la principal.
- Las personas sin membresías no aparecen dentro de un área concreta; siguen disponibles en asignación individual sin área.
- Si la pertenencia cambió mientras había una asignación guardada, esta se informa fuera del selector; no se transforma en una nueva asignación al cargar o refrescar.
- Si el responsable previo ya no está disponible y el área no tiene candidatos, **Dejar en la bandeja del área** permite preparar esa elección explícita; todavía debe pulsarse **Guardar asignación**.
- Sin miembros, se conserva la opción de bandeja del área. Sin área y sin persona no se permite guardar una asignación vacía.
- La misma regla se utiliza en Preguntas y en el popup de propuesta. Las áreas archivadas mantienen el comportamiento existente: disponibles únicamente cuando son la asignación actual.

Vistas: [wireframe navegable](wireframe.html), [escritorio](wireframe-desktop.png), [móvil](wireframe-mobile.png), [área vacía](wireframe-empty.png), [asignación anterior](wireframe-stale.png) y [diagrama](flow.svg).
