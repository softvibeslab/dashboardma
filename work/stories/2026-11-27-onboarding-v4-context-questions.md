# Historia enriquecida: diagnóstico contextual y preguntas por área en V4

**Readiness:** LISTA
**ID:** HU-V4-CONTEXT-QUESTIONS
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Codex
**Fecha:** 2026-11-27
**Version:** v1

La historia formaliza el plan, diagrama y mockup aprobados en conversación. No agrega aprobación independiente de respuestas ni inventa la pertenencia real a áreas. Los datos de ejemplo reproducen el mockup aprobado; los identificadores técnicos de prueba son simulados.

## 1. Resumen Ejecutivo

Hermes diagnostica el contexto y propone preguntas organizadas por área con respuestas sugeridas. El equipo asigna, responde y confirma; después se actualiza el diagnóstico. Se documenta lo construido para una wiki y manual posteriores.

## 2. Historia

Como integrante del equipo, quiero ver primero las preguntas de mi área, consultar a Hermes y confirmar una respuesta fundada bajo mi responsabilidad, para aclarar el requerimiento antes y después de enriquecerlo.

## 3. Insumos Recibidos

Plan funcional, diagrama y mockup aceptados en la conversación. Mockup archivado en `work/features/2026-11-27-onboarding-v4-context-questions/design/approved-mockup.png`. Código actual publicado bfe5494 y evidencia 44d0bc0.

### Fuentes De Contexto

**Modo de contexto:** workspace

Repo dashboardma, rama de partida feat/v4-hermes-chat-20261127, commit 44d0bc0. Se consultaron model, server, chat-service, knowledge-catalog, profile-documentary, UI y skills del perfil. No se solicitó a Hermes una inferencia para crear esta historia; el perfil de gobierno local declara knowledge.hermes disabled. El perfil operativo del producto sigue conectado.

## 4. Hechos Y Supuestos

Hechos: preguntas actuales tienen persona, respuesta y fundamento; permisos no representan áreas; el perfil y chat ya están publicados. Supuestos operativos explícitos: catálogo inicial configurable con las áreas del plan; membresías reales vacías hasta recibir información autoritativa. Los datos del mockup son sintéticos y no crean usuarios productivos.

## 5. Alcance

**Incluye:** directorio de áreas; diagnóstico nativo; preguntas sugeridas/adoptadas; asignar persona/área y tomar pregunta; borrador/confirmación; chat centrado en pregunta; reanálisis; documentación y publicación de la mejora aprobada en V4.

**No incluye:** creación de la plataforma wiki, correos/notificaciones externas, otorgar acceso por asignación, segundo aprobador obligatorio de cada respuesta, OCR/bóveda/grafos completos o escrituras en Azure.

## 6. Usuarios, Roles Y Permisos

Área = pertenencia explícita, rol = permiso. Coordinador asigna dentro de acceso previo; miembro elegible toma pregunta de su área; responsable guarda borrador/confirma; editor adopta preguntas/enriquecimiento. Persona con acceso puede analizar y consultar. La aprobación funcional existente permanece separada.

## 7. Flujos

Analizar → revisar diagnóstico → seleccionar preguntas → asignar/tomar → usar sugerencia o consultar Hermes → guardar borrador → confirmar → reanalizar. Enriquecer obtiene diagnóstico previo vigente y produce propuesta revisable; incorporar seleccionados provoca reanálisis. Casos alternos: sin área, fuentes pendientes, sin evidencia, conflictos, permisos revocados, respuestas tardías, errores e interrupción.

## 8. Reglas De Negocio

BR-01 sugerencia no es respuesta confirmada. BR-02 área nunca concede acceso. BR-03 solo responsable confirma con fundamento. BR-04 no duplicar preguntas exactas ni reemplazar decisiones humanas. BR-05 invalidación relevante conservando historial. BR-06 RK-001 para chat privado; publicación compartida usa fuentes visibles en expediente. BR-07 sin autoguardado de enriquecimiento ni cierre automático por IA.

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** mockup generado y diagrama mostrados antes de la aprobación textual.

Panel Entender y enriquecer con IA con diagnóstico/cobertura, pestañas, área actual primero, tarjetas con sugerencia separada y campos humanos, asignación por área/persona, confirmar y chat contextual. Conserva estilo verde/salvia, accesibilidad y estado independiente del chat. En móvil se apilan paneles.

## 10. Datos, Contratos E Integraciones

CP2 fija metadata `questionDetails` separada de preguntas funcionales, directorio privado, diagnósticos/trabajos versionados, endpoints con recibos, intent nativo diagnose y captura compartible. ADR-004 explica compatibilidad y confianza de respuestas.

## 11. Criterios De Aceptacion

Criterios derivados del plan/mockup aceptados conjuntamente; no implican aprobación de datos reales de usuarios.

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-001 | Plan/mockup aprobado | Dado ESC-001, cuando se realiza su acción, entonces Diagnóstico explica suficiencia, mejoras, decisiones faltantes y fuentes pendientes sin inventar lectura. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-002 | Plan/mockup aprobado | Dado ESC-002, cuando se realiza su acción, entonces Generar diagnóstico o enriquecimiento no guarda preguntas, respuestas ni cambios funcionales sin selección humana. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-003 | Plan/mockup aprobado | Dado ESC-003, cuando se realiza su acción, entonces Mi área aparece primero según directorio explícito; sin membresía se muestra Sin área asignada sin inferir roles. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-004 | Plan/mockup aprobado | Dado ESC-004, cuando se realiza su acción, entonces Asignación requiere coordinador y destinatario previamente autorizado; un miembro elegible toma una pregunta de su área una sola vez. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-005 | Plan/mockup aprobado | Dado ESC-005, cuando se realiza su acción, entonces La sugerencia IA y el borrador humano permanecen separados de la respuesta confirmada. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-006 | Plan/mockup aprobado | Dado ESC-006, cuando se realiza su acción, entonces Solo el responsable confirma respuesta con fundamento, versión y recibo; replay no duplica y conflicto conserva borrador. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-007 | Plan/mockup aprobado | Dado ESC-007, cuando se realiza su acción, entonces Consultar Hermes queda ligado a la pregunta y solo permite copiar un mensaje compartible a su borrador mediante acción humana. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-008 | Plan/mockup aprobado | Dado ESC-008, cuando se realiza su acción, entonces Navegar o recibir respuestas tardías no mezcla preguntas/casos ni descarta formularios sin guardar. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-009 | Plan/mockup aprobado | Dado ESC-009, cuando se realiza su acción, entonces Reanalizar conserva IDs, respuestas y responsables; adopción de duplicado normalizado no crea otra pregunta. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-010 | Plan/mockup aprobado | Dado ESC-010, cuando se realiza su acción, entonces Un cambio relevante de pregunta/fuente invalida la confirmación afectada, sin invalidarla por un borrador o cambio irrelevante. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-011 | Plan/mockup aprobado | Dado ESC-011, cuando se realiza su acción, entonces Preguntas legadas conservan contenido y gate anterior; se identifican como respuesta previa sin inventar confirmación. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-012 | Plan/mockup aprobado | Dado ESC-012, cuando se realiza su acción, entonces Panel de contexto y pestaña Preguntas representan las mismas entidades y permiten teclado/móvil sin ocultar contenido. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-013 | Plan/mockup aprobado | Dado ESC-013, cuando se realiza su acción, entonces Errores, salida inválida e interrupciones se muestran con estado durable y no se reintentan ciegamente. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-014 | Plan/mockup aprobado | Dado ESC-014, cuando se realiza su acción, entonces Diagnóstico compartido y chat de pregunta consultan solo fuentes vinculadas visibles en el caso; chat general mantiene RK-001. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-015 | Plan/mockup aprobado | Dado ESC-015, cuando se realiza su acción, entonces Antes de enriquecer se obtiene diagnóstico vigente; después de confirmar o incorporar enriquecimiento se reanaliza sin bucle ni generación funcional automática. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |
| AC-016 | Plan/mockup aprobado | Dado ESC-016, cuando se realiza su acción, entonces Documentación explica roles, estados, fuentes, acciones y límites con trazabilidad y ejemplos sintéticos para wiki/manual. | funcional / borde | Aceptado | Aprobación conjunta del plan y diseño |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | Criterios | Nivel | Precondicion | Pasos | Resultado | Datos | Prioridad | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-001 | AC-001 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Analizar caso manual y con adjunto sin texto; comprobar partial, hallazgos y cobertura. | Diagnóstico explica suficiencia, mejoras, decisiones faltantes y fuentes pendientes sin inventar lectura. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-002 | AC-002 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Generar y comparar functional antes/después; adoptar una selección exacta. | Generar diagnóstico o enriquecimiento no guarda preguntas, respuestas ni cambios funcionales sin selección humana. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-003 | AC-003 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Abrir con María QA y con usuario sin membresía; ordenar grupos y conservar bloqueantes globales. | Mi área aparece primero según directorio explícito; sin membresía se muestra Sin área asignada sin inferir roles. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-004 | AC-004 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Asignar a QA, tomar concurrentemente y rechazar persona sin acceso previo. | Asignación requiere coordinador y destinatario previamente autorizado; un miembro elegible toma una pregunta de su área una sola vez. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-005 | AC-005 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Usar sugerencia, editar y guardar borrador; comprobar answer intacta y bloqueo pendiente. | La sugerencia IA y el borrador humano permanecen separados de la respuesta confirmada. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-006 | AC-006 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Confirmar Q-014, repetir solicitud y probar otro responsable/revisión desactualizada. | Solo el responsable confirma respuesta con fundamento, versión y recibo; replay no duplica y conflicto conserva borrador. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-007 | AC-007 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Consultar Q-014, copiar respuesta; no confirmar ni guardar por hablar en chat. | Consultar Hermes queda ligado a la pregunta y solo permite copiar un mensaje compartible a su borrador mediante acción humana. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-008 | AC-008 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Cambiar Q-014 por Q-015 durante inferencia y recuperar borrador original. | Navegar o recibir respuestas tardías no mezcla preguntas/casos ni descarta formularios sin guardar. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-009 | AC-009 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Adoptar dos análisis con la misma pregunta y comprobar identidad e historial. | Reanalizar conserva IDs, respuestas y responsables; adopción de duplicado normalizado no crea otra pregunta. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-010 | AC-010 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Cambiar fuente vinculada y luego solo un borrador; verificar reconfirmation selectiva. | Un cambio relevante de pregunta/fuente invalida la confirmación afectada, sin invalidarla por un borrador o cambio irrelevante. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-011 | AC-011 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Leer caso anterior, activar gestión por acción explícita y confirmar conservando historial. | Preguntas legadas conservan contenido y gate anterior; se identifican como respuesta previa sin inventar confirmación. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-012 | AC-012 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Recorrer mockup con QA, filtros, asignación y formulario en ambas vistas y 390px. | Panel de contexto y pestaña Preguntas representan las mismas entidades y permiten teclado/móvil sin ocultar contenido. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-013 | AC-013 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Forzar timeout/inválido y reiniciar; conservar respuestas y reportar interrupted. | Errores, salida inválida e interrupciones se muestran con estado durable y no se reintentan ciegamente. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-014 | AC-014 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Inyectar fuente privada externa y comprobar que ni se lee ni entra en diagnóstico/question chat. | Diagnóstico compartido y chat de pregunta consultan solo fuentes vinculadas visibles en el caso; chat general mantiene RK-001. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-015 | AC-015 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Enriquecer caso sin diagnóstico y confirmar; contar trabajos y verificar actualización posterior. | Antes de enriquecer se obtiene diagnóstico vigente; después de confirmar o incorporar enriquecimiento se reanaliza sin bucle ni generación funcional automática. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |
| ESC-016 | AC-016 | unitario / HTTP / navegador / UAT según escenario | Caso sintético y perfiles autorizados | Revisar documentación funcional/técnica, diagrama, mockup, UAT y operación. | Documentación explica roles, estados, fuentes, acciones y límites con trazabilidad y ejemplos sintéticos para wiki/manual. | DS-001 | Alta | Propuesto IA derivado del plan | Aceptado |

## 13. Datos De Prueba

| ID | Origen | Datos concretos | Escenarios | Por que aplica | Validado PO |
|---|---|---|---|---|---|
| DS-001 | Simulado IA / mockup aprobado | María QA; caso Consulta de solicitudes; Q-014 pérdida de conexión, Q-015 duplicados, Q-016 envío exitoso; sugerencia borrador/reintento manual sin confirmar; áreas QA/Producto/Backend; un adjunto pendiente. Identidades técnicas fixture, nunca directorio real. | ESC-001 a ESC-016 | Reproduce el mockup aprobado y variaciones de permisos/conflictos del plan | Si |

## 14. Mapa De Cobertura

Cada AC-001…016 se vincula uno a uno con ESC-001…016 y DS-001. Pruebas técnicas construyen variantes simuladas de los escenarios, sin datos privados. CP4 registra RED/GREEN y distingue proveedor real de fixtures.

## 15. Requisitos No Funcionales

NFR-01 límites actuales de Hermes (40 KB de entrada, 2000 tokens de salida, 3 llamadas, 4 herramientas y 60 s). NFR-02 borradores conservados y UI accesible. NFR-03 escritura serializada, recibos idempotentes y estado durable. NFR-04 sin contenido privado en logs.

## 16. Seguridad, Privacidad Y Casos Borde

Misma identidad SSO; autorización previa a asignar y al usar fuentes. Diagnóstico y pregunta-chat compartibles se limitan a fuentes ya vinculadas al caso antes de extraer contenido. Chat general conserva RK-001. Mensaje tardío ligado al questionId original. Respuesta IA no firma identidad ni fundamento humano.

## 17. Puntos Abiertos

| ID | Categoria | Tipo | Pregunta / decisión | Recomendacion | Impacto | Bloquea | Responsable | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-001 | Directorio | Diferida | Membresías reales de áreas | Preguntado al usuario; usar Sin área asignada hasta respuesta | Personalización pendiente, funcionalidad disponible con catálogo configurable | No | PO | Diferida |
| Q-002 | Confirmación | Decisión | Quién confirma respuesta | Responsable de respuesta, según plan aprobado; no se agrega segundo aprobador | Conserva claridad del flujo aprobado | No | PO | Resuelta |

## 18. Dependencias Y Riesgos

Perfil nativo ya conectado y runtime fijado. Riesgos: mezclar sugerencias con hechos; fugas entre ámbitos; duplicar preguntas; invalidación circular de confirmaciones; pérdida de borradores; docs divergentes. Mitigaciones en CP2, ADR y pruebas.

## 19. Estrategia De Pruebas TDD

Pares test/impl por dominio, directorio, diagnóstico, integración HTTP y UI. RED primero por comportamiento; GREEN en mismas pruebas. Publicación/configuración/documentación tiene excepción TDD explícita con validación real.

## 20. Documentacion A Producir

Guía funcional y técnica, catálogo de estados/roles, instrucciones paso a paso, diagrama, mockup, fuentes/límites, ejemplos, UAT, publicación y reversión. Base Markdown enlazada para futura wiki/manual, con hechos implementados separados de pendientes.

## 21. Carril Recomendado

Contrato CP0–CP5: varias capas, contratos/datos/permisos. Usuario aprobó plan y mockup antes de implementación. Las decisiones técnicas de CP2 formalizan ese comportamiento sin ampliar alcance.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** solicitante, responsable del producto
**Fecha de aprobacion:** 2026-11-27
**Evidencia de aprobacion (cita y canal):** «si me gusta , hazlo y documenta todo esto para despue crear una wiki y un manual de usuario» — conversación de Codex, después del plan, diagrama y mockup.
**Version aprobada:** v1 del plan y diseño; formalización trazable en este expediente.

## 23. Revisiones

v1: aprobación registrada antes del primer cambio productivo; directorio real pendiente explícito, no se inventan áreas de personas.

## 24. Estimacion Para Cotizacion

No aplica: se pidió implementar y documentar el alcance aprobado, no una cotización ni compromiso de horas.
