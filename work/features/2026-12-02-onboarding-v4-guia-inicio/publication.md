# Publicación · «Configurar áreas» + guía «Tu siguiente paso» (F1 y F2)

**Estado:** publicada y verificada.
**Fecha:** 2026-12-02 09:05 UTC.
**Release:** `3966606405be2fa2348225e29444c330e83aed56`, rama `feat/v4-guia-inicio-20261202`. Incluye «Configurar áreas» (`72ec3b1`, historia Mis áreas v4) y la guía (`8e7370d`).
**Base reemplazada:** `7d097f4` en V4, People y el perfil de Hermes (revisión `8f322ca2…`).

## Qué cambió

- **People:** «Configurar áreas» para las propias áreas de cada persona, entre todas las áreas activas (riesgo M1 aceptado por el PO).
- **Hermes:** textos del perfil y del broker; orienta a «Configurar áreas» para agregar áreas. El perfil pasó de la revisión `8f322ca2…` a `bc4c509d…`.
- **V4 web:**
  - ventana «Configurar áreas»; la selección se abre al entrar si no tienes áreas;
  - panel «Tu siguiente paso» y botón con contador;
  - `GET /api/guide/state` y `POST /api/guide/azure/lookup`;
  - asistente de Azure con «importar».

## Procedimiento

Script `deploy/guide-deploy.py`, la misma receta de Mis áreas con base `7d097f4`.

- **`prepare`:**
  - comprueba que las bases coincidan, incluidos los archivos de Hermes byte a byte, y que el runtime fuera de alcance no haya cambiado;
  - compila las imágenes y corre el preflight de V4 (SSO, Azure, documental, 11 identidades);
  - valida el perfil de Hermes en una copia aparte.
- **`cutover`:**
  - drenaje: 0 trabajos y 0 ejecuciones de Hermes activas;
  - luego People → Hermes → V4, cada paso con respaldo verificado por hash y reversión propia (no fue necesaria);
  - política de red reaplicada con el mismo `policyHash`.

Respaldo: `/root/.config/dashboardma-onboarding-v4/backups/guide-20261202T090441.249349Z`.

## Verificación

| Comprobación | Resultado |
|---|---|
| Artefacto | SHA-256 `ab4ed9a1…1d5b`, idéntico en local y en el servidor |
| Suites antes de publicar | V4 373/373 (secuencial), People 27/27, broker y contrato del runtime PASS |
| Datos | Huellas iguales antes y después (V4: 15 archivos); respaldo verificado |
| Servicios ajenos | V2, V3 y extractor sin cambios; configuración privada intacta |
| Adaptadores | Hermes disponible (`bc4c509d…`) y extractor disponible |
| `npm run smoke:v4` | exit 0 |
| Archivos servidos | `guide.js`, `my-areas.js`, `app.js`, `styles.css`, `chat.js` y `chat.css` idénticos al commit |
| Rutas nuevas | `/api/guide/state` sin sesión: 401; `/api/guide/azure/lookup` con Origin ajeno: 403; `/dashboard/equipo/api/self` sin sesión: 401 |
| Rutas vecinas | V2, V3, Equipo y People: 200 |

Las comprobaciones públicas son de solo lectura. No se usaron sesiones reales ni se importaron tickets reales.

## Reversión

- **V4:** recrear `onboarding-v4` con el entorno y el pin de `releases/7d097f4…/private` y reaplicar el egress.
- **People:** `up -d --no-deps people` con `releases/7d097f4…/private/people.deploy.env`.
- **Hermes:** restaurar los 4 archivos de `backups/guide-…/hermes/` y reiniciar el servicio.

No restaurar volúmenes salvo pérdida confirmada.

## Pendiente humano

Ninguno. El acta UAT del PO y TRUST 5 se completaron el 2026-12-04; CP5 está cerrado (`cp5-closure.md`).
