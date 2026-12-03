# Ciclo de vida de Repository Knowledge

Un grafo de un repositorio solo sirve como evidencia si se sabe **de que commit es**, **quien
lo mantiene**, **que tan fresco esta** y **si esta sano**. Esta capacidad lo hace verificable
para cualquier stack: backend, frontend, movil nativo o multiplataforma, Python,
infraestructura o documentacion. Ninguna plataforma es la base del diseno.

Skill: `/repository-knowledge` (`skills-neutral/repository-knowledge.md`).

## Piezas

| Pieza | Rol |
|---|---|
| `schemas/repository-knowledge-manifest.schema.json` | Contrato del manifiesto (v1.0) |
| `install/refresh-repository-knowledge.sh` | Refresco seguro con Graphify |
| `install/repository-knowledge-health.py` | `check` (health) y `write-manifest` |
| `install/e360_validation.py` | Validador de schema y detector de secretos (stdlib) |
| `tests/knowledge/test-repository-knowledge.sh` | Regresion (graphify falso y, si existe, real) |

## Manifiesto `<repo>/.knowledge/manifest.json`

| Campo | Contenido |
|---|---|
| `repository.name`, `local_path` | Nombre y ruta local (el home se abrevia `~`) |
| `repository.owner` | Equipo o rol responsable (obligatorio en el primer refresco) |
| `repository.provider`, `remote` | Proveedor deducido y remoto **sin credenciales ni query** |
| `repository.branch`, `commit`, `tree_state` | Rama, commit de 40 hex y `clean`/`dirty` |
| `generated_at` | Fecha UTC ISO 8601 |
| `tool.name`, `tool.version` | Herramienta (`graphify`) y su version |
| `graph.path`, `nodes`, `edges` | Ruta del `graph.json` y conteos |
| `classification` | `public`, `internal`, `confidential` o `restricted` |
| `retention.days`, `policy` | Retencion del grafo (por defecto 90 dias, regenerable) |
| `freshness.max_age_days` | Edad maxima aceptada (por defecto 7) |
| `provenance` | Script, comando, `forced` y commit anterior |

`tree_state` no cuenta `.knowledge/` ni la carpeta del grafo (`GRAPHIFY_OUT`, por defecto
`graphify-out`).

## Health check

`python3 install/repository-knowledge-health.py check --repo <repo> [--json]`

| Codigo | Nivel | Que detecta |
|---|---|---|
| `MANIFEST_MISSING`, `MANIFEST_INVALID` | ERROR | Manifiesto ausente o fuera del schema |
| `SECRET_DETECTED` | ERROR | Material parecido a un secreto (no se muestra) |
| `COMMIT_MISMATCH` | ERROR | El grafo es de otro commit |
| `STALE`, `FUTURE_DATE` | ERROR | Grafo mas viejo que `max_age_days` o fecha futura |
| `GRAPH_MISSING`, `GRAPH_JSON`, `GRAPH_EMPTY` | ERROR | Grafo ausente, invalido o sin nodos |
| `COUNT_MISMATCH` | ERROR | Conteos del manifiesto distintos de los del grafo |
| `DUPLICATE_NODE`, `NODE_WITHOUT_ID` | ERROR | Nodos repetidos o sin id |
| `DANGLING_INTERNAL` | ERROR | Relacion interna (contains, calls, method...) a un nodo inexistente |
| `EXTERNAL_REFERENCE` | WARN | Import o dependencia externa sin nodo: esperado |
| `DIRTY_WORKTREE`, `DIRTY_AT_GENERATION` | WARN | Cambios sin commit ahora o al generar |
| `BRANCH_MISMATCH`, `OWNER_UNASSIGNED` | WARN | Rama distinta u owner sin asignar |

Salida: `0` sano (con o sin warnings), `1` no sano, `2` uso. Ultima linea `HEALTH: OK|FAIL`.

## Refresco seguro

```bash
bash install/refresh-repository-knowledge.sh <repo> --owner <equipo|rol> \
  [--classification internal] [--retention-days 90] [--max-age-days 7] [--force]
```

1. Rechaza un arbol sucio salvo `--force` (queda `tree_state: dirty` y `provenance.forced: true`).
2. Copia temporal del `graph.json` y del manifiesto anteriores.
3. `graphify update <repo> --no-cluster` (sin LLM), desde la raiz del repo y con `.knowledge/`
   apartado temporalmente para que el grafo no indexe su propio manifiesto (reproducible en el
   mismo commit). `GRAPHIFY_BIN` cambia el binario.
4. Genera o actualiza `.knowledge/manifest.json` (conserva owner, clasificacion y retencion previos).
5. Corre el health check.
6. Si graphify, el manifiesto o el health fallan, **restaura** el grafo y el manifiesto
   anteriores (o los elimina si no habia) y sale con 1.
7. Si la herramienta modifico archivos fuera de `.knowledge/` y del grafo, falla con
   `GR-READONLY-SOURCE`.
8. Nunca hace commit ni push. Sin graphify instalado sale con 2 y el estado es **PENDIENTE**.

## Ciclo

| Momento | Accion |
|---|---|
| Registro (CP0/CP1) | Primer refresco con `--owner` y `--classification` |
| Antes de usar el grafo | `check`; si falla, refrescar |
| Tras cada merge a la rama base | Refresco (manual, hook o pipeline) |
| Vencimiento de retencion | Borrar `.knowledge/` y el grafo, o regenerar |
| Cambio de owner o clasificacion | Refresco con los nuevos valores |

Versionar `.knowledge/` y el grafo es decision de cada equipo. Si el grafo se versiona, la
`local_path` abreviada evita exponer rutas personales; si el repositorio es `restricted`,
no versiones el grafo.

## Por stack

El grafo es el que Graphify extrae del codigo. Lo mismo aplica a cualquier stack:

- Codigo (backend, frontend, movil, Python, multiplataforma): imports externos como
  `EXTERNAL_REFERENCE`; las relaciones internas deben resolverse.
- Infraestructura y documentacion: el grafo puede ser pequeno; `GRAPH_EMPTY` indica que
  Graphify no extrajo nada y que el conocimiento debe venir de otra fuente.
