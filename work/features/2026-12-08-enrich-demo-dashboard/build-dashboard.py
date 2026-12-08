#!/usr/bin/env python3
"""Build an offline presentation from the original, immutable evidence files."""
from pathlib import Path
import base64
import hashlib
import json
import mimetypes
import os
import re

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "2026-12-08-enrich-agent-handoff"
LIVE_SOURCE = HERE.parent / "2026-12-08-live-demo-onboarding"
LIVE_PREFIX = "../" + LIVE_SOURCE.name + "/"
OUTPUT = SOURCE / "dashboard.html"

TITLES = {
    "analysis.md": "Análisis de la base y últimos cambios",
    "cp0-intake.md": "CP0 · Alcance y aprobación",
    "cp1-srs.md": "CP1 · Requerimientos",
    "cp2-spec.md": "CP2 · Contrato aprobado",
    "cp3-implementation-plan.md": "CP3 · Plan e implementación",
    "cp4-validation.md": "CP4 · Pruebas y TRUST 5",
    "cp5-closure.md": "CP5 · Entrega publicada",
    "demo-script.md": "Guion de la demo · 9:30",
    "design/README.md": "Flujo, diseño y comportamiento publicado",
    "design/demo.html": "Prototipo interactivo · datos simulados",
    "design/desktop.png": "Wireframe inicial · escritorio",
    "design/mobile.png": "Wireframe inicial · móvil",
    "evidence/full-v4-tests.log": "Suite completa · 694 pruebas",
    "evidence/check-v4.log": "Comprobación estática V4",
    "evidence/governance-gate.log": "Gate de gobierno estricto",
    "evidence/story-gate.log": "Gate de historia LISTA",
    "evidence/integration-green.log": "Integración completa · GREEN",
    "evidence/integration-red.log": "Integración · RED esperado",
    "evidence/integration-retry-red.log": "Reintento de publicación · RED esperado",
    "evidence/report-green.log": "Reportes, CTA y aislamiento · GREEN",
    "evidence/report-red.log": "Reportes y CTA · RED esperado",
    "evidence/report-regression.log": "Regresión de reportes · 22 pruebas",
    "evidence/ui-green.log": "Controlador e interfaz · GREEN",
    "evidence/ui-red.log": "Controlador e interfaz · RED esperado",
    "evidence/ui-proposal-selection-green.log": "Selección de propuesta · GREEN",
    "evidence/ui-proposal-selection-red.log": "Selección de propuesta · RED esperado",
    "evidence/ui-race-red.log": "Carrera de versiones · RED esperado",
    "evidence/ui-dialog-red.log": "Diálogo concurrente · RED esperado",
    "evidence/ui-order-red.log": "Respuestas fuera de orden · RED esperado",
    "evidence/ui-focus-red.log": "Conservación del foco · RED esperado",
    "evidence/baseline-check.log": "Comprobación de la base anterior",
    "evidence/baseline-tests.log": "Pruebas de la base anterior",
    "evidence/deployment-result.json": "Publicación confirmada · recibo final",
    "evidence/deployment-result-blocked.json": "SSH rechazado · intento superado",
    "evidence/deployment-preparation.md": "Preparación previa del despliegue",
    "evidence/deployment-commands.md": "Receta del despliegue ejecutado",
    "evidence/deploy-enrich-handoff.py": "Runner operativo · fuente",
    "evidence/production-baseline-readonly.md": "SSO y caso · antes de publicar",
    "evidence/production-uat-readonly.md": "UAT corporativa · recorrido real",
    "evidence/review.md": "Revisión independiente del código",
    "evidence/prototype-browser.md": "Validación del prototipo previo",
    "evidence/screenshots/handoff-desktop.png": "Producto local · escritorio 1440 px",
    "evidence/screenshots/handoff-mobile.png": "Producto local · móvil 390 px",
}
HISTORICAL = {
    "analysis.md", "cp0-intake.md", "evidence/deployment-result-blocked.json",
    "evidence/deployment-preparation.md", "evidence/production-baseline-readonly.md",
    "evidence/baseline-check.log", "evidence/baseline-tests.log",
    "evidence/review.md", "evidence/prototype-browser.md",
}
LIVE_TITLES = {
    "ftd.md": "Nuevo onboarding · alcance, estado y gates",
    "README.md": "Nuevo onboarding · uso y guion de ocho escenas",
    "design/flow.md": "Nuevo onboarding · flujo de ocho escenas",
    "design/wireframe.svg": "Nuevo onboarding · diseño del recorrido",
    "evidence/preflight-readiness.md": "Nuevo onboarding · preparación previa, sin publicación",
    "evidence/preflight-readiness.json": "Nuevo onboarding · snapshot de preflight, no recibo de release",
    "evidence/deployment-result.json": "Nuevo onboarding · recibo de publicación",
    "evidence/deploy-live-demo-onboarding.py": "Nuevo onboarding · runner operativo, fuente de consulta",
    "evidence/production-uat-readonly.md": "Nuevo onboarding · UAT productiva de consulta",
    "evidence/dashboard-live-qa.md": "Dashboard candidato · acta de QA previa al cierre",
    "evidence/dashboard-live-qa.json": "Dashboard candidato · resultados de QA previos al cierre",
    "evidence/dashboard-final-qa.md": "Dashboard final · acta de verificación y fuentes",
    "evidence/full-v4-tests.log": "Nuevo onboarding · suite V4 ejecutada",
    "evidence/check-v4.log": "Nuevo onboarding · comprobación estática",
    "evidence/governance-gate.log": "Nuevo onboarding · gate de gobierno",
    "evidence/governance-initial.log": "Nuevo onboarding · gate documental inicial superado",
    "evidence/integration-final-green.log": "Nuevo onboarding · integración y controlador finales · GREEN",
    "evidence/integration-green.log": "Nuevo onboarding · integración inicial · GREEN",
    "evidence/integration-race-green.log": "Nuevo onboarding · callbacks y navegación · GREEN",
    "evidence/ui-green.log": "Nuevo onboarding · controlador · GREEN",
    "evidence/screenshots/live-demo-desktop.png": "Nuevo onboarding · producto local 1440 px",
    "evidence/screenshots/live-demo-mobile.png": "Nuevo onboarding · producto local 390 px",
}


def is_red(relative):
    return bool(re.search(r"(?:^|[-_])red(?:[-_.]|$)", Path(relative).name, re.I))


def title_for(relative, path):
    if relative.startswith(LIVE_PREFIX):
        local = relative[len(LIVE_PREFIX):]
        if local in LIVE_TITLES:
            return LIVE_TITLES[local]
        label = path.stem.replace("-", " ").replace("_", " ")
        return "Nuevo onboarding · " + label + (" · RED histórico esperado" if is_red(local) else "")
    return TITLES.get(relative, path.stem.replace("-", " "))


def classify(relative):
    live = relative.startswith(LIVE_PREFIX)
    local = relative[len(LIVE_PREFIX):] if live else relative
    if relative in HISTORICAL or is_red(relative) or live and local in {"evidence/governance-initial.log", "evidence/dashboard-live-qa.md", "evidence/dashboard-live-qa.json"}:
        status = "Histórico"
    elif relative.startswith("design/") or "/design/" in relative:
        status = "Diseño"
    elif relative in {"cp1-srs.md", "cp2-spec.md"} or relative.endswith(".py") or relative.endswith("deployment-commands.md") or live and (local in {"ftd.md", "README.md"} or "preflight" in local or "preparation" in local):
        status = "Referencia"
    else:
        status = "Verificado"
    if "deployment" in relative or "deploy-enrich" in relative or "preflight" in relative or relative.endswith(".py"):
        category = "Operación" if relative.endswith(".py") else "Publicación"
    elif "design/" in relative or "screenshots/" in relative:
        category = "Diseño"
    elif relative.startswith("cp") or "stories/" in relative or "ftd.md" in relative:
        category = "Gobierno"
    elif relative == "analysis.md":
        category = "Análisis"
    elif relative == "demo-script.md":
        category = "Operación"
    else:
        category = "Validación"
    return category, status


def describe(relative, status):
    if relative.startswith(LIVE_PREFIX):
        local = relative[len(LIVE_PREFIX):]
        if local == "evidence/governance-initial.log":
            return "Gate documental inicial fallido porque faltaba el encabezado Checklist. Fue superado por governance-gate.log PASS; no es un RED de TDD ni una falla vigente del producto."
        if local in {"evidence/dashboard-live-qa.md", "evidence/dashboard-live-qa.json"}:
            return "QA del dashboard candidato antes del cierre: 475 comprobaciones de escritorio y 16 móviles. Su publicación pendiente y el hash pertenecen a ese corte previo; el estado final está en el recibo, la UAT y dashboard-final-qa.md."
        if is_red(local):
            return "Fallo esperado del nuevo recorrido, registrado antes de su corrección. Evidencia TDD histórica; consultar el GREEN correspondiente para el resultado posterior."
        if "preflight" in local or "preparation" in local:
            return "Preparación y comprobaciones previas. Este archivo no acredita un cutover, una publicación ni una UAT; consultar el recibo de release y el acta productiva cuando existan."
        if local == "ftd.md":
            return "Alcance y estado del onboarding sobre la sesión real. Sus criterios y tareas no se presentan como pruebas completadas; el documento conserva sus gates y resultados observados."
        if local.startswith("evidence/screenshots/"):
            return "Captura del nuevo onboarding ejecutado localmente con datos sintéticos. No acredita una sesión productiva."
        if "deployment-result" in local:
            return "Recibo de la nueva release. Consultar su resultado, SHA y comprobaciones exactas; el preflight por sí solo no acredita publicación."
        if local.endswith(".log"):
            return "Salida íntegra de una ejecución del nuevo onboarding. Su resultado se consulta en el log; no hereda las 694 pruebas de la entrega enrich anterior."
    if relative in {"design/desktop.png", "design/mobile.png"}:
        return "Captura histórica del prototipo previo con datos simulados. La leyenda «Revisión pendiente» pertenece a ese diseño; no describe el estado de publicación actual."
    if relative == "cp1-srs.md":
        return "Requerimientos previos a la implementación. El producto conserva los cuatro pasos y muestra sus pendientes; el estado ejecutado se documenta en CP4 y UAT."
    if relative == "cp2-spec.md":
        return "Contrato aprobado. El bloque de precondiciones conserva el estado anterior al despliegue; la publicación final está acreditada en CP5 y deployment-result.json. No se regeneró el reporte productivo."
    if is_red(relative):
        return "Fallo esperado registrado antes de la corrección. Conservado como evidencia TDD; no representa una falla vigente."
    if relative == "evidence/deployment-result-blocked.json":
        return "Intento previo sin publicación. Superado por el recibo final deployment-result.json."
    if relative in {"analysis.md", "evidence/review.md"}:
        return "Documento de diagnóstico o revisión anterior al despliegue. Sus referencias a publicación pendiente son históricas; consultar CP5 y el recibo final."
    if relative.startswith("evidence/screenshots/"):
        return "Captura del producto ejecutado localmente con datos sintéticos. No es una captura de producción."
    if status == "Histórico":
        return "Antecedente fechado de preparación o validación. El estado final se acredita en CP4, CP5 y el recibo de publicación."
    if status == "Diseño":
        return "Material de diseño o presentación. Las simulaciones están rotuladas y no ejecutan acciones productivas."
    if relative.endswith(".log"):
        return "Salida original de la verificación ejecutada; disponible íntegra para consulta offline."
    if relative.endswith(".py"):
        return "Código de la receta operativa conservado como fuente de consulta; el dashboard no lo ejecuta."
    return "Fuente original del expediente de entrega, incluida íntegramente en este dashboard."


def artifact(path):
    relative = os.path.relpath(path, SOURCE)
    raw = path.read_bytes()
    mime = mimetypes.guess_type(path.name)[0] or "text/plain"
    category, status = classify(relative)
    item = {
        "id": relative, "path": relative, "href": relative,
        "title": title_for(relative, path),
        "category": category, "status": status,
        "description": describe(relative, status),
        "mime": mime, "sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw),
        "content": "",
    }
    if mime.startswith("image/"):
        item["dataUrl"] = "data:" + mime + ";base64," + base64.b64encode(raw).decode("ascii")
        if mime == "image/svg+xml":
            item["content"] = raw.decode("utf-8")
    else:
        item["content"] = raw.decode("utf-8")
    return item


def source_files():
    files = sorted(p for p in SOURCE.rglob("*")
                   if p.is_file() and not any(part.startswith(".") for part in p.relative_to(SOURCE).parts)
                   and p != OUTPUT and p.suffix in {".md", ".log", ".json", ".py", ".png", ".html", ".svg"})
    files += sorted(p for p in LIVE_SOURCE.rglob("*")
                    if p.is_file() and p.suffix in {".md", ".log", ".json", ".svg", ".png", ".py"}
                    and not any(part.startswith(".") or part in {"cache", "__pycache__"}
                                for part in p.relative_to(LIVE_SOURCE).parts))
    files += [
        SOURCE.parent.parent / "stories/2026-12-08-enrich-agent-handoff.md",
        HERE / "ftd.md", HERE / "design/wireframe.svg", HERE / "design/flow.md",
        HERE / "evidence/source-audit.md",
    ]
    qa = HERE / "evidence/dashboard-qa.md"
    if qa.exists():
        files.append(qa)
    for name in ("browser-desktop.json", "browser-mobile.json"):
        result = HERE / "evidence" / name
        if result.exists():
            files.append(result)
    return list(dict.fromkeys(files))


def main():
    data = json.loads((HERE / "dashboard-content.json").read_text())
    files = source_files()
    data["artifacts"] = [artifact(p) for p in files]
    ids = {item["id"] for item in data["artifacts"]}
    for group in ("metrics", "changes", "demo", "coverage", "limits"):
        for item in data[group]:
            if item["source"] not in ids:
                raise ValueError("Missing source: " + item["source"])
    data["meta"]["artifactCount"] = len(files)
    data["meta"]["sourceBytes"] = sum(item["bytes"] for item in data["artifacts"])
    template = (HERE / "dashboard-template.html").read_text()
    if template.count("__DASHBOARD_DATA__") != 1:
        raise ValueError("Template must contain exactly one data placeholder")
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("&", "\\u0026").replace("<", "\\u003c").replace(">", "\\u003e")
    payload = payload.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    rendered = template.replace("__DASHBOARD_DATA__", payload)
    if re.search(r'<(?:script|link|img|iframe)\b[^>]+(?:src|href)=["\x27]https?://', rendered, re.I):
        raise ValueError("Automatic external resource is not allowed")
    OUTPUT.write_text(rendered)
    evidence = HERE / "evidence"
    evidence.mkdir(exist_ok=True)
    inventory = {
        "output": os.path.relpath(OUTPUT, HERE),
        "artifactCount": len(files),
        "outputBytes": OUTPUT.stat().st_size,
        "outputSha256": hashlib.sha256(OUTPUT.read_bytes()).hexdigest(),
        "artifacts": [{k: a[k] for k in ("path", "category", "status", "sha256", "bytes")}
                      for a in data["artifacts"]],
    }
    (evidence / "dashboard-inventory.json").write_text(json.dumps(inventory, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({k: v for k, v in inventory.items() if k != "artifacts"}, ensure_ascii=False))


if __name__ == "__main__":
    main()
