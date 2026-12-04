#!/usr/bin/env python3
"""Digest de un caso de Onboarding V4 para el versionado del documento de requerimientos.

FTD: work/features/2026-12-03-sfa-doc-versionado/ftd.md. No llama a ninguna API: trabaja con
los JSON que una persona con sesión baja del caso en V4 (sin tokens ni credenciales aquí):

  export   = GET /dashboard/onboarding-v4/api/cases/<id>/functional-export?format=json
  contexto = GET /dashboard/onboarding-v4/api/cases/<id>/context   (opcional)

Uso (en dashboard/):
  python3 -I v4_digest.py functional-<id>.json [--context context.json]        # imprime el digest
  python3 -I v4_digest.py functional-<id>.json [--context ...] --seal          # lo sella en doc-versions.json
  python3 -I v4_digest.py functional-<id>.json [--context ...] --compare       # lo compara con el sellado

El mismo digest lo calcula el navegador (template.html) para el banner de novedades.
"""
import argparse
import datetime
import hashlib
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MANIFEST = os.path.join(HERE, "doc-versions.json")


def open_questions(functional):
    """IDs de preguntas del funcional sin respuesta (el orden del caso se conserva)."""
    return [q.get("id") for q in (functional or {}).get("questions", []) if not str(q.get("answer") or "").strip()]


def context_hash(sources):
    """Hash de las fuentes de contexto (archivos y URLs) activas y seleccionadas del caso."""
    items = sorted(
        f"{s['id']}@{s['version']}:{s['contentHash']}"
        for s in sources or []
        if s.get("kind") in ("file", "url") and s.get("selected") and not s.get("retired")
    )
    return "sha256:" + hashlib.sha256("\n".join(items).encode("utf-8")).hexdigest()


def digest_from(export, context=None, now=None):
    return {
        "caseId": export.get("id"),
        "functionalVersion": export.get("functionalVersion"),
        "functionalHash": export.get("functionalHash"),
        "openQuestions": open_questions(export.get("functional")),
        "contextHash": context_hash(context.get("sources")) if context else None,
        "sealedAt": now or datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
    }


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def compare(sealed, current):
    if not sealed:
        return ["No hay digest sellado en la versión vigente: sella este con --seal."]
    news = []
    if sealed.get("caseId") != current.get("caseId"):
        news.append(f"El caso cambió: {sealed.get('caseId')} → {current.get('caseId')}.")
    a, b = sealed.get("functionalVersion"), current.get("functionalVersion")
    if isinstance(a, int) and isinstance(b, int) and b > a:
        news.append(f"La versión funcional pasó de {a} a {b}.")
    answered = [q for q in sealed.get("openQuestions") or [] if q not in (current.get("openQuestions") or [])]
    if answered:
        news.append(f"{len(answered)} pregunta(s) respondida(s): {', '.join(answered)}.")
    added = [q for q in current.get("openQuestions") or [] if q not in (sealed.get("openQuestions") or [])]
    if added:
        news.append(f"{len(added)} pregunta(s) nueva(s): {', '.join(added)}.")
    if sealed.get("contextHash") and current.get("contextHash") and sealed["contextHash"] != current["contextHash"]:
        news.append("El contexto del caso se actualizó.")
    return news


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("export", help="functional-export JSON del caso")
    ap.add_argument("--context", help="proyección /context del caso (opcional)")
    ap.add_argument("--seal", action="store_true", help="sella el digest en la versión vigente de doc-versions.json")
    ap.add_argument("--compare", action="store_true", help="compara contra el digest sellado")
    args = ap.parse_args()
    export = load(args.export)
    if export.get("schema") != "mobilityapps.onboarding.v4.functional":
        sys.exit("El archivo no es un functional-export de V4 (schema inesperado).")
    digest = digest_from(export, load(args.context) if args.context else None)
    print(json.dumps(digest, ensure_ascii=False, indent=1))
    if args.compare or args.seal:
        if not os.path.exists(MANIFEST):
            sys.exit("No existe doc-versions.json: corre primero python3 -I build.py")
        manifest = load(MANIFEST)
    if args.compare:
        news = compare(manifest["versions"][-1].get("v4"), digest)
        print("\n".join("· " + n for n in news) if news else "Sin novedades respecto al digest sellado.")
        if news:
            print("Para emitir una versión: actualiza el expediente (y la sección 23) y corre build.py.")
    if args.seal:
        manifest["versions"][-1]["v4"] = digest
        with open(MANIFEST, "w", encoding="utf-8") as fh:
            json.dump(manifest, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
        print(f"Sellado en {os.path.basename(MANIFEST)} (versión {manifest['versions'][-1]['version']}). Corre build.py para re-embederlo en el dashboard.")


if __name__ == "__main__":
    main()
