# Preparación de publicación de la guía posterior al enrich

Fecha: 2026-12-08, America/Cancun.

**Estado histórico:** preparación anterior al despliegue. `prepare` y `cutover` se ejecutaron después y publicaron `9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5`; ver [recibo final](deployment-result.json) y [UAT corporativa](production-uat-readonly.md). El texto siguiente conserva las precondiciones y observaciones de preparación, no describe pendientes actuales.

## Base real y acceso

La inspección remota de solo lectura comprobó la imagen `dashboardma-onboarding-v4:fbce530c1fb59c77756ac2fa9c7f88158fc680f9`, `running`, `healthy`, con identidad de contenedor e imagen iguales al acta del 4 de diciembre. Extractor, People, V3 y V2 también estaban healthy. El commit local `de05776` añade evidencias/documentación sobre esa base, sin cambios productivos adicionales.

Dos consultas posteriores fueron rechazadas por el puerto SSH. El único reintento autorizado al preparar este runner volvió a conectar correctamente y confirmó:

```text
dashboardma-onboarding-v4:fbce530c1fb59c77756ac2fa9c7f88158fc680f9 running healthy
```

Acceso mediante el alias SSH local `dashboardma-vps`, con autenticación existente y `BatchMode=yes`; no se copiaron credenciales al repositorio. El rechazo fue temporal en las consultas observadas. Se debe volver a comprobar conexión y base inmediatamente antes de preparar/publicar.

Smoke público durante esta revisión: **7/7 PASS** (`node scripts/v4-deployed-smoke.mjs`): configuración, HTML y tres assets 200; `access`/`cases` anónimos 401. No se ejecutó inferencia ni se modificaron expedientes.

No se pudo completar la primera inspección de jobs/adapters/egress durante el rechazo SSH. Su estado queda pendiente del `prepare`/`cutover`; no se da por verificado por el mero hecho de que el sitio responda.

## Runner

[deploy-enrich-handoff.py](deploy-enrich-handoff.py), derivado de la receta publicada de scroll de análisis. Cambios acotados:

- Base exacta anterior: `fbce530c1fb59c77756ac2fa9c7f88158fc680f9`.
- Extractor preservado: `ee15c662a64489203a01bc3b5b0494588570c0d1`.
- Nombre propio de preflight temporal, recibos y respaldo: `enrich-handoff`.
- Seis manifests Compose más `private/keep-existing-extractor.override.yml` obligatorio: **siete archivos**.
- Conserva comparación de configuración efectiva y `V4_SECRETS_KEY` sin imprimir sus valores; protección de servicios vecinos; drain; respaldo por hashes; política egress; rollback solo web.

Excepcion TDD: artefacto operativo de preparación/configuración, sin ejecución de publicación. Validación ejecutada: compilación Python en memoria, inspección AST de constantes, conteo de manifests/runtime preservado y `--help`, todos PASS. No se generó `__pycache__` ni se ejecutaron las funciones operativas.

## Precondiciones exactas

1. Código revisado, gates completos y SHA de 40 caracteres. Crear `git archive` de ese SHA y verificar su SHA-256 antes/después del traslado. Instalar el contenido en `/root/.config/dashboardma-onboarding-v4/releases/<SHA>/source`; nunca construir sobre un checkout sucio.
2. Base productiva exactamente `fbce530…` y healthy. Si cambió, conciliar código y actualizar la receta antes de ejecutarla. El extractor debe seguir con su revisión preservada.
3. Deben existir la configuración privada y pin anterior en `releases/fbce530…/private/`. `prepare` copia únicamente la configuración autorizada, cambia revisión/rutas y exige igualdad del entorno efectivo contra producción; no crea ni rota credenciales.
4. Deben permanecer iguales los cinco archivos de `UNCHANGED_RUNTIME`: scripts egress/extractor, Dockerfile del extractor, cliente extractor y manifiesto de su servicio. Si cambian, esta receta web no aplica.
5. `prepare` exige `config --quiet`, construcción solo de web, preflight Node con datos temporales y `runtimeValid`, `ssoConfigured`, `azureConfigured`, `documentaryReady` verdaderos. El extractor/socket debe continuar disponible; recibo egress, IPs y reglas deben coincidir. Ningún servicio protegido puede cambiar durante la preparación.
6. `cutover` verifica hashes del preflight/configuración/imagen, base y vecinos de nuevo. Requiere cero jobs activos de documental, contexto, archivos, chat, ecosistema, reportes, autoenrich y bóveda, además de cero ejecuciones activas en Hermes. Si hay trabajo, esperar; no cancelarlo para publicar.
7. Tras detener solo web, vuelve a comprobar jobs para detectar una solicitud en carrera; crea respaldo completo y compara hashes. Solo entonces levanta web nuevo, mantiene extractor/People/V3/V2 y reaplica la misma política egress a sus nuevas IPs.
8. Antes de declarar publicado: imagen exacta healthy; sockets disponibles; datos/configuración iguales; vecinos sin reinicio; egress verificado. Después, smoke 7/7, assets con hashes del commit revisado y UAT autenticada de solo lectura en un caso existente. Publicación/retry/CTA nuevos se validan con fixtures locales, sin crear ni regenerar casos productivos para el smoke.

## Invocación futura en el host

Solo después de que root proporcione el SHA revisado y los artefactos de release estén instalados:

```sh
python3 deploy-enrich-handoff.py prepare "$REVIEWED_REVISION"
python3 deploy-enrich-handoff.py cutover "$REVIEWED_REVISION"
```

Los recibos se conservan dentro del directorio privado de la nueva release: `enrich-handoff-preflight.json` y `enrich-handoff-deployment.json`. Los resultados públicos de validación deben conservar solo metadatos, conteos y hashes; nunca cuerpos de configuración o tokens.

Comandos exactos de archivo, traslado, verificación SHA-256, preflight, cutover y alcance de UAT: [deployment-commands.md](deployment-commands.md). Se encuentran preparados, no ejecutados.

## Reversión

Ante fallo después de intentar detener web, el runner recrea únicamente la imagen anterior con sus siete manifests/pin, reaplica su política egress y comprueba health/vecinos. **No restaura el volumen automáticamente**, no elimina reportes y no reinicia el extractor. Si la reversión falla, conserva los datos actuales y registra `rollback.json` en el respaldo privado para intervención operativa.
