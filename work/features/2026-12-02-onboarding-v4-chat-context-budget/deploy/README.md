# Publicación del presupuesto de contexto

Este directorio contiene un **artefacto operativo preparado**. Su creación y las pruebas offline no despliegan nada. No se ejecutaron SSH, Docker ni systemd durante su validación local.

## Alcance exacto

- Base web exigida: `5e6deb6ccc287e18e260f7f89bf90a6af32dab11`.
- Web nueva: imagen creada desde el commit revisado; actualización solo del servicio `onboarding-v4`.
- Hermes: dos archivos, `scripts/onboarding-v4-hermes-broker.py` y `scripts/onboarding-v4-hermes-worker.py`, en `/srv/mobilityapps/hermes/onboarding-v4/release`.
- El perfil existente se compara por hash y conserva su revisión. People, V2, V3 y el extractor se protegen comparando ID, imagen y fecha de arranque. El extractor mantiene `ee15c662a64489203a01bc3b5b0494588570c0d1`.
- Los datos de V4 y la configuración privada se respaldan y verifican; nunca se restauran volúmenes automáticamente.

## Uso por el operador

Instalar primero el archivo del commit revisado en `releases/<commit>/source`, verificar su SHA-256 y colocar el helper en el directorio privado del release. Usar el identificador completo de 40 caracteres.

```sh
python3 context-budget-deploy.py prepare <commit>
python3 context-budget-deploy.py cutover <mismo-commit>
```

`prepare` compila solamente la imagen web, valida SSO/Azure/documental, carga el perfil existente con los scripts nuevos en una ubicación separada y verifica que ningún servicio ni archivo de Hermes haya cambiado. Registra `private/context-budget-preflight.json`.

`cutover` verifica nuevamente la base, fuentes e imágenes. Exige cero trabajos V4 y cero ejecuciones Hermes; para la web y vuelve a comprobar la ausencia de tareas con un proceso Node temporal que solo consulta los sockets privados. Luego respalda los datos y scripts, detiene Hermes, sustituye los dos scripts de forma atómica por archivo, arranca Hermes y comprueba la misma revisión de perfil. Finalmente arranca solo la nueva web, reaplica la política de red y verifica salud, datos, configuración y servicios protegidos.

La sustitución de dos archivos no es una operación atómica conjunta. Hermes permanece detenido durante ambas copias; por ello no puede cargar una mezcla de versiones. Si algo falla, el helper restaura los dos scripts previos y la web anterior, con egress verificado, conservando el volumen actual. Si la recuperación falla, el error señala atención operativa y deja `rollback.json` privado.

## Comprobación offline

```sh
python3 work/features/2026-12-02-onboarding-v4-chat-context-budget/deploy/validate-offline.py
```

Nueve pruebas con archivos temporales y mocks verifican preparación sin reinicios, publicación normal, reversión por fallo web, fallo al iniciar Hermes, sustitución parcial de scripts, carrera de trabajos y detección de cambios de fuente antes de detener servicios. Se preservan modos de archivo y hashes de datos. [Salida ejecutada](offline-tests.txt).

## Límites operativos

- Hay una interrupción breve de la web y de Hermes durante el cambio. El drenaje evita interrumpir tareas admitidas; si detecta una carrera, restablece la web anterior y exige volver a intentarlo más tarde.
- La preparación falla si producción dejó de coincidir con la base o si el perfil cambió. Se debe reconciliar esa diferencia, sin saltar las comprobaciones.
- Estas pruebas no validan conectividad real, capacidad de disco, comportamiento nativo del modelo ni la salud del servicio publicado. Esas comprobaciones corresponden al agente principal antes/después de ejecutar el despliegue.
- El helper no ejecuta inferencias ni cambia sesiones/casos; el proceso temporal de salud no inicia el servidor V4.

Se excluyen de la comparación de configuración únicamente `cron/ticker_heartbeat` y `cron/ticker_last_success`: son señales periódicas del runtime que cambian sin editar el perfil. No se modifican. El resto de archivos, la revisión efectiva del perfil, scripts y procesos siguen verificados. Una prueba comprueba esta exclusión y otra que cambiar `profile.json` aún bloquea antes de parar servicios.
