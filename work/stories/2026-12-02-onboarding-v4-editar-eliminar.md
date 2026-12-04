# Historia Enriquecida: Editar y eliminar archivos del requerimiento y funcionalidades

**Readiness:** LISTA
**ID:** HU-V4-EDITAR-ELIMINAR
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Agente IA (Claude) — harness Ecosistema 360
**Fecha:** 2026-12-02
**Version:** v2

> Decisiones del PO en conversación (2026-12-02): «el plan A», que separa Editar/Eliminar de
> archivos y deja SharePoint para después, y «en las funcionalidades ahorita no le pongas
> reglas pero solo lo puede eliminar el que lo creo». Toma la parte de editar y eliminar de la
> historia `2026-12-01-onboarding-v4-sharepoint-context` (EN REVISION), que conserva la
> importación de SharePoint.

## 1. Resumen Ejecutivo

- **Que se va a hacer:**
  - (A) En «Archivos del requerimiento», cada archivo y enlace agregado al expediente tendrá
    las opciones **Renombrar**, **Reemplazar** (nueva versión del archivo o nuevo enlace) y
    **Eliminar de V4**.
  - (B) En la lista «Funcionalidades», cada requerimiento tendrá **Editar título e iniciativa**
    y **Eliminar**. Eliminar solo lo puede hacer quien lo creó.
- **Por que ahora:** hoy no se puede quitar un archivo equivocado del contexto ni borrar un
  requerimiento creado por error; se acumulan fuentes y expedientes que confunden al equipo y
  a Hermes.
- **Costo de no hacerlo:** contexto contaminado en los análisis y bandeja con expedientes
  basura.
- **Alternativa mas barata considerada:** quitar el archivo del contexto sin eliminarlo. Ya
  existe (desmarcar la selección), pero no limpia la lista ni impide volver a elegirlo.

## 2. Historia

Como **integrante del equipo**, quiero **corregir o quitar archivos del requerimiento y editar o
eliminar los requerimientos que creé**, para **mantener limpio el contexto y la bandeja**.

- **Problema actual:** sin acciones de eliminar; renombrar o cambiar un enlace no existen.
- **Metrica de exito:** una fuente o un requerimiento erróneo se corrige o elimina en menos
  de 3 clics, sin ayuda técnica.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Mensajes del PO 2026-12-02 y captura de «Archivos del requerimiento» y «Funcionalidades» | usar |
| Diseno | No | — | wireframe textual (sección 9) y `design/` al aprobarse |
| Criterios / escenarios / datos | Parcial | Historia sharepoint-context v2 (AC-12/AC-14: eliminación local durable) | adaptar al alcance A |
| Reglas de negocio | Parcial | `context-files.js`: versiones por archivo (`POST /context/files/{id}/versions`), capturas por enlace, selección, recibos y cuotas; `createCase`: `createdBy` | reutilizar |
| Contratos o integraciones | Si | Rutas de contexto (`context-routes.js`), listado de casos (`server.js`) | extender |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Repo `dashboardma` | repo workspace | Si | rama `feat/v4-guia-inicio-20261202`, commit `5e6deb6` | Modelo de archivos y enlaces de contexto; subida de versión ya existente; `createdBy` del caso |
| Historia sharepoint-context | doc | Si | `work/stories/2026-12-01-onboarding-v4-sharepoint-context.md` | Reglas de eliminación local durable (BR-14..16), riesgo de citas históricas |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | Subir una versión nueva de un archivo ya existe y reemplaza la versión en la selección del contexto | `context-files.js` (`upload` con `fileId`) | - |
| Hecho | Cada archivo y enlace guarda `createdBy`; cada requerimiento guarda `createdBy` (quien lo creó o importó) | `context-files.js`, `model.js:createCase` | - |
| Supuesto | «Eliminar de V4» un archivo o enlace es un retiro lógico: deja de listarse y de usarse en contexto nuevo, pero su evidencia histórica (versiones citadas en análisis previos) se conserva, como define la historia sharepoint-context | BR-15/BR-16 de esa historia | Medio: si se quisiera borrado físico, se pierden citas (Q-01) |
| Supuesto | «Eliminar» un requerimiento es un borrado lógico recuperable solo por operación: desaparece para todos, sin reglas de estado | Recomendación; el PO pidió «sin reglas» de uso | Medio (Q-02) |
| Supuesto | Los adjuntos que vienen de Azure quedan fuera de este alcance | Plan A | Bajo (Q-03, diferida) |

## 5. Alcance

**Incluye:**

- **(A) Archivos y enlaces agregados al requerimiento:**
  - **Renombrar** (archivo o enlace).
  - **Reemplazar**: nueva versión del archivo (flujo existente, ahora visible en el menú) o
    nuevo URL del enlace (nueva captura).
  - **Eliminar de V4**: con confirmación; quita la fuente de la lista y de la selección,
    cancela trabajos pendientes y queda en el historial.
- **(B) Funcionalidades:**
  - menú «⋯» por fila con **Editar título e iniciativa** (permiso de edición vigente);
  - **Eliminar requerimiento**, visible y permitido **solo para quien lo creó**, en cualquier
    etapa (sin otras reglas) y con confirmación;
  - el requerimiento eliminado desaparece de Equipo, Mi trabajo, búsquedas y la guía; su link
    directo muestra «Este requerimiento fue eliminado».
- Pruebas (unitarias, HTTP y navegador), manual y publicación (solo la web V4).

**No incluye:**

- Importar o leer SharePoint (sigue en su historia).
- Eliminar adjuntos de Azure (Q-03).
- Borrar nada en Azure o en el original remoto.
- Papelera o restauración desde la interfaz (la recuperación es por operación, Q-02).
- Cambios de roles o permisos fuera de la regla «solo quien lo creó elimina».

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Editor | Renombrar, reemplazar y eliminar archivos y enlaces del requerimiento; editar título e iniciativa | Eliminar requerimientos que no creó |
| Quien creó el requerimiento (editor) | Además, eliminar ese requerimiento | — |
| Sin rol editor | Ver archivos y requerimientos | Editar o eliminar (no ve las opciones; la API responde 403) |

## 7. Flujos

**Archivos:**

1. En «Archivos del requerimiento», el menú «⋯» de cada archivo o enlace ofrece Renombrar,
   Reemplazar y Eliminar de V4.
2. Renombrar: campo con el nombre actual → Guardar → el nombre cambia; versiones y selección
   se conservan.
3. Reemplazar archivo: elegir el archivo → nueva versión, que reemplaza a la anterior en el
   contexto. Reemplazar enlace: nuevo URL → nueva captura.
4. Eliminar de V4: confirmación «¿Eliminar "X" del requerimiento? No se borra el original.» →
   sale de la lista y del contexto.

**Funcionalidades:**

1. En la fila, «⋯» → Editar título e iniciativa → Guardar.
2. «⋯» → Eliminar (solo quien lo creó) → confirmación escribiendo o aceptando el título → se
   quita de todas las vistas.

**Alternos y errores:**

- FA-01: otra persona guardó antes (revisión obsoleta) → «La información cambió; recarga» y
  no se aplica nada.
- FA-02: hay un trabajo de extracción en curso al eliminar → se cancela y no se publica su
  resultado.
- FA-03: link directo a un requerimiento eliminado → «Este requerimiento fue eliminado» y
  vuelta a Equipo.
- FA-04: importar de nuevo un ticket de Azure cuyo requerimiento fue eliminado → crea un
  requerimiento nuevo.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Solo editores renombran, reemplazan o eliminan archivos y enlaces del requerimiento | Permiso de edición vigente | DS-01 Carla 403 |
| BR-02 | Eliminar de V4 un archivo o enlace es un retiro lógico durable: no se lista, no se puede seleccionar, sus trabajos pendientes se cancelan y no se publican, y las citas históricas se conservan marcadas «fuente eliminada» | sharepoint-context BR-15/16 | DS-02 |
| BR-03 | Renombrar no cambia versiones, hashes ni selección | Integridad de evidencia | DS-02 |
| BR-04 | Reemplazar un enlace crea una captura nueva con el URL nuevo y sustituye la anterior en la selección (igual que una versión de archivo) | `upload` con `fileId` vigente | DS-02 |
| BR-05 | Eliminar un requerimiento solo lo puede hacer su `createdBy`, en cualquier etapa | PO: «solo lo puede eliminar el que lo creo» | DS-01 |
| BR-06 | Un requerimiento eliminado se mueve a un archivo interno no visible (recuperable solo por operación) y desaparece de listados, búsquedas, guía y detección de «ya importado» | Supuesto Q-02 | DS-01 |
| BR-07 | Editar título e iniciativa usa la mutación funcional existente (revisión, recibos, historial) | Contrato vigente | DS-01 |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe textual de esta sección, aprobado con la historia («ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02)).
Artefactos: `work/features/2026-12-02-onboarding-v4-editar-eliminar/design/wireframe.html` y `flow.svg`.

| Pantalla / componente | Existe en el diseno | Estados cubiertos | Observaciones |
|---|---|---|---|
| Fila de archivo o enlace con «⋯» | No | menú abierto, renombrando, reemplazando, confirmando eliminación, eliminado, error | Menú: Renombrar · Reemplazar · Eliminar de V4 (en rojo); confirmación con el nombre |
| Fila de Funcionalidades con «⋯» | No | menú, editando, confirmando eliminación, sin permiso (sin opción Eliminar) | Menú: Editar título e iniciativa · Eliminar (solo quien lo creó) |
| Aviso de requerimiento eliminado | No | — | «Este requerimiento fue eliminado» + volver a Equipo |

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| `POST /api/cases/{id}/context/files/{fileId}/rename` y `/context/urls/{urlId}/rename` | nuevo | `{expectedRevision, clientRequestId, name}` | Backend V4 |
| `POST /api/cases/{id}/context/urls/{urlId}/replace` | nuevo | `{expectedRevision, clientRequestId, url}` → nueva captura | Backend V4 |
| `POST /api/cases/{id}/context/(files|urls)/{id}/delete` | nuevo | `{expectedRevision, clientRequestId}` → retiro lógico | Backend V4 |
| `POST /api/cases/{id}/delete` | nuevo | `{expectedRevision, clientRequestId, confirmTitle}`; solo `createdBy`; borrado lógico | Backend V4 |
| `POST /api/cases/{id}/functional` | uso | título e iniciativa (sin cambios de contrato) | — |
| Frontend | cambio | menús «⋯», diálogos de confirmación | Frontend |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un editor en «Archivos del requerimiento», cuando abre «⋯» de un archivo o enlace agregado, entonces ve Renombrar, Reemplazar y Eliminar de V4 | positivo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-02 | Propuesto IA | Dado un archivo seleccionado en el contexto, cuando lo renombra, entonces cambia su nombre visible y conserva versiones, hashes y selección (BR-03) | positivo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-03 | Propuesto IA | Dado un enlace, cuando reemplaza su URL, entonces se crea una captura nueva con ese URL y sustituye a la anterior en la selección; dado un archivo, cuando lo reemplaza, se crea una nueva versión | positivo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-04 | Propuesto IA | Dado un archivo o enlace (incluso con extracción en curso), cuando confirma «Eliminar de V4», entonces desaparece de la lista y de la selección, su trabajo pendiente se cancela y no se publica, no reaparece al recargar y queda en el historial | positivo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-05 | Propuesto IA | Dada una propuesta o diagnóstico previo que citaba la fuente eliminada, cuando se consulta, entonces la cita se conserva y se marca «fuente eliminada»; los análisis nuevos no la usan | borde | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-06 | Propuesto IA | Dado alguien sin rol editor o con revisión obsoleta, cuando intenta renombrar, reemplazar o eliminar, entonces recibe 403 o 409 y nada cambia | negativo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-07 | Propuesto IA | Dado un editor en la lista Funcionalidades, cuando usa «⋯» → Editar título e iniciativa y guarda, entonces la fila y el expediente muestran los valores nuevos | positivo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-08 | Propuesto IA | Dado quien creó el requerimiento, cuando usa «⋯» → Eliminar y confirma, entonces el requerimiento desaparece de Equipo, Mi trabajo, búsquedas y la guía, y su link directo muestra «Este requerimiento fue eliminado» | positivo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-09 | Propuesto IA | Dado alguien que no creó el requerimiento (incluida coordinación), cuando ve la fila, entonces no aparece Eliminar; si lo intenta por la API, recibe 403 y nada cambia | negativo | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-10 | Propuesto IA | Dado un requerimiento eliminado que venía de Azure, cuando se busca de nuevo su ticket en la guía, entonces no aparece «Ya lo tienes» e importarlo crea un requerimiento nuevo | borde | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| AC-11 | Propuesto IA | Dado teclado y móvil (390px), cuando se usan los menús «⋯» y las confirmaciones, entonces todo es alcanzable y sin desbordamiento | accesibilidad | Aceptado | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-02 | positivo | Archivo «requisitos.docx» seleccionado | Renombrar a «requisitos-v2.docx» | Nombre nuevo; versión, hash y selección intactos | DS-02 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-02 | AC-03 | positivo | Enlace a `https://example.invalid/doc` | Reemplazar por `https://example.invalid/doc-nuevo` | Captura v2 con el URL nuevo; la selección apunta a v2 | DS-02 | HTTP | Propuesto IA | Aceptado |
| ESC-03 | AC-04 | positivo | Archivo con extracción en curso | Eliminar de V4 | Fuera de lista y selección; trabajo cancelado sin publicar; tras recargar sigue fuera; historial con actor | DS-02 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-04 | AC-05 | borde | Diagnóstico previo que cita el archivo | Eliminar y consultar el diagnóstico | Cita conservada con «fuente eliminada» | DS-02 | HTTP | Propuesto IA | Aceptado |
| ESC-05 | AC-06 | negativo | Carla sin rol editor; revisión obsoleta | Intentar las tres acciones | 403 / 409 sin cambios | DS-01, DS-02 | HTTP | Propuesto IA | Aceptado |
| ESC-06 | AC-07 | positivo | Requerimiento C1 | Editar título e iniciativa desde la fila | Valores nuevos en lista y expediente | DS-01 | browser | Propuesto IA | Aceptado |
| ESC-07 | AC-08, AC-10 | positivo | C2 creado por Ana desde Azure #901 | Ana elimina C2; busca #901 en la guía; lo importa | C2 fuera de todas las vistas; link «eliminado»; #901 sin «Ya lo tienes» e importación nueva | DS-01 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-08 | AC-09 | negativo | C2 creado por Ana | Bruno (editor) y coordinación intentan eliminar | Sin opción en la interfaz; 403 por API | DS-01 | HTTP + browser | Propuesto IA | Aceptado |
| ESC-09 | AC-11 | UAT manual | Ambiente de revisión | Recorrer menús y confirmaciones en escritorio y 390px | Alcanzable y sin desbordamiento | DS-01, DS-02 | UAT | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Personas y requerimientos sintéticos: Ana (editor, creadora de C1 y C2; C2 importado de #901), Bruno (editor, no creador), coordinación, Carla (sin rol editor) | Simulado IA | 4 personas, 2 requerimientos | BR-05..07, AC-07..AC-10 | Si | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |
| DS-02 | Fuentes sintéticas: «requisitos.docx» (seleccionado, extraído), «anexo.pdf» (extracción en curso), enlace `https://example.invalid/doc` (capturado), diagnóstico previo que cita «requisitos.docx» | Simulado IA | 4 | BR-01..04, AC-01..AC-06 | Si | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-02 | cubierto |
| AC-02 | ESC-01 | DS-02 | cubierto |
| AC-03 | ESC-02 | DS-02 | cubierto |
| AC-04 | ESC-03 | DS-02 | cubierto |
| AC-05 | ESC-04 | DS-02 | cubierto |
| AC-06 | ESC-05 | DS-01, DS-02 | cubierto |
| AC-07 | ESC-06 | DS-01 | cubierto |
| AC-08 | ESC-07 | DS-01 | cubierto |
| AC-09 | ESC-08 | DS-01 | cubierto |
| AC-10 | ESC-07 | DS-01 | cubierto |
| AC-11 | ESC-09 | DS-01, DS-02 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Integridad | Toda acción con revisión, `clientRequestId` idempotente, historial con actor y fecha; un retiro confirmado prevalece sobre trabajos tardíos |
| NFR-02 | Seguridad | Permisos validados en el servidor (editor; `createdBy` para eliminar requerimientos); Origin en POST |
| NFR-03 | Accesibilidad | Menús con teclado (flechas y Escape), confirmaciones con foco; 390px sin desbordamiento |
| NFR-04 | Privacidad | Fixtures sintéticos; nada se borra en Azure ni en orígenes remotos |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles:** contenido de archivos ya cargados; el retiro lógico conserva la
  evidencia con su control de acceso.
- **Abuso:** eliminar requerimientos ajenos (403, BR-05); eliminaciones repetidas (idempotentes).
- **Casos borde:** eliminar durante la extracción; renombrar a un nombre duplicado (permitido,
  como hoy); eliminar la única fuente seleccionada (el contexto queda vacío); expediente abierto
  por otra persona cuando se elimina (al recargar ve el aviso).
- **Mensajes:** causa y acción, sin detalles técnicos.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Supuesto | Datos | Eliminar archivo o enlace = retiro lógico (evidencia histórica conservada), no borrado físico | Retiro lógico | Citas rotas en análisis previos | No | PO | Aprobado con la historia: retiro lógico («ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02)) | Validado |
| Q-02 | Supuesto | Datos | Eliminar requerimiento = borrado lógico recuperable solo por operación (sin papelera en la interfaz) | Borrado lógico | Pérdida irreversible por error | No | PO | Aprobado con la historia: borrado lógico («ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02)) | Validado |
| Q-03 | Diferida | Alcance | Eliminar adjuntos que vienen de Azure | Con la historia de SharePoint | — | No | PO | Diferida por el plan A | Diferida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Riesgo | La identidad de captura usa el URL; cambiarlo podría alterar hashes históricos | El URL nuevo crea captura nueva; las capturas previas conservan su URL (sharepoint-context, riesgo registrado) | Backend |
| Dependencia | Hotfix de la guía (`5e6deb6`) aún sin publicar | Se publica antes o junto con esta entrega | Dev |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01..05 | `context_sources_rename_replace_delete` | HTTP | DS-02 |
| ESC-07, ESC-08 | `case_delete_only_by_creator_and_hidden_everywhere` | HTTP | DS-01 |
| ESC-01, 03, 06, 07, 08 | `edit_delete_browser_flow` | browser | DS-01, DS-02 |
| ESC-09 | UAT manual | UAT | DS-01, DS-02 |

## 20. Documentacion A Producir

- [ ] Manual: «Editar y eliminar archivos» y «Editar y eliminar requerimientos» en `docs/onboarding-v4/README.md`
- [ ] Referencia técnica de las rutas nuevas

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** rutas nuevas, cambio de datos (retiro y borrado lógico) y permisos por `createdBy`.
- **Estimacion gruesa:** ~2–3 días con IA y harness.
- **Siguiente paso:** al aprobarse, diseño y pares TDD sobre la rama de la guía.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** solicitante, responsable del producto (PO)
**Fecha de aprobacion:** 2026-12-02
**Evidencia de aprobacion (cita y canal):** «ya te apruebo la historia de editar/elomonar» — conversación con el agente (Claude Code), tras el paquete de revisión con el alcance A y B, los criterios, los escenarios, los datos y los supuestos Q-01 (retiro lógico) y Q-02 (borrado lógico), ambos con recomendación.
**Version aprobada:** v2

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-02 | Creacion | «el plan A» y «solo lo puede eliminar el que lo creo» (PO, conversación) |
| v2 | 2026-12-02 | Aprobada: AC, escenarios, datos, diseño y supuestos Q-01/Q-02; Readiness LISTA | «ya te apruebo la historia de editar/elomonar» (conversación, 2026-12-02) |

## 24. Estimacion Para Cotizacion

No aplica.
