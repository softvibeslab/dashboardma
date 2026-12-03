# Arquitectura — Onboarding V4

Vista de mantenimiento al 2026-11-27. Los contratos normativos viven en los CP2 de cada feature; la operación exacta de despliegue en [deploy.md](../deploy.md), [context-egress.md](../context-egress.md) y [hermes-chat-operations.md](../hermes-chat-operations.md).

## Servicios y fronteras

```mermaid
flowchart TB
    U[Integrante con cuenta Microsoft] -->|HTTPS| P[Proxy + SSO corporativo<br/>iamobilityappsinc.com]
    P -->|/dashboard/onboarding-v4/| V4[dashboardma-onboarding-v4<br/>Node.js · puerto 4194 · cookie ma_ct_session]
    P -->|/dashboard/equipo/ y /dashboard/people/| PE[dashboardma-people<br/>escritor canónico de áreas]
    P -->|/dashboard/onboarding-v3/| V3[V3 · intacta]
    P -->|/dashboard/onboarding-v2/| V2[V2 · intacta]

    V4 -->|lectura, PAT de solo lectura| AZ[(Azure DevOps<br/>tickets y adjuntos)]
    V4 -->|socket Unix privado + clave| H[Perfil Hermes onboarding-v4<br/>dashboardma-onboarding-v4-hermes.service]
    V4 -->|socket Unix privado| EX[onboarding-v4-extractor<br/>sin red · sin credenciales · 1 trabajo]
    EX -.->|originales en solo lectura| VOL[(Volumen de datos V4<br/>JSON por expediente)]
    V4 --> VOL
    PE -->|directorio derivado versionado<br/>montado solo lectura en V4| V4
    V4 ===|egress controlado por IP<br/>recibo privado| NET[Internet: solo captura de URLs permitidas]
```

Reglas de la frontera:

- **Identidad:** SSO corporativo existente; V4 vincula sesión a identidad configurada por coincidencia exacta de `tid`+`oid`. El archivo de identidades/roles se lee al arrancar (cambiarlo requiere recrear V4); el directorio de áreas se relee en caliente.
- **Azure:** copia/lectura únicamente, con política de importación fija (`ids` o `project`). V4 jamás escribe en Azure.
- **Hermes:** el perfil dedicado `onboarding-v4` (SOUL, conocimiento y 8 skills en `integrations/hermes/onboarding-v4/`) atiende diagnóstico, chat, resumen y enriquecimiento. Presupuestos: 40 KB de contexto real, 2000 tokens/32 KB de salida, ≤3 inferencias, ≤4 herramientas, 60 s por ejecución. El modelo nunca escribe el expediente.
- **Extractor:** lee originales compartidos en solo lectura y devuelve texto/OCR por socket; 512 MiB de memoria, 1 CPU, temporales de 256 MiB, arranque explícito (`restart: no`).
- **Egress:** reglas por IP de contenedor, independientes del filtro de URL de la aplicación; el origen público de V4 y los hosts de `V4_CONTEXT_URL_DENIED_HOSTS` están denegados como destino de captura. Tras reiniciar host/firewall se reaplican con su recibo privado.

## Módulos del servidor V4

| Módulo (`src/onboarding-v4/`) | Responsabilidad |
| --- | --- |
| `server.js`, `runtime-config.js` | Arranque, configuración, SSO, herencia controlada de V3 |
| `store.js`, `model.js` | Persistencia JSON por expediente; versiones, hashes y aceptación funcional |
| `team-directory.js` | Directorio organizativo derivado de People; validación y relectura |
| `question-state.js`, `question-workflow.js`, `question-service.js` | Estados, transiciones y proyección HTTP del flujo de preguntas |
| `diagnosis-contract.js`, `diagnosis-service.js` | Esquema, captura compartible y ejecución del diagnóstico |
| `knowledge-catalog.js` | Ámbito autorizado (RK-001) antes de leer contenido |
| `chat-contract.js`, `chat-service.js`, `chat-store.js` | Conversaciones privadas, chat por pregunta, propuestas aplicables |
| `attachments.js` | Visor y descarga de adjuntos Azure con límites |
| `context-files.js`, `context-url.js`, `context-extractor.js` | Fuentes propias, capturas de URL y puente al extractor |
| `context-graph.js`, `context-state.js`, `context-routes.js` | Grafo de evidencia, selección de contexto y rutas HTTP |
| `proposal-review.js` | Puntos de propuesta por área e incorporación a preguntas |
| `hermes-profile-client.js` | Transporte privado hacia el perfil dedicado |

## Datos y concurrencia

- **Un proceso escritor** y JSON por expediente. Límites: 200 expedientes, 100 versiones funcionales, 200 criterios/preguntas, 1 MiB por solicitud editable; `contextAnalyses` ≤20, `contextJobs` ≤100, adopciones ≤100, historial ≤100 eventos por pregunta. Llegar a un límite devuelve conflicto: **no se borra evidencia silenciosamente**.
- Toda mutación lleva `expectedRevision` + `clientRequestId` (UUID): el mismo ID con igual carga recupera el recibo (idempotencia); una carga distinta produce conflicto. `stale-revision` conserva el borrador del usuario.
- Los trabajos (diagnóstico, extracción, chat) pasan por `queued → in-progress → completed | failed | obsolete`; tras un reinicio los inciertos quedan `interrupted` y **no se repiten solos**.
- La confirmación humana nunca se revierte por un reanálisis fallido.

## Flujo de un diagnóstico (secuencia)

```mermaid
sequenceDiagram
    actor E as Editor
    participant W as V4 web
    participant S as Servidor V4
    participant K as Catálogo de conocimiento
    participant H as Perfil Hermes

    E->>W: Analizar contexto
    W->>S: POST /cases/:id/diagnosis (202, trabajo encolado)
    S->>K: Capturar ámbito autorizado del actor (RK-001 / caseOnly)
    S->>H: Prompt acotado + fuentes seleccionadas
    H-->>S: Estado, hallazgos, candidatos, lecturas reales
    S->>S: Validar: referencias leídas, sin IDs del modelo,<br/>bloqueantes impiden "sufficient"
    S-->>W: Diagnóstico con recibo (inputHash/outputHash)
    E->>W: Incorporar preguntas seleccionadas
    W->>S: adopt(selection) — exige diagnóstico vigente y rol editor
```

## Despliegue y reversión

- Imágenes etiquetadas por commit (`dashboardma-onboarding-v4:<revisión>`); web y extractor del **mismo commit** cuando cambia el runtime.
- Orden de overrides: `deploy/onboarding-v4-context.override.yml` antes de `onboarding-v4-people-directory.override.yml`; servicios Hermes y preview tienen overrides propios en `deploy/`.
- Rito de cada corte (consta en los CP5): drenar trabajos → respaldo privado de datos/configuración → hashes antes/después → cambiar solo V4 → smoke público + rutas autenticadas + preservación de V2/V3/People → registro del recibo en el expediente.
- Rollback: restaurar imagen anterior conservando el volumen; el egress se reaplica con su recibo.

## Decisiones de arquitectura (ADRs)

| ADR | Decisión |
| --- | --- |
| [ADR-001](../../../work/features/2026-11-26-onboarding-v4-team/adr-001-v4-isolation.md) | V4 aislada de V3 con herencia controlada de configuración |
| [ADR-002](../../../work/features/2026-11-26-onboarding-v4-team/adr-002-bounded-documentary-context.md) | Contexto documental acotado |
| [ADR-003](../../../work/features/2026-11-27-onboarding-v4-knowledge-vault/adr-003-hermes-profile-chat.md) | Perfil Hermes dedicado y chat sin escritura directa |
| [ADR-004](../../../work/features/2026-11-27-onboarding-v4-context-questions/adr-004-question-confidence.md) | Confianza de sugerencias y compatibilidad de preguntas |
| [ADR-006](../../../work/features/2026-11-27-onboarding-v4-attachment-viewer/adr-006-authenticated-attachment-reading.md) | Lectura autenticada de adjuntos |
| [ADR-007](../../../work/features/2026-11-27-onboarding-v4-proposal-review/adr-007-proposal-review-points.md) | Puntos de propuesta revisables por área |
| [ADR-008](../../../work/features/2026-11-27-onboarding-v4-proposal-review/adr-008-context-files-and-evidence-graph.md) | Fuentes propias y grafo de evidencia |
| [ADR-009](../../../work/features/2026-11-27-onboarding-v4-proposal-review/adr-009-extractor-runtime.md) | Runtime extractor aislado |

La referencia de componentes, permisos, modelo persistido y errores operativos está en la [referencia técnica](technical-reference.md).
