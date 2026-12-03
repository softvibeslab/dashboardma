# Casos de uso — Onboarding V4

Catálogo de los casos de uso publicados al 2026-11-27, con actor, flujo y reglas clave. Los pasos detallados de pantalla están en la [guía de usuario](user-guide.md) y en el [manual de contexto y propuestas](../context-files-and-proposal-review.md); aquí se describe **qué** hace cada caso y **quién** decide.

**Roles:** `editor` (crea y edita fichas), `coordinator` (asigna trabajo y administra áreas), `reviewer` (acepta o devuelve el funcional), `qa` (responde preguntas asignadas y revisa criterios). El servidor valida permisos con la identidad corporativa (tid+oid exactos); los nombres y correos son solo presentación.

## Mapa general

```mermaid
flowchart LR
    subgraph Preparación
        UC01[UC-01 Crear o importar requerimiento]
        UC02[UC-02 Completar la ficha funcional]
        UC03[UC-03 Consultar adjuntos]
        UC04[UC-04 Añadir fuentes propias]
    end
    subgraph Análisis con IA
        UC05[UC-05 Diagnóstico de contexto]
        UC07[UC-07 Consultar a Hermes]
        UC08[UC-08 Generar propuesta y puntos por área]
        UC09[UC-09 Grafo de evidencia]
    end
    subgraph Decisión humana
        UC06[UC-06 Gestionar preguntas por área]
        UC10[UC-10 Revisión y aceptación funcional]
    end
    subgraph Administración
        UC11[UC-11 Administrar áreas y personas]
        UC12[UC-12 Exportar y preparar entrega]
    end
    UC01 --> UC02 --> UC05
    UC03 --> UC02
    UC04 --> UC05
    UC05 --> UC06 --> UC10 --> UC12
    UC05 --> UC08 --> UC06
    UC07 -.asiste.-> UC06
    UC09 -.explica.-> UC08
    UC11 -.habilita áreas.-> UC06
```

---

## UC-01 · Crear o importar un requerimiento

- **Actor:** editor.
- **Precondición:** sesión corporativa; para importar, integración Azure configurada y ticket dentro de la política autorizada (`ids` o `project`).
- **Flujo:** desde **Equipo**, crear un requerimiento manual o importar explícitamente un ticket de Azure. La importación trae descripción, criterios, hijos, comentarios y el estado real de los adjuntos.
- **Resultado:** expediente propio de V4 con fuentes vinculadas en solo lectura.
- **Reglas clave:** Azure nunca se escribe; el ámbito de importación es fijo y configurado por el operador; no se precargan expedientes.

## UC-02 · Completar la ficha funcional

- **Actor:** editor; cualquier integrante autorizado consulta.
- **Flujo:** recorrer **Contexto → Funcional → Preguntas → Revisión → Entrega**; completar necesidad, alcance, actores, proceso y criterios; las secciones opcionales admiten «no aplica» con explicación.
- **Resultado:** versión funcional editable con historial.
- **Reglas clave:** cambiar contenido invalida las decisiones afectadas; si otra persona guardó antes se muestra el conflicto y se conserva el borrador (**Aplicar combinación al borrador** une campos distintos; el mismo campo exige elegir). Los escenarios son planes de prueba, no evidencia ejecutada.

## UC-03 · Consultar los adjuntos de Azure

- **Actor:** cualquier integrante con acceso al expediente.
- **Flujo:** en **Contexto → Adjuntos**, la lista única muestra cada archivo con **Abrir** (visor para TXT/MD/SQL/CSV/JSON, PNG/JPEG/WebP y PDF) o **Descargar original** (Office y demás formatos). **Abrir origen en Azure** lleva al requerimiento que contiene el adjunto.
- **Resultado:** lectura humana del archivo sin salir de V4.
- **Reglas clave:** ver o descargar **no** equivale a que Hermes lo haya leído; el estado de extracción no cambia por abrir el visor. Límites: 1 MiB/500k caracteres texto, 20 MiB binarios.

## UC-04 · Añadir fuentes propias (archivos y URLs)

- **Actor:** editor.
- **Flujo:** bajo la lista de adjuntos, **Añade fuentes al requerimiento** permite **Adjuntar archivos** (se leen/OCR automáticamente) o **Añadir enlace** (capturar requiere pulsar **Leer enlace**). Cada fuente muestra estado y **Agregar al contexto**; una vez dentro, **Quitar del contexto** conserva el original.

```mermaid
stateDiagram-v2
    [*] --> Registrada: subir archivo / registrar URL
    Registrada --> Extraída: lectura u OCR termina
    Registrada --> RequiereAcceso: URL exige login
    Extraída --> EnContexto: Agregar al contexto (acción humana)
    EnContexto --> Excluida: Quitar del contexto
    Excluida --> EnContexto: Agregar de nuevo
    EnContexto --> EnContexto: nueva versión de fuente elegida
    Excluida --> Excluida: nueva versión de fuente excluida
```

- **Reglas clave:** cargar **nunca** selecciona automáticamente; no se agrega al contexto una fuente sin texto utilizable; cobertura parcial exige aceptación explícita; versionar conserva la intención previa (elegida o excluida). Límites por expediente: 20 fuentes, 60 versiones, 200 MiB.

## UC-05 · Analizar la suficiencia del contexto (diagnóstico)

- **Actor:** cualquier integrante con acceso; adopción de candidatos requiere editor.
- **Flujo:** **Analizar contexto** envía la ficha y las fuentes seleccionadas al perfil Hermes `onboarding-v4` (intent `diagnose`).
- **Resultado:** uno de cuatro estados con hallazgos, contradicciones y candidatos a pregunta:

| Estado | Significa | Siguiente paso |
| --- | --- | --- |
| `sufficient` | Hay información para la siguiente tarea | Continuar la revisión humana |
| `enrichable` | Hay material para desarrollar mejor la ficha | Generar propuesta (UC-08) |
| `needs-answers` | Hay preguntas bloqueantes sin confirmar | Gestionar preguntas (UC-06) |
| `partial` | Parte del contexto no pudo leerse | Completar fuentes antes de confiar en conclusiones |

- **Reglas clave:** sin lecturas reales el diagnóstico se rechaza; bloqueantes sin confirmar impiden `sufficient`; un diagnóstico queda obsoleto si cambia contenido, directorio o permisos; el servidor asigna los IDs, nunca el modelo.

## UC-06 · Gestionar preguntas por área

- **Actores:** editor (incorpora), coordinator (asigna), responsable (responde y confirma).
- **Flujo:**

```mermaid
stateDiagram-v2
    [*] --> PendienteDeAsignar: incorporada del diagnóstico o manual
    PendienteDeAsignar --> PendienteDeRespuesta: coordinador asigna persona
    PendienteDeAsignar --> PendienteDeRespuesta: integrante del área la toma
    PendienteDeRespuesta --> Borrador: responsable guarda borrador privado
    Borrador --> Confirmada: Confirmar respuesta + fundamento
    PendienteDeRespuesta --> Confirmada: Confirmar respuesta + fundamento
    Confirmada --> RequiereReconfirmación: cambia pregunta, asignación o fuente citada
    RequiereReconfirmación --> Confirmada: revisar y confirmar de nuevo
```

- **Reglas clave:** la sugerencia IA (`supported`/`hypothesis`/`unknown`) nunca se convierte en decisión por sí sola; solo el responsable confirma, con respuesta y fundamento obligatorios; no hay dos responsables simultáneos; la confirmación registra persona, fecha y evidencia, y se invalida si cambia el contenido citado (A→B→A no la revive). Las rutas legadas devuelven `question-workflow-required`: no pueden saltarse el flujo.

## UC-07 · Consultar a Hermes (chat general y por pregunta)

- **Actor:** cualquier integrante con acceso al expediente.
- **Flujo:** botón flotante → conversación privada por persona y expediente. Desde una pregunta, **Consultar a Hermes** abre un chat centrado en esa pregunta y sus fuentes; una respuesta compartible puede copiarse al borrador.
- **Reglas clave:** ámbito RK-001 (proyecto → proyectos autorizados del cliente → biblioteca común aprobada; nunca todos los proyectos internos); el chat por pregunta usa `caseOnly` y no hereda el historial general privado; copiar texto no confirma nada; el modelo no escribe la ficha.

## UC-08 · Generar propuesta y revisar puntos por área

- **Actor:** editor.
- **Flujo:** elegir **Resumir contexto** o **Enriquecer funcional**, revisar **Ver contexto que se enviará**, pulsar **Generar propuesta**. El popup del resultado agrupa puntos por área propuesta; se seleccionan los pertinentes y se incorporan a Preguntas, donde siguen el flujo de UC-06.
- **Reglas clave:** **Generar** produce contenido para revisar; **Incorporar selección** guarda exactamente lo elegido; incorporar provoca reanálisis pero nunca un bucle de generación; una propuesta queda obsoleta cuando cambia el contexto, y los puntos no incorporados requieren propuesta nueva.

## UC-09 · Leer el grafo de evidencia

- **Actor:** cualquier integrante con acceso.
- **Flujo:** **Ver grafo** muestra fuentes, fragmentos, preguntas y asignaciones.
- **Reglas clave:** líneas continuas = procedencia o asignaciones humanas guardadas; discontinuas = citas o áreas sugeridas por IA; una cita no certifica una conclusión; las personas aparecen solo por asignaciones humanas; el grafo histórico es inmutable y «Grafo anterior» avisa que la inferencia quedó obsoleta.

## UC-10 · Revisión de criterios y aceptación funcional

- **Actores:** revisores por criterio y aprobador independiente (reviewer).
- **Flujo:** enviar a revisión → cada revisor decide sobre su criterio → el aprobador acepta la **versión funcional exacta** cuando se cumplen las condiciones, o devuelve con motivo.
- **Reglas clave:** confirmar una pregunta no acepta el funcional; cambiar contenido invalida decisiones afectadas y volver al texto anterior no recupera aprobaciones; los comentarios conversan pero no aprueban; la aceptación tiene su propio control de versión.

## UC-11 · Administrar áreas y personas (Equipo)

- **Actor:** coordinator (en People).
- **Flujo:** en [Equipo](https://iamobilityappsinc.com/dashboard/equipo/), buscar persona → **Editar áreas** → marcar áreas y principal → **Guardar áreas** → verificar **Aplicado en V4**. La pestaña **Áreas** crea, renombra, archiva y restaura.
- **Reglas clave:** People es el escritor canónico; V4 relee un directorio derivado versionado y la UI compara revisión y huella antes de anunciar aplicación; asignar áreas no crea identidades ni concede permisos; archivar conserva historial e impide asignaciones nuevas. Manual: [Equipo](../../people/equipo.md).

## UC-12 · Exportar y preparar la entrega técnica

- **Actor:** dev/editor sobre una versión aceptada.
- **Flujo:** descargar la ficha o preparar el paquete histórico con decisiones, fuentes y huellas de integridad.
- **Reglas clave:** la entrega conserva el alcance aceptado y su vínculo a la versión exacta; la preparación técnica, estimaciones y publicación en Azure quedan para un incremento posterior.

---

## Recorrido completo de un requerimiento

```mermaid
flowchart TD
    A[UC-01 Crear o importar] --> B[UC-02 Completar ficha]
    B --> C[UC-03/UC-04 Revisar adjuntos y añadir fuentes]
    C --> D[UC-05 Analizar contexto]
    D -->|needs-answers| E[UC-06 Preguntas: asignar, responder, confirmar]
    D -->|enrichable| F[UC-08 Generar propuesta]
    F --> G[Incorporar puntos seleccionados]
    G --> E
    E --> D
    D -->|sufficient| H[UC-10 Revisión de criterios]
    H --> I{Aprobador}
    I -->|Devuelve con motivo| B
    I -->|Acepta versión| J[UC-12 Exportar / preparar entrega técnica]
```

La IA acelera el análisis; cada avance de estado — incorporar, asignar, confirmar, aceptar — es una acción humana registrada con persona, fecha y evidencia.
