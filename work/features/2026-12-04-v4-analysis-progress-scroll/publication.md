# Publicación del scroll de análisis

Fecha: 2026-12-04 (America/Cancun).

Autorización del usuario: «ya publica» (conversación Codex).

- Release: `fbce530c1fb59c77756ac2fa9c7f88158fc680f9`.
- Base productiva comprobada: `bcc3edb4a7bb67f870d6a85c88f3074fffa02308`.
- Alcance ejecutable: siete líneas agregadas en `public/onboarding-v4/styles.css`.
- Archivo de release: `git archive`, SHA-256 `54116889582a536b0634e2ef59da85ed59fffef9836e64386071410fee3d6ac6`.
- Validación previa: layout en cinco viewports, `check:v4`, suite 681/681 en serie y gobernanza del FTD con marco central. Limitaciones de ejecución paralela registradas en [ftd.md](ftd.md).

## Estado

**Publicado y healthy** a las **17:09:40 de Cancún**, release `fbce530c1fb59c77756ac2fa9c7f88158fc680f9`. Preparación/cambio del servicio por un único agente; verificación pública y visual independiente al finalizar.

## Comprobaciones ejecutadas

- PASS: imagen construida, `config --quiet` y preflight (`runtimeValid`, SSO, Azure y documentaryReady). Configuración privada efectiva idéntica a la anterior, incluida la llave de cifrado existente; siete manifiestos Compose conservados.
- PASS: cero trabajos activos antes del corte; respaldo de 52 archivos verificado mediante hashes y datos idénticos después del reinicio. Sólo se reemplazó `onboarding-v4`.
- PASS: nuevo contenedor healthy; Hermes/extractor disponibles, servicios vecinos preservados y mismo `policyHash` de egress.
- PASS: siete comprobaciones públicas; HTML/CSS/JavaScript/configuración HTTP 200 y API privada HTTP 401 anónima. [Smoke](evidence/public-smoke.json).
- PASS: CSS publicado coincide con el checkout (`700bab6f5bd6511fafd891539bf489edb55a1b09fde1cbc1285bc13784d4c076`) y sirve `Cache-Control: no-store`. [Comprobación](evidence/published-css.json).
- PASS: Chrome con sesión existente, recarga forzada del caso solicitado, apertura del popup, scroll hasta las acciones finales con título/X inmóviles y visibles, cierre y reapertura. No se inició otra generación. [Registro UI](evidence/published-ui.md).

La primera preparación se detuvo por un `containerId` obsoleto en el recibo de egress previo. Se comprobaron IPs, política, cadenas y hooks idénticos; se actualizó únicamente ese identificador, preservando el recibo anterior. Sin cambios a IPs, reglas ni allowlists. [Evidencia](evidence/egress-receipt-refresh.json).

[Recibo de despliegue](evidence/deployment-receipt.json), [prepare](evidence/deploy-prepare-recheck.log) y [cutover](evidence/deploy-cutover.log). El 404 transitorio observado durante el reemplazo se resolvió; el smoke posterior pasa completo.

## Reversión

Conservar la release anterior y su configuración privada. La receta operativa restaura únicamente su contenedor web y reaplica la política de egress existente; no restaura automáticamente el volumen ni elimina datos.

Respaldo privado en servidor: `/root/.config/dashboardma-onboarding-v4/backups/analysis-scroll-20261204T220837.427675Z`. Receta ejecutada: [deploy-analysis-scroll.py](evidence/deploy-analysis-scroll.py), con modo `prepare` y luego `cutover` para el SHA publicado. No fue necesario ejecutar rollback.
