# Historia Enriquecida: Enriquecimiento inicial automático al importar de Azure (Onboarding V4)

**Readiness:** LISTA
**ID:** HU-V4-2026-010
**Solicitante:** Roger GV (coordinador)
**Product Owner (aprueba):** Estrella (designada por el solicitante, chat 2026-12-03; identidad corporativa por confirmar en People)
**Enriquecido por:** Agente IA (Claude) — harness Ecosistema 360
**Fecha:** 2026-12-03
**Version:** v4 (decisiones y confirmaciones del solicitante 2026-12-03 incorporadas)

> Objetivo: que al importar un requerimiento desde Azure DevOps en Onboarding V4, el
> **primer paso automático** sea generar un expediente enriquecido equivalente al reporte
> `https://iamobilityappsinc.com/dashboard/enrich/sfa/` — pero con el contexto del work item
> y sus fuentes — y que el agente Hermes del caso **conozca todo lo generado** y guíe al
> usuario a completar lo que falta.
>
> Referencia de calidad (patrón dorado): el caso piloto SFA del Distribuidor
> (`work/stories/2026-12-01-sfa-rutas-2026.md` + `work/features/2026-12-01-sfa-rutas-2026/`),
> producido a mano con el harness a partir de dos documentos fuente en `dashboardma/Alvaro/`.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** Un workflow post-importación en V4 que (a) descarga los adjuntos
  del work item a una **bóveda por requerimiento** en el VPS de MA, (b) extrae su contenido
  y lo analiza vía Hermes con **skills según el formato**, (c) dispara automáticamente el
  pipeline de enriquecimiento "Ecosistema 360" (subconjunto de etapas **configurable**) con
  causa `azure-imported`, (d) deja como resultado una **propuesta revisable** + el artefacto
  "Historia enriquecida" (24 secciones) + diagnóstico con preguntas por área, y (e) publica
  un **brief persistente del caso** que entra al contexto de cada conversación con Hermes,
  para que el agente guíe al usuario a completar los huecos. Se acompaña de un **dashboard
  de configuración** (CRUD del subconjunto de etapas, acceso restringido a dos personas) con
  una sección de **indicadores de consumo** (tokens por importación con detalle colapsable e
  indicadores para mejorar procesos e infraestructura).
- **Por que ahora:** El piloto SFA demostró el valor del expediente enriquecido, pero se
  produjo a mano (sesión de agente + build.py + copia al servidor). V4 ya tiene casi todas
  las piezas (snapshot Azure, pipeline de 8 etapas, artefacto de 24 secciones, diagnóstico,
  chat Hermes); falta conectarlas en un workflow automático al importar.
- **Costo de no hacerlo:** Cada requerimiento importado arranca vacío (solo título y
  necesidad); el enriquecimiento depende de que alguien pulse "Enriquecer historia completa",
  y los adjuntos PDF/DOCX — justamente el tipo de fuente del caso SFA — hoy no se leen.
- **Alternativa mas barata considerada:** Solo auto-disparar el diagnóstico (sin las 8
  etapas) tras importar. Se mantiene como opción de configuración (Q-02): menos costo de
  inferencia, pero no produce el expediente inicial que pide el solicitante.

## 2. Historia

Como **coordinador o responsable funcional en Onboarding V4**, quiero que **al importar un
ticket de Azure se genere automáticamente el expediente enriquecido con el contexto del work
item y todas sus fuentes (descripción, criterios, comentarios, hijos y adjuntos)**, para
**no partir de cero y que Hermes me guíe, con conocimiento de lo ya generado, a completar y
decidir lo que falta hasta dejar la historia LISTA**.

- **Problema actual:** `POST /cases/import-azure` termina sin efectos posteriores: precarga
  solo `functional.title` y `functional.need` y no dispara ningún job. Los adjuntos binarios
  quedan `metadata-only` (no citables como contenido). El chat de Hermes recaptura contexto
  en cada run pero no existe un brief del expediente generado.
- **Metrica de exito:** Tras importar un ticket con fuentes equivalentes al caso SFA, el
  usuario encuentra en ≤ N minutos (Q-07) una propuesta de expediente con las secciones
  pobladas que las fuentes permiten, un diagnóstico con preguntas por área, y un chat de
  Hermes que al preguntarle "¿qué falta?" responde citando lo generado.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Patrón de referencia (qué debe producirse) | Si | Expediente SFA `work/stories/2026-12-01-sfa-rutas-2026.md` (24 secciones), CP0–CP3 + WBS en `work/features/2026-12-01-sfa-rutas-2026/`, dashboard `dashboard/build.py` + `template.html`, publicación `dashboard/publication.md` | usar como patrón dorado y plantilla de calidad |
| Plantilla metodológica | Si | `templates/story-enrichment-template.md` del harness (px-onboarding-mob-gen) y `storySectionDefinitions` en `src/onboarding-v4/ecosystem-methodology.js` (ya alineadas: 24 secciones) | usar; verificar paridad sección a sección |
| Pipeline de enriquecimiento en V4 | Si | `src/onboarding-v4/ecosystem-service.js` (8 etapas), `question-service.js` (diagnóstico), `ecosystemArtifacts` (artefacto md) | reutilizar; solo cambia el disparador |
| Importación Azure | Si | `src/onboarding-v4/server.js` (`/cases/import-azure`), `integrations.js` (`importSnapshot`), `src/onboarding-v2/azure-intake.js` | extender (adjuntos + disparo) |
| Agente Hermes V4 | Si | Broker/worker `scripts/onboarding-v4-hermes-*.py`, 8 skills en `integrations/hermes/onboarding-v4/skills/` | extender (brief del caso; skill o ajuste) |
| Diseno (mockup) | No | — | proponer: reutilizar UI existente de jobs/propuestas + banner post-import (sección 9) |
| Criterios de aceptacion | No | — | proponer (Propuesto IA, sección 11) |
| Escenarios y datos de prueba | No | — | proponer/simular (secciones 12–13) |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Repo `dashboardma` | repo workspace | Si | rama de trabajo `feature/onboarding-v4-team`; feature publicada `feat/v4-descubrimiento-azure-20261202` (`550891b`) | Código V4, piloto SFA, docs wiki |
| Repo `px-onboarding-mob-gen` | repo workspace | Si | rama `main` | Harness: skill `/enrich`, plantilla de expediente, reglas de carriles/TDD |
| Carpeta `dashboardma/Alvaro/` | documento | Si (metadatos) | PDF técnico-funcional + DOCX comercial del caso SFA | Ejemplo real del tipo de adjunto que debe extraerse |
| Hermes | base de conocimiento | No | perfil local sin Hermes para enriquecer | No consultada |

### Anexo: cómo se produjo el reporte `enrich/sfa` (pipeline de referencia)

1. **Fuentes:** 2 documentos del cliente en `dashboardma/Alvaro/` (PDF 16 págs con 39
   funcionalidades móviles + 8 módulos BackOffice; DOCX comercial con procesos, impuestos,
   promociones, indicadores).
2. **`/enrich` (harness):** expediente único de 24 secciones con 15 reglas BR, 16 AC, 17
   escenarios, 8 datasets simulados, 16 preguntas abiertas con recomendación/bloqueo/área;
   todo `Propuesto IA` / `Simulado IA`, aprobación PO pendiente; cliente anonimizado.
3. **`/intake` + ciclo CP:** cp0-intake, cp1-srs, cp2-spec, cp3-implementation-plan
   (fases F0–F4) y cp3-fase6-wbs-asignacion (WBS por área, personas, horas manuales).
4. **Dashboard:** `build.py` parsea los markdown (fuente de verdad) y genera `index.html`
   autocontenido desde `template.html` + reporte PDF; branding MobilityApps.
5. **Publicación:** copia manual a `/dashboard/enrich/sfa/` tras el SSO (checkout del
   servidor + `docker cp`), hashes verificados, backups y smoke tests (`publication.md`).

La meta de esta historia es que los pasos 1–2 (y la semilla del 3) ocurran **dentro de V4,
automáticamente, al importar**, y que el equivalente del paso 4 sea un artefacto del caso
(no una publicación manual).

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | `import-azure` crea el caso, guarda `sourceSnapshot` y precarga solo título y necesidad; no dispara jobs | `server.js` `/cases/import-azure`; `integrations.js` `importSnapshot` | — |
| Hecho | El snapshot Azure incluye campos, relaciones, hasta 10 hijos, comentarios y hasta 20 adjuntos; solo TXT/MD/CSV/JSON se extraen; PDF/DOCX quedan `metadata-only` | `azure-intake.js` | — |
| Hecho | Ya existe el pipeline de 8 etapas que produce propuesta revisable + artefacto "Historia enriquecida" de 24 secciones | `ecosystem-service.js`, `ecosystem-methodology.js`, `ecosystemArtifacts` | — |
| Hecho | El diagnóstico (`diagnose`) emite estado sufficient/enrichable/needs-answers/partial y hasta 3 preguntas con respuesta sugerida; `schedule()` solo acepta causas definidas | `question-service.js`, `diagnosis-service.js` | — |
| Hecho | Hermes V4 corre con presupuestos estrictos (40 KB entrada, 2000 tokens, 60 s, 3 inferencias por run; skills concatenadas con tope 16 KB) y herramientas solo-lectura | `scripts/onboarding-v4-hermes-worker.py`, `profile.json` | — |
| Hecho | Nada se aplica a la ficha sin selección humana y recibo; jobs interrumpidos no se reintentan | contrato de propuestas; `recover()` | — |
| Hecho | El extractor de archivos sin red ya existe para `contextFiles` subidos a mano | `context-routes.js`, extractor | — |
| Supuesto | El costo de inferencia de correr las 8 etapas por cada importación es aceptable para el volumen esperado | volumen de importaciones bajo (casos nuevos) | Medio: si importan en lote, costo y cola de 51 se saturan (Q-02, Q-08) |
| Supuesto | El extractor existente puede procesar PDF/DOCX de Azure con los mismos límites que los `contextFiles` | mismo formato de archivo | Alto: si requiere OCR u otro sandbox, crece el alcance (Q-03) |
| Supuesto | La rama de trabajo donde vive `src/onboarding-v4/` se consolidará antes de esta feature | estado actual: sin versionar en el árbol de trabajo | Alto: construir sobre código no consolidado (Q-10) |

## 5. Alcance

**Incluye (8 componentes):**

- **C1 — Bóveda por requerimiento + extracción:** al importar, descargar los adjuntos del
  work item a una **bóveda por requerimiento hospedada en el VPS de MA** (original con
  procedencia, fecha, hash y versión); desde ahí pasarlos por el extractor sin red y
  convertirlos en fuentes citables (`AZ-<id>:attachment-<i>` con cobertura real, no
  `not-read`). Formatos limitados a los comunes ya soportados por el extractor (`txt, md,
  sql, csv, json, html, pdf, png, jpg/jpeg, webp, docx, xlsx` con validación de firma);
  `pptx` y `doc` legado requieren decisión e instalación de soporte (Q-15).
- **C2 — Disparo automático post-import:** tras `store.write` del caso importado, encolar el
  pipeline Ecosistema 360 con causa `azure-imported` (job visible, idempotente por
  `clientRequestId` sintético), corriendo el **subconjunto de etapas definido en la
  configuración (C6)**. También en `azure-refresh` (re-análisis, sin duplicar preguntas).
- **C3 — Brief persistente del caso:** resumen compacto del expediente generado (secciones
  pobladas, huecos, preguntas abiertas, manifiesto de fuentes) guardado en el caso y
  incluido en la captura de contexto de cada run de chat, dentro de los presupuestos.
- **C4 — Guía Hermes "completar lo que falta" + análisis por formato:** ajuste de skills
  (gap-analysis / brief) para que el chat responda "qué falta" citando el expediente y las
  fuentes; y **análisis de documentos de la bóveda con skill seleccionada por formato**
  (p. ej. ficha funcional PDF vs hoja de cálculo), vía pipeline de análisis dedicado —
  el mecanismo exacto (perfil estático actual vs worker con skill por formato) se decide
  por ADR (Q-14).
- **C5 — Artefacto presentable:** el markdown "Historia enriquecida" ya existe; se agrega
  su versión navegable/PDF por caso (generalización del patrón `build.py`/`template.html`
  del SFA) como artefacto del caso, detrás del mismo SSO.
- **C6 — Dashboard de configuración (CRUD):** vista para gestionar el subconjunto de etapas
  del enriquecimiento automático (crear/editar/activar/desactivar presets, flag global
  on/off, modo "solo diagnóstico" y topes de inferencia), con **acceso restringido por
  allowlist de identidades corporativas a dos personas: Rogelio Garcia y Mauricio Solano**
  (correos confirmados en Q-11; `tid+oid` se resuelve en CP3).
- **C7 — Indicadores de consumo:** sección del mismo dashboard de configuración con
  **tracking de uso de tokens por cada importación** (fila por import con detalle
  colapsable: etapas, runs, tokens entrada/salida, duración, resultado) e **indicadores
  agregados para mejorar procesos e infraestructura** (costo medio por caso, tasa de fallo
  por etapa, tiempos, adjuntos `not-read` por motivo, saturación de cola). Hoy no existe
  contabilidad de tokens: es capacidad nueva de punta a punta (registro en el job →
  agregación → vista).
- **C8 — Vínculo OneDrive (exploración):** posibilidad de conectar la cuenta OneDrive
  corporativa (la misma del tenant de Azure) para traer documentos a la bóveda del
  requerimiento, apoyándose en el trabajo ya propuesto de SharePoint/Graph con cuenta
  delegada (`work/features/2026-12-01-onboarding-v4-sharepoint-context/`, CP0 proposed).
  En esta iniciativa: spike + decisión de integración (Q-13).

**No incluye:**

- Aplicar propuestas sin revisión humana (regla invariable del producto).
- OCR de documentos escaneados más allá de lo que el extractor actual ya hace (fase posterior si se requiere).
- Formatos fuera de la lista común soportada (p. ej. `pptx`, `doc` legado) salvo decisión Q-15.
- Implementación completa de OneDrive/SharePoint (C8 es spike + decisión; la implementación vive en su propia feature).
- Cambios del lado Azure DevOps (sigue siendo solo lectura con PAT).
- Publicaciones manuales tipo `/dashboard/enrich/sfa/` (ese patrón queda como legado).
- Cambios al flujo de aprobación/checkpoints CP0–CP5 existente.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Coordinador / quien importa | Importar de Azure; ver el job de enriquecimiento inicial y su propuesta | Aplicar la propuesta de otros sin ser revisor del caso |
| Responsable funcional | Revisar/incorporar selectivamente la propuesta; responder preguntas | Marcar como hechas respuestas no confirmadas |
| PO | Aprobar readiness; decidir preguntas bloqueantes | — |
| Hermes (agente) | Proponer, diagnosticar, explicar huecos citando fuentes | Aplicar cambios; inventar fuentes; cerrar preguntas |
| Administrador de configuración (solo Roger y Mauricio, allowlist) | Dashboard de configuración: CRUD del subconjunto de etapas, flag on/off, ver indicadores de consumo | Nadie más ve ni edita la configuración; el resto de usuarios no accede a esa vista |

## 7. Flujos

**Flujo principal (W1 — importar → enriquecer → guiar):**

1. Usuario busca el ticket ("Traer un requerimiento de Azure") e importa.
2. V4 crea el caso + snapshot (ya existe). **Nuevo:** job `vault-ingest` descarga los
   adjuntos del work item a la bóveda del requerimiento en el VPS (original + hash +
   procedencia + versión), valida formato por firma y extrae el texto con el extractor sin
   red; registra las fuentes citables con su cobertura. Formatos no soportados o
   ilegibles → `not-read` con motivo.
3. **Nuevo:** se encola el pipeline Ecosistema 360 con causa `azure-imported`, corriendo el
   **subconjunto de etapas vigente en la configuración (C6)**; los documentos de la bóveda
   se analizan con la skill correspondiente a su formato (C4). El usuario ve el progreso
   por etapas en el panel del caso (UI existente). Tokens y duración de cada run quedan
   registrados en el job (C7).
4. Al terminar: propuesta "Historia enriquecida inicial" pendiente de revisión + diagnóstico
   con preguntas por área + artefacto md (y HTML/PDF en C5). Todo `Propuesto IA`.
5. **Nuevo:** se genera el brief del caso (C3). La guía "Tu siguiente paso" apunta a revisar
   la propuesta.
6. El usuario incorpora selectivamente (recibo), responde preguntas; cada confirmación
   re-dispara el re-análisis (mecanismo existente).
7. En el chat, Hermes responde "¿qué falta?" con el brief + diagnóstico vigente y guía
   hasta `sufficient` → checkpoint siguiente.

**Flujos alternos y de error:**

- FA-01: Adjunto ilegible o sobre límite → fuente queda `not-read` con motivo; el pipeline
  continúa; el brief y el diagnóstico declaran la fuente pendiente de lectura manual.
- FA-02: Hermes caído o presupuesto agotado → el import NO falla; el job queda `failed` con
  causa visible y botón de reintento manual (sin reintento automático, regla existente).
- FA-03: Proceso interrumpido a mitad del pipeline → job `obsolete` según `recover()`;
  reintento manual.
- FA-04: Ticket ya importado en otro caso → se retoma el caso existente (ya existe); el
  auto-enriquecimiento NO se re-dispara; `azure-refresh` sí re-analiza sin duplicar.
- FA-05: Flag de auto-enriquecimiento apagado → comportamiento actual (import sin efectos),
  con la opción manual "Enriquecer historia completa".
- FA-06: Importación en lote / cola llena (límite 51) → los jobs se encolan y el usuario ve
  su posición; nunca se descartan en silencio.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Nada generado por IA se aplica a la ficha sin selección humana y recibo | contrato V4 vigente | Propuesta inicial queda "pendiente de revisar" |
| BR-02 | Toda afirmación de la propuesta cita fuentes del caso (`AZ-…`, contextFiles); lo no soportado se marca hypothesis/unknown | skills v4 | AC sin fuente → `Propuesto IA` + pregunta |
| BR-03 | El enriquecimiento inicial corre una sola vez por importación (idempotente); re-análisis solo por refresh o causas definidas | `clientRequestId` | Reimportar no duplica preguntas |
| BR-04 | El import nunca falla ni se bloquea por el enriquecimiento: el caso queda creado aunque el job falle | FA-02 | Hermes caído → caso usable |
| BR-05 | Los adjuntos se extraen con el extractor sin red y dentro de límites declarados; lo no extraído queda `not-read` explícito | sandbox existente | PDF 40 MB → `not-read: size-limit` |
| BR-06 | El brief del caso respeta los presupuestos de contexto del perfil Hermes y declara su versión/hash | presupuestos worker | Brief ≤ presupuesto definido (Q-06) |
| BR-07 | Privacidad: el expediente generado anonimiza datos reales conforme a la regla del producto; los adjuntos no salen del sandbox | privacy by default | Cliente = "el Distribuidor" |
| BR-08 | Una pregunta bloqueante solo se cierra con respuesta humana confirmada (nunca por texto enriquecido) | v4-gap-analysis | Igual que hoy |
| BR-09 | La bóveda conserva el original inmutable (hash + procedencia + versión); el análisis trabaja sobre copias; eliminar es lógico y conserva el histórico | decisión solicitante 2026-12-03; patrón SharePoint CP0 | Reemplazo de adjunto = versión nueva |
| BR-10 | El dashboard de configuración solo es accesible para las identidades de la allowlist (Roger y Mauricio); el acceso se valida en servidor, no solo en UI | decisión solicitante 2026-12-03 | Usuario fuera de la lista → 403 |
| BR-11 | Todo run de IA disparado por una importación registra tokens de entrada/salida, duración, etapa y resultado; sin registro no se considera completado el job | decisión solicitante 2026-12-03 (C7) | Fila de consumo por import |
| BR-12 | La skill de análisis se selecciona por el formato validado por firma, nunca por la extensión declarada | C4 | `.pdf` falso → rechazo 415, no análisis |

## 9. Diseno

**Estado del diseno:** Borrador (reutiliza UI existente)
**Fuente del diseno:** Propuesto IA — para aprobación del PO.

| Pantalla / componente | Existe en el diseno | Estados cubiertos | Observaciones |
|---|---|---|---|
| Panel de jobs del caso (progreso por etapas) | Si (UI del Ecosistema 360) | carga/progreso/fallo | Solo nueva causa visible "Enriquecimiento inicial (Azure)" |
| Banner post-import "Expediente inicial en preparación / listo para revisar" | No | éxito/fallo/apagado | Propuesto: wireframe textual en revisión de diseño |
| Revisión e incorporación selectiva de propuesta | Si | — | Sin cambios |
| Fuentes del caso con cobertura de adjuntos | Si (visor) | not-read con motivo | Cambia el dato, no la vista |
| Artefacto HTML/PDF por caso (C5) | No | — | Generalizar patrón SFA (`template.html`); decidir alcance en Q-05 |

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| `POST /cases/import-azure` | cambio interno | Encolar extracción + pipeline tras `store.write`; sin cambio de contrato externo | Backend |
| Causa `azure-imported` | nuevo | Aceptarla en `schedule()`/arranque del ecosistema con disparo interno | Backend |
| Flag de runtime (p. ej. `V4_AUTO_ENRICH_ON_IMPORT`) | nuevo | on/off + modo (completo vs solo-diagnóstico) | Backend/Infra |
| Fuentes de adjuntos (`AZ-…:attachment-i`) | cambio | Cobertura real tras extracción; formato de registro ya existente | Backend |
| Brief del caso | nuevo | Estructura versionada dentro del JSON del caso + inclusión en captura de contexto | Backend |
| Skills Hermes (`v4-gap-analysis`, brief) | cambio | Ajuste de texto de skills dentro del tope de 16 KB; cambia `profileRevision` | Backend/IA |
| Artefacto HTML/PDF por caso | nuevo | Generador tipo `build.py` como módulo del servidor (sin requests externos) | Frontend/Backend |
| Bóveda por requerimiento | nuevo | Almacenamiento en el VPS de MA (ruta privada por caso), original + metadatos (hash, procedencia, versión, quién/cuándo); fuera del repo y de `public/` | Backend/Infra |
| Configuración de enriquecimiento | nuevo | Entidad versionada (presets de etapas, flag, modo) con auditoría de cambios; API CRUD protegida por allowlist | Backend |
| Métricas de consumo | nuevo | Registro por run (tokens in/out, duración, etapa, resultado) agregado por importación/caso; API de consulta para el dashboard | Backend |
| Allowlist de administradores | nuevo | Config de runtime con identidades corporativas exactas (`tid+oid`) de Roger y Mauricio (Q-11) | Backend/Admin |
| OneDrive / Microsoft Graph | exploración | Spike sobre la base del CP0 SharePoint (cuenta delegada del mismo tenant); sin implementación en esta iniciativa | Backend |
| Azure DevOps | sin cambio | Sigue solo lectura (PAT, política `project`/`ids`) | — |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado el flag activo y un ticket con descripción, criterios, comentarios y un PDF adjunto, cuando se importa, entonces se crea el caso y queda en cola un job de enriquecimiento inicial visible con sus etapas | positivo | Pendiente | |
| AC-02 | Propuesto IA | Dado el job terminado, cuando el usuario abre el caso, entonces existe una propuesta "Historia enriquecida inicial" con secciones pobladas citando fuentes `AZ-…` (incluido el contenido del PDF) y ninguna se aplicó sin revisión | positivo | Pendiente | |
| AC-03 | Propuesto IA | Dado un adjunto PDF legible dentro de límites, cuando corre la extracción, entonces su fuente pasa de `not-read` a citable y una cita de la propuesta puede referirla | positivo | Pendiente | |
| AC-04 | Propuesto IA | Dado un adjunto ilegible o sobre límite, cuando corre la extracción, entonces la fuente queda `not-read` con motivo, el pipeline continúa y el diagnóstico lo declara como fuente pendiente | borde | Pendiente | |
| AC-05 | Propuesto IA | Dado Hermes caído, cuando se importa, entonces el caso queda creado y usable, el job queda `failed` con causa y existe reintento manual; no hay reintento automático | negativo | Pendiente | |
| AC-06 | Propuesto IA | Dado un caso con enriquecimiento inicial terminado, cuando el usuario pregunta en el chat "¿qué falta para completar el funcional?", entonces la respuesta cita el brief/diagnóstico vigente: secciones vacías, preguntas abiertas por área y fuentes no leídas, sin inventar fuentes | positivo | Pendiente | |
| AC-07 | Propuesto IA | Dado el mismo ticket importado dos veces (retoma de caso existente), cuando se repite el import, entonces NO se duplica el enriquecimiento ni las preguntas | negativo | Pendiente | |
| AC-08 | Propuesto IA | Dado el flag apagado, cuando se importa, entonces el comportamiento es el actual (sin job automático) y el botón manual sigue disponible | negativo | Pendiente | |
| AC-09 | Propuesto IA | Dado un `azure-refresh` con cambios en el ticket, cuando corre el re-análisis, entonces se actualizan propuestas/diagnóstico sin sobrescribir respuestas confirmadas ni responsables | borde | Pendiente | |
| AC-10 | Propuesto IA | Dado un caso enriquecido, cuando se solicita el artefacto, entonces el markdown de 24 secciones (y su HTML/PDF si C5 se aprueba) refleja el estado actual del caso y se sirve tras el SSO | positivo | Pendiente | |
| AC-11 | Propuesto IA | Dado un import con adjuntos, cuando termina el job de bóveda, entonces cada original queda en la bóveda del requerimiento en el VPS con hash, procedencia, fecha y versión, y el análisis cita la copia extraída, nunca modifica el original | positivo | Pendiente | |
| AC-12 | Propuesto IA | Dada una identidad de la allowlist (Roger o Mauricio), cuando edita el subconjunto de etapas en el dashboard de configuración, entonces queda una versión nueva auditada y la siguiente importación usa esa configuración; y dada una identidad fuera de la allowlist, cuando intenta acceder a la vista o a su API, entonces recibe 403 y no ve la configuración | positivo/negativo | Pendiente | |
| AC-13 | Propuesto IA | Dado un import con enriquecimiento terminado, cuando se abre la sección de indicadores, entonces existe una fila para esa importación con tokens totales y, al expandir el detalle, los runs por etapa (tokens entrada/salida, duración, resultado); los agregados (costo medio, fallos por etapa, `not-read` por motivo) se actualizan | positivo | Pendiente | |
| AC-14 | Propuesto IA | Dado un adjunto en formato no soportado (p. ej. `pptx` antes de Q-15), cuando corre la ingesta, entonces el original queda en la bóveda, la fuente queda `not-read: formato-no-soportado` y el motivo es visible en el caso y en los indicadores | borde | Pendiente | |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-02, AC-03 | positivo | Flag on; ticket DS-01 con PDF y DOCX simulados | 1. Importar 2. Esperar job 3. Abrir propuesta | Propuesta con citas al contenido del PDF; nada aplicado | DS-01 | integration | Propuesto IA | Pendiente |
| ESC-02 | AC-04 | borde | Ticket DS-02 con adjunto sobre límite | 1. Importar 2. Ver fuentes | Fuente `not-read: size-limit`; pipeline completo | DS-02 | integration | Propuesto IA | Pendiente |
| ESC-03 | AC-05 | negativo | Worker Hermes detenido | 1. Importar 2. Ver job | Caso creado; job `failed` con causa; reintento manual funciona al levantar el worker | DS-01 | integration | Propuesto IA | Pendiente |
| ESC-04 | AC-06 | positivo | ESC-01 terminado | 1. Abrir chat 2. Preguntar "¿qué falta?" | Respuesta cita secciones vacías, preguntas por área y fuentes pendientes | DS-01 | e2e | Propuesto IA | Pendiente |
| ESC-05 | AC-07 | negativo | ESC-01 terminado | 1. Importar el mismo ID | Caso retomado; sin job nuevo ni preguntas duplicadas | DS-01 | integration | Propuesto IA | Pendiente |
| ESC-06 | AC-08 | negativo | Flag off | 1. Importar DS-03 | Sin job automático; botón manual visible | DS-03 | integration | Propuesto IA | Pendiente |
| ESC-07 | AC-09 | borde | ESC-01 + respuesta confirmada en una pregunta; ticket editado en Azure | 1. azure-refresh 2. Revisar | Diagnóstico actualizado; la respuesta confirmada intacta | DS-01 | integration | Propuesto IA | Pendiente |
| ESC-08 | AC-10 | positivo | ESC-01 terminado | 1. Pedir artefacto 2. Sin sesión, pedir URL | Markdown/HTML actual; sin sesión → 302 al login | DS-01 | integration | Propuesto IA | Pendiente |
| ESC-09 | AC-01..06, AC-11, AC-13 | positivo | Ambiente UAT; ticket espejo del caso SFA (descripción corta + PDF funcional + DOCX comercial) | Día completo: importar → revisar bóveda y propuesta → incorporar → responder 2 preguntas → chat de guía → artefacto → revisar consumo | El expediente resultante es comparable al patrón SFA en cobertura de secciones; consumo visible | DS-01 | UAT manual | Propuesto IA | Pendiente |
| ESC-10 | AC-11, AC-14 | borde | Ticket DS-02 (adjunto sobre límite, corrupto y `pptx`) | 1. Importar 2. Revisar bóveda y fuentes | Originales en bóveda; fuentes `not-read` con motivo diferenciado (límite, corrupto, formato) | DS-02 | integration | Propuesto IA | Pendiente |
| ESC-11 | AC-12 | positivo/negativo | Identidades DS-04 (una en allowlist, una fuera) | 1. Con Mauricio: editar preset de etapas 2. Importar 3. Con usuario fuera: abrir vista y API | Preset versionado y usado por el import; usuario fuera → 403 en vista y API | DS-04 | integration | Propuesto IA | Pendiente |
| ESC-12 | AC-13 | positivo | ESC-01 terminado | 1. Abrir indicadores 2. Expandir detalle del import | Fila con tokens totales; detalle por etapa/run; agregados actualizados | DS-01 | integration | Propuesto IA | Pendiente |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Ticket Azure simulado "espejo SFA": título, descripción (necesidad), 2 criterios, 3 comentarios, 2 hijos, adjuntos PDF (ficha funcional ficticia, ~10 págs) y DOCX (contexto comercial ficticio) | Simulado IA | 1 ticket + 2 adjuntos | Reproduce el caso real Alvaro vía Azure (AC-01..07, 09, 10) | Pendiente | |
| DS-02 | Ticket con adjunto sobre el límite de tamaño, un adjunto corrupto y un `pptx` (formato no soportado) | Simulado IA | 1 ticket + 3 adjuntos | FA-01, AC-04, AC-14 | Pendiente | |
| DS-03 | Ticket mínimo (solo título y descripción, sin adjuntos) | Simulado IA | 1 ticket | AC-08 y línea base de diagnóstico `needs-answers` | Pendiente | |
| DS-04 | Identidades corporativas de prueba: una en la allowlist de configuración y una fuera | Simulado IA | 2 identidades | BR-10, AC-12 | Pendiente | |

Los adjuntos simulados se construyen con contenido ficticio (sin datos reales del
Distribuidor) replicando la estructura de los documentos de `dashboardma/Alvaro/`.

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01, ESC-09 | DS-01 | cubierto |
| AC-02 | ESC-01, ESC-09 | DS-01 | cubierto |
| AC-03 | ESC-01 | DS-01 | cubierto |
| AC-04 | ESC-02 | DS-02 | cubierto |
| AC-05 | ESC-03 | DS-01 | cubierto |
| AC-06 | ESC-04, ESC-09 | DS-01 | cubierto |
| AC-07 | ESC-05 | DS-01 | cubierto |
| AC-08 | ESC-06 | DS-03 | cubierto |
| AC-09 | ESC-07 | DS-01 | cubierto |
| AC-10 | ESC-08 | DS-01 | cubierto |
| AC-11 | ESC-09, ESC-10 | DS-01, DS-02 | cubierto |
| AC-12 | ESC-11 | DS-04 | cubierto |
| AC-13 | ESC-09, ESC-12 | DS-01 | cubierto |
| AC-14 | ESC-10 | DS-02 | cubierto |
| Calidad del contenido generado (fidelidad de citas, no-invención) | — | — | **HUECO declarado:** requiere set de evaluación propio (pares fuente→afirmación) definido en CP2; no se cubre con pruebas funcionales |
| C8 OneDrive (spike) | — | — | **HUECO declarado:** sin AC; su salida es una decisión documentada (Q-13) y, si procede, una feature propia |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Tiempo | Enriquecimiento inicial completo en ≤ N min por caso con DS-01 (umbral a fijar en Q-07) |
| NFR-02 | Costo | Inferencias por importación acotadas y medidas (etapas × presupuesto del perfil); reporte de consumo por caso |
| NFR-03 | Aislamiento | Extracción de adjuntos sin red (sandbox existente); el import nunca se bloquea por el job |
| NFR-04 | Presupuestos | Brief + contexto del chat dentro de los límites del perfil (40 KB entrada, 16 KB skills) |
| NFR-05 | Trazabilidad | Todo job con auditoría (quién/causa/etapas/resultado) y recibo en incorporaciones |
| NFR-06 | Almacenamiento | Bóveda en el VPS con cuota por caso y total (límites a fijar en CP2), fuera de rutas públicas, con respaldo incluido en el esquema de backups del VPS |
| NFR-07 | Observabilidad | 100% de los runs de IA disparados por importación con tokens y duración registrados; los indicadores cargan con datos de ≥ 200 importaciones sin degradar el dashboard |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles:** contenido de adjuntos del cliente (potencialmente comerciales). Los
  originales viven en la bóveda del VPS (ruta privada, acceso solo vía V4 con sesión y
  permisos del caso); se procesan solo en el extractor sin red y quedan dentro del caso; no
  se envían a servicios externos distintos del perfil Hermes autorizado. Retención y
  cifrado en reposo de la bóveda: decisión Q-12.
- **Configuración y consumo:** la vista de configuración/indicadores expone metadatos de
  uso, no contenido de los casos; aún así queda tras la allowlist (BR-10) además del SSO.
- **Azure:** sigue solo lectura (PAT, política `project`/`ids`); importar nunca publica
  cambios en Azure.
- **Secretos:** sin tokens en el expediente ni en los artefactos; el PAT y la clave Hermes
  permanecen en su configuración actual.
- **Casos borde:** adjunto cifrado o protegido por contraseña (→ `not-read`); ticket con 20
  adjuntos (límite actual) todos binarios; snapshot cerca de 8 MiB; importación simultánea
  de varios tickets (cola compartida 51); caso borrado lógicamente mientras corre el job.
- **Artefactos:** HTML/PDF por caso solo tras el SSO, igual que el resto del dashboard.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Alcance | ¿El disparo automático corre las 8 etapas completas o un subconjunto configurable? | Subconjunto inicial configurable | Costo por import vs expediente pobre | **Si** | Solicitante | Sí: subconjunto configurable, gestionado con un dashboard de configuración CRUD con acceso solo para Roger y Mauricio (chat, 2026-12-03) → C6 | Respondida |
| Q-02 | Pregunta | Costo | ¿Presupuesto de inferencia aceptable por importación y tope diario? (cada etapa consume runs del perfil) | **Recomendación IA detallada (2026-12-03), pendiente de confirmación:** arrancar con preset por defecto de 3 etapas + diagnóstico (≈ 4–6 runs por importación); topes iniciales: **8 runs por importación** y **100 runs/día** para el disparo automático; al exceder el diario, el auto-enriquecimiento se pausa (los imports siguen funcionando, FA-05) y queda alerta en C7; recalibrar los topes con los datos reales de C7 tras 2 semanas de uso. Los topes viven en la misma configuración de C6 | Gasto no controlado | **Si** | PO / Admin | Parcial: se decidió trackear tokens por importación con detalle e indicadores (chat, 2026-12-03) → C7. Tope numérico: Confirmada por el solicitante: «si documenta todo» (chat, 2026-12-03); se adopta la recomendación IA (8 runs/import, 100 runs/día, editables en C6) | Respondida |
| Q-03 | Pregunta | Técnica | ¿Cómo se procesan los adjuntos: extracción directa del snapshot o almacenamiento previo? | Bóveda por requerimiento + extractor existente | Subestimar la fase 1 | **Si** | Solicitante | Bóveda por requerimiento en el VPS de MA: primero descargar/subir ahí, después analizar vía Hermes con skills por formato; limitar a formatos comunes y evaluar instalar soporte extra (chat, 2026-12-03) → C1, C4, Q-14, Q-15 | Respondida |
| Q-04 | Pregunta | UX | ¿El resultado inicial se presenta como UNA propuesta global o una propuesta por etapa (como hoy)? | Mantener el formato por etapas del Ecosistema 360 (menos cambios) | Retrabajo de UI | No | PO / UX | | Abierta |
| Q-05 | Pregunta | Alcance | ¿C5 (HTML/PDF por caso) entra en esta iniciativa o queda como fase posterior? El md de 24 secciones ya existe | Fase posterior; priorizar C1–C4 | Alcance inflado | No | PO | | Abierta |
| Q-06 | Pregunta | Técnica | Tamaño y formato del brief del caso (C3) dentro de los presupuestos: ¿qué entra siempre (estado, huecos, preguntas) y qué bajo demanda? | Brief ≤ 4 KB versionado con hash; detalle vía herramientas de lectura | Chat ciego o presupuesto reventado | **Si** | Arquitectura | | Abierta |
| Q-07 | Pregunta | Éxito | Umbral de NFR-01 (minutos hasta propuesta lista) y métrica de calidad mínima del expediente inicial | 10 min y revisión UAT con DS-01 comparando contra el patrón SFA | No se puede validar el valor | No | PO | | Abierta |
| Q-08 | Supuesto | Operación | El volumen de importaciones es bajo (casos nuevos, no migraciones masivas); no se necesita cola externa | Confirmar; si hay migración masiva, el flag se apaga durante ella | Saturación de la cola 51 | No | PO / Admin | | Abierta |
| Q-09 | Pregunta | Metodología | ¿El expediente generado debe citar la plantilla del harness como fuente de verdad de secciones (paridad `storySectionDefinitions` ↔ `story-enrichment-template.md`) y quién mantiene esa paridad? | Test de paridad automático entre ambas listas de secciones | Divergencia metodológica silenciosa | No | PO / Arquitectura | | Abierta |
| Q-10 | Pregunta | Entrega | `src/onboarding-v4/` vive hoy sin consolidar en la rama de trabajo y la feature Azure publicada está en otra rama; ¿sobre qué rama/base se construye esto? | Consolidar la base antes del CP3 de esta feature | Construir sobre código no versionado | **Si** | Arquitectura / PO | Resuelta (2026-12-03): base V4 consolidada en `feat/v4-azure-import-enriquecimiento-inicial` (commit `80758e2`) + cherry-pick de la feature descubrimiento-Azure (`9460530`, `550891b`, `0c2ae4f`); `npm run test:v4` 480/480. Detalle en decision-log D-06 de la feature | Respondida |
| Q-11 | Pregunta | Seguridad | Identidades corporativas exactas (`tid+oid`) de Roger y Mauricio para la allowlist del dashboard de configuración, y ¿la allowlist vive en configuración de runtime o es editable desde la propia vista? | Runtime config (no editable desde la UI) con las dos identidades verificadas en People | Acceso indebido a configuración y consumo | **Si** | Solicitante / Admin | Personas confirmadas por el solicitante (chat, 2026-12-03): Rogelio Garcia (rgarcia@mobilityappsinc.com.mx) y Mauricio Solano (msolano@mobilityappsinc.com). El `tid+oid` exacto se resuelve desde People/sesión V4 en CP3; la allowlist vive en configuración de runtime, no editable desde la UI | Respondida |
| Q-12 | Pregunta | Seguridad | Bóveda: ubicación exacta en el VPS, cuota por caso, retención, cifrado en reposo e inclusión en backups | **Recomendación IA detallada (2026-12-03), pendiente de confirmación:** (a) ubicación `data/onboarding-v4/vault/<caseId>/` en el VPS, fuera de `public/` y del repo, permisos solo del usuario del servicio; (b) cuota 100 MB por caso y alerta global a 10 GB (visible en C7); (c) retención indefinida con borrado lógico (BR-09) y originales inmutables; (d) respaldo dentro del esquema de backups actual del VPS; (e) cifrado en reposo: usar el cifrado de disco del VPS si existe y DIFERIR un esquema de llaves dedicado salvo requisito contractual de un cliente — evita +8–16 h en fase 1 | Fuga o pérdida de documentos del cliente | **Si** | Arquitectura / Infra | Confirmada por el solicitante: «si documenta todo» (chat, 2026-12-03); se adopta la recomendación IA | Respondida |
| Q-13 | Pregunta | Integración | OneDrive (misma cuenta del tenant Azure): ¿el spike se apoya en el CP0 de SharePoint-context existente y la implementación se hace en esa feature, o se absorbe aquí? | Spike aquí; implementación en la feature SharePoint/Graph (evita duplicar el contrato de autorización delegada) | Dos integraciones Graph divergentes | No | PO / Arquitectura | | Abierta |
| Q-14 | Pregunta | Arquitectura | "Skills dinámicas por formato" vs perfil Hermes actual (skills concatenadas estáticas, tope 16 KB, `profileRevision`): ¿pipeline de análisis dedicado con worker que carga la skill del formato, o perfil único con instrucciones por formato? | **Recomendación IA detallada (2026-12-03), pendiente de confirmación:** worker de **análisis documental dedicado** reutilizando el patrón broker/worker existente (sandbox sin red, herramientas solo-lectura): cada job de análisis carga UNA skill según el formato validado por firma (p. ej. `doc-pdf-funcional`, `doc-hoja-calculo`, `doc-imagen`) + el contexto del caso; el **perfil de chat no se toca** (sus 8 skills y `profileRevision` quedan estables). Las skills de formato viven en `integrations/hermes/onboarding-v4/skills-analysis/` versionadas. Formalizar como ADR en CP2 | Romper el contrato del perfil de chat o reventar el tope de skills | **Si** | Arquitectura | Confirmada por el solicitante: «si documenta todo» (chat, 2026-12-03); se adopta la recomendación IA; ADR formal en CP2 | Respondida |
| Q-15 | Pregunta | Alcance | Lista final de formatos: el extractor ya soporta txt, md, sql, csv, json, html, pdf, png, jpg/jpeg, webp, docx, xlsx. ¿Se agrega `pptx` y/o `doc` legado (requiere instalar soporte) o quedan `not-read` en fase 1? | Fase 1 con la lista actual; `pptx`/`doc` como mejora si los indicadores (C7) muestran volumen de `not-read` por formato | Instalar soporte sin demanda real | No | PO | | Abierta |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Consolidación de ramas V4 (Q-10) | Resolver antes de CP3 | Arquitectura |
| Dependencia | Perfil Hermes operativo y presupuesto aprobado (Q-02); los smokes reales cuestan dinero | Staging con DS-01; drenar jobs antes de desplegar (runbook existente) | Admin |
| Riesgo | Calidad del expediente inicial inferior al patrón SFA (hecho a mano con más contexto e iteraciones) | Set de evaluación fuente→afirmación (hueco sección 14); UAT ESC-09; prompts por etapa afinados con el caso SFA como ejemplo | IA / QA |
| Riesgo | Tope de 16 KB de skills: agregar una skill puede obligar a recortar otras y cambia `profileRevision` | Presupuestar el texto de skills en CP2; preferir ajustar `v4-gap-analysis` antes que añadir skill nueva | Backend / IA |
| Riesgo | Adjuntos reales mucho más pesados/complejos que los simulados | Límites explícitos + `not-read` con motivo + lectura manual como respaldo | Backend |
| Riesgo | Expectativa de "igual que enrich/sfa" incluyendo el dashboard visual | Alinear con Q-05: el artefacto md llega primero; HTML/PDF después | PO |
| Riesgo | La bóveda concentra documentos de clientes en el VPS (superficie nueva de datos sensibles) | Q-12 resuelto antes de CP3; acceso solo vía V4; auditoría de descargas | Infra / Seguridad |
| Riesgo | "Skills dinámicas" puede implicar un segundo contrato Hermes (worker de análisis) con su propio costo de operación | ADR Q-14 antes de CP3; reutilizar el patrón broker/worker existente | Arquitectura |
| Dependencia | Spike OneDrive depende del CP0 de SharePoint-context (autorización Graph delegada) aún en `proposed` | Decidir Q-13; no bloquear E1–E4 por C8 | PO |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `import_with_binary_attachments_queues_initial_enrichment_and_extracts_sources` | integration | DS-01 |
| ESC-02 | `oversized_or_corrupt_attachment_marked_not_read_with_reason_pipeline_continues` | integration | DS-02 |
| ESC-03 | `import_succeeds_and_job_fails_visibly_when_hermes_unavailable` | integration | DS-01 |
| ESC-04 | `chat_gap_answer_cites_case_brief_and_open_questions` | e2e | DS-01 |
| ESC-05 | `reimport_same_ticket_does_not_duplicate_enrichment_or_questions` | integration | DS-01 |
| ESC-06 | `flag_off_restores_current_import_behavior` | integration | DS-03 |
| ESC-07 | `refresh_reanalyzes_without_overwriting_confirmed_answers` | integration | DS-01 |
| ESC-08 | `case_artifact_reflects_current_state_and_requires_session` | integration | DS-01 |
| ESC-10 | `vault_stores_originals_with_hash_and_marks_unsupported_formats_not_read` | integration | DS-02 |
| ESC-11 | `config_dashboard_crud_versioned_and_denied_outside_allowlist` | integration | DS-04 |
| ESC-12 | `import_usage_row_aggregates_tokens_per_stage_run` | integration | DS-01 |
| Paridad plantilla | `story_section_definitions_match_harness_template_sections` (Q-09) | unit | — |

## 20. Documentacion A Producir

- [ ] Manual de usuario: "Importar de Azure con enriquecimiento inicial" (wiki V4)
- [ ] Runbook: flag, presupuestos, reintentos manuales, drenado de jobs en despliegues
- [ ] Actualización de `docs/onboarding-v4/wiki/technical-reference.md` (nueva causa, brief, fuentes de adjuntos)
- [ ] Nota metodológica: paridad plantilla harness ↔ `storySectionDefinitions` y uso del caso SFA como patrón dorado

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** Multi-capa (backend + worker Hermes + UI + docs), toca contrato interno de jobs
  y el formato del contexto que sale hacia Hermes, agrega procesamiento de adjuntos
  (superficie de datos sensibles) y se estima en mucho más de 2 días.
- **Estimacion gruesa:** XL, en 6 entregas:
  - **E1** Bóveda por requerimiento + ingesta/extracción de adjuntos (C1)
  - **E2** Disparo automático + configuración del subconjunto con dashboard CRUD y allowlist (C2, C6)
  - **E3** Tracking de consumo por importación + sección de indicadores (C7)
  - **E4** Brief del caso + guía Hermes + análisis por formato según ADR Q-14 (C3, C4)
  - **E5** Spike OneDrive y decisión (C8)
  - **E6** Artefacto HTML/PDF por caso (C5, si Q-05 lo aprueba)
  E1 y E2 ya entregan el valor central del pedido; E5 y E6 son desacoplables.
- **Siguiente paso:** decidir Q-06, Q-11, Q-12, Q-14 y cerrar Q-02 (tope) y Q-10
  (consolidación de código) → `/intake` →
  `work/features/<fecha>-v4-azure-import-enriquecimiento-inicial/` → CP1–CP3 con ADR de
  Q-14. Cotización: ver sección 24.

## 22. Aprobacion Del Product Owner

**Decision del PO:** APROBADA
**Aprobado por (nombre y rol):** Roger GV, solicitante y coordinador — asume la aprobación de esta iniciativa (la designación de Estrella en D-05 queda superada para esta historia por decisión del propio solicitante)
**Fecha de aprobacion:** 2026-12-03
**Evidencia de aprobacion (cita y canal):** «ya cierra la iniciativa yo la apruebo» — sesión Claude Code, 2026-12-03
**Version aprobada:** v5

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-03 | Creacion | Descubrimiento: replicar el pipeline Alvaro→enrich/sfa como paso automático post-importación Azure en V4 |
| v2 | 2026-12-03 | Decisiones del solicitante: Q-01 y Q-03 respondidas, Q-02 parcial; nuevos componentes C6 (dashboard de configuración CRUD con allowlist), C7 (indicadores de consumo/tokens), C8 (spike OneDrive); C1 redefinido como bóveda por requerimiento; nuevas Q-11..Q-15; AC-11..AC-14, ESC-10..12, DS-04, BR-09..12 | Respuestas de Roger GV en el chat del 2026-12-03 |
| v3 | 2026-12-03 | Q-11 respondida (allowlist: Rogelio Garcia y Mauricio Solano, correos corporativos registrados); recomendaciones IA detalladas en Q-02 (topes 8 runs/import, 100 runs/día), Q-12 (bóveda en `data/onboarding-v4/vault/`, cuota 100 MB/caso, cifrado de disco, sin llaves dedicadas en fase 1) y Q-14 (worker de análisis documental con skill por formato, perfil de chat intacto, ADR en CP2) — pendientes de confirmación del solicitante/PO | Solicitante pidió recomendación en los puntos 2–4 (chat, 2026-12-03) |
| v4 | 2026-12-03 | Q-02, Q-12 y Q-14 confirmadas («si documenta todo»); se abre la feature CP0 `work/features/2026-12-03-v4-azure-import-enriquecimiento-inicial/` | Confirmación del solicitante en el chat del 2026-12-03 |
| v5 | 2026-12-03 | Readiness LISTA y aprobación registrada (sección 22); E1–E6 publicadas en producción (release `01bb5794`) y UAT con el caso real `795af1bf` (ticket Azure 3567) | Aprobación del solicitante en el chat del 2026-12-03 |

## 24. Estimacion Para Cotizacion

**Modo:** con IA y harness (Ecosistema 360). **Fecha:** 2026-12-03.
**Base:** historia v2, `Readiness: EN REVISION`. Bloqueantes abiertos al estimar: Q-06,
Q-11, Q-12, Q-14 (abiertas) y Q-02, Q-10 (parciales) = **6 puntos bloqueantes**.
Sin tarifas: solo horas (datos comerciales no autorizados en el repo).

### Inventario de cambios estimado

| Componente | Cambio | Evidencia |
|---|---|---|
| Backend V4 | Bóveda por requerimiento (almacenamiento, hash, versión) + job de ingesta/extracción | C1; AC-03, AC-04, AC-11, AC-14; ESC-01/02/10 |
| Backend V4 | Disparo automático `azure-imported` idempotente + refresh | C2; AC-01, AC-07, AC-09; ESC-05/07 |
| Backend V4 | Entidad de configuración + API CRUD + allowlist en servidor | C6; AC-12, BR-10; ESC-11 |
| Backend V4 + broker | Registro de tokens/duración por run + agregación + API de consulta | C7; AC-13, BR-11; ESC-12 |
| Backend V4 | Brief del caso versionado + inclusión en captura de contexto | C3; AC-06; ESC-04 |
| IA / skills Hermes | Ajuste gap-analysis/brief + análisis por formato (ADR Q-14) | C4; AC-02, AC-06, BR-12 |
| Frontend V4 | Dashboard de configuración (CRUD presets, flag, modo) | C6; ESC-11 |
| Frontend V4 | Sección de indicadores (fila por import, detalle colapsable, agregados) | C7; ESC-12 |
| Frontend/Backend | Generador HTML/PDF por caso tras SSO | C5; AC-10; ESC-08 |
| Infra | Ruta de bóveda en VPS, cuotas, backups, permisos | NFR-06; Q-12 |
| Spike | OneDrive/Graph sobre CP0 SharePoint-context + decisión | C8; Q-13 |
| QA / Docs / Gestión | Suite ESC-01..12, UAT ESC-09, manual, runbook, despliegue con drenado de jobs | Secciones 12, 19, 20 |

### Desglose (horas; PERT = (O + 4P + Pe) / 6)

| # | Actividad | Rol | O | P | Pe | PERT | Nota |
|---|---|---|---|---|---|---|---|
| 1 | Refinamiento CP1–CP2 + ADR Q-14 | PM/Arquitectura | 6 | 10 | 14 | 10.0 | Decisiones humanas, no acelera IA |
| 2 | E1: módulo de bóveda (almacenamiento, metadatos, versiones) | Backend | 8 | 12 | 18 | 12.3 | |
| 3 | E1: job de ingesta + extracción + fuentes citables | Backend | 8 | 12 | 18 | 12.3 | Reutiliza extractor existente |
| 4 | E1: VPS (ruta, cuotas, backups, permisos) | Infra | 4 | 6 | 9 | 6.2 | |
| 5 | E2: disparo automático + idempotencia + refresh | Backend | 6 | 9 | 13 | 9.2 | |
| 6 | E2: configuración (entidad, CRUD, allowlist servidor) | Backend | 6 | 9 | 13 | 9.2 | |
| 7 | E2: dashboard de configuración (UI CRUD) | Frontend | 8 | 12 | 18 | 12.3 | |
| 8 | E3: registro de consumo por run + agregación + API | Backend | 8 | 12 | 18 | 12.3 | Toca broker/worker |
| 9 | E3: sección de indicadores (UI) | Frontend | 6 | 10 | 15 | 10.2 | |
| 10 | E4: brief del caso + captura de contexto | Backend | 6 | 10 | 15 | 10.2 | |
| 11 | E4: skills por formato + ajuste gap-analysis/brief | IA | 6 | 10 | 16 | 10.3 | Pe 1.6×P: el tope de 16 KB puede forzar rediseño de skills |
| 12 | E5: spike OneDrive (timebox) + decisión documentada | Backend | 6 | 8 | 10 | 8.0 | Timebox fijo |
| 13 | E6: generador HTML/PDF por caso + ruta SSO | Frontend/Backend | 8 | 12 | 18 | 12.3 | Patrón `build.py` existente |
| 14 | Pruebas automatizadas ESC-01..12 (desde escenarios) | QA/Backend | 8 | 12 | 18 | 12.3 | Generadas desde el expediente |
| 15 | QA validación + evidencia en staging | QA | 4 | 6 | 9 | 6.2 | Incluye smokes Hermes acotados |
| 16 | UAT ESC-09 con PO | PO + equipo | 6 | 8 | 12 | 8.3 | Humano, no acelera IA |
| 17 | Documentación (manual, runbook, tech-reference) | Tech writer/IA | 3 | 5 | 8 | 5.2 | Con `/document` |
| 18 | Despliegue (drenado de jobs, deploy, smokes, rollback) | Infra/Backend | 4 | 6 | 9 | 6.2 | Runbook existente |
| 19 | Gestión y coordinación (aprobaciones, seguimiento) | PM | 6 | 9 | 13 | 9.2 | |
| | **Totales** | | **117** | **178** | **264** | **182.2** | |

### Contingencia y totales

- **PERT total:** 182.2 h
- **Contingencia (modo IA):** 10 % base + 1 % × 6 bloqueantes = **16 %** → 29.1 h
- **Total con contingencia:** **≈ 211 h**
- **Rango (sin contingencia):** 117 h (optimista) – 264 h (pesimista)

### Condiciones de la cotizacion

**Supuestos (mueven el esfuerzo si caen):**

1. La extracción reutiliza el extractor actual tal cual (formatos de la lista común; sin
   OCR nuevo, sin `pptx`/`doc`) — supuesto de la sección 4 / Q-15.
2. El código de `src/onboarding-v4/` se consolida en una base versionada antes de CP3
   (Q-10); la estimación no incluye resolver divergencias de ramas.
3. Volumen de importaciones bajo (sin migraciones masivas) — supuesto Q-08; no se
   construye cola externa.
4. El análisis por formato se resuelve con el patrón broker/worker existente (recomendación
   Q-14); un contrato Hermes nuevo desde cero no está incluido.
5. OneDrive es solo spike + decisión (E5); la implementación va en su propia feature.
6. La allowlist vive en configuración de runtime con identidades provistas (Q-11); no se
   construye administración de usuarios.
7. Costo de inferencia de smokes/staging acotado por el tope que se fije en Q-02.

**Exclusiones:** implementación OneDrive/SharePoint completa; `pptx`/`doc` legado; OCR
adicional; cambios del lado Azure DevOps; cifrado en reposo con gestión de llaves dedicada
(si Q-12 lo exige, se re-estima); migración de casos históricos a la bóveda.

**Riesgos que cambian el precio:** Q-14 resuelto como contrato Hermes nuevo (+20–40 h);
Q-12 con cifrado/llaves dedicado (+8–16 h); consolidación de ramas con divergencias
(+impredecible, re-estimar); demanda de `pptx`/`doc` en fase 1 (+6–12 h).

**Re-estimar si:** cae cualquiera de los supuestos 1–4, el PO amplía C8 a implementación,
o la UAT exige calidad de expediente superior al criterio de ESC-09 (requiere ciclo de
afinación de prompts adicional).

**Validez:** 30 días (hasta 2027-01-02), sujeta a cierre de Q-06, Q-11, Q-12 y Q-14.

### Duracion estimada

Equipo: 1 Backend (lead, ~70 %), 1 Frontend (~40 %), QA (~25 %), Infra puntual, PM/PO para
decisiones y UAT. Calendario: **6–7 semanas** — E1+E2 (sem. 1–3), E3+E4 (sem. 3–5), UAT +
despliegue (sem. 5–6), E5+E6 desacoplables (sem. 6–7). Arranque condicionado al cierre de
los bloqueantes y a la consolidación de la base de código (Q-10).

### Resumen para el PO

- **Rango:** 117–264 h; esperado **≈ 211 h** con contingencia del 16 %. **6–7 semanas**.
- **Entrega de valor temprana:** E1 (bóveda) + E2 (disparo automático + configuración) ya
  cumplen el pedido central; E5 (OneDrive) y E6 (HTML/PDF) son desacoplables.
- **Preguntas cuya respuesta cambia el número:** Q-14 (arquitectura del análisis por
  formato), Q-12 (cifrado de la bóveda), Q-10 (estado real de la base de código), Q-02
  (tope de inferencia), Q-15 (formatos extra).
- Una estimación no aprueba alcance ni autoriza desarrollo: faltan historia LISTA y
  aprobación del PO (sección 22).
