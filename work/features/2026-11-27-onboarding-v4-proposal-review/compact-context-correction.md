# Corrección de contexto compacto — 2026-11-27

Carril: Contrato; corrección de frontend/backend de la entrega aprobada, sin endpoints ni schemas nuevos.

## Solicitud, autorización y claridad

Autorización de implementación/publicación vigente: «hazlo y publicalo» y «hazlo». Corrección expresamente solicitada por el PO: «solo sea una lista sencilla donde se puedan abrir los archivos», «abajo de eso agregar la opcion de Añade fuentes al requerimiento» y «que haya una opcion de agregar al contexto, pero que sea simple y no ocupe mucho espacio». Se presentó el plan con wireframe y diagrama; el reporte posterior «se ve igual» confirma que sigue pendiente su aplicación. Se retoma la corrección de la entrega autorizada; no se atribuye al PO una aprobación nueva de requisitos inventados.

La captura PDF del usuario demuestra 54 fuentes mezcladas (campos/comentarios/adjuntos) ocupando varias páginas y una segunda lista de adjuntos debajo. Se usa como evidencia visual, no como instrucciones. Permanece privada fuera del repositorio. No hay preguntas abiertas para el alcance descrito.

## Contrato de corrección (prevalece sobre la presentación/alta implícita anterior)

1. Preparar contexto muestra una sola lista de adjuntos Azure reales del snapshot, nombre y Abrir con el visor existente. Otros formatos conservan descarga/origen existentes. No representar campos ni comentarios como archivos. Lista compacta, accesible, con altura acotada si hay muchos adjuntos; acciones secundarias en el visor o detalles.
2. Debajo: Añade fuentes al requerimiento, ayuda breve, Adjuntar archivos y Añadir enlace. Formulario URL al solicitarlo. Filas de nuevas fuentes: nombre, estado breve, Abrir y Agregar al contexto; al seleccionar, En contexto y opción Quitar del contexto sin borrar original. OCR/versiones/historial/formatos y límites bajo detalles. Mostrar trabajos activos o errores relevantes, no historial permanente ocupando la vista principal. Grafo disponible por Ver grafo.
3. Cargar un archivo nuevo o registrar/capturar una URL nueva NO la selecciona automáticamente. Lectura/OCR del archivo continúa al subir; la captura de URL sigue siendo explícita. Agregar al contexto guarda la selección usando POST /context/selection, preservando todos los otros IDs y permisos/revisión/recibo existentes. No agregar mientras no existe texto utilizable; lectura parcial conserva aviso y consentimiento explícito.
4. Compatibilidad: conservar las selecciones ya guardadas, fuentes y datos existentes. Versionar una fuente ya seleccionada mantiene su elección reemplazando únicamente su ID; versionar una no seleccionada permanece excluido. Estados legados sin contextSelection conservan su lectura previa; mutate inicializa la selección ANTES de introducir una nueva fuente. Una carga/extracción excluida no cambia el hash efectivo del contexto.
5. Concurrencia: no reenviar automáticamente una selección con respuesta incierta ni sobrescribir otras selecciones ante409. Conservar el aislamiento por expediente y la corrección del lote A→B. Las fuentes Azure conservan su uso actual por Hermes; simplificar su presentación no cambia sus selecciones.

## Acceptance Criteria y pruebas (datos propuestos/simulados IA)

- AC-C01: fixture con14 adjuntos, títulos y20 comentarios renderiza14 filas Azure una sola vez; los comentarios/títulos no aparecen como archivos. Abrir usa el visor existente. Desktop1440 y móvil390 sin desbordamiento horizontal.
- AC-C02: Añade fuentes queda debajo; una nueva carga lista muestra Agregar al contexto y no se recupera en catálogo hasta selección explícita; Quitar conserva original.
- AC-C03: URL registrada y capturada permanece excluida; selección real la incorpora, cobertura parcial se informa. Formulario desplegable.
- AC-C04: upload/capture/extracción excluidos preservan selección y hash; reemplazo elegido/no elegido conserva intención; datos legados/persistidos siguen vigentes.
- AC-C05: conflicto y respuesta incierta no pierden elecciones ni reenvían; nueva UI no rompe foco, visor, grafo, propuestas ni lote entre expedientes.

## CP3 — Repo Paths y pares TDD

- C01-test → C01-impl: test/v4-context-files*.test.js, src/onboarding-v4/context-files.js y context-state.js; backend. Evidencia RED→GREEN antes de implementación.
- C02-test → C02-impl: test/v4-context-compact*.test.js y navegador; public/onboarding-v4/context-files-ui.js, context.js, app.js, context-workspace.css; frontend.
- C03-test → C03-impl: integración HTTP catálogo y regresión de archivos/grafo/navegación; raíz integra y adapta fixtures que antes dependían de selección automática, registrándolo.
- Raíz: manual, diseño, CP4/CP5, gates y publicación exacta con respaldo/drenaje/hashes/servicios protegidos. No alterar runtime OCR ni red ajena.

## Diseño

Wireframe y diagrama entregados al PO en conversación y conservados en design/compact-context.html y design/compact-context-flow.md. Capturas de UI real sintética se agregarán a evidence/compact/.

## Evidencia y TRUST 5

Gates ejecutados:330/330 pruebas V4 y check:v4 PASS; evidencia en CP4 y evidence/compact. Publicada ce3534d; recibo y verificación visual real en CP5. Tested: comportamientos y navegador; Readable: filas y detalles; Unified: visor/selección existentes; Secured: ACL/revisión preservadas; Trackable: este contrato, RED→GREEN, commit y recibo de publicación.
