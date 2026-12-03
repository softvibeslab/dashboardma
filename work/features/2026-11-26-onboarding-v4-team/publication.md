# Publicación de V4

Fecha: 2026-11-26. Carril: Contrato, continuación del CP2 y del plan de herencia aprobados.

**Estado actual: PUBLICADA** en https://iamobilityappsinc.com/dashboard/onboarding-v4/. Servicio healthy, smoke público 7/7, ingreso dirigido a Microsoft y revisión Chrome escritorio/móvil correctos. El relato siguiente conserva la preparación y las comprobaciones previas; el cierre de publicación está al final.

## Autorización y destino

El responsable del producto solicita en la conversación: «te doy el acceso pero ya necesito que subas todo lo de el dashboard v4 mobilityappsinc.com/dashboard/onboarding-v4». Esta instrucción autoriza publicar el incremento completo V4 y configurar sus conexiones existentes; no requiere otra confirmación de publicación.

Faltan datos de conexión SSH y confirmación del dominio: la instrucción anterior señaló `iamobilityappsinc.com` y la nueva escribe `mobilityappsinc.com`. Las comprobaciones públicas muestran destinos distintos. Se solicitó esa información sin pedir claves privadas ni contraseñas en el chat.

| Dominio consultado | V3 config | V4 config | Observación |
|---|---|---|---|
| iamobilityappsinc.com | 200, SSO | 302 | Servicio V3 existente; el router V4 preparado usa este host |
| mobilityappsinc.com | 404 | 404 | Otro alojamiento; no se ha comprobado un firmante SSO en ese origen |

La cookie corporativa es exclusiva del host. La ruta V4 debe compartir origen con su login/callback autorizado. No basta cambiar el enlace de la interfaz ni copiar el secreto a otro dominio. No se cambiará DNS ni el login existente para suponer un destino.

Confirmación posterior del usuario: «si hazlo», en respuesta a publicar en `https://iamobilityappsinc.com/dashboard/onboarding-v4/`, junto a V3 y Microsoft. Queda resuelta la diferencia de dominio. Se aplicó el overlay preview al mismo servicio V4 para activar ese router; las comprobaciones públicas se realizan cuando termina el health inicial del contenedor.

## Paquete y pasos

1. Preparar una revisión aislada con todas las fuentes V4, cambio compatible del transporte compartido, pruebas, contrato y evidencia. Conservar el workspace de trabajo y su reunión original. Excluir datos, credenciales, perfiles locales, `.runtime` y `meet` del archivo que se transfiera.
2. Inspeccionar el host confirmado en lectura: arquitectura, servicios/rutas V3 y autenticación, archivo de roles, configuración efectiva Azure/broker, red/proxy y existencia de volumen V4. Leer únicamente claves necesarias; no imprimir valores secretos.
3. Construir la revisión para la arquitectura del host. Usar proyecto Compose V4 independiente y datos propios; comprobar lectura de roles y socket, SSO y valores de readiness esperados. No ejecutar inferencia pagada ni importar expedientes como comprobación de salud.
4. Publicar V4 con su router exacto, comprobar health y `smoke:v4`, comprobar que V3 continúa disponible, y validar el inicio de sesión corporativo con una identidad autorizada.
5. Registrar imagen/revisión, evidencia y resultado real. Conservar el volumen V4 para reversión. Si una comprobación falla, corregir o retirar solo el servicio V4.

Los 98 tests V4, inspección Chrome y smoke de imagen local anteriores siguen siendo la base verificada. El paquete final se contrastará con esas fuentes; un cambio de configuración se validará con Compose y smoke en el host. Excepcion TDD: empaquetado y publicación son operación/configuración; su evidencia es la construcción y comprobación ejecutadas.

## Estado

Paquete preparado en una revisión aislada: `50dc06db160ea710b4a817c7f1084d805a75b9a8`, rama `release/onboarding-v4-current-20261126`. El workspace original y la reunión se conservaron. El archivo operativo incluye 38 archivos de aplicación, adaptadores, despliegue, verificador y guías; excluye datos y credenciales locales. Sus fuentes de construcción coinciden byte a byte con la imagen ya validada mediante 98/98 pruebas y smoke de contenedor.

Artefacto local: `.runtime/v4-publication/onboarding-v4-50dc06db160ea710b4a817c7f1084d805a75b9a8.tar.gz`; 110313 bytes; SHA256 `4ca75b8711bbe53d0b856158fee64d46424b7e7aaa12ee111fccb76825819bc9`. El manifiesto operativo y rutas de la revisión aislada se conservan en `.runtime/v4-publication/release.json`, fuera de Git. El commit incluye contrato, pruebas y evidencia sintética; el archivo operativo no los necesita para construir y ejecutar el servicio.

La comprobación de whitespace de código/configuración pasó. Se preservaron los logs RED originales y los saltos de línea Markdown intencionales del CP2; no se reescribió evidencia para eliminar sus espacios finales.

El usuario autorizó la clave pública en el VPS y respondió «listo». Acceso SSH comprobado; la instalación remota descrita abajo ya está ejecutada. La confirmación del dominio final continúa pendiente: se volvió a preguntar únicamente por ese dato, sin solicitar otra autorización de publicación.

## Instalación ejecutada en el VPS

- Host `161.97.147.176`, arquitectura amd64. Artefacto transferido y SHA256 verificado antes de extraer. Imagen construida en el propio host: `dashboardma-onboarding-v4:50dc06db160ea710b4a817c7f1084d805a75b9a8`, ID `sha256:11a02be2f64a44ee8437ab43eec0587913a8f67a160509bd8cb714a859af92f9`.
- Runtime privado reconstruido desde el entorno efectivo de V3 mediante allowlist. Se comprobaron los valores resueltos de Compose contra el original en memoria; no se imprimieron ni extrajeron secretos del VPS. El secreto SSO coincide con el firmante existente. El archivo exacto de roles de V3 se reutiliza en solo lectura; el directorio del broker conserva sus permisos.
- Preflight como usuario `node` del contenedor: `runtimeValid`, `ssoConfigured`, `azureConfigured` y `documentaryReady` verdaderos; cinco identidades. La prueba del broker es health firmado y modelo coincidente, no inferencia.
- Servicio `dashboardma-onboarding-v4` arrancado internamente y **healthy**, proyecto `dashboardma-v4`, volumen nuevo exclusivo `dashboardma-onboarding-v4-data`. Se usaron base+inherit; todavía sin preview/router público ni puertos host.
- [Smoke HTTP interno](evidence/publication-internal-smoke.json): **7/7**; config SSO, HTML/JS/CSS 200 y API privada 401 con código `authentication`.
- V3 sigue healthy y su configuración pública responde 200. Su servicio, broker y firmante de autenticación no se recrearon. V4 pública aún devuelve 302 genérico porque falta activar el router del dominio definitivo.

[Estado redactado](evidence/publication-vps-stage.json). Archivos operativos: `/root/.config/dashboardma-onboarding-v4/deploy.env`, `runtime.env` y `releases/<SHA>/source/`. Para activar en el dominio V3 confirmado, aplicar las tres capas Compose del mismo proyecto y ejecutar `smoke:v4` público. El login interactivo corporativo y una lectura Azure real no se dan por comprobados: hasta ahora se verificaron configuración SSO, igualdad de firmante, configuración Azure y readiness del broker.

## Decisión pendiente de roles

V3 configura cinco integrantes como editor/coordinator y ninguno como reviewer/qa. Se heredaron exactamente esos permisos. El equipo podrá editar/coordinar, pero asignar y completar la revisión independiente exige definir qué integrantes tendrán reviewer/qa. No se añadieron roles por cuenta propia; esta decisión corresponde al responsable del producto y no impide la publicación del acceso y la edición.

## Publicación completada

La confirmación «si hazlo» resolvió el dominio. Se aplicaron base+preview+inherit al proyecto `dashboardma-v4`, recreando únicamente su servicio. V4 quedó en la red `coolify`, con router HTTPS para la raíz exacta y descendientes, prioridad 12000 y reinicio `unless-stopped`; sin puertos host publicados. Se eliminó únicamente la red temporal V4 ya vacía de la etapa interna. Se conservaron el volumen V4, V3, su broker y su firmante.

- [Smoke público](evidence/publication-public-smoke.json): **7/7**, exit 0. Configuración SSO, HTML y assets 200; API privada 401 con `authentication`. La primera consulta durante health `starting` aún recibió la ruta genérica ([estado inicial](evidence/publication-public-smoke-startup.json)); tras health `healthy`, el router respondió correctamente.
- [Conexiones del contenedor publicado](evidence/publication-live-connections.json): `runtimeValid`, `ssoConfigured`, `azureConfigured` y `documentaryReady` verdaderos; cinco identidades. Sin importación operativa ni inferencia.
- [Chrome real aislado](evidence/publication-browser.json): botón «Ingresar con mi cuenta», sin campo de token ni aviso sintético, sin desborde a 1440/390 y sin excepciones JS. Pulsar el botón llega a `https://login.microsoftonline.com`. [Captura escritorio](evidence/screenshots/v4-published-login-desktop.png) y [móvil](evidence/screenshots/v4-published-login-mobile.png) inspeccionadas visualmente.
- Revisión independiente: V3 mantiene config 200/SSO; el vecino `/dashboard/onboarding-v40` no es capturado por V4; login relativo al mismo origen y callback `/dashboard/auth/callback` correctos. La raíz V4 sin barra final también responde 200.
- [Recibo final](evidence/publication-final.json): revisión e imagen exactas, salud y límites de verificación. No se inició sesión con credenciales de una persona ni se accedió a expedientes privados. La confirmación interactiva corporativa y UAT siguen a cargo de un integrante autorizado; la prueba de lectura Azure real no se sustituye por readiness de configuración.

Los conectores de navegador no estaban disponibles. Se usó Chrome headless con perfil temporal propio, eliminado después. Se corrigió un selector del probe antes de obtener la evidencia final; no fue un cambio ni fallo del producto publicado.

La URL pública está activa y ya no necesita acceso SSH ni confirmación de dominio adicionales. Sigue pendiente únicamente la decisión humana de roles reviewer/qa para utilizar el flujo de revisión independiente, además de las verificaciones de uso real/UAT indicadas arriba.
