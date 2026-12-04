# Publicación — Reporte para el cliente, tablero y progreso del análisis

**Fecha:** 2026-12-04 · **Release:** `82537e362e5cc593c00a90fd601647e975fb7f4a`
**Rama:** `feat/v4-discovery-share-20261204` (feature `0dcbca4`, integra `ee0a71a` en `aefb575`,
arreglos TRUST 5 `82537e3`) · **Release anterior:** `ee0a71ade837cd9bb07a0a43313538bfc3b886f5`

## Qué se publicó

- **Tablero en el reporte (REQ-01):** al publicar, se escribe el manifiesto `azure-<id>` y la
  pestaña Tareas activa el tablero de responsables. Acceso por `access/_default.json` (privado).
- **Popup de progreso (REQ-02):** al importar un requerimiento de Azure se abre el popup con el
  avance real (adjuntos en la bóveda, etapas de Hermes y publicación del reporte; sondeo cada 3 s).
  El indicador «Análisis: n de N» en el encabezado del caso lo reabre.
- **Link externo para el cliente (REQ-03, ADR-013):** panel «Compartir con el cliente» en la
  pestaña «Reporte ↗» (solo para la lista privada): vigencia de 1 a 90 días (14 por defecto),
  copia congelada de 5 pestañas sin personas, horas, preguntas internas, tablero ni correos;
  revocable; ruta `/dashboard/onboarding-v4/compartido/<token>`.
- **Seguridad del reporte (TRUST 5):** incrustación del DATA sin patrones `$` y con `<`, U+2028 y
  U+2029 escapados (también protege la página interna que ya existía).

## Receta ejecutada (host `dashboardma-vps`)

1. `git archive` del HEAD `82537e3`: sha256 `d7ec50bb…24e3bdc78`, igual en el host.
2. Release en `releases/<SHA>/source`; `private/` copiado de `ee0a71a` con `V4_RELEASE` y
   `compose-cmd.txt` reapuntados.
3. `compose config --quiet` OK → `build` → `server.js --inherit-v3 --check-config` OK.
4. Respaldo del volumen → `/root/backups/v4-data-pre-82537e3….tar.gz` (1.0 MB).
5. Archivos privados en el volumen (1000, permisos 700/600, sin valores en el repo ni en la salida):
   `assignment-boards/access/_default.json` y `discovery-shares/access.json`, con las mismas 6
   personas que asignan en el tablero SFA (D-03, D-05).
6. `up -d --no-deps onboarding-v4` → `healthy` con la imagen nueva.
7. Configuración: `discoveryReport.auto` encendido con `EnrichConfigService.update` (revisión 2,
   queda en `history` con el actor `deploy:v4-reporte-cliente-20261204`). `flag.enabled` ya estaba
   encendido (D-06).

## Verificación en producción

| Check | Resultado |
|---|---|
| `scripts/v4-deployed-smoke.mjs` | 7/7 OK |
| `GET /dashboard/onboarding-v4/compartido/<token inválido>` | 404 con la página genérica; CSP `default-src 'none'`, `no-store`, `no-referrer`, `noindex` |
| `GET /dashboard/onboarding-v4/analysis-panel.js` | 200 `text/javascript` |
| `GET /dashboard/enrich/3567/` anónimo | 302 → login con `returnTo` |
| `GET …/api/cases/<id>/analysis-progress` sin sesión | 401 |
| Log del contenedor, 10 min | 0 errores |

## Reversión

`V4_RELEASE=ee0a71a…` con el `compose-cmd.txt` de ese release + `up -d --no-deps onboarding-v4`.
Datos: restaurar `/root/backups/v4-data-pre-82537e3….tar.gz`. La configuración se apaga desde
/admin (`discoveryReport.auto`); los archivos de acceso se pueden borrar sin efecto en lo demás.

## Pendiente (UAT ESC-09 con el PO)

1. En el caso del ticket 3567, pestaña «Reporte ↗» → «Volver a generar y publicar» (así el
   reporte toma el tablero de responsables).
2. Crear un link para el cliente, abrirlo en una ventana privada y revisar que solo vea las 5
   pestañas; revocarlo y confirmar «Este enlace ya no está disponible».
3. Importar un requerimiento nuevo de Azure y seguir el popup de progreso hasta «Abrir reporte».
4. Decidir los pendientes de D-08.
