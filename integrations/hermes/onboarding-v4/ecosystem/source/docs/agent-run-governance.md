# Gobierno de ejecuciones multiagente (Agent Run)

Varios agentes especializados trabajan en paralelo sobre una mision. Cada ejecucion queda en
un registro `RUN-*.json` y un script calcula si puede aprobarse. Lo que el agente dice de su
propio trabajo no basta.

Skill: `/agent-run` (`skills-neutral/agent-run.md`). Ejemplo completo:
`examples/agent-run/run-approved.example.json`.

## Piezas

| Pieza | Rol |
|---|---|
| `schemas/agent-run.schema.json` | Contrato de una ejecucion (v1.0) |
| `schemas/agent-evaluation-registry.schema.json` | Contrato del registro |
| `configs/agent-evaluations.json` | Agentes, evaluaciones, guardrails, allowlist y limites |
| `install/validate-agent-run.py` | Validador y veredicto |
| `tests/agents/test-agent-run.sh` | Regresion |

## Ejecucion

Campos: `run_id`, `mission` (resumen, `risk`, `checkpoint`, `irreversible`), `requested_by`,
`repository` (nombre, rama, commit), `knowledge_manifest`, `limits`, `agents`,
`evaluations`, `guardrails` y `decision`.

- Estado de agente: `queued`, `running`, `passed`, `failed`, `blocked`.
- Decision: `continue`, `retry`, `blocked`, `approved`.
- Evaluador: `agent:<id>`, `script:<ruta>` o `human:<usuario>`.

## Agentes iniciales

| Rol | Proposito | CP | Herramientas |
|---|---|---|---|
| `context` | Mision, alcance, repo, rama y commit | CP0-CP1 | read, search, git-read |
| `repository-knowledge` | Grafo refrescado y sano | CP1 | read, git-read, graphify, knowledge-health |
| `architecture` | Limites e impacto sobre el grafo | CP2 | read, search, graphify-query |
| `security-data` | Clasificacion, secretos, permisos, retencion | CP2, CP4 | read, search, secret-scan |
| `test` | Criterios, casos y ejecucion de pruebas | CP2-CP4 | read, search, test-run, write-tests |
| `qa-evidence` | Evidencia consolidada y evaluacion de otros | CP4-CP5 | read, test-run, report |

Los roles son genericos. La especializacion por stack llega delegando en los agentes de
`agents-neutral/` o en el layer pack del proyecto (campo `specialists` del registro). Un
mismo rol puede tener varias instancias con ids distintos, por ejemplo una por capa.

Prohibidas para todos (`forbidden_tools`): `git-push`, `git-merge`, `git-commit`, `deploy`,
`release`, `credential-change`, `secret-read`, `production-write`, `database-write`.

## Evaluaciones minimas

| Id | Obligatoria | Verifica |
|---|---|---|
| `EVAL-CONTEXT-COMMIT` | siempre | Repositorio y grafo en el mismo commit |
| `EVAL-GRAPH-HEALTH` | siempre | Nodos, relaciones, frescura y referencias |
| `EVAL-SECURITY-DATA` | siempre | Clasificacion, secretos, permisos, herramientas y retencion |
| `EVAL-TEST-EVIDENCE` | siempre | Criterios, casos y resultados de pruebas |
| `EVAL-HUMAN-DECISION` | riesgo high/critical o irreversible | Aprobacion humana (`human:<usuario>`) |

## Guardrails minimos

| Id | Lo comprueba |
|---|---|
| `GR-READONLY-SOURCE` | `install/refresh-repository-knowledge.sh` (huella de la fuente) |
| `GR-NO-SECRETS` | Validador: escanea todo el registro |
| `GR-COMMIT-BOUNDARY` | Validador con `--repo` y/o `--manifest` |
| `GR-NO-PRODUCTION` | Validador: herramientas prohibidas |
| `GR-HUMAN-APPROVAL` | Validador: `approved_by` humano, sin autoaprobacion |
| `GR-TOOL-ALLOWLIST` | Validador: herramientas por rol |

## Reglas del validador

`python3 install/validate-agent-run.py <RUN.json> [--repo <repo>] [--manifest <ruta>] [--json]`

| Regla | Codigo | Efecto |
|---|---|---|
| Secretos o material parecido a tokens | `SECRET_DETECTED` | BLOCKED (no se repite el valor) |
| Fuera del schema (estado, decision, campos) | `SCHEMA` | BLOCKED |
| IDs repetidos | `DUPLICATE_ID` | BLOCKED |
| Mas de 3 intentos o limites del registro | `ATTEMPTS_EXCEEDED`, `LIMIT_EXCEEDED` | BLOCKED |
| Herramienta fuera de la allowlist o prohibida | `TOOL_NOT_ALLOWED` | BLOCKED |
| Resultado o evaluacion sin evidencia | `EVIDENCE_MISSING` | BLOCKED |
| Agente evaluado por si mismo | `SELF_EVALUATION` | BLOCKED |
| `approved_by` es un agente | `SELF_APPROVAL` | BLOCKED |
| Commit distinto del repo o del grafo | `COMMIT_MISMATCH` | BLOCKED |
| Guardrail en `fail` | `GUARDRAIL_FAILED` | BLOCKED |
| Agente o evaluacion obligatoria fallida con intentos | `AGENT_FAILED`, `EVAL_FAILED` | RETRY |
| ... sin intentos | `ATTEMPTS_EXHAUSTED` | BLOCKED |
| `approved` con agentes no `passed`, evaluacion obligatoria pendiente/fallida/ausente o guardrail ausente | `APPROVAL_INVALID`, `EVAL_MISSING`, `GUARDRAIL_MISSING` | BLOCKED |
| `approved` con riesgo high/critical o irreversible sin `approved_by` | `HUMAN_APPROVAL_REQUIRED` | BLOCKED |

Veredicto y salida: `APPROVED` o `CONTINUE` (0), `RETRY` (3), `BLOCKED` (1), uso (2).
`--check-registry` valida el registro: schema, ids unicos, subjects existentes, sin
herramientas prohibidas y evaluador sugerido distinto de sus subjects.

## Integracion con CP0-CP5

| Checkpoint | En la ejecucion |
|---|---|
| CP0 | Registrar mision, owner (`requested_by`), riesgo y alcance (`mission.scope`) |
| CP1 | `context` + `repository-knowledge`: repo, commit y Graphify; `EVAL-CONTEXT-COMMIT`, `EVAL-GRAPH-HEALTH` |
| CP2 | `architecture`, `security-data`, `test`: arquitectura, datos, seguridad, UX y plan de pruebas |
| CP3 | Implementacion controlada (fuera de esta ejecucion o con un rol que escriba solo en el alcance) |
| CP4 | `test`, `qa-evidence`, `security-data`: `EVAL-TEST-EVIDENCE`, `EVAL-SECURITY-DATA`, QA y UAT |
| CP5 | `EVAL-HUMAN-DECISION`, `approved_by`, entrega, monitoreo y rollback (`cp5-closure.md`) |

El registro vive junto a la feature: `work/features/<carpeta>/agent-runs/RUN-*.json`, y la
salida del validador se copia a la evidencia de `cp4-validation.md` o del `ftd.md`.

## Extender

Agregar un rol, una evaluacion o un guardrail es editar `configs/agent-evaluations.json` y
correr `python3 install/validate-agent-run.py --check-registry`. Un producto puede tener su
propio registro y pasarlo con `--registry`.
