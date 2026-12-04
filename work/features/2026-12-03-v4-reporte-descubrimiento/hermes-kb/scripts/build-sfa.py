#!/usr/bin/env python3
"""Build the SFA Rutas 2026 status dashboard from the feature's markdown artifacts.

Usage:  python3 -I build.py [--verify-story <path-to-verify-story.sh>]

Reads (read-only):
  ../cp0-intake.md, ../cp1-srs.md, ../cp2-spec.md, ../cp3-implementation-plan.md,
  ../cp3-fase6-wbs-asignacion.md, ../../../stories/2026-12-01-sfa-rutas-2026.md
Writes: ./index.html (self-contained, no external requests) and
  ./assignment-board.sfa-rutas-2026.json (manifest of the shared assignment board in Onboarding V4;
  areas and items only, no people; installed on the server by the deploy, ADR-012).
Re-run after editing any artifact (validation, persona, horas, PO decisions).
"""
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
FEATURE = os.path.dirname(HERE)
WORK = os.path.dirname(os.path.dirname(FEATURE))
STORY = os.path.join(WORK, "stories", "2026-12-01-sfa-rutas-2026.md")
PRODUCT_ROOT = os.path.dirname(WORK)
CP_FILES = [
    ("CP0", "Intake", "cp0-intake.md"),
    ("CP1", "SRS", "cp1-srs.md"),
    ("CP2", "Spec", "cp2-spec.md"),
    ("CP3", "Plan", "cp3-implementation-plan.md"),
]
FASE6 = "cp3-fase6-wbs-asignacion.md"

AREAS = {
    "PM": "PM / Gobierno", "UX": "UX/UI", "IN": "Infra / DevOps", "DA": "Data",
    "BE": "Backend", "FE": "Frontend", "AN": "Android", "QA": "QA", "SE": "Seguridad",
}
# Área WBS -> id de área de Equipo (CP2 REQ-006, BR-05).
TEAM_AREAS = {
    "PM": "product", "UX": "808175d3-c8ef-46eb-85f9-fa7587c44e38", "IN": "devops", "DA": "data",
    "BE": "backend", "FE": "frontend", "AN": "mobile", "QA": "qa", "SE": "security",
}
# Documento de requerimientos (plantilla marca blanca v1.1): campos que exigen las reglas de negocio.
# Propuesto IA; tipos y tamaños se confirman en CP3. Solo se muestran si la regla existe en el expediente.
DOC_FIELDS = [
    ("Número de pedido", "Texto", "Sí", "Código de empleado + aamm + día + hora + minuto + segundos", "BR-05"),
    ("Número de recibo", "Texto", "Sí", "«SY» + código de empleado + aaaa + mm + día + hora + minuto + segundos", "BR-05"),
    ("Cédula / RUC del cliente nuevo", "Texto", "Sí", "Se valida contra duplicados antes de registrar al cliente", "BR-04"),
    ("Código temporal de cliente", "Texto", "Sí", "Lo asigna la app; el definitivo lo asigna JD Edwards", "BR-04"),
    ("Fecha y hora de la actividad", "Fecha y hora", "Sí", "Se registra en toda actividad", "BR-15"),
    ("Coordenada GPS", "Latitud / longitud", "Sí", "Se registra en toda actividad y en el seguimiento en segundo plano", "BR-15"),
    ("Moneda del recibo", "Catálogo", "Sí", "Un recibo no mezcla monedas; cheques posfechados en recibo aparte", "BR-06"),
    ("Motivo de entrega parcial / devolución", "Catálogo", "Sí, si se entrega menos", "Entregar menos de lo facturado exige motivo y genera devolución", "BR-07"),
    ("Kilometraje de salida del CEDI", "Número", "Sí", "Lo registra el guarda al autorizar la salida", "BR-09"),
    ("Serie de factura (venta directa)", "Texto", "Sí", "Serie única de la bodega rodante, secuencial desde el último número cargado", "BR-14"),
]
DOC_PDF = "sfa-rutas-2026-documento-requerimientos.pdf"
# Versionado del documento (FTD 2026-12-03-sfa-doc-versionado): la versión del DOCUMENTO sale
# de la sección «23. Revisiones» del expediente; v1.1 es la versión de la PLANTILLA marca blanca.
DOC_TEMPLATE_VERSION = "v1.1"
DOC_MANIFEST = "doc-versions.json"
V4_API = "/dashboard/onboarding-v4/api"
BOARD_ID = "sfa-rutas-2026"
BOARD_API = "/dashboard/onboarding-v4/api/assignment-boards/" + BOARD_ID
PHASES = {
    "F0": "Fundaciones", "F1": "Preventa", "F2": "Reparto y devoluciones",
    "F3": "Cobranza y liquidación", "F4": "Venta directa, supervisión y BI",
}


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def clean(cell):
    cell = cell.strip()
    cell = re.sub(r"\*\*(.*?)\*\*", r"\1", cell)
    cell = re.sub(r"`([^`]*)`", r"\1", cell)
    cell = re.sub(r"^_(.*)_$", r"\1", cell)
    return cell.strip()


def section(md, pattern):
    """Text of the first heading matching pattern, up to the next heading of same/higher level."""
    lines = md.splitlines()
    for i, line in enumerate(lines):
        m = re.match(r"^(#{1,6})\s+(.*)$", line)
        if m and re.search(pattern, m.group(2), re.I):
            level = len(m.group(1))
            out = []
            for nxt in lines[i + 1:]:
                h = re.match(r"^(#{1,6})\s", nxt)
                if h and len(h.group(1)) <= level:
                    break
                out.append(nxt)
            return "\n".join(out)
    return ""


def tables(text):
    """All markdown tables in text as lists of dicts keyed by cleaned header."""
    result, block = [], []
    for line in text.splitlines() + [""]:
        if line.strip().startswith("|"):
            block.append(line)
            continue
        if len(block) >= 2:
            split = lambda l: [c for c in l.strip().strip("|").split("|")]
            header = [clean(h) for h in split(block[0])]
            rows = []
            for raw in block[2:]:
                cells = [clean(c) for c in split(raw)]
                cells += [""] * (len(header) - len(cells))
                rows.append(dict(zip(header, cells)))
            result.append(rows)
        block = []
    return result


def first_table(md, pattern):
    t = tables(section(md, pattern))
    return t[0] if t else []


def field(md, name):
    m = re.search(r"^\*\*" + re.escape(name) + r":\*\*\s*(.+)$", md, re.M)
    return clean(m.group(1)) if m else ""


def checklist(text):
    items, current = [], None
    for line in text.splitlines():
        m = re.match(r"^\s*- \[( |x|X)\]\s+(.*)$", line)
        if m:
            current = {"done": m.group(1).lower() == "x", "text": m.group(2).strip()}
            items.append(current)
        elif current and line.startswith("  ") and line.strip():
            current["text"] += " " + line.strip()
        else:
            current = None
    for it in items:
        it["blocked"] = (not it["done"]) and "bloqueado" in it["text"].lower()
        it["text"] = clean(it["text"])
    return items


def bullets(text, prefix=None):
    out = []
    for line in text.splitlines():
        m = re.match(r"^\s*-\s+(.*)$", line)
        if m and (prefix is None or m.group(1).startswith(prefix)):
            out.append(clean(m.group(1)))
    return out


def numbered(text):
    """Numbered list items (1. ...) with their indented continuation lines."""
    out = []
    for line in text.splitlines():
        m = re.match(r"^\d+\.\s+(.*)$", line)
        if m:
            out.append(m.group(1).strip())
        elif out and line.startswith("   ") and line.strip():
            out[-1] += " " + line.strip()
        elif not line.strip() and out:
            break
    return [clean(o) for o in out]


def bullets_joined(text):
    """Bullets (- ...) with their indented continuation lines."""
    out = []
    for line in text.splitlines():
        m = re.match(r"^- (.*)$", line)
        if m:
            out.append(m.group(1).strip())
        elif out and line.startswith("  ") and line.strip():
            out[-1] += " " + line.strip()
    return [clean(o) for o in out]


def flows(story):
    text = section(story, r"^7\. Flujos")
    main = text.split("**Flujo principal", 1)[-1].split("**Flujos alternos", 1)[0]
    main = main.split("\n", 1)[1] if "\n" in main else ""
    alt = text.split("**Flujos alternos", 1)[-1] if "**Flujos alternos" in text else ""
    return {"main": numbered(main.strip("\n")), "alt": [a for a in bullets_joined(alt) if a.startswith("FA-")]}


def story_statement(story):
    text = section(story, r"^2\. Historia").strip()
    para = " ".join(l.strip() for l in text.split("\n\n")[0].splitlines())
    para = clean(para)
    m = re.match(r"^Como (.+?), quiero", para)
    return para, (m.group(1).strip() if m else "")


def raci(cp2):
    labels = {"Responsible": "Responsable", "Accountable": "Aprobador", "Consulted": "Consultado", "Informed": "Informado"}
    found = {}
    for b in bullets_joined(section(cp2, r"^8\. RACI")):
        k, _, v = b.partition(":")
        if k.strip() in labels:
            found[labels[k.strip()]] = v.strip().rstrip(".")
    return [{"role": r, "who": found.get(r, "Pendiente")} for r in ("Responsable", "Aprobador", "Consultado", "Informado")]


class DocVersionError(Exception):
    """El versionado del documento no puede continuar sin intervención humana."""


def doc_payload(data):
    """Subconjunto de datos que renderiza la pestaña #documento (plantilla marca blanca)."""
    s = data["story"]
    return {
        "template": DOC_TEMPLATE_VERSION,
        "story": {k: s.get(k) for k in ("id", "title", "role", "statement", "epics", "ac",
                                        "flow", "rules", "design", "designScreens",
                                        "risks", "integrations")},
        "questions": [{k: q.get(k) for k in ("ID", "Pregunta o supuesto", "Estado", "Bloquea",
                                             "Para quien", "Recomendacion IA")}
                      for q in s["questions"]],
        "doc": {k: data["doc"].get(k) for k in ("raci", "layers", "fields")},
    }


def doc_hash_of(payload):
    return "sha256:" + hashlib.sha256(
        json.dumps(payload, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()


def decide_version(doc_hash, revisions, manifest):
    """Decide si el documento conserva su versión, sube de versión o siembra el manifiesto.

    revisions: filas de la sección «23. Revisiones» del expediente (Version/Fecha/Cambio/Motivo).
    Regla: sin fila nueva en la sección 23 no hay versión nueva; si el contenido cambió sin
    fila, se aborta (el resumen de cambio es obligatorio).
    """
    if not revisions:
        raise DocVersionError("La sección «23. Revisiones» del expediente no tiene filas.")
    rows = [{"version": r.get("Version", ""), "fecha": r.get("Fecha", ""),
             "cambio": r.get("Cambio", ""), "motivo": r.get("Motivo", "")} for r in revisions]
    last = rows[-1]
    if not manifest:
        versions = []
        for i, row in enumerate(rows):
            entry = {**row, "docHash": doc_hash if i == len(rows) - 1 else None, "v4": None}
            if i < len(rows) - 1:
                entry["pdf"] = None  # versiones históricas previas al versionado: sin PDF archivado
            versions.append(entry)
        return {"action": "seed", "archive": None,
                "manifest": {"schema": "sfa.doc-versions.v1", "template": DOC_TEMPLATE_VERSION,
                             "versions": versions}}
    manifest = json.loads(json.dumps(manifest))
    versions = manifest["versions"]
    latest = versions[-1]
    if last["version"] == latest["version"]:
        if doc_hash != latest["docHash"]:
            raise DocVersionError(
                "El contenido del documento cambió pero la sección «23. Revisiones» no tiene "
                "una fila nueva. Agrega la fila (versión, fecha y resumen de cambio) y vuelve a correr build.py.")
        return {"action": "none", "archive": None, "manifest": manifest}
    if any(v["version"] == last["version"] for v in versions):
        raise DocVersionError(
            f"La última fila de la sección 23 ({last['version']}) ya existe en {DOC_MANIFEST} "
            "pero no es la más reciente: revisa el expediente o el manifiesto.")
    latest["pdf"] = f"versions/{latest['version']}/{DOC_PDF}"
    versions.append({**last, "docHash": doc_hash, "v4": None})
    return {"action": "new", "archive": latest["version"], "manifest": manifest}


def apply_doc_versioning(data, v4_digest_path=None):
    """Corre la decisión de versión, archiva el PDF anterior si sube de versión y persiste el manifiesto."""
    manifest_path = os.path.join(HERE, DOC_MANIFEST)
    manifest = None
    if os.path.exists(manifest_path):
        with open(manifest_path, encoding="utf-8") as fh:
            manifest = json.load(fh)
    decision = decide_version(doc_hash_of(doc_payload(data)), data["story"]["revisions"], manifest)
    if decision["action"] == "new" and decision["archive"]:
        src = os.path.join(HERE, DOC_PDF)
        if os.path.exists(src):
            vdir = os.path.join(HERE, "versions", decision["archive"])
            os.makedirs(vdir, exist_ok=True)
            shutil.copy2(src, os.path.join(vdir, DOC_PDF))
    if v4_digest_path:
        with open(v4_digest_path, encoding="utf-8") as fh:
            decision["manifest"]["versions"][-1]["v4"] = json.load(fh)
    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump(decision["manifest"], fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    m = decision["manifest"]
    data["docVersions"] = {"template": m["template"], "current": m["versions"][-1], "versions": m["versions"]}
    return decision


def run_verify_story(script):
    if not script or not os.path.exists(script):
        return {"ran": False, "items": [], "result": "verify-story no encontrado; no se ejecutó."}
    proc = subprocess.run(["bash", script, STORY], capture_output=True, text=True, timeout=60)
    out = proc.stdout + proc.stderr
    items = [l[len("FALTA: "):] for l in out.splitlines() if l.startswith("FALTA: ")]
    res = next((l[len("RESULTADO: "):] for l in out.splitlines() if l.startswith("RESULTADO: ")), "")
    res = res.split(":")[0] if res else ""
    return {"ran": True, "items": items, "result": res, "ok": proc.returncode == 0}


def find_verify_story(cli):
    candidates = [cli] if cli else []
    candidates += [
        os.path.join(PRODUCT_ROOT, ".ecosystem360", "install", "verify-story.sh"),
        os.path.join(PRODUCT_ROOT, "install", "verify-story.sh"),
        os.path.join(os.path.dirname(PRODUCT_ROOT), "px-onboarding-mob-gen", "install", "verify-story.sh"),
    ]
    return next((c for c in candidates if c and os.path.exists(c)), None)


def build_data(verify_script):
    story = read(STORY)
    data = {
        "generated": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "story": {
            "title": re.search(r"^# (.+)$", story, re.M).group(1).replace("Historia Enriquecida: ", ""),
            "readiness": field(story, "Readiness"),
            "id": field(story, "ID"),
            "solicitante": field(story, "Solicitante"),
            "po": field(story, "Product Owner (aprueba)"),
            "fecha": field(story, "Fecha"),
            "design": field(story, "Estado del diseno"),
            "decision_po": field(story, "Decision del PO"),
            "summary": next((clean(b.split(":**", 1)[-1]) for b in
                             section(story, r"Resumen Ejecutivo").split("\n- ")
                             if "Que se va a hacer" in b), "").replace("\n", " "),
            "epics": bullets(section(story, r"^5\. Alcance"), "EP-"),
            "excluded": bullets(section(story, r"^5\. Alcance").split("**No incluye:**")[-1]),
            "roles": first_table(story, r"Usuarios, Roles"),
            "rules": first_table(story, r"Reglas De Negocio"),
            "integrations": first_table(story, r"Datos, Contratos"),
            "ac": first_table(story, r"Criterios De Aceptacion"),
            "esc": first_table(story, r"Escenarios De Prueba"),
            "ds": first_table(story, r"^13\. Datos De Prueba"),
            "coverage": first_table(story, r"Mapa De Cobertura"),
            "nfr": first_table(story, r"Requisitos No Funcionales"),
            "questions": first_table(story, r"Puntos Abiertos"),
            "questionAreas": {r.get("ID", ""): {"area": r.get("Area", ""), "why": r.get("Motivo", "")}
                              for r in first_table(story, r"Área de seguimiento por pregunta")},
            "risks": first_table(story, r"Dependencias Y Riesgos"),
            "flow": flows(story),
            "designScreens": first_table(story, r"^9\. Diseno"),
            "revisions": first_table(story, r"^23\. Revisiones"),
            "v4CaseId": field(story, "Caso V4"),
            "tests": first_table(story, r"Estrategia De Pruebas TDD"),
        },
        "cps": [],
    }
    for key, name, fname in CP_FILES:
        md = read(os.path.join(FEATURE, fname))
        data["cps"].append({"key": key, "name": name, "file": fname,
                            "status": field(md, "Status"),
                            "gate": checklist(section(md, r"^Gate"))})
    data["story"]["statement"], data["story"]["role"] = story_statement(story)
    cp2 = read(os.path.join(FEATURE, "cp2-spec.md"))
    rule_ids = {r.get("ID", "") for r in data["story"]["rules"]}
    data["doc"] = {
        "raci": raci(cp2),
        "layers": [b for b in bullets_joined(section(cp2, r"^9\. Layer Profile")) if "(" in b],
        "fields": [dict(zip(("field", "type", "required", "description", "rule"), f)) for f in DOC_FIELDS if f[4] in rule_ids],
        "pdf": DOC_PDF,
    }
    cp3 = read(os.path.join(FEATURE, "cp3-implementation-plan.md"))
    data["phases"] = first_table(cp3, r"Fases Del Programa")
    data["tdd"] = first_table(cp3, r"Test-First Pairs")

    f6 = read(os.path.join(FEATURE, FASE6))
    data["fase6"] = {
        "status": field(f6, "Status"),
        "people": first_table(f6, r"Áreas Y Asignación"),
        "planning": first_table(f6, r"^9\. Planeación"),
        "gate": checklist(section(f6, r"^Gate Fase 6")),
    }
    wbs = []
    for tbl in tables(f6):
        for row in tbl:
            rid = row.get("ID", "")
            m = re.match(r"^(F\d)\.([A-Z]{2})-\d{2}(?:\.\d+)?$", rid)
            if not m:
                continue
            wbs.append({
                "id": rid, "phase": m.group(1), "area": m.group(2),
                "task": row.get("Tarea / Subtarea", ""), "dep": row.get("Depende de", ""),
                "validation": row.get("Validación", "") or "Pendiente",
                "hours": row.get("Horas (manual)", ""),
            })
    ids = [w["id"] for w in wbs]
    for w in wbs:
        w["parent"] = next((p for p in ids if w["id"].startswith(p + ".")), None)
        w["leaf"] = not any(i.startswith(w["id"] + ".") for i in ids)
    data["wbs"] = wbs
    data["areas"] = AREAS
    data["phaseNames"] = PHASES
    data["verify"] = run_verify_story(verify_script)
    return data


AZURE_ORG, AZURE_PROJECT, AZURE_TYPE = "MobileappsAmerica", "agileNestCorp", "Epic"
V4_URL = "https://iamobilityappsinc.com/dashboard/onboarding-v4/"
REPORT_URL = "https://iamobilityappsinc.com/dashboard/enrich/sfa/"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def azure_create_link(data):
    """Prefilled 'new work item' form in Azure DevOps. Opens the form; nothing is created until a person saves it."""
    from urllib.parse import quote
    s = data["story"]
    blockers = [q["ID"] for q in s["questions"] if q.get("Bloquea", "").lower().startswith("si")]
    desc = (f"<p><b>{s['title']}</b> ({s['id']}). Requerimiento en Descubrimiento: analizado y en validación antes de desarrollo.</p>"
            f"<p>{s['summary']}</p>"
            f"<p>Readiness: {s['readiness']}. Preguntas bloqueantes abiertas: {', '.join(blockers)}.</p>"
            f"<p>Reporte: {REPORT_URL}<br>Expediente: work/stories/2026-12-01-sfa-rutas-2026.md</p>")
    fields = {"[System.Title]": f"{s['title']} · {s['id']}", "[System.Description]": desc,
              "[System.Tags]": "SFA Rutas 2026; Descubrimiento"}
    qs = "&".join(f"{quote(k, safe='[]')}={quote(v, safe='')}" for k, v in fields.items())
    return f"https://dev.azure.com/{AZURE_ORG}/{AZURE_PROJECT}/_workitems/create/{AZURE_TYPE}?{qs}"


BRAND = os.path.join(HERE, "brand")
BRAND_FONTS = [("Lato", 400, "lato-400.ttf"), ("Lato", 700, "lato-700.ttf"),
               ("Lato", 900, "lato-900.ttf"), ("Open Sans", 600, "opensans-600.ttf")]


def data_uri(name, mime):
    import base64
    with open(os.path.join(BRAND, name), "rb") as fh:
        return f"data:{mime};base64,{base64.b64encode(fh.read()).decode('ascii')}"


def brand_fonts_css():
    """@font-face rules with the MobilityApps fonts inlined (no external requests behind SSO)."""
    return "\n".join(
        f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;"
        f"src:url({data_uri(f, 'font/ttf')}) format('truetype')}}" for fam, w, f in BRAND_FONTS)


def board_manifest(data):
    """Manifest of the assignment board (schema onboarding.v4.assignment-board-manifest.v1). No people."""
    s = data["story"]
    items = []
    for q in s["questions"]:
        area = (s["questionAreas"].get(q["ID"]) or {}).get("area", "")
        if area not in TEAM_AREAS:
            sys.exit(f"Pregunta {q['ID']} sin área válida en la sección 17 del expediente")
        items.append({"key": "question:" + q["ID"], "kind": "question", "area": area, "label": q["ID"]})
    for w in data["wbs"]:
        items.append({"key": "task:" + w["id"], "kind": "task", "area": w["area"], "label": w["id"]})
    return {"schema": "onboarding.v4.assignment-board-manifest.v1", "boardId": BOARD_ID,
            "title": f"{s['title']} · {s['id']}",
            "areas": [{"code": c, "label": AREAS[c], "teamAreaId": t} for c, t in TEAM_AREAS.items()],
            "items": items}


def render(template, data, out):
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    html = read(os.path.join(HERE, template)).replace("/*__DATA__*/null", payload)
    html = html.replace("/*__BRAND_FONTS__*/", brand_fonts_css())
    html = html.replace("__BRAND_LOGO__", data_uri("mobilityapps-logo-white.png", "image/png"))
    doc_header = "El Distribuidor - " + data["story"]["title"]
    html = html.replace("__DOC_HEADER__", doc_header.replace("\\", "\\\\").replace('"', '\\"'))
    html = html.replace("__DOC_VERSION__", data["docVersions"]["current"]["version"])
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(html)


def main():
    cli = None
    if "--verify-story" in sys.argv:
        cli = sys.argv[sys.argv.index("--verify-story") + 1]
    data = build_data(find_verify_story(cli))
    data["links"] = {"azureCreate": azure_create_link(data), "v4": V4_URL, "report": REPORT_URL,
                     "azureProject": f"{AZURE_ORG}/{AZURE_PROJECT}", "azureType": AZURE_TYPE}
    data["board"] = {"id": BOARD_ID, "api": BOARD_API}
    case_id = data["story"]["v4CaseId"]
    data["v4Case"] = ({"id": case_id, "api": V4_API, "url": "/dashboard/onboarding-v4/"}
                      if re.fullmatch(r"[0-9a-fA-F-]{36}", case_id or "") else None)
    v4_digest_path = None
    if "--v4-digest" in sys.argv:
        v4_digest_path = sys.argv[sys.argv.index("--v4-digest") + 1]
    try:
        doc_decision = apply_doc_versioning(data, v4_digest_path)
    except DocVersionError as err:
        sys.exit(f"ABORTADO (versionado del documento): {err}")
    manifest = board_manifest(data)
    manifest_path = os.path.join(HERE, f"assignment-board.{BOARD_ID}.json")
    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    out = os.path.join(HERE, "index.html")
    render("template.html", data, out)
    report_html = os.path.join(HERE, "report.html")
    render("report-template.html", data, report_html)
    pdf = os.path.join(HERE, "sfa-rutas-2026-reporte.pdf")
    if os.path.exists(CHROME):
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                        "--blink-settings=preferredColorScheme=1", "--virtual-time-budget=5000",
                        f"--print-to-pdf={pdf}", "file://" + report_html],
                       capture_output=True, timeout=120)
        print(f"OK {pdf}" if os.path.exists(pdf) else "PDF no generado")
        # Documento de requerimientos: el mismo index.html en modo impresión del documento.
        doc_pdf = os.path.join(HERE, DOC_PDF)
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                        "--virtual-time-budget=5000", f"--print-to-pdf={doc_pdf}",
                        "file://" + out + "?print=doc#documento"],
                       capture_output=True, timeout=120)
        print(f"OK {doc_pdf}" if os.path.exists(doc_pdf) else "PDF del documento no generado")
    leaves = [w for w in data["wbs"] if w["leaf"]]
    print(f"OK {out}")
    print(f"  WBS: {len(data['wbs'])} filas, {len(leaves)} subtareas hoja")
    print(f"  AC: {len(data['story']['ac'])}  ESC: {len(data['story']['esc'])}  Q: {len(data['story']['questions'])}")
    print(f"OK {manifest_path} ({len(manifest['items'])} ítems)")
    dv = data["docVersions"]
    sealed = "digest V4 sellado" if dv["current"].get("v4") else "sin digest V4"
    print(f"  documento: {dv['current']['version']} ({doc_decision['action']}, {sealed}; plantilla {dv['template']})")
    print(f"  verify-story: {len(data['verify']['items'])} pendientes ({data['verify']['result']})")


if __name__ == "__main__":
    main()
