# Flujo de Entrega con plantilla

Datos simulados en el wireframe. No hay nuevas inferencias, campos editables ni contratos.

```mermaid
flowchart LR
    A[Guardar funcional] --> B[Abrir Entrega]
    B --> C[Consultar ficha con la plantilla]
    C --> D[Revisar pendientes y anexos]
    D --> E[Descargar ficha Markdown]
    D --> F[Imprimir / Guardar PDF]
    D --> G{Aceptación vigente y permiso}
    G -->|Sí| H[Preparar entrega técnica existente]
    G -->|No| I[Consultar motivo y completar revisión]
    I --> B
```

## Lectura del documento

1. Especificación Funcional: identificación, historia, criterios y resultados, flujo horizontal desde pasos guardados, dependencias/precondiciones, reglas, maquetas.
2. Especificación Técnica: diseño y estructura de datos quedan «Pendiente de definir» si no hay información registrada. No se inventan campos.
3. Control documental: responsables asignados y decisión de aceptación guardada, separados del historial de versiones. No se genera una firma digital ni se convierte una asignación en aprobación.
4. Anexo: conserva alcance, escenarios, preguntas/respuestas y fuentes existentes.

## Reglas de presentación

- La historia es el texto funcional guardado; no se reescribe al abrir Entrega.
- El ejemplo representa la iniciativa bajo Épica con una aclaración explícita: «Iniciativa registrada; sin épica vinculada».
- La vista y la impresión no guardan cambios en el requerimiento.
- La ficha puede consultarse y descargarse en borrador. La entrega técnica conserva la aceptación y los permisos existentes.
- El estado aceptado exige decisión vigente; `canHandoff` no se usa como sustituto del estado de aceptación.
- Las declaraciones «No aplica» ya guardadas deben conservar su motivo, en vez de mostrarse como pendientes.
- El flujo horizontal conserva el orden de los pasos guardados; el móvil permite desplazar ese bloque sin desbordar la página.
- La impresión usa la ficha blanca con tablas grises y excluye navegación, controles y ejemplos de demostración.
- Las acciones del wireframe son demostraciones. No llaman API ni modifican producción.

## Artefactos

- [Wireframe interactivo](wireframe.html)
- [Captura escritorio](wireframe-desktop.png)
- [Captura móvil](wireframe-mobile.png)
- [Captura borrador](wireframe-draft.png)
- [Diagrama SVG](flow.svg)
- [Diagrama PNG](flow.png)
- [Validación ejecutada](validation.json)
