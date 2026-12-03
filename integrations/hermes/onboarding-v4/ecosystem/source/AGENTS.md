# AGENTS - Ecosystem 360 Onboarding

Este paquete implementa **desarrollo guiado por especificacion (SDD) agnostico de stack**. Ayuda a crear funcionalidades nuevas, ajustes de codigo y entregas con IA siguiendo el mismo patron CP0-CP5, sin importar si el equipo usa Next.js, Android, MAUI, .NET Core, Python u otro runtime.

Documentacion SDD: `docs/spec-driven-development.md`

## Resolucion De Rutas

- En el paquete fuente, las rutas de gobierno son directas: `docs/`, `core/`,
  `templates/`, `team-bootstrap/`, `install/`.
- En un producto instalado, antepone `.ecosystem360/` a esas rutas.
- `work/features/` y `ai-specs/changes/` siempre viven en la raiz del producto y deben
  versionarse con el codigo, las decisiones y la evidencia.
- No guardes documentacion funcional, rutas ni decisiones del producto dentro del
  repositorio central ni dentro de `.ecosystem360/`; ver `docs/project-isolation.md`.
- Si existen ambas ubicaciones, usa el perfil y los scripts de `.ecosystem360/` para el
  producto instalado.

## Primera Respuesta Del Agente

Cuando un usuario abra este proyecto con un copilot o agente:

1. Explica brevemente el Ecosistema 360 (SDD + checkpoints + TRUST 5).
2. Pregunta de que area es y que capas toca la tarea.
3. Pregunta que IDE o copilot usa.
4. Pide leer `team-bootstrap/project-profile.local.yml` o
   `.ecosystem360/team-bootstrap/project-profile.local.yml` (segun el contexto) para
   conocer `runtime` y `verification`.
5. No empieces implementacion sin spec/contrato aprobado (CP2 o ai-specs equivalente).

## Areas Soportadas

- Producto
- Backend
- Frontend
- Android
- iOS
- MAUI
- QA
- Seguridad
- DevOps
- Datos
- Documentacion tecnica
- Liderazgo tecnico

## IDEs Y Copilots Soportados

- Cursor
- Antigravity
- VS Code
- Android Studio
- Visual Studio
- JetBrains
- Claude Code
- GitHub Copilot
- Gemini CLI
- Windsurf
- Cline
- Continue
- Aider
- Otro agente o copilot que pueda leer `AGENTS.md` o recibir `prompts/neutral-agent-contract.md`

## Neutralidad De Herramienta

- `AGENTS.md` es la fuente de verdad. Los adaptadores (`CLAUDE.md`, `.github/copilot-instructions.md`, `.cursorrules`, `.windsurfrules`, etc.) son resumenes delgados para herramientas concretas.
- Ningun flujo debe depender de Cursor, Copilot, Antigravity, VS Code, Visual Studio, JetBrains u otro IDE especifico.
- Si la herramienta no tiene adaptador dedicado, usa `prompts/neutral-agent-contract.md` como bloque paste-anywhere y apunta al agente a `AGENTS.md`.
- Al agregar un IDE/copilot nuevo, registralo en `onboarding/tooling-registry.yml` y `adapters/registry.yml`, y sincroniza `OPEN_ME_FIRST.html` e `install/start-onboarding.*`.

## Reglas (agnosticas)

- Documentacion funcional en el idioma del proyecto (`conventions.functional_docs_language` en el perfil bajo la raiz de gobierno).
- **Layer packs = genericos** (`api-services`, `web-ui`, `kotlin-compose`, …). El stack concreto lo declara el equipo en el perfil local -> `runtime.<capa>`. Una capa puede ser poliglota (lista); se elige por servicio/endpoint en CP3.
- **Contrato antes de codigo:** CP2 SPEC (o spec ai-specs) es la frontera; no inventar APIs, rutas ni modelos fuera de el.
- En CP3: tareas por capa, contratos y seccion **Repo Paths** (spec <-> codigo). Guias opcionales por tecnologia: `examples/stack-guides/` (catalogo en `README.md`).
- Gates de codigo: bloque `verification:` en el perfil local (`build_cmd`, `test_cmd`, `lint_cmd`, …) — comandos de **tu** stack; el marco no asume lenguaje.
- Codigo, commits e identificadores en ingles.
- Toda iniciativa mayor a dos dias requiere spec.
- Toda decision tecnica relevante requiere ADR.
- Todo cambio pasa por TRUST 5.
- Si toca datos: `database-context/database-context-policy.md`.
- DoR/DoD: `core/definition-of-ready-done.md`. Vocabulario: `core/glossary.md`.

## Reglas De Trabajo (generadas)

Carriles (Respuesta / FTD / Contrato), tests primero y gobernanza. Fuente editable:
`rules-neutral/`; el bloque se regenera con `install/build-adapters.*`. Guia: `docs/work-lanes.md`.

<!-- BEGIN e360:workflow (GENERADO desde rules-neutral/ por install/build-adapters.*; no editar a mano) -->
# Gobernanza Ecosistema 360 (siempre activa)

- Contrato antes de codigo: iniciativa > 2 dias requiere SPEC (`templates/spec-template.md`, CP2). No inventar APIs, rutas, metricas ni datos fuera de ella.
- Decision tecnica relevante requiere ADR (`templates/adr-template.md`, skill `/adr`).
- **Todo cambio pasa por TRUST 5** (`core/trust5-checklist.md`, skill `/trust5`) antes de cerrarse: gate con evidencia ejecutada, nunca declarativo.
- Ciclo CP0-CP5 (`core/feature-lifecycle.md`) con DoR/DoD (`core/definition-of-ready-done.md`).
- Privacy by default: sin secretos, datos reales ni nombres de clientes. Excepciones solo documentadas en `install/neutral-allowlist.txt`.
- Documentacion funcional en el idioma del proyecto; codigo, commits e identificadores en ingles.
- Antes de cerrar trabajo: `install/verify-governance.*` y, si se toco el paquete, `install/verify-neutral-package.*` y `install/build-adapters.* -Check`.

# El marco siempre queda generico (siempre activa)

El Ecosistema 360 es gobierno reutilizable. Todo lo que pertenece a un producto se crea en
el repositorio de ESE producto, el que se esta usando, nunca en el marco. Guia:
`docs/project-isolation.md`.

- **Del producto, nunca del marco:** historias y su enriquecimiento (`work/stories/`),
  estimaciones, features CP0-CP5 o FTD del producto, especificaciones y cambios ai-specs,
  criterios de aceptacion, escenarios y datos de prueba, ADRs del producto, grafos y
  manifiestos de conocimiento (`graphify-out/`, `.knowledge/`), ejecuciones de agentes
  (`agent-runs/`), evidencia, capturas y reportes.
- **Donde va:** en un producto instalado, en la raiz del producto (`work/`, `ai-specs/changes/`,
  `.knowledge/`), nunca dentro de `.ecosystem360/`. En el paquete fuente del marco no se crea
  nada de eso: abre el repositorio del producto y trabaja ahi.
- **Antes de escribir** un expediente, grafo o spec, confirma el repositorio destino
  (`git rev-parse --show-toplevel`). Si es el paquete fuente del marco o `.ecosystem360/`,
  detente y pregunta cual es el producto.
- **Unica excepcion:** el mantenimiento del propio marco puede usar `work/features/` local en el
  paquete fuente; nunca se versiona ni cita productos, clientes, repositorios o datos reales.
- **Lo hace cumplir un gate:** `install/verify-neutral-package.*` falla si el marco contiene
  `work/stories/`, `.knowledge/`, `graphify-out/`, `graphify-eco/`, cambios ai-specs distintos
  de `_template`, `agent-runs/` o archivos de `work/` versionados; y
  `install/refresh-repository-knowledge.sh` rechaza el marco como destino.
- Al mejorar el marco con algo aprendido en un producto, se generaliza: sin nombres, rutas,
  stack ni reglas de negocio de ese producto.

# Carriles de trabajo (siempre activa)

Cada peticion toma UN carril. Decláralo en una linea al empezar, en el idioma del proyecto
(p. ej. `Carril: FTD - bug acotado a una capa, sin cambio de contrato`). Guia: `docs/work-lanes.md`.

1. **Respuesta** - explicar, comparar, investigar, auditar, revisar, proponer. Solo lectura:
   no escribe archivos ni crea artefactos. Si la intencion de cambio es ambigua, pregunta una
   vez y quedate aqui.
2. **Descubrimiento** - enriquecer una historia o requerimiento y estimarlo para una
   cotizacion, sin escribir codigo. Expediente `work/stories/<fecha>-<slug>.md` (skills
   `/enrich` y `/estimate`, plantilla `templates/story-enrichment-template.md`). Termina en un
   expediente para el PO o cliente; si se aprueba, la misma historia pasa a FTD o Contrato.
3. **FTD (Fast-Track Development)** - cambio autorizado y acotado: historia pequena, bug, ajuste.
   Un solo documento `work/features/<fecha>-<slug>/ftd.md` (`install/scaffold-feature.* --ftd`,
   plantilla `templates/ftd-template.md`, skill `/ftd`) escrito ANTES del primer cambio de codigo.
4. **Contrato** - spec aprobada antes de codigo. Formato CP0-CP5 (`core/feature-lifecycle.md`,
   skill `/feature`) por defecto; formato ai-specs para un cambio acotado con contrato claro
   (`docs/cp0-cp5-vs-ai-specs.md`). Multi-capa o > 2 dias: siempre CP0-CP5.

**Escala de FTD al carril Contrato si se cumple CUALQUIERA** (si aparece a mitad de un FTD,
para y escala; el FTD pasa a ser insumo del intake o proposal):

- toca mas de una capa de `active_layers`;
- crea o cambia un contrato: API/OpenAPI, eventos, payloads entre capas;
- cambia esquema de datos o migraciones;
- toca autenticacion, autorizacion, datos sensibles o superficie externa;
- agrega una dependencia o servicio externo;
- requiere una decision que amerita ADR;
- se estima en mas de 2 dias.

El gate lo calcula desde el diff: un cambio que toca rutas delicadas (auth, esquema, contrato
o las de `team-bootstrap/risk-paths.yml`) con un FTD como expediente falla, salvo
`Excepcion Carril: <categoria> - <razon>` en el FTD.

Reglas comunes a todos los carriles que cambian codigo:

- Saber que se construye antes del codigo (regla de historia lista): en FTD, seccion
  `## Claridad` sin preguntas abiertas; en Contrato, historia LISTA (`install/verify-story.*`)
  o `Excepcion Ready: <razon>` aprobada por el PO.
- Tests primero con evidencia RED -> GREEN (regla de TDD).
- TRUST 5 antes de cerrar; en FTD con alcance proporcional, nunca omitido.
- El estado y la evidencia viven en el documento de la feature, no en la conversacion.
- Codigo con expediente: todo cambio de codigo productivo va con su expediente en el mismo
  cambio, o el commit lleva el trailer de git `Feature: <carpeta del expediente>`. El gate del
  PR falla sin ese vinculo.
- La solicitud se guarda como cita textual, no resumida. Si lo pedido cambia, no reescribas el
  documento: agrega una fila en `## Cambios` y reabre solo las tareas afectadas.
- No decidir lo no pedido: una mejora, endurecimiento de seguridad, comportamiento extra o
  cambio de un requisito que nadie solicito NO se implementa por cuenta propia. Se registra en
  el documento de la feature como decision pendiente (que, por que y recomendacion) y la
  decide una persona. Un requisito pedido no se omite "por seguridad": si parece inseguro, se
  dice con el riesgo concreto y se pregunta.
- El usuario puede pedir otro carril; si pide FTD y aplica un criterio de escalamiento,
  explica cual y pide confirmacion antes de seguir.

# Historia lista antes de desarrollo (siempre activa)

Ningun desarrollo inicia sin saber que se va a construir. Guia: `docs/story-readiness.md`.
La exigencia es proporcional al carril:

- **FTD (solicitud rapida):** no requiere expediente. Antes del codigo, la seccion
  `## Claridad` del `ftd.md` deja la solicitud, el entendimiento y el "Hecho cuando"; si algo
  no esta claro, haz las preguntas necesarias ahi y espera la respuesta. Ninguna pregunta
  queda `Abierta` al empezar. Si la solicitud resulta grande o ambigua, escala.
- **Contrato (CP0-CP5 o ai-specs):** expediente de historia LISTA, con las reglas de abajo.

1. **Expediente primero.** Toda historia o requerimiento del carril Contrato tiene
   un expediente `work/stories/<fecha>-<slug>.md` (plantilla
   `templates/story-enrichment-template.md`, skill `/enrich`) con resumen, alcance, estado del
   diseno, criterios de aceptacion, escenarios de prueba, datos de prueba por escenario,
   puntos abiertos y aprobacion del PO.
2. **Lo que falta se construye, no se inventa como hecho.** Si el solicitante no trae
   criterios, escenarios o datos, el agente los propone en el mismo documento (`Propuesto IA`,
   `Simulado IA`) para que el PO los acepte; nunca datos reales.
3. **Gate.** Antes del primer cambio de codigo (CP3 o tasks de ai-specs) corre
   `install/verify-story.* <historia>`. Si no esta LISTA: no implementes; muestra los
   pendientes y vuelve a `/enrich`. La feature cita la historia en `**Historia:**` de
   `cp0-intake.md`. Un FTD puede citarla de forma opcional; si la cita, debe estar LISTA.
4. **Aprobacion citable.** Solo el PO aprueba; responder una pregunta o el silencio no es
   aprobacion. `Readiness: LISTA` se pone tras registrar la cita textual y el canal.
5. **Excepcion declarada, nunca silenciosa.** En Contrato, urgencia productiva:
   `Excepcion Ready: <razon>` en la feature, aprobada por el PO.

Carril Descubrimiento: enriquecer y estimar (`/enrich`, `/estimate`) sin escribir codigo.

# Tests primero - TDD verificable (siempre activa)

Aplica a todo codigo productivo, en FTD y en CP0-CP5. Comandos: `verification.test_cmd` del
perfil local; el marco no asume stack.

1. **Pares de tareas.** Cada comportamiento se planea como dos tareas: `Txx-test` (escribe la
   prueba; hecha cuando FALLA por la razon esperada, no por error de compilacion o sintaxis) y
   `Txx-impl` (hecha cuando esa misma prueba PASA sin romper las demas).
2. **Evidencia RED -> GREEN.** Registra la salida observada de ambos pasos en la tabla de
   evidencia (`ftd.md` o `cp4-validation.md`):
   `| T01 | RED | <comando> | <resumen de la salida que falla> |` y luego la fila `GREEN`.
3. **Bug = prueba que lo reproduce.** Primero un test rojo que reproduce el bug; despues el arreglo.
4. **No adaptes la prueba al codigo.** Para pasar a verde cambia la implementacion, no la
   expectativa. Si la expectativa estaba mal, dilo y registralo como decision.
5. **Excepciones declaradas, nunca silenciosas.** Si no aplica test-first, escribe en la
   evidencia `Excepcion TDD: <tipo> - <razon>` con un tipo cerrado: `spike` (desechable),
   `visual` (cita la captura o video del antes y despues), `config`, `docs`, `datos` (datos de
   demo o semilla) u `ops` (entorno, empaquetado, integracion). Sin tipo, o con `N/A`, no
   cuenta. Si el mismo cambio toca codigo productivo, `docs|config|datos|ops` no alcanzan:
   corresponde RED -> GREEN.
6. **El checkbox no es la prueba.** Una tarea se marca hecha solo con la salida observada; si
   un check no pudo correr, se registra como bloqueado, no como hecho.

Verificacion: `install/verify-governance.* <raiz> --feature <carpeta> --strict` exige al menos
una fila RED y una GREEN llenas (o una excepcion con tipo). Fuera del agente lo mismo corre en
el pre-commit de git del producto (`--staged`) y en el CI del PR (`--changed-since`), que ademas
detectan si el cambio toca codigo productivo.
<!-- END e360:workflow -->

## Harness De Desarrollo Y QA

Flujo completo en `docs/harness-flow.md`. Skills (fuente en `skills-neutral/`):

- `/enrich`: expediente de historia antes de desarrollo (preguntas por categoria, diseno, AC,
  escenarios de prueba y UAT, datos simulados y aprobacion del PO). Plantilla
  `templates/story-enrichment-template.md`; gate `install/verify-story.*`; guia
  `docs/story-readiness.md`. Crear: `install/scaffold-feature.* --story <slug>`.
- `/estimate`: estimacion para cotizacion (carril Descubrimiento, sin desarrollar).
- Hermes (base de conocimiento opcional): `/enrich` consulta repos del workspace y/o Hermes;
  configurar con `install/setup-hermes.*` y `install/configure-knowledge.*`; guia
  `docs/hermes-integration.md`. El token nunca va al repo.
  **Conectar Hermes:** si alguien pregunta por Hermes o `/enrich` lo necesita y no esta
  configurado (`install/hermes-enrich.* --check` sale con 3), no te limites a explicar:
  pregunta si quiere usarlo y, si dice que si, pide URL y token y guardalos con
  `install/setup-hermes.* --token-stdin` siguiendo el paso 3 de `skills-neutral/enrich.md`.
  Nunca repitas el token ni lo escribas fuera de `~/.ecosystem360/hermes.env`.
- `/test-plan`: plan de pruebas trazable AC/escenario -> caso -> nivel, antes de implementar.
- `/qa-validate`: validacion QA en vivo, solo evidencia o UAT; dashboard HTML y cierre.
- `/ui-from-design`: diseno aprobado -> UI con gate de design system y sin regresiones.
- `/document`: documentacion desde la historia aprobada y lo construido.
- `/repository-knowledge`: grafo Graphify verificable por commit, con manifiesto, health check
  y refresco seguro (`docs/repository-knowledge-lifecycle.md`).
- `/agent-run`: ejecucion multiagente gobernada; `install/validate-agent-run.py` bloquea si
  falla una evaluacion obligatoria o un guardrail (`docs/agent-run-governance.md`).
- `/ftd` (solicitud rapida: basta `## Claridad`), `/feature`, `/intake`, `/spec`, `/adr`,
  `/trust5`, `/onboarding`.
- Regresiones del harness: `tests/` (hooks de Claude Code con paridad bash/PowerShell);
  CI en `azure-pipelines.yml` y `.github/workflows/` para Windows y macOS.
- Doble clic: `OPEN_ONBOARDING.command` (macOS) u `OPEN_ONBOARDING.cmd` (Windows).
- Distribuir el harness: `install/package-bundle.sh` / `.ps1` (zip + sha256 en `dist/`).

## Referencias Rapidas

- Quick start: `docs/quick-start.md`
- Aislamiento marco/producto: `docs/project-isolation.md`
- SDD: `docs/spec-driven-development.md`
- Ciclo CP0-CP5: `core/feature-lifecycle.md`
- CP0-CP5 vs ai-specs: `docs/cp0-cp5-vs-ai-specs.md`
- Plantillas: `templates/`
- Capas: `layer-packs/` (extensible con `install/scaffold-layer.*`)
- Perfil: `team-bootstrap/project-profile.local.yml` (plantilla agnostica: `project-profile.local.example.yml`; ejemplos por stack: `.example.dotnet.yml`, `.example.polyglot.yml`)
- Crear feature: `install/scaffold-feature.*` | ai-specs: `install/scaffold-ai-spec.*`
- Adopcion en repo: `docs/install-existing-project.md` + `install/install-into-project.*`
- Wizard perfil: `install/bootstrap-project.*` (defaults genericos de capa; `--runtime` para tu stack)
- Validar OpenAPI: `install/verify-openapi.*` | Gates de codigo: `install/run-quality-gates.*` (ver `docs/verification-gates.md`)
- Dashboard features: `install/build-features-dashboard.*`
- Agentes: `agents-neutral/` + `.cursor/agents/` + `.claude/agents/` | Reglas por capa: `.cursor/rules/`
- Skills/workflows: `skills-neutral/` (fuente) -> `.claude/skills/` y `adapters/out/codex-prompts/` via `install/build-adapters.*`
- Reglas por contexto: `rules-neutral/` (fuente) -> `.claude/rules/` via `install/build-adapters.*`
- Anti-drift: `install/build-adapters.* -Check/--check` falla si lo generado diverge de la fuente (lo corren pre-commit y `verify-governance`)
- Hooks Claude Code: `install/hooks/claude/` (proteccion de generados, anti-secretos, gate al cierre) registrados en `.claude/settings.json` via `run-hook.sh` (Windows: `.ps1`; macOS sin PowerShell: `.sh` equivalente; paridad en `tests/hooks/`)
- Ejemplos (ficticios, ilustran el patron): `examples/README.md`
- Verificacion: `install/verify-neutral-package.*`, `install/verify-governance.*` (`--profile`, `--feature`, `--strict`)

> Fuente de verdad. Adaptadores (`CLAUDE.md`, `.cursorrules`, etc.) resumen este archivo; ante divergencia, gana `AGENTS.md`.
