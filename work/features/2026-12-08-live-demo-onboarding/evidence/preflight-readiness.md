# Preparación de release — onboarding de demo en V4

**Estado:** receta preparada; nueva release todavía sin SHA final. No se ejecutaron `prepare`, `cutover`, build remoto ni traslado de código para esta feature. La consulta remota fue de solo lectura. Su snapshot saneado y fecha UTC están en [preflight-readiness.json](preflight-readiness.json).

**Alcance aprobado:** frontend únicamente, sobre `app.js`, `guide.js` y `styles.css` existentes. Sin assets nuevos, allowlist del servidor, CSP, endpoints, migraciones ni cambios de configuración. Ver [FTD](../ftd.md).

## Base y comprobaciones ejecutadas

- Base local inicial: `4b4ade46c62e7a82fa3330740a074b92859d7aaf`; los commits posteriores a `9cabea0` sólo contienen documentación y dashboard offline. El código productivo inicial coincide con la release publicada.
- Base productiva revalidada: `dashboardma-onboarding-v4:9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5`, running/healthy, con la misma identidad del último recibo.
- Extractor conservado: `dashboardma-onboarding-v4-extractor:ee15c662a64489203a01bc3b5b0494588570c0d1`. Extractor, People, V3 y V2 continúan running/healthy, con sus identidades previas.
- Seis manifests Compose presentes más `private/keep-existing-extractor.override.yml`: siete archivos obligatorios. El pin apunta a la revisión del extractor conservado; no se debe omitir porque el override de contexto usa `V4_RELEASE` para su imagen por defecto.
- `private/v4.deploy.env`, `private/runtime.env` y el pin son archivos regulares no simbólicos, modo `0600`; su directorio es `0700`. No se mostraron sus contenidos. La igualdad del entorno efectivo queda pendiente de `prepare`.
- Los cinco archivos protegidos del runtime local coinciden por SHA-256 con la fuente de la release remota: egress, script extractor, Dockerfile extractor, cliente extractor y override de contexto. Los seis manifests locales no tienen cambios respecto a `9cabea0`.
- El recibo egress coincide con el contenedor/IPs y las cadenas/hooks actuales; misma política documentada en el despliegue anterior. No se aplicaron reglas.
- El respaldo anterior `enrich-handoff-20261208T084924.550990Z`, su directorio de datos y manifiesto existen; directorio `0700`. Esto no sustituye el respaldo nuevo requerido para el próximo cutover.
- La conexión SSH anterior reutilizable había expirado. La consulta nueva mediante `dashboardma-vps`, autenticación existente y `BatchMode=yes`, funcionó. No se modificó infraestructura ni se copiaron credenciales. Se usó Python `-B` para evitar generar bytecode durante la lectura.

## Receta adaptada

[deploy-live-demo-onboarding.py](deploy-live-demo-onboarding.py) conserva la lógica de la receta que publicó el handoff. Cambios limitados:

| Elemento | Nuevo valor |
|---|---|
| Base/rollback `OLD_WEB_REVISION` | `9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5` |
| Extractor | Sin cambio: `ee15c662a64489203a01bc3b5b0494588570c0d1` |
| Preflight temporal | `/tmp/v4-live-demo-onboarding-preflight` |
| Recibo preflight | `private/live-demo-onboarding-preflight.json` |
| Recibo despliegue | `private/live-demo-onboarding-deployment.json` |
| Prefijo respaldo | `live-demo-onboarding-<UTC>` |

Validación ejecutada: parseo AST Python, constantes de base/extractor, seis manifests, pin obligatorio, cinco archivos protegidos coincidentes y `--help`: PASS. No se invocaron funciones operativas.

**Excepcion TDD:** receta de operación/configuración y documentación. La validación descrita comprueba sintaxis y adaptación; el código productivo del tour requiere sus pruebas RED/GREEN y gates propios antes de publicar.

## Precondiciones todavía pendientes

1. Root aporta el SHA completo revisado después de las pruebas de controlador/integración, `check:v4`, suite V4, revisión y gobierno. Archivar exactamente ese commit; no reutilizar el archivo anterior `9cabea0`, que no contiene el tour.
2. Comprobar checkout/alcance y hashes del archivo antes/después del traslado. Instalar en una release nueva bajo `/root/.config/dashboardma-onboarding-v4/releases/<SHA>/source`; no sobrescribir otra existente.
3. Revalidar base healthy, vecinos y pin inmediatamente antes de preparar. Si la producción cambió desde `9cabea0`, conciliar antes de seguir.
4. `prepare` heredará únicamente configuración privada de `releases/9cabea0.../private`, cambiará revisión/rutas y exigirá entorno efectivo idéntico al contenedor vivo, incluido `V4_SECRETS_KEY`. Construirá sólo web y comprobará runtime/SSO/Azure/documental con directorio temporal. No imprimir `compose config`, `.env` ni `.Config.Env` completos.
5. `cutover` requiere sus hashes de imagen/configuración, siete manifests/pin, egress vigente y cero jobs activos, además de Hermes disponible sin ejecuciones y extractor disponible. No se inspeccionaron ni cancelaron jobs en esta preparación; el drain debe ejecutarse inmediatamente antes del corte. Esperar si hay trabajo activo.
6. Tras detener únicamente web, repetir la comprobación de jobs, crear un respaldo nuevo y verificar sus hashes antes de levantar la imagen nueva. Conservar datos y configuración, extractor/People/V3/V2 y la misma política egress.
7. Después del cutover: health de los cinco servicios, smoke público 7/7 y hashes HTTP de `app.js`, `guide.js` y `styles.css` iguales al commit revisado. UAT de consulta con sesión corporativa existente, sin generar/regenerar casos, guardar datos ni enviar consultas.

## Invocación futura

Ejecutar únicamente tras recibir SHA/gates y autorización operativa de root, con el archivo nuevo ya verificado e instalado. Ambos comandos deben usar el mismo SHA:

```sh
LIVE_DEMO_RELEASE_ROOT="/root/.config/dashboardma-onboarding-v4/releases/${LIVE_DEMO_REVIEWED_REVISION:?Set the exact reviewed full commit}"
python3 "$LIVE_DEMO_RELEASE_ROOT/source/work/features/2026-12-08-live-demo-onboarding/evidence/deploy-live-demo-onboarding.py" prepare "$LIVE_DEMO_REVIEWED_REVISION"
python3 "$LIVE_DEMO_RELEASE_ROOT/source/work/features/2026-12-08-live-demo-onboarding/evidence/deploy-live-demo-onboarding.py" cutover "$LIVE_DEMO_REVIEWED_REVISION"
```

Si SSH se interrumpe durante una operación, inspeccionar recibo y estado antes de reintentar. Puede emplearse un ControlMaster temporal con keepalive usando las credenciales existentes; no es necesario cambiar el servidor.

Ante fallo durante el corte, el runner intenta recrear sólo el web anterior `9cabea0` con su pin, reaplica la política egress y verifica health/vecinos. No restaura automáticamente el volumen ni reinicia el extractor. Conserva la evidencia de rollback para intervención si alguna comprobación falla.
