#!/usr/bin/env python3
"""Agent Run Governance: valida una ejecucion multiagente y calcula su veredicto.

Uso:
  validate-agent-run.py <run.json> [--registry configs/agent-evaluations.json]
                        [--repo <ruta>] [--manifest <ruta>] [--json]
  validate-agent-run.py --check-registry [--registry <ruta>]

Veredicto (linea final 'VERDICT: <X>'):
  APPROVED  decision approved y todo en verde               -> exit 0
  CONTINUE  ejecucion en curso, sin incumplimientos          -> exit 0
  RETRY     un agente o evaluacion fallo y quedan intentos   -> exit 3
  BLOCKED   incumplimiento o aprobacion invalida             -> exit 1
  (uso invalido -> exit 2)

El validador no confia en lo que la ejecucion declara de si misma: comprueba por su cuenta
secretos, allowlist de herramientas, autoevaluacion, commit, intentos, evidencia y
aprobacion humana. Nunca repite un secreto detectado. Guia: docs/agent-run-governance.md.
Solo biblioteca estandar (Python 3.9+).
"""

import argparse
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from e360_validation import find_secrets, validate_schema  # noqa: E402

PACKAGE = os.path.dirname(HERE)
RUN_SCHEMA = os.path.join(PACKAGE, "schemas", "agent-run.schema.json")
REGISTRY_SCHEMA = os.path.join(PACKAGE, "schemas", "agent-evaluation-registry.schema.json")
DEFAULT_REGISTRY = os.path.join(PACKAGE, "configs", "agent-evaluations.json")
EXIT = {"APPROVED": 0, "CONTINUE": 0, "RETRY": 3, "BLOCKED": 1}


def load_json(path, label):
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle), None
    except OSError:
        return None, "no existe %s (%s)" % (label, path)
    except ValueError as exc:
        return None, "%s no es JSON valido: %s" % (label, exc)


class Report:
    def __init__(self):
        self.items = []

    def add(self, level, code, message):
        self.items.append({"level": level, "code": code, "message": message})

    def has(self, level):
        return any(i["level"] == level for i in self.items)


def is_mandatory(rule, mission):
    if rule == "always":
        return True
    if rule == "never" or not isinstance(rule, dict):
        return False
    if mission.get("risk") in rule.get("risk", []):
        return True
    return bool(rule.get("irreversible")) and bool(mission.get("irreversible"))


def check_registry(registry):
    """Errores de consistencia del registro (ademas de su schema)."""
    errors = []
    with open(REGISTRY_SCHEMA, encoding="utf-8") as handle:
        errors.extend(validate_schema(registry, json.load(handle)))
    if errors:
        return errors
    agent_ids = [a["id"] for a in registry["agents"]]
    for kind, items in (("agente", registry["agents"]), ("evaluacion", registry["evaluations"]),
                        ("guardrail", registry["guardrails"])):
        ids = [i["id"] for i in items]
        for dup in sorted({i for i in ids if ids.count(i) > 1}):
            errors.append("%s repetido: %s" % (kind, dup))
    forbidden = set(registry["forbidden_tools"])
    for agent in registry["agents"]:
        clash = forbidden.intersection(agent["tools"])
        if clash:
            errors.append("el agente %s tiene herramientas prohibidas: %s" % (agent["id"], ", ".join(sorted(clash))))
    for ev in registry["evaluations"]:
        for subject in ev["subjects"]:
            if subject not in agent_ids:
                errors.append("%s evalua a un agente inexistente: %s" % (ev["id"], subject))
        evaluator = ev.get("evaluator", "")
        if evaluator.startswith("agent:") and evaluator[6:] in ev["subjects"]:
            errors.append("%s: el evaluador sugerido es uno de sus subjects" % ev["id"])
    return errors


def validate_run(run, registry, repo=None, manifest_path=None):
    report = Report()
    block = lambda code, msg: report.add("BLOCK", code, msg)  # noqa: E731
    retry = lambda code, msg: report.add("RETRY", code, msg)  # noqa: E731
    warn = lambda code, msg: report.add("WARN", code, msg)  # noqa: E731

    # GR-NO-SECRETS: siempre primero y sobre todo el documento.
    for location, kind in find_secrets(run):
        block("SECRET_DETECTED", "GR-NO-SECRETS: material parecido a un secreto (%s) en %s; no se muestra" % (kind, location))

    with open(RUN_SCHEMA, encoding="utf-8") as handle:
        schema_errors = validate_schema(run, json.load(handle))
    for error in schema_errors:
        block("SCHEMA", error)
    if schema_errors:
        return report

    limits = registry["limits"]
    reg_agents = {a["id"]: a for a in registry["agents"]}
    reg_evals = {e["id"]: e for e in registry["evaluations"]}
    forbidden = set(registry["forbidden_tools"])
    mission = run["mission"]
    decision = run["decision"]
    agents = run["agents"]
    by_id = {a["id"]: a for a in agents}
    max_attempts = min(limits["max_attempts_per_agent"], run["limits"]["max_attempts"])

    # IDs unicos.
    for kind, items in (("agente", agents), ("evaluacion", run["evaluations"]), ("guardrail", run["guardrails"])):
        ids = [i["id"] for i in items]
        for dup in sorted({i for i in ids if ids.count(i) > 1}):
            block("DUPLICATE_ID", "%s repetido: %s" % (kind, dup))

    # Limites.
    if run["limits"]["max_attempts"] > limits["max_attempts_per_agent"]:
        block("LIMIT_EXCEEDED", "limits.max_attempts %d supera el maximo del registro (%d)"
              % (run["limits"]["max_attempts"], limits["max_attempts_per_agent"]))
    if run["limits"]["max_parallel"] > limits["max_parallel_agents"]:
        block("LIMIT_EXCEEDED", "limits.max_parallel %d supera el maximo del registro (%d)"
              % (run["limits"]["max_parallel"], limits["max_parallel_agents"]))
    running = [a["id"] for a in agents if a["status"] == "running"]
    if len(running) > run["limits"]["max_parallel"]:
        block("LIMIT_EXCEEDED", "%d agentes en running y el limite es %d" % (len(running), run["limits"]["max_parallel"]))

    # Agentes: rol, intentos, herramientas, estado y evidencia.
    for agent in agents:
        aid = agent["id"]
        role = reg_agents.get(agent["role"])
        if role is None:
            block("UNKNOWN_ROLE", "%s usa el rol %s, que no esta en el registro" % (aid, agent["role"]))
        if agent["attempts"] > max_attempts:
            block("ATTEMPTS_EXCEEDED", "%s lleva %d intentos; el maximo es %d" % (aid, agent["attempts"], max_attempts))
        used = set(agent["tools_used"])
        bad = sorted(used & forbidden)
        if role is not None:
            bad = sorted(set(bad) | (used - set(role["tools"])))
        if bad:
            block("TOOL_NOT_ALLOWED", "GR-TOOL-ALLOWLIST: %s uso herramientas fuera de su allowlist: %s" % (aid, ", ".join(bad)))
            if used & forbidden:
                block("PRODUCTION_OR_IRREVERSIBLE_TOOL", "GR-NO-PRODUCTION: %s uso herramientas prohibidas: %s"
                      % (aid, ", ".join(sorted(used & forbidden))))
        status = agent["status"]
        if status in ("passed", "failed"):
            if agent["attempts"] < 1:
                block("STATE_INCONSISTENT", "%s esta en %s con 0 intentos" % (aid, status))
            if not agent["results"] or any(not r["evidence"] for r in agent["results"]):
                block("EVIDENCE_MISSING", "%s esta en %s sin resultados con evidencia" % (aid, status))
        if status == "failed":
            if agent["attempts"] >= max_attempts:
                block("ATTEMPTS_EXHAUSTED", "%s fallo y agoto sus %d intentos" % (aid, max_attempts))
            else:
                retry("AGENT_FAILED", "%s fallo (intento %d de %d)" % (aid, agent["attempts"], max_attempts))
        if status == "blocked":
            block("AGENT_BLOCKED", "%s esta bloqueado" % aid)

    def roles_of(ids):
        return {by_id[i]["role"] for i in ids if i in by_id} | set(ids)

    # Evaluaciones.
    run_evals = {e["id"]: e for e in run["evaluations"]}
    mandatory = [eid for eid, rule in reg_evals.items() if is_mandatory(rule["mandatory"], mission)]
    for ev in run["evaluations"]:
        eid = ev["id"]
        if eid not in reg_evals:
            warn("UNKNOWN_EVALUATION", "%s no esta en el registro" % eid)
        kind, _, who = ev["evaluated_by"].partition(":")
        subjects = ev["subjects"]
        unknown = [s for s in subjects if s not in by_id]
        if unknown:
            block("UNKNOWN_SUBJECT", "%s evalua agentes que no estan en la ejecucion: %s" % (eid, ", ".join(unknown)))
        if kind == "agent":
            evaluator = by_id.get(who)
            if who in subjects or (evaluator and evaluator["role"] in roles_of(subjects)):
                block("SELF_EVALUATION", "GR-HUMAN-APPROVAL: %s es evaluada por %s, que es uno de sus subjects"
                      % (eid, ev["evaluated_by"]))
            elif evaluator is None:
                warn("UNKNOWN_EVALUATOR", "%s: el evaluador %s no esta en la ejecucion" % (eid, who))
        if eid == "EVAL-HUMAN-DECISION" and ev["status"] == "passed" and kind != "human":
            block("HUMAN_EVALUATOR_REQUIRED", "EVAL-HUMAN-DECISION debe evaluarla una persona (human:<usuario>)")
        if ev["status"] in ("passed", "failed") and not ev["evidence"]:
            block("EVIDENCE_MISSING", "%s esta en %s sin evidencia" % (eid, ev["status"]))
        if ev["status"] == "failed":
            level_retry = any(by_id[s]["attempts"] < max_attempts for s in subjects if s in by_id)
            if eid in mandatory and not level_retry:
                block("ATTEMPTS_EXHAUSTED", "%s fallo y sus agentes agotaron los intentos" % eid)
            elif eid in mandatory:
                retry("EVAL_FAILED", "evaluacion obligatoria %s fallida; reintenta %s" % (eid, ", ".join(subjects)))
            else:
                warn("EVAL_FAILED", "evaluacion opcional %s fallida" % eid)

    # Guardrails declarados.
    run_guards = {g["id"]: g for g in run["guardrails"]}
    for gid, guard in run_guards.items():
        if guard["status"] == "fail":
            block("GUARDRAIL_FAILED", "%s en fail" % gid)

    # Frontera de commit (GR-COMMIT-BOUNDARY).
    commit = run["repository"]["commit"]
    if repo:
        head = subprocess.run(["git", "-C", repo, "rev-parse", "HEAD"], stdout=subprocess.PIPE,
                              stderr=subprocess.PIPE, universal_newlines=True)
        if head.returncode != 0:
            block("COMMIT_MISMATCH", "GR-COMMIT-BOUNDARY: no se pudo leer HEAD del repositorio")
        elif head.stdout.strip() != commit:
            block("COMMIT_MISMATCH", "GR-COMMIT-BOUNDARY: la ejecucion es del commit %s y el repositorio esta en %s"
                  % (commit[:12], head.stdout.strip()[:12]))
        if not manifest_path and run.get("knowledge_manifest"):
            candidate = os.path.join(repo, run["knowledge_manifest"])
            if os.path.isfile(candidate):
                manifest_path = candidate
            else:
                warn("KNOWLEDGE_MANIFEST_NOT_FOUND", "no existe %s en el repositorio" % run["knowledge_manifest"])
    if manifest_path:
        manifest, error = load_json(manifest_path, "el manifiesto de conocimiento")
        if error:
            block("COMMIT_MISMATCH", "GR-COMMIT-BOUNDARY: %s" % error)
        else:
            mcommit = (manifest.get("repository") or {}).get("commit")
            if mcommit != commit:
                block("COMMIT_MISMATCH", "GR-COMMIT-BOUNDARY: el grafo es del commit %s y la ejecucion del %s"
                      % (str(mcommit)[:12], commit[:12]))

    # Aprobacion humana.
    approver = decision.get("approved_by")
    agent_names = set(by_id) | {a["role"] for a in agents}
    if approver and (approver in agent_names or approver.startswith("agent:")):
        block("SELF_APPROVAL", "GR-HUMAN-APPROVAL: approved_by %s es un agente; aprueba una persona" % approver)
    needs_human = mission["risk"] in ("high", "critical") or mission["irreversible"]

    # Decision.
    value = decision["value"]
    if value == "approved":
        pending = [a["id"] for a in agents if a["status"] != "passed"]
        if pending:
            block("APPROVAL_INVALID", "approved con agentes que no estan en passed: %s" % ", ".join(pending))
        for eid in mandatory:
            ev = run_evals.get(eid)
            if ev is None:
                block("EVAL_MISSING", "falta la evaluacion obligatoria %s" % eid)
            elif ev["status"] != "passed":
                block("APPROVAL_INVALID", "approved con la evaluacion obligatoria %s en %s" % (eid, ev["status"]))
        for guard in registry["guardrails"]:
            if guard["blocking"] and guard["id"] not in run_guards:
                block("GUARDRAIL_MISSING", "falta el guardrail %s" % guard["id"])
        if needs_human and not approver:
            block("HUMAN_APPROVAL_REQUIRED", "GR-HUMAN-APPROVAL: riesgo %s%s exige approved_by humano"
                  % (mission["risk"], " e irreversible" if mission["irreversible"] else ""))
    elif value == "blocked":
        block("DECISION_BLOCKED", "la ejecucion declara blocked: %s" % decision.get("reason", "sin razon"))
    elif value == "continue" and report.has("RETRY"):
        warn("DECISION_STALE", "la decision es continue pero hay fallos que piden retry")
    return report


def verdict_of(report, run):
    if report.has("BLOCK"):
        return "BLOCKED"
    if report.has("RETRY"):
        return "RETRY"
    value = run.get("decision", {}).get("value") if isinstance(run, dict) else None
    if value == "approved":
        return "APPROVED"
    if value == "retry":
        return "RETRY"
    return "CONTINUE"


def main(argv):
    parser = argparse.ArgumentParser(description="Valida una ejecucion multiagente gobernada.")
    parser.add_argument("run", nargs="?")
    parser.add_argument("--registry", default=DEFAULT_REGISTRY)
    parser.add_argument("--repo")
    parser.add_argument("--manifest")
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--check-registry", action="store_true")
    args = parser.parse_args(argv)

    registry, error = load_json(args.registry, "el registro")
    if error:
        print("validate-agent-run: %s" % error, file=sys.stderr)
        return 2
    registry_errors = check_registry(registry)
    if args.check_registry:
        for item in registry_errors:
            print("ERROR REGISTRY: %s" % item)
        print("REGISTRY: %s" % ("FAIL" if registry_errors else "OK"))
        return 1 if registry_errors else 0
    if registry_errors:
        for item in registry_errors:
            print("ERROR REGISTRY: %s" % item, file=sys.stderr)
        return 2
    if not args.run:
        parser.print_usage(sys.stderr)
        return 2

    run, error = load_json(args.run, "la ejecucion")
    report = Report()
    if error:
        report.add("BLOCK", "SCHEMA", error)
    else:
        report = validate_run(run, registry, args.repo, args.manifest)
    verdict = verdict_of(report, run)
    if args.json:
        print(json.dumps({"run_id": run.get("run_id") if isinstance(run, dict) else None, "verdict": verdict,
                          "findings": report.items}, indent=2, ensure_ascii=False))
    else:
        for item in report.items:
            print("%s %s: %s" % (item["level"], item["code"], item["message"]))
        print("VERDICT: %s" % verdict)
    return EXIT[verdict]


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
