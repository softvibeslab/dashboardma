# Publicación · Mis áreas (plan a)

**Estado:** publicada y verificada.
**Fecha:** 2026-12-02 07:24 UTC.
**Release:** `7d097f467794046ede9111ebe7df6a1bb2e91b5a`. Rama `feat/v4-mis-areas-20261201`, desde la base publicada `a43bfb7`.
**Bases productivas reemplazadas:** V4 web `4372bd26e1f19cf034b9f21639e03595222e7662`; People `f581c5f2765d102d76693e100c35d04031cdf5d2`; perfil Hermes con revisión `6d42dd53…201b`.
**Host:** el host productivo de `iamobilityappsinc.com`, igual que en los releases anteriores.

## Qué se publicó

Tres componentes, en orden compatible:

1. **People** (`dashboardma-people:7d097f4…`): `GET/POST /api/self` (`person.areas.self`), restringido por el plan a. Solo confirma, quita o elige la principal entre áreas asignadas por coordinación; las personas deshabilitadas quedan bloqueadas.
2. **Broker y perfil de Hermes** (`dashboardma-onboarding-v4-hermes.service`): acepta el campo opcional `team` y la salida `teamAreas` en `propose`. Cambian AGENTS.md, SOUL.md y el skill `v4-proposal-apply`. El worker no cambió. El perfil pasó de la revisión `6d42dd53…` a `8f322ca2…`.
3. **V4 web** (`dashboardma-onboarding-v4:7d097f4…`): modal «Bienvenido» para confirmar áreas asignadas, menú del nombre con «Mis áreas» y «Cerrar sesión», propuesta «Mis áreas» en el chat. El extractor y su imagen `ee15c66…` se conservaron.

Además, en el repositorio: manual interactivo `docs/onboarding-v4/wiki/mis-areas-manual.html`, manual en el README y nota técnica en `docs/people/equipo.md`.

## Procedimiento

Script `deploy/mis-areas-deploy.py`, adaptado de la receta revisada de chat-visibility.

- **`prepare`:** no cambia ningún servicio en ejecución.
  - Verifica que las bases de producción coincidan con el release, incluidos los archivos de Hermes byte a byte, y que el runtime fuera de alcance no haya cambiado (egress, extractor, worker de Hermes).
  - Compila las imágenes de People y V4 y corre el preflight de V4 (SSO, Azure, documental y 11 identidades).
  - Valida el perfil nuevo de Hermes en una copia aparte.
- **`cutover`:**
  - Drenaje: 0 trabajos documentales, de contexto, de chat y de archivos, y 0 ejecuciones activas de Hermes.
  - Luego, en orden:
    1. **People:** paro, respaldo de datos y del directorio derivado verificado por hash, arranque y verificación de que los datos no cambiaron.
    2. **Hermes:** respaldo de los 4 archivos, reemplazo, reinicio del servicio y verificación de que cargó la revisión de perfil esperada.
    3. **V4:** paro, respaldo de datos verificado por hash, arranque, reaplicación de la política de red (mismo `policyHash`) y verificación de los adaptadores.
  - Cada paso tenía su propia reversión. No fue necesaria.

Respaldo: `/root/.config/dashboardma-onboarding-v4/backups/mis-areas-20261202T072224.729411Z` (People: datos y directorio; Hermes: 4 archivos; V4: datos, configuración privada y recibo de egress).

## Verificación

| Comprobación | Resultado |
|---|---|
| Artefacto | `git archive` del commit, SHA-256 `8f6d10e2…5d37`, idéntico en local y en el servidor |
| Suites del release antes de publicar | People 27/27, V4 362/362 (secuencial), broker y contrato del runtime PASS, manual 23/23 |
| Datos | People: 1 archivo; V4: 15 archivos. Huellas iguales antes y después; respaldo verificado |
| Servicios ajenos | V2, V3 y extractor sin cambios (mismo ID e imagen); configuración privada intacta |
| Adaptadores tras publicar | Hermes disponible (revisión `8f322ca2…`, 0 ejecuciones activas); extractor disponible |
| `npm run smoke:v4` | exit 0, todas las comprobaciones `ok` |
| Archivos servidos | `my-areas.js`, `app.js`, `chat.js`, `styles.css` y `chat.css` idénticos byte a byte al commit; `Cache-Control: no-store` |
| API nueva | `GET /dashboard/equipo/api/self` sin sesión: 401; `POST` con Origin ajeno: 403; salud de People: 200 |
| Rutas vecinas | `/dashboard/onboarding-v2/`, `/dashboard/onboarding-v3/`, `/dashboard/equipo/` y `/dashboard/people/`: 200 |

No se ejecutaron acciones con sesiones reales ni se modificaron áreas de personas reales. Las comprobaciones públicas son de solo lectura.

## Efecto visible para el equipo

- Quien tenga áreas asignadas por coordinación y aún no haya confirmado su onboarding verá **una vez** «Bienvenido» con sus áreas marcadas. Puede usar «Ahora no».
- Quien no tenga áreas verá el aviso para pedirlas a coordinación.
- Para que los cambios aparezcan hay que recargar la página.

## Reversión

- **V4:** volver a crear `onboarding-v4` con el entorno y el pin del release `4372bd2` (`releases/4372bd2…/private`) y reaplicar el egress con su script.
- **People:** `up -d --no-deps people` con `releases/f581c5f…/private/people.deploy.env`. El código anterior ignora la marca `onboarding`.
- **Hermes:** copiar los 4 archivos de `backups/mis-areas-…/hermes/` a sus rutas (`targets.json`) y reiniciar `dashboardma-onboarding-v4-hermes.service`.

No restaurar volúmenes salvo pérdida de datos confirmada.

## Evidencia

- [Despliegue](evidence/deployment.json)
- [Preparación](evidence/preflight.json)
- [Artefacto](evidence/release-artifact.json)
- [Smoke público](evidence/public-smoke.json)
- [Suite secuencial del release](evidence/release-suite-v4-sequential.txt)
- [Capturas UAT sintéticas](evidence/uat/)

## Pendientes humanos

- ~~Acta UAT del PO~~: hecha el 2026-12-04.
- ~~Ratificación formal de CP1/CP2~~: hecha el 2026-12-04.
- Backlog de seguridad bajo: B1 (sin límite de frecuencia) y B2 (control optimista al aplicar desde el chat).
