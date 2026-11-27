# Personas y Equipo

La vista sencilla [Equipo](https://iamobilityappsinc.com/dashboard/equipo/) permite buscar una persona de Azure y asignarle una o varias áreas. La [vista completa Personas](https://iamobilityappsinc.com/dashboard/people/) conserva responsabilidades, notas, frentes y participaciones. Ambas usan el mismo documento organizativo.

**Estado del incremento Equipo → V4: pendiente de verificación de despliegue.** Implementación, manual, configuración y recuperación en [Equipo — personas y áreas](equipo.md). El resultado de publicación pertenece a [CP5](../../work/features/2026-11-27-people-simple-v4/cp5-closure.md).

## Fuente y responsabilidades

- Las identidades se leen de la copia privada `azure-devops-snapshot`, conservando su `syncedAt`. Se listan todas las personas de esa copia, aunque no tengan roles o clasificación. No equivale a todo el tenant ni a sincronización en vivo.
- People es la fuente canónica de áreas y fichas organizacionales: membresías, área principal, responsabilidades, habilitación y notas, con revisión e historial. No crea identidades, cambia nombres/correos en Azure ni concede permisos.
- Los frentes y participaciones de desarrollar/revisar/apoyar permanecen en el catálogo V2 existente. La vista completa llama a su API acotada `/dashboard/onboarding-v2/api/people-catalog` con la sesión legítima del usuario; V3 conserva su consumo del catálogo y staffing.
- La nueva proyección hacia V4 contiene áreas y membresías verificadas. No duplica el CRUD ni permite editar el derivado como una segunda fuente. No incluye notas, roles ni permisos de proyectos.
- La vista sencilla comprueba revisión y huella consumidas por V4 antes de anunciar **Aplicado en V4**. Si la persona no tiene vínculo, lo muestra sin crear una cuenta.

## Sesión, escritura e historial

Se conserva la cookie corporativa firmada `ma_ct_session`, la coincidencia exacta tenant/object ID y el login existente. No se copia al navegador una credencial de Azure. Una sesión ausente o inválida recibe 401; una cuenta sin acceso configurado recibe 403.

Las mutaciones requieren `coordinator`, Origin exacto, revisión vigente y `confirm:true`. `Guardar áreas` es la confirmación explícita de la vista sencilla. Se rechazan campos desconocidos, identidades inventadas y áreas no permitidas. Las responsabilidades QA o revisión no se convierten en permisos de aprobación.

La operación admite **un solo proceso escritor People**, con cola serial por ruta canónica y escritura atómica mediante archivo temporal/`rename`. Se retiró el lock persistente que podía bloquear la recuperación tras un crash; los archivos `.lock` heredados se ignoran sin borrarlos. No se ofrece coordinación entre varias réplicas escritoras ni una transacción distribuida entre People y sus consumidores.

El estado canónico se guarda antes de publicar la proyección. Un fallo de publicación deja estado pendiente recuperable en arranque, lectura o reintento, sin duplicar la decisión humana. Las áreas publicadas se archivan para conservar referencias históricas.

## Runtime y publicación

Arranque: `node src/people/server.js`, con `SESSION_SECRET`, `PEOPLE_ROLES_FILE`, `PEOPLE_DIRECTORY_FILE` y `PEOPLE_DATA_FILE` privados. Se conservan `PEOPLE_HOST`, `PEOPLE_PORT` y `PEOPLE_PUBLIC_ORIGIN`. La integración añade tres variables privadas descritas en [Operación](equipo.md#operación-y-despliegue), grupo de lectura y un directorio compartido People escritura / V4 lectura.

Producción utiliza `Dockerfile.people` y `deploy/people.compose.yml`; la vista alterna comparte el servicio y el puerto interno 4195. El proxy reconoce los prefijos exactos `/dashboard/people` y `/dashboard/equipo`. No se publica un puerto de host.

El montaje V4 es del directorio completo para observar reemplazos atómicos sin reinicio por cada edición de áreas. La configuración de identidades/roles sigue siendo independiente. Los respaldos y la reversión deben preservar decisiones humanas posteriores y un consumidor compatible con áreas archivadas.

## Verificación de este incremento

`npm run check:people` y `npm run test:people` cubren la implementación People/Equipo y su integración con V4; los gates V4 se ejecutan con sus scripts correspondientes. La evidencia exacta está en [CP4](../../work/features/2026-11-27-people-simple-v4/cp4-validation.md).

El código People previo se recuperó desde el commit desplegado `ac4450d72c522c476cd3baab1aa44f3ffdda72cc`. La ruta de catálogo productiva V2 no está íntegramente representada por el V2 de este worktree. Por ello, las pruebas nuevas no se presentan como una regresión del escritor V2 productivo y no autorizan reconstruir o publicar V2/V3 desde esta rama. Sus imágenes, catálogos y contratos se conservan y se comprueban al publicar.

El login humano y las asignaciones productivas requieren una sesión corporativa legítima. Los tests y capturas usan identidades sintéticas; no sustituyen esa comprobación.
