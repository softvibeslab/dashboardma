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


def classify(relative):
    if relative in HISTORICAL or "-red.log" in relative:
        status = "Histórico"
    elif relative.startswith("design/") or "/design/" in relative:
        status = "Diseño"
    elif relative in {"cp1-srs.md", "cp2-spec.md"} or relative.endswith(".py") or relative.endswith("deployment-commands.md"):
        status = "Referencia"
    else:
        status = "Verificado"
    if "deployment" in relative or "deploy-enrich" in relative:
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
    if relative in {"design/desktop.png", "design/mobile.png"}:
        return "Captura histórica del prototipo previo con datos simulados. La leyenda «Revisión pendiente» pertenece a ese diseño; no describe el estado de publicación actual."
    if relative == "cp1-srs.md":
        return "Requerimientos previos a la implementación. El producto conserva los cuatro pasos y muestra sus pendientes; el estado ejecutado se documenta en CP4 y UAT."
    if relative == "cp2-spec.md":
        return "Contrato aprobado. El bloque de precondiciones conserva el estado anterior al despliegue; la publicación final está acreditada en CP5 y deployment-result.json. No se regeneró el reporte productivo."
    if "-red.log" in relative:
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
        "title": TITLES.get(relative, path.stem.replace("-", " ")),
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


def main():
    data = json.loads((HERE / "dashboard-content.json").read_text())
    files = sorted(p for p in SOURCE.rglob("*")
                   if p.is_file() and not any(part.startswith(".") for part in p.relative_to(SOURCE).parts)
                   and p != OUTPUT and p.suffix in {".md", ".log", ".json", ".py", ".png", ".html", ".svg"})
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
