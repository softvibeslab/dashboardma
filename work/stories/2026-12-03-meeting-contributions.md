# Historia Enriquecida: Aportaciones de reuniones al enriquecimiento y reportes

**Readiness:** LISTA
**ID:** HU-V4-MEETING-CONTRIBUTIONS
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Codex
**Fecha:** 2026-12-03
**Version:** v1

## 1. Resumen Ejecutivo

Completar contexto, colaboración, reportes y planeación sobre V4, aprovechando lo publicado.
El plan de seis entregas fue autorizado con «hazlo». El contrato técnico concreto posterior
se presenta para aprobación sin atribuir al solicitante decisiones aún pendientes.
Hacer todo manualmente mantiene la recaptura y reportes desalineados; reconstruir V4 duplicaría
capacidades probadas. La alternativa elegida es ampliar sus servicios y contratos existentes.

## 2. Historia

Como coordinador de un requerimiento o prospecto, quiero convertir documentos y aclaraciones
en un acuerdo funcional, preguntas atendidas, reporte versionado y planning revisado,
para entregar un alcance trazable sin recapturas ni supuestos de desarrollo desde cero.

Éxito observable: los escenarios siguientes pasan sobre datos sintéticos y se validan los
recorridos corporativos autorizados en UAT. No se establece una métrica comercial inventada.

## 3. Insumos Recibidos

| Insumo | Existe | Referencia | Acción |
|---|---|---|---|
| Solicitud y plan | Sí | Conversación Codex del 2026-12-03, plan y «hazlo» | Usar |
| Reuniones | Sí | Carpeta meetings del producto principal; 1 y 3 dic | Analizadas; no copiar datos reales |
| Diseño | Parcial | Boceto del plan; design/ de la feature | Concretar en HTML/SVG |
| Criterios | Parcial | «Hecho cuando» de cada entrega del plan | Desglosar y trazar |
| Datos | No | Fixtures sintéticos DS-01..04 | Proponer |
| Calculadoras | Parcial | Dos PDF en docs/estrella, indicados por solicitante | DEV PERT identificada; falta cronograma general |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| dashboardma | repo workspace | Sí | aaa9605, feat/v4-meeting-contributions-20261203 | Código y evidencia vigentes |
| Reuniones | documento | Sí | meetings, 1 y 3 diciembre | Necesidades y límites |
| Perfil | documento | Sí | team-bootstrap/project-profile.local.yml | Node ESM, HTML/CSS/JS, gates |
| Hermes como conocimiento de análisis | servicio | No | knowledge.hermes: disabled | Se analiza su integración desde código |
| Publicación | servicio | Parcial | smoke anónimo 7/7 | Rutas/SSO/assets; no acredita UAT autenticado |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | V4 ya tiene preguntas, chat, bóveda, reporte y aprobación | Código y 536 tests de base | - |
| Hecho | SFA y reporte genérico tienen generadores diferentes | build.py y DiscoveryReportService | - |
| Hecho | Hay dos calculadoras diferentes | Reunión 3 dic 58:33–59:07 | - |
| Supuesto | La identidad comercial no debe conceder acceso a otro cliente | Modelo de catálogo y propuesta CP2 | Debe confirmarse en contrato |
| Supuesto | La reformulación siempre se aplica por decisión humana | Plan aprobado | Evitar confirmación involuntaria |

## 5. Alcance

Incluye E0..E5 definidos en CP1, ejecutados por contratos independientes. Incluye documentación
y UX desktop/móvil. No incluye fórmulas inventadas, migraciones Azure no pedidas, nuevas apps
móviles, sincronización bidireccional de originales ni modificación del marco central.

## 6. Usuarios, Roles Y Permisos

| Rol | Qué puede hacer | Qué no puede hacer |
|---|---|---|
| Editor autorizado del caso | Contexto, preguntas, propuestas, reportes | Conceder fuentes privadas por editar un campo |
| Coordinador | Asignar, seguir plazos, revisar planning | Convertir respuestas IA en decisiones sin revisión |
| Responsable | Responder preguntas asignadas | Aprobar unilateralmente el funcional |
| Revisor | Decidir sobre la versión correspondiente | Aceptar una versión distinta de la revisada |
| Invitado propuesto | Responder preguntas personales asignadas | Navegar por otros casos, aprobar o usar acceso global |

## 7. Flujos

Documentos o Azure → expediente → contexto y fuentes verificadas → preguntas por responsable →
acuerdo funcional → planning revisado → entrega confirmada. El reporte refleja una versión
identificable en cada etapa. Nuevas fuentes/respuestas vuelven a revisión, sin borrar historia.
Acceso denegado, fuente parcial, revisión obsoleta y servicio no disponible tienen estado visible.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Registrar enlace no equivale a leer documento | Reunión 1 dic | Login HTML es acceso requerido |
| BR-02 | Adaptación del producto no presupone reconstrucción | Reunión 3 dic | Separar cobertura y brechas |
| BR-03 | Propuesta IA requiere revisión antes de incorporarse | Plan y contrato vigente | Reformular no confirma respuesta |
| BR-04 | Coordinación y responsable son funciones distintas | Reunión 3 dic | Coordinador supervisa; QA responde |
| BR-05 | Publicar conserva versión y alcance autorizado | Plan | Otro lector no ve histórico ajeno |
| BR-06 | Planning se revisa antes de enviar tareas | Reunión 1 dic | Rechazar una tarea la excluye |
| BR-07 | Cálculos reproducen reglas originales verificadas | Reuniones | No convertir horas a fechas sin capacidad |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** ../features/2026-12-03-meeting-contributions/design/index.html

| Pantalla | Existe en diseño | Estados | Observaciones |
|---|---|---|---|
| Contexto | Boceto aprobado del plan; contrato en detalle | vacío, lectura, parcial, error | Reutilizar panel vigente |
| Preguntas | design/questions.html | borrador, comparación, vencimiento, confirmación | Desktop y móvil |
| Reportes/planning | design/reports.html | sin Azure, propuesta, versión, revisión | Desktop y móvil |

## 10. Datos, Contratos E Integraciones

Contratos concretos propuestos en `contracts/context-sources.md`,
`contracts/questions-collaboration.md` y `contracts/reports-planning.md` de la feature.
Reutilizar persistencia por expediente, revisión optimista, historial y recibos de idempotencia.
Graph, avisos externos, invitados y escritura Azure tienen dependencias propias explícitas.

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Proporcionado | Dada la base publicada, al consolidarla, se conservan cambios locales y pasan sus verificaciones existentes | regresión | Aceptado | Plan autorizado; formalización |
| AC-02 | Propuesto IA | Dado un caso de adaptación, al enriquecer, su propósito y contexto autorizado están disponibles sin presuponer construcción nueva | positivo | Aceptado | - |
| AC-03 | Propuesto IA | Dado un documento inaccesible o parcial, al agregarlo, la cobertura distingue ese estado y no declara lectura completa | negativo | Aceptado | - |
| AC-04 | Propuesto IA | Dadas fuentes contradictorias, al revisar, se muestran ambas y la decisión humana queda asociada a su versión | positivo | Aceptado | - |
| AC-05 | Propuesto IA | Dada una pregunta con respuesta, al reformular, se comparan textos y se aplica solo por confirmación conservando historia | positivo | Aceptado | - |
| AC-06 | Propuesto IA | Dado un documento con aclaraciones, al analizarlo, las respuestas se proponen para preguntas identificadas sin confirmarse automáticamente | positivo | Aceptado | - |
| AC-07 | Propuesto IA | Dada una pregunta con fecha y responsable, al consultar pendientes se clasifica por vencimiento; avisos siguen el canal acordado | borde | Aceptado | Canal pendiente |
| AC-08 | Propuesto IA | Dado un invitado, al consultar o responder, solo puede acceder a preguntas personalmente asignadas y su contexto autorizado | negativo | Aceptado | Contrato invitado pendiente |
| AC-09 | Propuesto IA | Dado un expediente sin Azure, al publicar reporte autorizado, obtiene identidad y enlace propios sin crear ticket | positivo | Aceptado | - |
| AC-10 | Propuesto IA | Dado un reporte publicado, al publicar otra versión, se conserva la anterior y se verifica acceso al caso en ambas | regresión | Aceptado | - |
| AC-11 | Propuesto IA | Dada una WBS, al preparar entrega, se incluyen solo tareas revisadas con responsable y horas registradas | negativo | Aceptado | - |
| AC-12 | Propuesto IA | Dados los ejemplos de ambas calculadoras, al ejecutar sus reglas se reproducen sus resultados; reintentar publicación confirmada no duplica tareas | borde | Aceptado | Insumos y destino pendientes |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | regresión | Base aaa9605 | Ejecutar check y suite | 536/536 de base; checkout intacto | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | positivo | Caso de adaptación | Guardar propósito; generar propuesta | Contexto correcto sin acceso ampliado | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-03 | AC-03 | negativo | URL de acceso restringido | Capturar enlace; ver fuentes | Acceso requerido; sin lectura inventada | DS-02 | integration | Propuesto IA | Aceptado |
| ESC-04 | AC-04 | positivo | Dos reglas enfrentadas | Analizar; resolver; cambiar fuente | Referencias y revisión de impacto | DS-02 | integration | Propuesto IA | Aceptado |
| ESC-05 | AC-05 | positivo | Q-01 respondida | Solicitar reformulación; comparar; aplicar | Respuesta preservada; vigencia revisada | DS-03 | e2e | Propuesto IA | Aceptado |
| ESC-06 | AC-06 | positivo | Aclaración adjunta | Analizar; aceptar una correspondencia | Solo la selección se incorpora | DS-03 | integration | Propuesto IA | Aceptado |
| ESC-07 | AC-07 | borde | Preguntas con fechas | Consultar bandeja; ejecutar aviso acordado | Clasificación por fecha y sin duplicados | DS-03 | integration | Propuesto IA | Aceptado |
| ESC-08 | AC-08 | negativo | Invitado con una pregunta | Ver su pregunta; intentar otro caso | Propia accesible; ajena denegada | DS-03 | integration | Propuesto IA | Aceptado |
| ESC-09 | AC-09 | positivo | Prospecto sin ticket | Generar y abrir reporte | Enlace sin Azure y acceso por caso | DS-01 | e2e | Propuesto IA | Aceptado |
| ESC-10 | AC-10 | regresión | Versión 1 publicada | Publicar v2; abrir v1 como otro actor | Histórico conserva contenido; acceso denegado | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-11 | AC-11 | negativo | Tarea pendiente y validada | Preparar entrega | Solo tarea validada con persona/horas | DS-04 | integration | Propuesto IA | Aceptado |
| ESC-12 | AC-12 | borde | Calculadoras originales disponibles | Reproducir ejemplos; publicar dos veces | Resultado original y una sola publicación | DS-04 | UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Caso ejemplo sin Azure, adaptación; editor ba y revisor reviewer de fixture vigente | Simulado IA | 1 caso y 2 actores | AC-01, AC-02, AC-09, AC-10 | Si | - |
| DS-02 | Documento A exige autorización; B permite operación libre; URL de login sin documento | Simulado IA | 2 textos y 1 URL simulada | AC-03, AC-04 | Si | - |
| DS-03 | Q-01 asignada a Persona B; Q-02 a Persona C; fechas relativas a reloj inyectado; documento de aclaración | Simulado IA | 2 preguntas | AC-05..AC-08 | Si | - |
| DS-04 | Tarea T-01 pendiente y T-02 validada con 4 horas manuales; resultados de calculadoras por incorporar | Simulado IA | 2 tareas | AC-11, AC-12 | Si | AC-12 no tiene resultados originales aún |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01, AC-02, AC-09, AC-10 | ESC-01, ESC-02, ESC-09, ESC-10 | DS-01 | Propuesto |
| AC-03, AC-04 | ESC-03, ESC-04 | DS-02 | Propuesto |
| AC-05, AC-06, AC-07, AC-08 | ESC-05, ESC-06, ESC-07, ESC-08 | DS-03 | Propuesto |
| AC-11 | ESC-11 | DS-04 | Propuesto |
| AC-12 | ESC-12 | DS-04 | HUECO: faltan calculadoras originales |

## 15. Requisitos No Funcionales

NFR-01..05 en CP2: regresión completa, idempotencia, revisión optimista, accesibilidad móvil,
privacidad y autorización por expediente. No se inventa un SLA de inferencia.

## 16. Seguridad, Privacidad Y Casos Borde

Permisos verificados en servidor. Datos sintéticos en pruebas. Cubrir cambios concurrentes,
fuente retirada, sesión vencida, link invitado revocado, IA no disponible y publicación parcial.
Los errores no imprimen credenciales ni contenido de otro expediente.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Avisos | Canal de recordatorio | Correo + Teams + bandeja | Integración incorrecta | No | PO | «1 y 3», formulario Codex 2026-12-03 | Respondida |
| Q-02 | Pregunta | Azure | Alcance de organizaciones | Lista autorizada explícita | Acceso a destino incorrecto | No | PO | «Varias organizaciones autorizadas», formulario Codex 2026-12-03 | Respondida |
| Q-03 | Diferida | Estimación | Cronograma general y regla dependencias 5% | Usar originales; subtotal comprobado y ajuste manual explícito entretanto | Fórmulas inventadas | No | PO | Frontera pendiente aprobada con «que sigue apruebo todo»; no bloquea entregas locales; bloquea cálculo automático no documentado | Diferida |
| Q-04 | Pregunta | Graph | Aprobar contrato delegado del mismo tenant | Reutilizar historia SharePoint | Permisos y sesión | No | PO | Contrato aprobado: «que sigue apruebo todo»; activación con configuración real pendiente | Respondida |
| Q-05 | Pregunta | Invitados | Aprobar acceso limitado propuesto | Solo asignación personal | Exposición de datos | No | PO | Aprobado: «que sigue apruebo todo» | Respondida |
| Q-06 | Pregunta | Contrato | Aprobar CP2, escenarios y datos propuestos | Implementar por entregas | Falta contrato citable | No | PO | «que sigue apruebo todo», conversación Codex 2026-12-03 | Respondida |

## 18. Dependencias Y Riesgos

Q-01 solo bloquea avisos externos; Q-02 ampliación/escritura Azure; Q-03 calculadoras;
Q-04 Graph; Q-05 invitados. Separar historias por entrega al aprobar alcance parcial.
Q-06 está resuelta; habilita código tras el gate. Q-03 es dependencia diferida del cálculo no documentado; el subtotal DEV y planning manual sí están especificados.

## 19. Estrategia De Pruebas TDD

Pares T01..T12 de CP3. RED por aserción de comportamiento antes de implementar; GREEN de
la misma prueba. Fixtures deterministas y reloj inyectado para fechas. UAT por roles y móvil.

## 20. Documentacion A Producir

Contrato, diseños visuales, mapa de dependencias, evidencia por entrega, manual por rol,
runbook de integraciones y notas de publicación. No marcar documentación futura como hecha.

## 21. Carril Recomendado

Contrato CP0–CP5: varias capas, datos, autenticación e integraciones. Tamaño grande, dividido
en entregas; no se compromete calendario sin calculadoras y decisiones de alcance.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** Solicitante, responsable del producto
**Fecha de aprobacion:** 2026-12-03
**Evidencia de aprobacion (cita y canal):** «que sigue apruebo todo», solicitante, conversación Codex 2026-12-03, después de presentar CP2, diseños, escenarios, datos y fronteras de integración.
**Version aprobada:** v1 y sus contratos por entregas; las reglas externas no documentadas conservan la frontera pendiente aprobada.

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-03 | Formalizar plan autorizado y separar contratos pendientes | Inicio de ejecución solicitado |

## 24. Estimacion Para Cotizacion

No aplica: se solicitó implementación, no cotización. Las horas de producto se calcularán
con las dos herramientas existentes cuando estén disponibles. No se fabrican resultados.

## Aprobación de ejecución registrada

El solicitante aprobó explícitamente todo el paquete después de su presentación. Se aceptan los diseños, AC, escenarios y datos sintéticos propuestos. Las integraciones se desarrollan con adaptadores deterministas y permanecen deshabilitadas hasta configurar conexiones reales. La falta de regla del 5% y cronograma general no se resuelve por inferencia: se implementa el subtotal DEV verificado y el planning manual, dejando el cálculo no documentado como dependencia operativa. No se declara completado AC-12 hasta cumplir su evidencia.
