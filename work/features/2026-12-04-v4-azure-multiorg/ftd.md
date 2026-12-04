# FTD: Activar Azure con varias organizaciones en V4

**Status:** ready-to-deploy (espera tokens del PO)
**Lane:** FTD
**Author:** RogerDevAndroid
**Branch:** feat/v4-azure-multiorg-20261204
**Date:** 2026-12-04
**Ticket:** N/A
**Historia (opcional):** N/A

## Claridad

- **Solicitud:** el PO pidió conectar dos organizaciones de Azure DevOps (`MobilityAppsInc` y `MobileappsAmerica`), con todos sus proyectos legibles para todas las personas de V4 (sesión Claude Code 2026-12-04: «Todos, para todo V4»).
- **Entendimiento:** el código multi-organización ya existe (feature de reuniones, `azure-connections.js`). Falta (1) generar el registro privado a partir de los tokens guardados en el servidor y de las identidades V4, sin que nadie vea los tokens, y (2) que la receta de despliegue monte ese registro. No cambia la lógica de V4.
- **Hecho cuando:** el generador produce un registro válido para `AzureConnections` con las dos organizaciones, todos sus proyectos, todas las identidades V4 como lectoras y `MobileappsAmerica/agileNestCorp` como conexión por defecto (casos ya importados); la receta monta el archivo cuando existe y sigue funcionando sin él.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | ¿Qué proyectos y quién los lee? | «Todos, para todo V4» | Respondida |
| 2 | ¿Conexión por defecto? | La de hoy (`MobileappsAmerica/agileNestCorp`) para no romper casos importados; no requiere decisión nueva | Respondida |

## Intencion

Permitir importar requerimientos de ambas organizaciones sin exponer tokens en Git ni en la conversación.

## Alcance

- Incluye: `scripts/v4-azure-registry.mjs` (generador con pruebas), montaje opcional del registro en `deploy/onboarding-v4.compose.yml`, runbook.
- No incluye: escribir en Azure (V4 es solo lectura), cambios en `azure-connections.js`, tokens o identidades reales en Git.
- Capa: operación/despliegue de V4.

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato (el esquema `onboarding.v4.azure-connections.v1` ya existe).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva en código (la conexión multi-organización fue aprobada en la feature de reuniones; aquí solo se configura).
- [x] Sin dependencias nuevas.
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Checklist (tests primero)

- [x] T01-test: el generador arma el registro con paginación de proyectos, lectores = identidades V4, conexión por defecto, valida con `AzureConnections` y no filtra el token — hecho cuando `node --test test/v4-azure-registry.test.js` FALLA por comportamiento (stub que lanza `pendiente`).
- [x] T01-impl: `scripts/v4-azure-registry.mjs` — hecho cuando esa prueba PASA.
- [x] T02-test: token ausente, rechazado (401/403) o proyecto por defecto inexistente fallan con mensaje que nombra la referencia y nunca el valor — hecho cuando FALLA.
- [x] T02-impl: manejo de errores — hecho cuando PASA.
- [x] T03: montaje opcional en compose (registro y archivo de tokens) — `docker compose config` con y sin la variable (Excepcion TDD: configuración).

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01-T02 | RED | `node --test test/v4-azure-registry.test.js` | 0/2: `Error: pendiente` (stub sin implementación); el rechazo no cumple el predicado de mensajes. `evidence/t01-t02-red.txt` |
| T01-T02 | GREEN | `node --test test/v4-azure-registry.test.js` | 2/2. `evidence/t01-t02-green.txt` |
| T03 | GREEN | `docker compose config` sin y con `V4_AZURE_CONNECTIONS_HOST_FILE` / `V4_AZURE_PATS_ENV_FILE` | Sin variables: `V4_AZURE_CONNECTIONS_FILE: ""` y montaje `/dev/null` (Azure de una organización como hoy); con variables: ruta `/run/v4/azure-connections.json`. `evidence/t03-compose-config.txt` |

**Corrección de expectativa (registrada):** la prueba esperaba que la URL de Azure conservara las mayúsculas de la organización (`/MobilityAppsInc/`). V4 ya normaliza la organización a minúsculas (`canonicalOrganization`) y Azure DevOps no distingue mayúsculas; la expectativa era incidental. Se compara sin distinguir mayúsculas; el comportamiento verificado (2 llamadas por paginación) no cambió.

Excepcion TDD (solo si aplica): T03 es configuración de la receta; se valida con `docker compose config`.

## TRUST 5 (alcance FTD)

- [x] Tested: RED → GREEN 2/2; suite V4 655/655 (`evidence/regression-full.txt`); compose con y sin variables.
- [x] Readable
- [x] Unified: mismo estilo y mensajes que `azure-connections.js`.
- [x] Secured: el token no aparece en stdout, stderr, archivo ni errores (verificado por TRUST 5 con tokens sintéticos); archivo 600.
- [x] Trackable: commit con referencia a este documento.

Hallazgos TRUST 5: M1 y M2 (runbook) corregidos arriba; L1 aplicado (`-T`); L3, L4 y L5 documentados en el runbook; L6 evidencia completada. Bajos pendientes, sin impacto de seguridad: L2 (HTML con 2xx da un error confuso) y L7 (`--org` sin valor da un error genérico).

## Runbook (servidor)

1. **Tokens (los guarda el PO; nadie más los ve).** En cada organización, PAT limitado a esa organización con **Work Items: Read** y **Project and Team: Read**. En el servidor (`bash`):
   ```bash
   install -d -m 700 /root/.config/dashboardma-onboarding-v4/azure && cd /root/.config/dashboardma-onboarding-v4/azure && umask 077
   read -rsp "Token MobilityAppsInc: " T; echo; printf 'V4_AZURE_PAT_MOBILITYAPPSINC=%s\n' "$T" > pats.env
   read -rsp "Token MobileappsAmerica: " T; echo; printf 'V4_AZURE_PAT_MOBILEAPPSAMERICA=%s\n' "$T" >> pats.env; unset T
   ```
2. **Release** con esta rama (receta habitual) y en `v4.deploy.env` del release: `V4_AZURE_PATS_ENV_FILE=/root/.config/dashboardma-onboarding-v4/azure/pats.env`.
3. **Registro (nunca sobre el archivo en uso):** con `umask 077`, `A=/root/.config/dashboardma-onboarding-v4/azure`:
   `$CMD run --rm -T --no-deps -v $PWD/source/scripts:/app/scripts:ro --entrypoint node onboarding-v4 scripts/v4-azure-registry.mjs --identities /run/v4/roles.json --out - --org MobilityAppsInc=V4_AZURE_PAT_MOBILITYAPPSINC --org MobileappsAmerica=V4_AZURE_PAT_MOBILEAPPSAMERICA --default MobileappsAmerica/agileNestCorp --revision <N> > $A/connections.json.new && chown 1000:1000 $A/connections.json.new && mv $A/connections.json.new $A/connections.json`.
   Si falla, el registro vigente queda intacto (TRUST 5 M1). El resumen (proyectos y número de lectores, sin tokens) sale por stderr. Para validar la receta usar solo `config --quiet`: `config` sin `--quiet` imprime el entorno, tokens incluidos (L3).
4. `V4_AZURE_CONNECTIONS_HOST_FILE=/root/.config/dashboardma-onboarding-v4/azure/connections.json` en `v4.deploy.env`, `--check-config`, respaldo del volumen, `up -d`, smoke.
5. **Al dar de alta personas nuevas en V4, o al crear proyectos nuevos en Azure, hay que regenerar el registro (paso 3, `--revision` mayor) y reiniciar (`up -d`).** El registro solo se lee al arrancar. Con el registro activo, quien no esté en él no solo deja de leer Azure: **deja de ver todos los expedientes importados de Azure**, sin aviso en la lista, y recibe 403 al abrirlos. No hay excepción para administradores (TRUST 5 M2).
6. **Volver atrás:** quitar las dos variables de `v4.deploy.env` y `up -d` (vuelve a la organización única de hoy). Los expedientes importados de MobilityAppsInc siguen visibles, pero pierden la actualización desde Azure y la descarga de adjuntos hasta reactivar el registro (L5).
7. **Nota:** el compose ahora fija `V4_AZURE_CONNECTIONS_FILE` desde `V4_AZURE_CONNECTIONS_HOST_FILE`; un valor en el archivo de entorno de ejecución se ignora (L4). Hoy está vacío.

## Siguiente

Suite completa en verde, TRUST 5, commit y esperar que el PO guarde los tokens (runbook paso 1).
