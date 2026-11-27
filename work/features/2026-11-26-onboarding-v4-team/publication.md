# Publicación de V4

Fecha: 2026-11-26. Carril: Contrato, continuación del CP2 y del plan de herencia aprobados.

## Autorización y destino

El responsable del producto solicita en la conversación: «te doy el acceso pero ya necesito que subas todo lo de el dashboard v4 mobilityappsinc.com/dashboard/onboarding-v4». Esta instrucción autoriza publicar el incremento completo V4 y configurar sus conexiones existentes; no requiere otra confirmación de publicación.

Faltan datos de conexión SSH y confirmación del dominio: la instrucción anterior señaló `iamobilityappsinc.com` y la nueva escribe `mobilityappsinc.com`. Las comprobaciones públicas muestran destinos distintos. Se solicitó esa información sin pedir claves privadas ni contraseñas en el chat.

| Dominio consultado | V3 config | V4 config | Observación |
|---|---|---|---|
| iamobilityappsinc.com | 200, SSO | 302 | Servicio V3 existente; el router V4 preparado usa este host |
| mobilityappsinc.com | 404 | 404 | Otro alojamiento; no se ha comprobado un firmante SSO en ese origen |

La cookie corporativa es exclusiva del host. La ruta V4 debe compartir origen con su login/callback autorizado. No basta cambiar el enlace de la interfaz ni copiar el secreto a otro dominio. No se cambiará DNS ni el login existente para suponer un destino.

## Paquete y pasos

1. Preparar una revisión aislada con todas las fuentes V4, cambio compatible del transporte compartido, pruebas, contrato y evidencia. Conservar el workspace de trabajo y su reunión original. Excluir datos, credenciales, perfiles locales, `.runtime` y `meet` del archivo que se transfiera.
2. Inspeccionar el host confirmado en lectura: arquitectura, servicios/rutas V3 y autenticación, archivo de roles, configuración efectiva Azure/broker, red/proxy y existencia de volumen V4. Leer únicamente claves necesarias; no imprimir valores secretos.
3. Construir la revisión para la arquitectura del host. Usar proyecto Compose V4 independiente y datos propios; comprobar lectura de roles y socket, SSO y valores de readiness esperados. No ejecutar inferencia pagada ni importar expedientes como comprobación de salud.
4. Publicar V4 con su router exacto, comprobar health y `smoke:v4`, comprobar que V3 continúa disponible, y validar el inicio de sesión corporativo con una identidad autorizada.
5. Registrar imagen/revisión, evidencia y resultado real. Conservar el volumen V4 para reversión. Si una comprobación falla, corregir o retirar solo el servicio V4.

Los 98 tests V4, inspección Chrome y smoke de imagen local anteriores siguen siendo la base verificada. El paquete final se contrastará con esas fuentes; un cambio de configuración se validará con Compose y smoke en el host. Excepcion TDD: empaquetado y publicación son operación/configuración; su evidencia es la construcción y comprobación ejecutadas.

## Estado

Preparando paquete. Acceso remoto y dominio final pendientes de datos del usuario. El reintento con la clave ya disponible devolvió `Permission denied`; no hay cambios remotos ni publicación que reportar todavía.
