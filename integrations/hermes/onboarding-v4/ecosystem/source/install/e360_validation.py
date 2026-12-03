"""Utilidades comunes de los validadores del harness (solo biblioteca estandar, Python 3.9+).

- validate_schema: subconjunto de JSON Schema 2020-12 suficiente para los schemas de
  schemas/ (type, const, enum, oneOf, anyOf, required, properties, additionalProperties, items,
  minItems, uniqueItems, minLength, pattern, minimum, maximum, format date-time, $ref local).
- find_secrets: deteccion de secretos o material parecido a tokens. Nunca devuelve el
  valor detectado, solo la ruta JSON y el tipo, para no repetirlo en reportes ni logs.

La usan install/repository-knowledge-health.py e install/validate-agent-run.py.
"""

import datetime
import re

_TYPES = {
    "string": lambda v: isinstance(v, str),
    "integer": lambda v: isinstance(v, int) and not isinstance(v, bool),
    "number": lambda v: isinstance(v, (int, float)) and not isinstance(v, bool),
    "boolean": lambda v: isinstance(v, bool),
    "object": lambda v: isinstance(v, dict),
    "array": lambda v: isinstance(v, list),
    "null": lambda v: v is None,
}


def parse_datetime(value):
    """ISO 8601 con zona (Z u offset). Devuelve datetime con tz o None."""
    if not isinstance(value, str):
        return None
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.datetime.fromisoformat(text)
    except ValueError:
        return None
    return parsed if parsed.tzinfo else None


def _resolve(root, ref):
    if not ref.startswith("#/"):
        raise ValueError("solo se admiten $ref locales: %s" % ref)
    node = root
    for part in ref[2:].split("/"):
        node = node[part]
    return node


def validate_schema(value, schema, root=None, path="$"):
    """Devuelve una lista de errores 'ruta: mensaje'. Lista vacia = valido."""
    root = root if root is not None else schema
    if "$ref" in schema:
        return validate_schema(value, _resolve(root, schema["$ref"]), root, path)
    errors = []
    for keyword in ("oneOf", "anyOf"):
        if keyword in schema:
            passing = [s for s in schema[keyword] if not validate_schema(value, s, root, path)]
            if (keyword == "oneOf" and len(passing) != 1) or (keyword == "anyOf" and not passing):
                errors.append("%s: no cumple %s" % (path, keyword))
    expected = schema.get("type")
    if expected is not None:
        names = expected if isinstance(expected, list) else [expected]
        if not any(_TYPES[n](value) for n in names):
            return ["%s: se esperaba %s" % (path, "|".join(names))]
    if "const" in schema and value != schema["const"]:
        errors.append("%s: debe ser %r" % (path, schema["const"]))
    if "enum" in schema and value not in schema["enum"]:
        errors.append("%s: valor %r fuera de %s" % (path, value, schema["enum"]))
    if isinstance(value, str):
        if len(value) < schema.get("minLength", 0):
            errors.append("%s: texto vacio o demasiado corto" % path)
        if "pattern" in schema and not re.search(schema["pattern"], value):
            errors.append("%s: no cumple el patron %s" % (path, schema["pattern"]))
        if schema.get("format") == "date-time" and parse_datetime(value) is None:
            errors.append("%s: fecha-hora ISO 8601 con zona invalida" % path)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if "minimum" in schema and value < schema["minimum"]:
            errors.append("%s: menor que %s" % (path, schema["minimum"]))
        if "maximum" in schema and value > schema["maximum"]:
            errors.append("%s: mayor que %s" % (path, schema["maximum"]))
    if isinstance(value, dict):
        for key in schema.get("required", []):
            if key not in value:
                errors.append("%s: falta el campo requerido '%s'" % (path, key))
        props = schema.get("properties", {})
        for key, item in value.items():
            if key in props:
                errors.extend(validate_schema(item, props[key], root, "%s.%s" % (path, key)))
            elif schema.get("additionalProperties") is False:
                errors.append("%s: campo no permitido '%s'" % (path, key))
            elif isinstance(schema.get("additionalProperties"), dict):
                errors.extend(validate_schema(item, schema["additionalProperties"], root, "%s.%s" % (path, key)))
    if isinstance(value, list):
        if len(value) < schema.get("minItems", 0):
            errors.append("%s: se esperaban al menos %d elementos" % (path, schema["minItems"]))
        if schema.get("uniqueItems"):
            seen = []
            for item in value:
                if item in seen:
                    errors.append("%s: elementos repetidos" % path)
                    break
                seen.append(item)
        if "items" in schema:
            for index, item in enumerate(value):
                errors.extend(validate_schema(item, schema["items"], root, "%s[%d]" % (path, index)))
    return errors


_SECRET_PATTERNS = [
    ("url-con-credenciales", re.compile(r"[a-zA-Z][a-zA-Z0-9+.-]*://[^/\s:@]+:[^/\s@]+@")),
    ("query-con-token", re.compile(r"[?&](access_token|token|sig|signature|code|key|apikey|api_key|password)=", re.I)),
    ("asignacion-de-secreto", re.compile(
        r"(password|passwd|pwd|secret|client[_-]?secret|token|api[_-]?key|access[_-]?key|"
        r"connection[_-]?string|sharedaccesskey|accountkey)\s*[=:]\s*['\"]?[^\s'\",;]{4,}", re.I)),
    ("connection-string", re.compile(r"(Server|Data Source|Host)=[^;]+;.*(Password|Pwd)=", re.I)),
    ("clave-privada", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("token-github", re.compile(r"\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})")),
    ("token-slack", re.compile(r"\bxox[baprs]-[A-Za-z0-9-]{10,}")),
    ("clave-aws", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("clave-google", re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b")),
    ("clave-api-sk", re.compile(r"\bsk-[A-Za-z0-9_-]{20,}")),
    ("jwt", re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}")),
    ("bearer", re.compile(r"\bbearer\s+[A-Za-z0-9._~+/-]{16,}", re.I)),
    ("pat-azure-devops", re.compile(r"\b[a-z2-7]{52}\b")),
]


def find_secrets(value, path="$"):
    """Recorre claves y valores. Devuelve [(ruta, tipo)] sin el valor detectado."""
    hits = []
    if isinstance(value, dict):
        for key, item in value.items():
            hits.extend(find_secrets(key, "%s{clave}" % path))
            hits.extend(find_secrets(item, "%s.%s" % (path, key)))
    elif isinstance(value, list):
        for index, item in enumerate(value):
            hits.extend(find_secrets(item, "%s[%d]" % (path, index)))
    elif isinstance(value, str):
        for kind, pattern in _SECRET_PATTERNS:
            if pattern.search(value):
                hits.append((path, kind))
                break
    return hits
