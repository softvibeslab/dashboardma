#!/usr/bin/env python3
"""Repository Knowledge: manifiesto y health check del grafo de un repositorio.

Subcomandos:
  check           valida manifiesto, commit, arbol, frescura, grafo, conteos y relaciones.
  write-manifest  genera o actualiza <repo>/.knowledge/manifest.json desde git y el grafo.

Uso:
  repository-knowledge-health.py check --repo <ruta> [--manifest <ruta>] [--max-age-days N] [--json]
  repository-knowledge-health.py write-manifest --repo <ruta> --graph <ruta relativa> \
      [--owner X] [--classification C] [--retention-days N] [--retention-policy P] \
      [--max-age-days N] [--tool graphify] [--tool-version V] [--command C] [--forced] \
      [--previous-commit SHA]

Salida de check: 0 sano (puede tener warnings), 1 no sano, 2 uso.
Lineas: 'ERROR <CODIGO>: ...', 'WARN <CODIGO>: ...' y al final 'HEALTH: OK|FAIL'.
Nunca imprime secretos: si los detecta, informa ruta y tipo. Guia:
docs/repository-knowledge-lifecycle.md. Solo biblioteca estandar (Python 3.9+).
"""

import argparse
import datetime
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from e360_validation import find_secrets, parse_datetime, validate_schema  # noqa: E402

SCHEMA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "schemas",
                           "repository-knowledge-manifest.schema.json")
MANIFEST_REL = os.path.join(".knowledge", "manifest.json")
# Relaciones que apuntan a dependencias fuera del repo: un extremo sin nodo es esperado.
EXTERNAL_RELATIONS = {"imports", "imports_from", "import", "depends_on", "requires", "uses_package",
                      "references_external", "includes", "extends_external"}
EXTERNAL_CONTEXTS = {"import", "dependency", "external", "package"}
DEFAULTS = {"classification": "internal", "retention_days": 90, "retention_policy": "regenerable; borrar al vencer",
            "max_age_days": 7}


def git(repo, *args):
    result = subprocess.run(["git", "-C", repo] + list(args), stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, universal_newlines=True)
    if result.returncode != 0:
        return None
    return result.stdout.strip()


def graph_dir_of(graph_rel):
    return os.path.dirname(graph_rel.replace("\\", "/")) or "."


def tree_state(repo, graph_rel):
    """clean|dirty sin contar .knowledge/ ni la carpeta del grafo."""
    excludes = [":(exclude).knowledge"]
    gdir = graph_dir_of(graph_rel)
    if gdir not in (".", ""):
        excludes.append(":(exclude)%s" % gdir)
    out = git(repo, "status", "--porcelain", "--untracked-files=all", "--", ".", *excludes)
    if out is None:
        return None
    return "dirty" if out else "clean"


def is_local_remote(url):
    return bool(url) and "://" not in url and not re.match(r"^[^@/]+@[^:]+:", url) and not re.match(r"^[^/:]+:", url)


def sanitize_remote(url):
    """Quita credenciales, query string y fragmento; una ruta local abrevia el home."""
    if not url:
        return ""
    url = url.strip()
    if is_local_remote(url) or url.startswith("file://"):
        return short_path(url[7:] if url.startswith("file://") else url)
    if "://" in url:
        scheme, rest = url.split("://", 1)
        rest = rest.split("#", 1)[0].split("?", 1)[0]
        host_part, sep, path = rest.partition("/")
        host_part = host_part.rsplit("@", 1)[-1]
        return "%s://%s%s%s" % (scheme, host_part, sep, path)
    match = re.match(r"^[^@/]+@([^:]+):(.*)$", url)  # estilo scp: usuario@host:ruta
    if match:
        return "%s:%s" % (match.group(1), match.group(2).split("?", 1)[0])
    return url.split("?", 1)[0]


def provider_of(remote):
    if not remote or remote.startswith("~") or remote.startswith("/") or re.match(r"^[A-Za-z]:[\\/]", remote):
        return "local"
    low = remote.lower()
    if "dev.azure.com" in low or "visualstudio.com" in low or "/_git/" in low or "azure" in low:
        return "azure-devops"
    for name in ("github", "gitlab", "bitbucket"):
        if name in low:
            return name
    return "other"


def short_path(path):
    path = os.path.normpath(path)
    home = os.path.normpath(os.path.expanduser("~"))
    if home and home != "/" and (path == home or path.startswith(home + os.sep)):
        return "~" + path[len(home):]
    return path


def load_graph(path):
    """Devuelve (nodes, edges, error)."""
    try:
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, ValueError) as exc:
        return None, None, "%s" % exc.__class__.__name__
    if not isinstance(data, dict):
        return None, None, "la raiz no es un objeto"
    nodes = data.get("nodes")
    edges = data.get("links", data.get("edges"))
    if not isinstance(nodes, list) or not isinstance(edges, list):
        return None, None, "faltan las listas 'nodes' y 'links' (o 'edges')"
    return nodes, edges, None


def now_utc():
    return datetime.datetime.now(datetime.timezone.utc)


# ----------------------------------------------------------------------------- check

def run_check(repo, manifest_path, max_age_override):
    findings = []

    def add(level, code, message):
        findings.append({"level": level, "code": code, "message": message})

    repo = os.path.abspath(repo)
    top = git(repo, "rev-parse", "--show-toplevel")
    if top is None:
        add("ERROR", "NOT_A_REPO", "%s no es un repositorio git" % short_path(repo))
        return findings, None
    manifest_path = manifest_path or os.path.join(top, MANIFEST_REL)
    try:
        with open(manifest_path, encoding="utf-8") as handle:
            manifest = json.load(handle)
    except OSError:
        add("ERROR", "MANIFEST_MISSING", "no existe %s; corre install/refresh-repository-knowledge.sh" % MANIFEST_REL)
        return findings, None
    except ValueError:
        add("ERROR", "MANIFEST_INVALID", "el manifiesto no es JSON valido")
        return findings, None

    with open(SCHEMA_PATH, encoding="utf-8") as handle:
        schema = json.load(handle)
    for error in validate_schema(manifest, schema):
        add("ERROR", "MANIFEST_INVALID", error)
    for location, kind in find_secrets(manifest):
        add("ERROR", "SECRET_DETECTED", "material parecido a un secreto (%s) en %s; no se muestra" % (kind, location))
    if not isinstance(manifest, dict):
        return findings, manifest
    repo_info = manifest.get("repository") if isinstance(manifest.get("repository"), dict) else {}
    graph_info = manifest.get("graph") if isinstance(manifest.get("graph"), dict) else {}

    # Commit y rama.
    head = git(top, "rev-parse", "HEAD")
    recorded = repo_info.get("commit")
    if head is None:
        add("ERROR", "NO_HEAD", "el repositorio no tiene commits")
    elif recorded != head:
        add("ERROR", "COMMIT_MISMATCH", "el grafo es del commit %s y el repositorio esta en %s; refresca el grafo"
            % (str(recorded)[:12], head[:12]))
    branch = git(top, "rev-parse", "--abbrev-ref", "HEAD")
    if branch and repo_info.get("branch") and branch != repo_info.get("branch"):
        add("WARN", "BRANCH_MISMATCH", "manifiesto en rama %s, repositorio en %s" % (repo_info.get("branch"), branch))
    if repo_info.get("owner") in ("unassigned", "tbd", "-"):
        add("WARN", "OWNER_UNASSIGNED", "el manifiesto no tiene owner real")

    # Arbol de trabajo.
    graph_rel = graph_info.get("path") or "graphify-out/graph.json"
    current = tree_state(top, graph_rel)
    if current == "dirty":
        add("WARN", "DIRTY_WORKTREE", "hay cambios sin commit fuera de .knowledge/; el grafo puede no reflejarlos")
    if repo_info.get("tree_state") == "dirty":
        add("WARN", "DIRTY_AT_GENERATION", "el grafo se genero con el arbol sucio (--force)")

    # Frescura.
    generated = parse_datetime(manifest.get("generated_at"))
    freshness = manifest.get("freshness") if isinstance(manifest.get("freshness"), dict) else {}
    max_age = max_age_override or freshness.get("max_age_days") or DEFAULTS["max_age_days"]
    if generated is not None:
        age = now_utc() - generated
        if age > datetime.timedelta(days=max_age):
            add("ERROR", "STALE", "el grafo tiene %d dias y el maximo es %d" % (age.days, max_age))
        elif age < datetime.timedelta(hours=-1):
            add("ERROR", "FUTURE_DATE", "generated_at esta en el futuro")

    # Grafo.
    norm = graph_rel.replace("\\", "/")
    if os.path.isabs(norm) or norm.startswith("../") or "/../" in norm:
        add("ERROR", "GRAPH_OUTSIDE_REPO", "graph.path debe ser relativo y dentro del repositorio")
        return findings, manifest
    graph_path = os.path.join(top, norm)
    if not os.path.isfile(graph_path):
        add("ERROR", "GRAPH_MISSING", "no existe %s" % norm)
        return findings, manifest
    nodes, edges, error = load_graph(graph_path)
    if error:
        add("ERROR", "GRAPH_JSON", "%s no es un grafo JSON valido: %s" % (norm, error))
        return findings, manifest
    if not nodes:
        add("ERROR", "GRAPH_EMPTY", "el grafo no tiene nodos")
    if graph_info.get("nodes") != len(nodes):
        add("ERROR", "COUNT_MISMATCH", "nodos: manifiesto %s, grafo %d" % (graph_info.get("nodes"), len(nodes)))
    if graph_info.get("edges") != len(edges):
        add("ERROR", "COUNT_MISMATCH", "relaciones: manifiesto %s, grafo %d" % (graph_info.get("edges"), len(edges)))

    ids = set()
    duplicates = set()
    for node in nodes:
        node_id = node.get("id") if isinstance(node, dict) else None
        if node_id is None:
            add("ERROR", "NODE_WITHOUT_ID", "hay nodos sin 'id'")
            continue
        if node_id in ids:
            duplicates.add(str(node_id))
        ids.add(node_id)
    if duplicates:
        add("ERROR", "DUPLICATE_NODE", "%d ids repetidos: %s" % (len(duplicates), ", ".join(sorted(duplicates)[:5])))

    internal, external = [], []
    for edge in edges:
        if not isinstance(edge, dict):
            internal.append("relacion no es objeto")
            continue
        missing = [end for end in (edge.get("source"), edge.get("target")) if end not in ids]
        if not missing:
            continue
        relation = str(edge.get("relation", ""))
        context = str(edge.get("context", ""))
        label = "%s -[%s]-> %s" % (edge.get("source"), relation or "?", edge.get("target"))
        is_external = (relation in EXTERNAL_RELATIONS or context in EXTERNAL_CONTEXTS) and edge.get("source") in ids
        (external if is_external else internal).append(label)
    if internal:
        add("ERROR", "DANGLING_INTERNAL", "%d relaciones internas colgantes: %s" % (len(internal), "; ".join(internal[:5])))
    if external:
        targets = sorted({label.rsplit("-> ", 1)[-1] for label in external})
        add("WARN", "EXTERNAL_REFERENCE", "%d referencias a dependencias externas sin nodo (esperado): %s"
            % (len(external), ", ".join(targets[:8])))
    return findings, manifest


def cmd_check(args):
    findings, manifest = run_check(args.repo, args.manifest, args.max_age_days)
    errors = [f for f in findings if f["level"] == "ERROR"]
    warnings = [f for f in findings if f["level"] == "WARN"]
    status = "FAIL" if errors else "OK"
    if args.json:
        summary = {}
        if isinstance(manifest, dict):
            summary = {"commit": (manifest.get("repository") or {}).get("commit"),
                       "nodes": (manifest.get("graph") or {}).get("nodes"),
                       "edges": (manifest.get("graph") or {}).get("edges")}
        print(json.dumps({"health": status, "errors": len(errors), "warnings": len(warnings),
                          "findings": findings, "manifest": summary}, indent=2, ensure_ascii=False))
    else:
        for finding in findings:
            print("%s %s: %s" % (finding["level"], finding["code"], finding["message"]))
        print("HEALTH: %s (%d errores, %d warnings)" % (status, len(errors), len(warnings)))
    return 1 if errors else 0


# ----------------------------------------------------------------------------- write-manifest

def cmd_write_manifest(args):
    repo = os.path.abspath(args.repo)
    top = git(repo, "rev-parse", "--show-toplevel")
    if top is None:
        print("write-manifest: %s no es un repositorio git" % short_path(repo), file=sys.stderr)
        return 2
    out_path = args.out or os.path.join(top, MANIFEST_REL)
    previous = {}
    if os.path.isfile(out_path):
        try:
            with open(out_path, encoding="utf-8") as handle:
                previous = json.load(handle)
        except ValueError:
            previous = {}
    prev_repo = previous.get("repository", {}) if isinstance(previous, dict) else {}
    owner = args.owner or prev_repo.get("owner")
    if not owner:
        print("write-manifest: falta --owner (equipo o rol responsable); no hay manifiesto previo que lo tenga",
              file=sys.stderr)
        return 2
    graph_rel = args.graph.replace("\\", "/")
    nodes, edges, error = load_graph(os.path.join(top, graph_rel))
    if error:
        print("write-manifest: %s no es un grafo valido: %s" % (graph_rel, error), file=sys.stderr)
        return 1
    head = git(top, "rev-parse", "HEAD")
    if head is None:
        print("write-manifest: el repositorio no tiene commits", file=sys.stderr)
        return 1
    remote_name = git(top, "remote")
    remote_url = ""
    if remote_name:
        first = "origin" if "origin" in remote_name.split() else remote_name.split()[0]
        remote_url = sanitize_remote(git(top, "remote", "get-url", first) or "")
    prev_retention = previous.get("retention", {}) if isinstance(previous, dict) else {}
    prev_fresh = previous.get("freshness", {}) if isinstance(previous, dict) else {}
    branch = git(top, "rev-parse", "--abbrev-ref", "HEAD") or "detached"
    manifest = {
        "schema_version": "1.0",
        "repository": {
            "name": os.path.basename(top),
            "local_path": short_path(top),
            "owner": owner,
            "provider": provider_of(remote_url),
            "remote": remote_url,
            "branch": "detached" if branch == "HEAD" else branch,
            "commit": head,
            "tree_state": tree_state(top, graph_rel) or "dirty",
        },
        "generated_at": now_utc().replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "tool": {"name": args.tool, "version": args.tool_version or "unknown"},
        "graph": {"path": graph_rel, "nodes": len(nodes), "edges": len(edges)},
        "classification": args.classification or previous.get("classification") or DEFAULTS["classification"],
        "retention": {
            "days": args.retention_days or prev_retention.get("days") or DEFAULTS["retention_days"],
            "policy": args.retention_policy or prev_retention.get("policy") or DEFAULTS["retention_policy"],
        },
        "freshness": {"max_age_days": args.max_age_days or prev_fresh.get("max_age_days") or DEFAULTS["max_age_days"]},
        "provenance": {
            "generated_by": "install/refresh-repository-knowledge.sh",
            "command": args.command or "%s update <repo> --no-cluster" % args.tool,
            "forced": bool(args.forced),
            "previous_commit": args.previous_commit or prev_repo.get("commit"),
        },
    }
    with open(SCHEMA_PATH, encoding="utf-8") as handle:
        errors = validate_schema(manifest, json.load(handle))
    hits = find_secrets(manifest)
    if errors or hits:
        for error in errors:
            print("write-manifest: %s" % error, file=sys.stderr)
        for location, kind in hits:
            print("write-manifest: material parecido a un secreto (%s) en %s" % (kind, location), file=sys.stderr)
        return 1
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    tmp_path = out_path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as handle:
        json.dump(manifest, handle, indent=2, ensure_ascii=False)
        handle.write("\n")
    os.replace(tmp_path, out_path)
    print("manifiesto: %s (commit %s, %d nodos, %d relaciones)" % (os.path.relpath(out_path, top), head[:12],
                                                                    len(nodes), len(edges)))
    return 0


def main(argv):
    parser = argparse.ArgumentParser(description="Repository Knowledge: manifiesto y health check.")
    sub = parser.add_subparsers(dest="command_name")
    check = sub.add_parser("check")
    check.add_argument("--repo", default=".")
    check.add_argument("--manifest")
    check.add_argument("--max-age-days", type=int)
    check.add_argument("--json", action="store_true")
    write = sub.add_parser("write-manifest")
    write.add_argument("--repo", default=".")
    write.add_argument("--graph", default="graphify-out/graph.json")
    write.add_argument("--out")
    write.add_argument("--owner")
    write.add_argument("--classification", choices=["public", "internal", "confidential", "restricted"])
    write.add_argument("--retention-days", type=int)
    write.add_argument("--retention-policy")
    write.add_argument("--max-age-days", type=int)
    write.add_argument("--tool", default="graphify")
    write.add_argument("--tool-version")
    write.add_argument("--command")
    write.add_argument("--forced", action="store_true")
    write.add_argument("--previous-commit")
    args = parser.parse_args(argv)
    if args.command_name == "check":
        return cmd_check(args)
    if args.command_name == "write-manifest":
        return cmd_write_manifest(args)
    parser.print_help(sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
