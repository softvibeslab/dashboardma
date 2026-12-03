# Despliegue aislado de V4 con conexiones V3

Estado: **publicada** en https://iamobilityappsinc.com/dashboard/onboarding-v4/, healthy y con siete comprobaciones públicas correctas. [Registro de instalación y publicación](../../work/features/2026-11-26-onboarding-v4-team/publication.md). Continúa [el plan de herencia](../../work/features/2026-11-26-onboarding-v4-team/v3-inheritance-plan.md) y [CP2](../../work/features/2026-11-26-onboarding-v4-team/cp2-spec.md). La configuración efectiva de la V3 publicada se comprobó en el host antes de reutilizarla.

## Tres capas

| Archivo | Función |
|---|---|
| `deploy/onboarding-v4.compose.yml` | Servicio V4, SSO, archivo privado explícito, identidades y volumen propio. Sin puertos publicados ni router. |
| `deploy/onboarding-v4-preview.override.yml` | Router exclusivo `/dashboard/onboarding-v4` y descendientes en el proxy `coolify` existente. |
| `deploy/onboarding-v4-inherit.override.yml` | `V4_INHERIT_V3=true` y montaje del broker documental existente, solo lectura. |

La imagen usa Node 24 Alpine como V3, usuario `node` (uid1000), raíz de solo lectura y un único proceso. Los expedientes viven en `dashboardma-onboarding-v4-data`, montado en `/app/data/onboarding-v4`. V4 no lee el estado de V3. No escalar réplicas: el store serializa escrituras dentro de un proceso. El Dockerfile incluye el código de los adaptadores V2/V3 que importa V4; su allowlist excluye datos, archivos env, claves, pruebas y configuración privada. No instala dependencias ni ejecuta un agente nativo.

## Configuración privada explícita

Estas variables seleccionan recursos existentes; no contienen credenciales:

| Variable Compose | Valor requerido |
|---|---|
| `V4_RELEASE` | SHA completo revisado y presente en el código que se construye. |
| `V4_RUNTIME_ENV_FILE` | Ruta absoluta al archivo privado autorizado de runtime. Puede ser el mismo archivo de V3 si contiene toda la configuración necesaria. |
| `V4_ROLES_FILE` | Archivo JSON privado de identidades exactas `tid`/`oid`, con los mismos roles ya autorizados en V3; se monta como `/run/v4/roles.json`. |
| `V4_PUBLIC_ORIGIN` | `https://iamobilityappsinc.com`, el origen exacto del router y SSO existentes. |
| `V4_BROKER_DIRECTORY` | Directorio del broker documental ya autorizado; en la receta V3 es `/run/dashboardma-v3-broker`, con `broker.sock`. Se monta como `/run/v4/llm`. |

El runtime privado aporta `SESSION_SECRET` compatible con la sesión corporativa existente y las claves admitidas `V4_*` o `V3_*`: `AZURE_PAT`, `AZURE_IMPORT_POLICY`, `AZURE_ALLOWED_IDS`, `AZURE_ALLOWED_PROJECT`, `HERMES_MODEL`, `HERMES_BROKER_KEY`, `HERMES_AUTHORIZED`. No se copian valores al repositorio, imagen, argumentos de build ni evidencias. El archivo debe ser legible por Compose en el host y quedar fuera de Git. La identidad se decide por el archivo exacto de roles; pertenecer a Azure no otorga permisos V4.

Con herencia activa, una variable `V4_*` presente gana a su equivalente `V3_*`, incluso si su valor es vacío. Un valor V4 vacío permite apagar una conexión heredada. `V4_HERMES_AUTHORIZED=true` o su equivalente V3 debe existir para habilitar el broker; no se activa por montar el socket. La receta no decide modelo ni autorización: reutiliza la configuración explícita. El puerto, ruta, directorio de datos y modo SSO quedan fijados a V4 por Compose. Las rutas de identidades y socket se adaptan a los montajes del contenedor.

La V3 publicada puede repartir su configuración entre archivo SSO, archivo enrichment y variables del compose. Un solo archivo V3 no necesariamente incluye el modelo y el flag de autorización. Antes de usar `V4_RUNTIME_ENV_FILE`, comprobar que representa la configuración efectiva autorizada. Si falta una clave, el operador completa el archivo privado seleccionado con la configuración existente; no buscar credenciales en otros servicios. No reutilizar roles de revisión sintéticos ni ampliar permisos automáticamente. Comprobar lectura de identidades y acceso de uid1000 al socket con sus permisos actuales; no cambiar permisos del broker para forzar conexión.

Azure permanece en lectura y en el scope ya admitido `MobileappsAmerica/agileNestCorp`, respetando su política y IDs/proyecto autorizados. El broker se usa para IA documental supervisada: sus propuestas requieren revisión humana. Montar un socket no demuestra que la integración esté operativa; `--check-config` verifica readiness y no genera contenido ni importa expedientes.

## Construcción y comprobaciones

Ejecutar desde una revisión limpia del producto en el host de destino. La sesión SSH y las rutas privadas se resuelven fuera del repositorio. El despliegue usa un proyecto Compose propio para evitar recrear otros servicios.

```sh
export V4_RELEASE='<SHA-completo-revisado>'
export V4_RUNTIME_ENV_FILE='/ruta/privada/runtime-autorizado.env'
export V4_ROLES_FILE='/ruta/privada/identidades-v4.json'
export V4_PUBLIC_ORIGIN='https://iamobilityappsinc.com'
export V4_BROKER_DIRECTORY='/run/dashboardma-v3-broker'

docker compose -p dashboardma-v4 \
  -f deploy/onboarding-v4.compose.yml \
  -f deploy/onboarding-v4-preview.override.yml \
  -f deploy/onboarding-v4-inherit.override.yml config --quiet

docker compose -p dashboardma-v4 \
  -f deploy/onboarding-v4.compose.yml \
  -f deploy/onboarding-v4-preview.override.yml \
  -f deploy/onboarding-v4-inherit.override.yml build onboarding-v4

docker compose -p dashboardma-v4 \
  -f deploy/onboarding-v4.compose.yml \
  -f deploy/onboarding-v4-preview.override.yml \
  -f deploy/onboarding-v4-inherit.override.yml run --rm --no-deps \
  --entrypoint node onboarding-v4 src/onboarding-v4/server.js --check-config
```

Usar `config --quiet`: la salida completa de `compose config` contiene el entorno resuelto. `--check-config` devuelve solo disponibilidad, número de identidades y nombres de claves heredadas. Debe confirmar SSO configurado y readiness de las conexiones esperadas; no imprime secretos. Si el broker no responde, detener la publicación y corregir la ruta/configuración existente. Esta comprobación no reemplaza la prueba del inicio de sesión con una identidad autorizada.

## Publicación y retirada del servicio V4

Tras confirmar código revisado, configuración privada, volumen V4 restaurable si ya existe, red `coolify`, SSO y conexiones, publicar únicamente este servicio:

```sh
docker compose -p dashboardma-v4 \
  -f deploy/onboarding-v4.compose.yml \
  -f deploy/onboarding-v4-preview.override.yml \
  -f deploy/onboarding-v4-inherit.override.yml up -d --no-deps onboarding-v4
```

Comprobar imagen y revisión, health, raíz y assets V4, respuesta 401 sin sesión en `/dashboard/onboarding-v4/api/cases` y sesión corporativa/roles con usuario autorizado. El router tiene prioridad12000, puerto4194 y coincidencia exacta de raíz o descendiente; no captura `/dashboard/onboarding-v40`. Verificar también que la URL V3 existente sigue respondiendo. No usar generación IA ni importación corporativa como prueba automática de salud.

La comprobación pública reproducible desde el checkout es:

```sh
npm run smoke:v4
# Para otro origen autorizado:
npm run smoke:v4 -- --origin https://ejemplo.test
```

Realiza siete GET anónimos: configuración SSO y ruta V4, HTML identificado por su título, JavaScript/CSS y rechazo 401 JSON de `access`/`cases`. No sigue redirecciones al login ni muestra su contenido. Devuelve exit 0 únicamente si todos cumplen el contrato; un 302 del middleware genérico no demuestra que V4 esté instalada. Cada consulta tiene un máximo de cinco segundos y lectura acotada. Este smoke no inicia sesión ni comprueba roles corporativos, Azure o inferencia; esas verificaciones se realizan por separado con el acceso autorizado.

Para retirar V4, ejecutar `stop onboarding-v4` y luego `rm -f onboarding-v4` con el mismo proyecto y los mismos tres `-f`. Conservar el volumen; no usar `down -v`. Para volver a una imagen V4 anterior, seleccionar su SHA en `V4_RELEASE` y volver a crear solo `onboarding-v4`, comprobando compatibilidad del esquema. No recrear V3, su broker ni el proxy. Las tres capas son un único manifiesto operativo y se conservan juntas.

## Evidencia de preparación local

Excepcion TDD: Dockerfile, manifiestos Compose y esta receta son configuración/documentación; se validan mediante Compose con variables sintéticas, construcción y smoke aislado. El comportamiento de herencia y arranque lleva RED→GREEN en las pruebas de runtime de la feature.

- Docker CLI 29.9.3, engine Colima 29.5.2 y Compose 5.7.1 disponibles en el entorno local el 2026-11-26.
- `docker compose ... config --quiet` y lectura programática de `config --format json`, solo con archivo y valores sintéticos: las tres combinaciones (base, base+preview, base+preview+inherit) pasan. Aserciones verificadas: único servicio V4, SSO, estado/volumen propio, montajes de identidades y broker RO, sin puertos host, router exacto/descendiente, prioridad12000 y puerto4194.
- `docker build -f Dockerfile.onboarding-v4 --build-arg V4_REVISION=local-synthetic-9b26c5aae719e6c7 -t dashboardma-onboarding-v4:local-synthetic-9b26c5aae719e6c7 .`: construcción correcta en linux/arm64. Etiqueta de fuentes locales sintéticas calculada sobre los archivos del contexto permitido; no representa un commit limpio ni una publicación. El build emitió una advertencia heurística `SecretsUsedInArgOrEnv` sobre `V4_AUTH_MODE=sso`; ese valor declara el modo, no es una credencial.
- Smoke en contenedor efímero sin red ni puertos host, con identidad y secreto simulados, raíz RO y datos temporales V4: PASS uid1000, raíz no escribible, datos V4 escribibles, configuración SSO, raíz y assets 200, `/api/cases` 401, ruta vecina `/dashboard/onboarding-v40` 404 y exclusión de `.env`, tests, reuniones y datos V3. Contenedor y fixtures eliminados al terminar; no se modificaron contenedores existentes. La imagen local permanece identificada por su etiqueta sintética.
- Sin conexión SSH ni cambios al servidor remoto; no se comprueban todavía su red, archivos privados, broker, proxy ni SSO real.
