# Historia enriquecida: visualizar adjuntos de Azure en V4

**Readiness:** LISTA
**ID:** HU-V4-ATTACHMENT-VIEWER
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Codex
**Fecha:** 2026-11-27
**Version:** v1

Diseño y contrato v1 aprobados por el PO mediante «hazlo y publicalo» el 2026-11-27. La aprobación es posterior a la propuesta; autoriza implementación y publicación del alcance descrito. Las secciones de preparación se conservan como línea base.

## 1. Resumen Ejecutivo

- **Qué se va a hacer:** permitir abrir los adjuntos inventariados del requerimiento y de sus hijos desde **Recursos y límites de lectura**, con un visor dentro de V4 para formatos compatibles y descarga del original.
- **Por qué ahora:** la pantalla muestra nombres y estados de extracción, pero no permite abrir los originales. El ejemplo aportado incluye comentarios que mencionan documentos y hojas de cálculo.
- **Costo de no hacerlo:** el equipo debe buscar el recurso en Azure y puede confundir un nombre de archivo con contenido disponible.
- **Alternativa menor:** enlazar únicamente al requerimiento de Azure. Sirve como respaldo, pero no ofrece la visualización solicitada dentro de V4.

## 2. Historia

Como integrante autorizado de un expediente, quiero visualizar sus archivos adjuntos desde el contexto para contrastar documentos sin perder el requerimiento que estoy revisando.

- **Problema actual:** solo hay tarjetas de metadatos y un desplegable de texto extraído para algunos formatos.
- **Éxito observable:** un adjunto compatible abre su contenido en V4; cualquier adjunto recuperable dentro del límite permite descargar el original; los límites y fallos se explican sin afirmar una lectura IA inexistente.

## 3. Insumos Recibidos

| Insumo | Existe | Referencia | Acción |
|---|---|---|---|
| Solicitud | Sí | Conversación de Codex del 2026-11-27: «quiero que la parte de Recursos y límites de lectura ... se puedan visualizar los archivos adjuntos» | Usar |
| Ejemplo de pantalla | Sí | Texto pegado por el solicitante con comentarios Azure y requerimientos hijos | Usar como contexto; no copiar contenido privado a fixtures |
| Diseño | Parcial | Tarjetas actuales en `public/onboarding-v4/context.js` | Proponer visor y acciones |
| Criterios y escenarios | No | Secciones 11 y 12 | Propuesto IA |
| Datos de prueba | No | Sección 13 | Simulado IA |
| Contrato existente | Sí | CP2 V4 original, sección 9; CP2 de knowledge-vault, sección 1 | Preservar extracción actual y separar visor de análisis |

### Fuentes De Contexto

**Modo de contexto:** workspace. El perfil local declara `knowledge.hermes: disabled`; no se consultó Hermes para redactar la historia.

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | Repo workspace | Sí | Rama `feature/onboarding-v4-team`, HEAD `1480139040d42a939149abb60ba0c4e5f0c7e0c5`; módulos V4 presentes en worktree sin seguimiento | UI, adaptador Azure, permisos y contratos disponibles |
| Perfil local | Configuración | Sí | `team-bootstrap/project-profile.local.yml` | Backend Node ESM, frontend HTML/CSS/JS, comandos V4 |
| Ecosistema 360 | Gobierno | Sí | Repo hermano `px-onboarding-mob-gen`: `AGENTS.md`, `docs/work-lanes.md`, `skills-neutral/enrich.md` | Contrato, readiness y aprobación antes del código |

La inspección corresponde al worktree, no a una comprobación nueva de los datos productivos. No se leyó un expediente corporativo mediante credenciales ni se afirma haber abierto sus archivos.

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Base | Riesgo si es falso |
|---|---|---|---|
| Hecho | Los adjuntos conservan nombre, URL, revisión de origen, fecha y estado. | `src/onboarding-v2/azure-intake.js` | — |
| Hecho | Solo TXT/MD/CSV/JSON se extraen actualmente: 256 KiB y 100.000 caracteres. SQL, PDF, Office e imágenes quedan como metadatos. | Adaptador Azure | — |
| Hecho | No existe endpoint V4 para recuperar originales binarios ni una bóveda implementada. | `src/onboarding-v4/server.js` y contratos existentes | — |
| Hecho | Un comentario puede mencionar un archivo eliminado; la mención no acredita un adjunto vigente. | Ejemplo recibido y relaciones `AttachedFile` | — |
| Propuesto IA | El primer visor admite texto UTF-8, PDF e imágenes; Office se descarga o abre desde el origen. | Capacidades sin servicio de conversión adicional | Debe ser aceptado: Excel no tendrá una tabla interna en este alcance |

## 5. Alcance

**Incluye:** tarjetas de adjuntos del requerimiento y los hijos ya leídos; acciones **Ver archivo**, **Descargar original** y **Abrir origen en Azure**; visor de TXT/MD/SQL/CSV/JSON, PDF, PNG/JPEG/WebP; extracción visible separada del original; estados de carga/error/vacío; consulta autenticada a demanda; pruebas, manual y preparación de publicación.

**No incluye:** edición, carga o eliminación de archivos; escritura en Azure; ampliar el inventario actual de 20 adjuntos por work item y 10 hijos de primer nivel; OCR, embeddings o bóveda; ejecutar SQL, macros o HTML; conversión o visor interno de Excel/Word/PowerPoint; cambios en asignaciones de personas/áreas.

Los comentarios largos son un alcance opcional pendiente de aclaración (Q-02). El ejemplo recibido no especifica si se desea compactarlos, dar formato o mantenerlos.

## 6. Usuarios, Roles Y Permisos

| Rol | Puede | Restricción |
|---|---|---|
| Integrante con acceso al expediente y su fuente | Ver/descargar sus adjuntos vinculados | No amplía proyectos ni usa URLs arbitrarias |
| Coordinador/editor | Lo mismo para lectura | El visor no añade acciones de escritura |
| Sin sesión o sin acceso a la fuente | Ninguna lectura del archivo | La petición se rechaza usando la política vigente de V4 |

## 7. Flujos

1. Abrir requerimiento → **Contexto** → **Recursos y límites de lectura**.
2. Identificar el archivo por nombre, formato y requerimiento de origen.
3. Pulsar **Ver archivo**; abrir visor, mostrar carga y recuperar solo ese recurso.
4. Leer el texto, PDF o imagen; poder descargar el original o cerrar.
5. Cerrar devuelve el foco a la tarjeta y conserva borradores, pestaña y posición de lectura.

Alternativas: Excel/Word/PowerPoint/ZIP muestran **Sin vista previa en V4** y ofrecen descarga/origen. Un error no cierra el expediente. Abrir un visor no ejecuta IA ni cambia el estado de lectura del snapshot. En móviles sin visor PDF nativo, ofrecer abrir/descargar el PDF conservando el expediente.

**Abrir origen en Azure** abre el work item raíz o hijo al que pertenece el archivo, mediante su enlace humano validado. No promete abrir el binario ni recuperar un archivo eliminado; la persona usa su sesión Azure para consultar los adjuntos disponibles allí.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo sintético |
|---|---|---|---|
| BR-01 | Solo se recupera un adjunto referenciado por la fuente autorizada elegida. | Patrón vigente + Propuesto IA | El archivo del expediente B no se obtiene cambiando el ID en A |
| BR-02 | Ver un original y extraerlo para IA son operaciones distintas. | Contratos vigentes | PDF visible sigue «Contenido no leído» para Hermes |
| BR-03 | Texto de archivos se conserva literal, sin pasar por el limpiador HTML de comentarios. | Propuesto IA | `SELECT 1 WHERE 2 < 3;` no pierde caracteres |
| BR-04 | MD se muestra como texto Markdown; CSV/JSON/SQL como texto legible, sin ejecutarlos. | Propuesto IA | Un enlace o script dentro del archivo no se ejecuta |
| BR-05 | Los nombres mencionados en comentarios no crean enlaces a adjuntos por inferencia. | Hecho de relaciones Azure | Un aviso de eliminación no genera un botón de descarga |
| BR-06 | Se conservan la revisión/fecha del snapshot y el texto extraído histórico. El original se obtiene a demanda. | Propuesto IA | Un archivo ya no disponible no se presenta como recuperado |
| BR-07 | Vista previa: texto hasta 1 MiB/500.000 caracteres; PDF/imagen hasta 20 MiB. Descarga hasta 20 MiB. | Límite Propuesto IA | Al excederlo se ofrece el origen Azure y se explica el límite |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe propuesto aquí, conservando tipografía, botones, paneles y colores de V4.

```text
Recursos y límites de lectura
  Comentarios de Azure ...       Requerimientos hijos ...

  Adjuntos · 3
  ┌ guia-de-pruebas.md ──────────────────────────────┐
  │ Markdown · Requerimiento #8101                   │
  │ Lectura IA: texto extraído del snapshot          │
  │ [Ver archivo] [Descargar original] [Abrir origen]│
  └─────────────────────────────────────────────────┘
  ┌ diseno.pdf ─────────────────────────────────────┐
  │ PDF · Requerimiento #8102 · IA: contenido no leído│
  │ [Ver archivo] [Descargar original] [Abrir origen]│
  └─────────────────────────────────────────────────┘
  ┌ casos-de-prueba.xlsx ────────────────────────────┐
  │ Excel · Requerimiento #8102                     │
  │ Sin vista previa en V4 · IA: contenido no leído │
  │ [Descargar original] [Abrir origen en Azure]    │
  └────────────────────────────────────────────────┘

Visor: guia-de-pruebas.md                        [Cerrar]
  Origen #8101 · revisión del snapshot · fecha
  [Archivo original] [Texto extraído, si existe]
  Contenido amplio y desplazable, sin modificar el expediente
  [Descargar original] [Abrir origen en Azure]
```

Estados: cargando, disponible, vacío, formato sin visor, tamaño excedido, sesión caducada, sin acceso, original no disponible y fallo de conexión. Desktop y 390 px; cierre por Escape, foco contenido en el diálogo y retorno a la acción que lo abrió. No incluir contenido real en capturas de prueba.

## 10. Datos, Contratos E Integraciones

Contrato **aprobado en esta historia**, formalizado como CP2 de la feature antes de código. No estaba disponible al aprobar.

| Elemento | Cambio propuesto | Ubicación |
|---|---|---|
| UI del contexto | Acciones, formato, procedencia y estados; lector separado del editor | `public/onboarding-v4/context.js`, `app.js`, `styles.css`; módulo nuevo `attachment-viewer.js` |
| Recuperación de originales | Adaptador V4 a demanda; conserva adaptador y semántica V2/V3 | Nuevo `src/onboarding-v4/attachments.js` |
| Ruta de lectura | `GET /api/cases/:caseId/sources/:sourceId/items/:workItemId/attachments/:attachmentIndex?mode=preview\|download` | `src/onboarding-v4/server.js` |
| Identidad/ámbito | Autenticación y autorización actuales; resolver fuente y vínculo en servidor | `knowledge-catalog.js`, servicios actuales |
| Persistencia | Ninguna migración ni guardado de binarios; snapshot sin modificar | Almacén existente |

El navegador envía identificadores, nunca una URL de descarga. El servidor busca la fuente por ID exacto, el work item raíz/hijo y el índice en ese snapshot inmutable, comprueba permisos y el vínculo `AttachedFile`, valida el destino Azure y reconstruye la consulta canónica. No reutiliza `AzureIntake.get()` para binarios porque convierte todo a UTF-8; tampoco amplía el comportamiento de ese adaptador compartido.

La respuesta de éxito contiene bytes, tipo verificado y disposición apropiada. La descarga usa un nombre saneado. La vista previa permite solo tipos de la matriz; HTML/SVG u otros tipos activos no se ejecutan. Se mantienen credenciales únicamente en servidor, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` y un contexto aislado para documentos. Se rechazan redirecciones y URLs fuera del origen permitido.

Estados propuestos: 401 sin sesión; respuesta de acceso/no encontrado según política existente; 404/410 para archivo no disponible cuando Azure lo permita distinguir; 413 tamaño excedido; 415 formato sin vista previa; 502 fallo del proveedor; 503 integración ausente. Si Azure no distingue borrado de falta de acceso, decir «Archivo no disponible» sin inventar la causa.

Timeout propuesto de 30 s, con cancelación y límite efectivo de bytes aunque falte `Content-Length`. PDF recuperado completo, sin requerir soporte HTTP Range en este alcance. Vista original etiquetada como consulta a demanda; no afirmar preservación histórica del binario. Texto extraído conserva su etiqueta de snapshot.

Antes de implementar se registra ADR sobre lectura a demanda autenticada frente a enlace directo o bóveda. No se propone un servicio externo ni dependencia de conversión Office.

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un snapshot con adjuntos raíz/hijos, cuando se abre Contexto, entonces cada tarjeta muestra nombre, formato, origen, estado IA y acciones aplicables. | positivo | Aceptado | — |
| AC-02 | Propuesto IA | Dado un TXT/MD/SQL/CSV/JSON UTF-8 válido, cuando se pulsa Ver archivo, entonces se lee completo dentro del límite y se conservan signos, saltos y texto literal. | positivo | Aceptado | — |
| AC-03 | Propuesto IA | Dado un PDF/PNG/JPEG/WebP permitido, cuando se abre el visor, entonces muestra el contenido o un respaldo explícito de apertura/descarga si el navegador no admite PDF. | positivo | Aceptado | — |
| AC-04 | Propuesto IA | Dado un Excel/Word/PowerPoint/ZIP, cuando se consulta su tarjeta, entonces indica que no tiene vista previa en V4 y permite descargar el original recuperable dentro del límite. | borde | Aceptado | Alternativa Office aprobada por el PO |
| AC-05 | Propuesto IA | Dado un acceso ausente, revocado, ID manipulado o URL ajena, cuando se pide el recurso, entonces no entrega bytes ni consulta un destino no autorizado. | negativo | Aceptado | — |
| AC-06 | Propuesto IA | Dado un original no disponible, tamaño excedido, UTF-8 inválido o conexión fallida, cuando se abre, entonces presenta el motivo verificable y mantiene el expediente utilizable. | negativo | Aceptado | — |
| AC-07 | Propuesto IA | Dado un archivo visto o descargado, cuando termina la lectura, entonces snapshot, cobertura IA, versión funcional y borradores permanecen iguales. | regresión | Aceptado | — |
| AC-08 | Propuesto IA | Dado escritorio/móvil y navegación por teclado, cuando se abre/cierra el visor, entonces se puede leer, descargar y volver con foco y borrador preservados. | UAT | Aceptado | — |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 AC-02 | positivo | Fuente con texto raíz/hijo | Abrir contexto y cada texto | Origen correcto y contenido literal | DS-01 | unit/browser | Propuesto IA | Aceptado |
| ESC-02 | AC-03 | positivo | Fuente con PDF e imágenes | Abrir cada formato | Visor correcto y respaldo PDF | DS-02 | HTTP/browser | Propuesto IA | Aceptado |
| ESC-03 | AC-04 | borde | Archivo Office y ZIP vinculados | Descargar; comparar bytes | Original idéntico y sin promesa de vista previa | DS-02 | HTTP/browser | Propuesto IA | Aceptado |
| ESC-04 | AC-05 | negativo | Dos proyectos y sesión revocada | Alterar IDs, quitar acceso, usar URL ajena | Rechazo sin fuga ni petición externa indebida | DS-03 | HTTP/unit | Propuesto IA | Aceptado |
| ESC-05 | AC-06 | negativo | Proveedor con 404/error/timeout | Abrir y reintentar explícitamente | Mensaje honesto y resto de ficha usable | DS-04 | HTTP/browser | Propuesto IA | Aceptado |
| ESC-06 | AC-02 AC-06 | borde | Tamaños y UTF-8 límite | Abrir valores exactos y superiores | Admitir el máximo; rechazar exceso/inválido | DS-04 | unit/HTTP | Propuesto IA | Aceptado |
| ESC-07 | AC-01 AC-07 | regresión | Comentario menciona archivo eliminado y PDF no extraído | Abrir/descargar recursos inventariados | Sin enlaces inventados ni cambio de cobertura/hash | DS-01 DS-03 | unit/integration | Propuesto IA | Aceptado |
| ESC-08 | AC-07 AC-08 | UAT manual | Borrador sin guardar; 390/1440 px | Abrir visor, Tab, Escape, descargar y regresar | Foco, contenido y borrador preservados | DS-01 DS-02 | browser/UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|---|
| DS-01 | Dos work items ficticios #8101/#8102; TXT, MD, SQL, CSV, JSON y texto vacío; comentario menciona un archivo inexistente | Simulado IA | 2 items, 6 archivos, 1 comentario | Literalidad, origen y ausencia de enlaces inferidos | Si | — |
| DS-02 | PDF de una página, PNG/JPEG/WebP de prueba, XLSX/DOCX/PPTX/ZIP mínimos | Simulado IA | 8 archivos | Matriz de visor y descarga | Si | — |
| DS-03 | Dos proyectos con actores lector/editor/sin permiso, adjunto ajeno y URL rechazada | Simulado IA | 2 proyectos, 3 actores, 2 adjuntos | Acceso y estados IA independientes | Si | — |
| DS-04 | Proveedor simulado con fallos y tamaños frontera | Simulado IA | Casos parametrizados | Límites, errores y recuperación | Si | — |

### Valores concretos

- DS-01: SQL `SELECT 1 WHERE 2 < 3;`; Markdown `# Guía de prueba\n\n- Paso uno`; CSV `id,name\n1,Demo`; JSON `{"condition":"a < b"}`; TXT `Texto de prueba`; vacío de cero bytes. Ningún cliente ni persona real.
- DS-03: `reader-a`, `editor-a`, `outsider-b`; proyectos `project-a` y `project-b`; nombres y direcciones ficticios `example.com`; ningún token real.
- DS-04: para probar solo el límite de bytes, TXT con 349.525 símbolos `€` y una `a` = 1.048.576 bytes / 349.526 caracteres; con dos `a` = 1.048.577 bytes / 349.527 caracteres. Para probar solo el límite de caracteres, TXT ASCII de 500.000 y 500.001 letras `a`. Binarios/descarga: 20.971.520 y 20.971.521 bytes. Casos adicionales: UTF-8 inválido, MIME falso, redirect, conexión interrumpida, 404, 403 y timeout. No usar payloads del ejemplo corporativo.

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 ESC-07 | DS-01 DS-03 | cubierto en diseño |
| AC-02 | ESC-01 ESC-06 | DS-01 DS-04 | cubierto en diseño |
| AC-03 | ESC-02 | DS-02 | cubierto en diseño |
| AC-04 | ESC-03 | DS-02 | cubierto en diseño |
| AC-05 | ESC-04 | DS-03 | cubierto en diseño |
| AC-06 | ESC-05 ESC-06 | DS-04 | cubierto en diseño |
| AC-07 | ESC-07 ESC-08 | DS-01 DS-02 DS-03 | cubierto en diseño |
| AC-08 | ESC-08 | DS-01 DS-02 | cubierto en diseño |

## 15. Requisitos No Funcionales

Texto y acciones en español; teclados y lector de pantalla con nombre del diálogo; controles alcanzables a 390 px sin desbordar la página; ningún fetch de archivo al abrir el contexto hasta acción explícita; límites efectivos de BR-07; no registrar contenido ni credenciales en logs.

## 16. Seguridad, Privacidad Y Casos Borde

Los adjuntos pueden contener información privada; se usa el ámbito ya autorizado del expediente y fuente. No se expone el PAT. El contenido recuperado no tiene autoridad para ejecutar acciones. Nombres duplicados se distinguen por origen/identificador, nunca solo por nombre. Recursos que cambian o desaparecen se muestran como consulta de origen, no como copia histórica. La ficha humana no se modifica por abrir, fallar o cerrar un visor.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Alcance/diseño | ¿Se aprueba el visor propuesto, con Office por descarga/origen, criterios, escenarios y datos? | Aprobar este alcance para visualizar texto/PDF/imágenes y recuperar Office sin incorporar conversión | Expectativa de Excel en pantalla no cubierta | Si | PO | Aprobado: «hazlo y publicalo», conversación de Codex 2026-11-27 | Respondida |
| Q-02 | Diferida | Comentarios | ¿Compactar comentarios con Ver completo, mantenerlos o darles formato? | Compactarlos y conservar el texto completo; solo asociar adjuntos con vínculo explícito | Implementar un cambio no solicitado con precisión | No | Solicitante | Sin respuesta específica; se conserva la presentación actual, fuera del alcance aprobado | Diferida |

## 18. Dependencias Y Riesgos

Acceso Azure vigente y servicio V4 disponible; algunos archivos pueden dejar de existir. El soporte PDF depende del navegador y tiene respaldo de descarga. No hay evidencia autenticada de binarios productivos en esta revisión. Antes de publicar se debe reconciliar el worktree actual con la revisión desplegada, preservando trabajo preexistente; numerosos archivos V4 están sin seguimiento en esta copia.

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba prevista | Nivel | Datos |
|---|---|---|---|
| ESC-01 ESC-07 | `v4-attachment-cards.test.js`: acciones, origen, literalidad y no inferencia | unit | DS-01 DS-03 |
| ESC-02 ESC-03 ESC-04 ESC-05 ESC-06 | `v4-attachments-http.test.js`: formatos, bytes, acceso, proveedor y límites | HTTP/unit | DS-02 DS-03 DS-04 |
| ESC-08 | `v4-attachment-viewer-browser.test.js`: visor, teclado, móvil y borradores | browser | DS-01 DS-02 |

Cada comportamiento tiene par test RED → implementación GREEN documentado en CP4. Después `npm run check:v4` y `npm run test:v4`, más regresiones afectadas del adaptador si cambia código compartido. Esta revisión documental no ejecuta ni declara pruebas de un visor inexistente.

## 20. Documentacion A Producir

Guía de usuario de recursos/adjuntos, matriz de formatos y límites, contrato CP2/ADR de lectura a demanda, operación y evidencia CP4/CP5. La aprobación del presente paquete cubriría el diseño y contrato propuesto aquí; CP2 transcribirá ese alcance antes del código. Cualquier decisión de alcance o contrato adicional se presentará para revisión: no se presume aprobación anticipada de detalles que no figuran en esta historia.

## 21. Carril Recomendado

**Contrato CP0–CP5**, por backend + frontend y nueva ruta autenticada de lectura. Tamaño preliminar M, sin cotización solicitada. Siguiente paso: aprobación del paquete, readiness verificable, formalización CP0–CP2/ADR y plan CP3; después TDD, validación y preparación de publicación.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** solicitante, responsable del producto
**Fecha de aprobacion:** 2026-11-27
**Evidencia de aprobacion (cita y canal):** «hazlo y publicalo» — conversación de Codex, después de presentar el visor, la matriz de formatos y el contrato propuesto.
**Version aprobada:** v1 del diseño, alcance, contrato, criterios, escenarios y datos; implementación y publicación autorizadas.

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-11-27 | Propuesta de visor, matriz de formatos, contrato de lectura y pruebas | Solicitud del producto y revisión de código |
| v1 aprobada | 2026-11-27 | Aprobación citable, criterios/escenarios/datos aceptados; comentarios diferidos | «hazlo y publicalo» |

### Evidencia de preparación y TRUST 5

Excepcion TDD: documentación de alcance previa a aprobación; no se modificó código productivo.

- Tested: gate de historia ejecutado: **NO LISTA**, con 22 comprobaciones pendientes derivadas de la aprobación de alcance/diseño/criterios/escenarios. Validación estructural: 24 secciones, 8 AC, 8 escenarios y 4 conjuntos de datos; sin marcadores por llenar ni espacios finales.
- Readable: revisión del diseño y los mensajes en español; formatos y límites explícitos.
- Unified: propuesta localizada en V4; respeta adaptador compartido y fuente histórica.
- Secured: ejemplos sintéticos; el texto corporativo recibido no se replica en esta historia.
- Trackable: petición, módulos y contratos existentes enlazados por ruta; estado de aprobación explícito.

| Comando ejecutado el 2026-11-27 | Resultado observado | Alcance |
|---|---|---|
| `bash install/verify-story.sh ../dashboardma/work/stories/2026-11-27-onboarding-v4-attachment-viewer.md` desde el repositorio de gobierno | Código 1; historia NO LISTA, aprobación pendiente | Se conserva EN REVISION; no autoriza código |
| `bash install/verify-governance.sh /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen --profile /Users/rogergv/Documents/SoftvibesLab/dashboardma/team-bootstrap/project-profile.local.yml` | Código 0; perfil validado, adaptadores sincronizados y metodología completa | Gobierno base y perfil; no es validación del futuro visor |
| Inspección estructural con Python sobre esta historia | 24 secciones, 8 AC, 8 escenarios, 4 DS; sin marcadores ni espacios finales | Documento de propuesta |

Revisión independiente del alcance realizada: se precisó que el origen abre el work item correspondiente, que CP2 no puede ampliar lo aprobado y que los fixtures de tamaño separan el límite de bytes del de caracteres.

No se modificó el paquete de gobierno. No corresponde declarar una validación CP4/CP5 ni una publicación del visor en esta entrega documental.

## 24. Estimacion Para Cotizacion

No aplica: el usuario pidió una funcionalidad, no cotización. No se promete plazo ni precio. El alcance de Office y comentarios puede cambiar el tamaño y debe quedar decidido antes de estimar o ampliar la entrega.
