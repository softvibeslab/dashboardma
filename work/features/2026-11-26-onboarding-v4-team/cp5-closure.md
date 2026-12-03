# CP5 — entrega y publicación V4

**Status:** published; global-closure-environment-blocked; uat-pending
**Feature:** onboarding-v4-team
**Date:** 2026-11-26

## Entregado

Implementación del contrato V4 aprobada mediante «si»: bandeja del equipo, expedientes funcionales independientes, responsables/preguntas, comentarios contextuales, revisión de criterios y aceptación funcional por versión. Exportación y entrega histórica preparan el paso técnico. Integración Azure/IA reutilizada con propuestas explícitas y adopción selectiva.

Entrada local: http://127.0.0.1:4194/dashboard/onboarding-v4/. Arranque reproducible `npm run review:v4`; [guía](../../../docs/onboarding-v4/README.md). Credenciales sintéticas y datos de revisión permanecen separados y fuera de Git.

## Validación y límites

Validación inicial: V4 54/54 pruebas; Chrome real escritorio/móvil, 0 skipped. Regresión específica de adaptadores V3: 5/5. Los resultados de la adaptación y la retoma están al final de este documento; [CP4](cp4-validation.md) conserva la evidencia RED→GREEN y límites de prueba.

La suite general reportó 10 fallos/14 omisiones en pruebas heredadas dependientes de entorno Linux/Hermes/Chromium. Por la condición de suite completa de TRUST 5, el cierre global queda pendiente de ejecutarlas en su entorno correspondiente. No se declara aprobación UAT del producto construido: la aprobación del usuario cubrió el contrato previo.

## Operación y reversión

V4 usa un proceso escritor, ruta, cookie local y directorio propios. Detener su proceso local revierte la ejecución; los expedientes se conservan. No se migró V3 ni se modificó proxy productivo. No hubo inferencia pagada, validación corporativa real ni despliegue.

La siguiente preparación técnica del producto, acceso externo y estimación siguen fuera de este incremento, tal como se aprobó en CP2. No requieren cambios adicionales para revisar y utilizar la V4 local entregada.

## Adaptación de V3 solicitada después de la entrega inicial

Recorrido guiado y presentación de contexto/resumen/guía heredados y adaptados a expedientes V4. Runtime de herencia explícita y artefactos de despliegue aislado implementados. V4 actual: **78/78 pruebas**, navegador real y smoke de imagen con configuración sintética. Evidencia en la continuación de CP4.

La conexión con la V3 publicada aún no está completada: falta el acceso SSH autorizado al servidor de iamobilityappsinc.com, solicitado al usuario. La aplicación local se reinició con esta adaptación y conserva revisión sintética desconectada. La imagen local y receta están preparadas para continuar cuando el acceso esté disponible. No hubo cambios remotos ni publicación.

## Retoma del desarrollo: borradores y conflictos

Corregidos los guardados que descartaban otras respuestas/comentarios/guía o texto escrito durante la solicitud. El conflicto combina cambios no solapados y pide elección explícita para cada solapamiento; permite seguir editando y volver a comparar sin recuperar texto antiguo. Respuestas/asignaciones ajenas se conservan conforme a permisos; los comentarios mantienen su sujeto hasta reanclaje confirmado.

Estado local actual: **98/98 pruebas V4**, sintaxis y diff correctos, Chrome escritorio/móvil con inspección visual, revisión independiente sin bloqueos. Imagen actual construida y probada con SSO sintético en contenedor aislado; huella y límites en CP4. `npm run smoke:v4` permite comprobar la publicación sin seguir OAuth ni leer expedientes.

El origen público aún devuelve 302/404 en rutas V4; el acceso SSH disponible fue rechazado. Queda pendiente conectar y publicar V4 con la configuración corporativa de la V3 solicitada, validar ingreso Microsoft y realizar UAT con el equipo. No se anuncian esos puntos como terminados. La instancia local está disponible con los assets actuales; conserva identidades sintéticas y expedientes de revisión.

## Continuación: instalación remota autorizada

Tras autorizar su clave pública el usuario respondió «listo». V4 se transfirió, construyó para amd64 y arrancó en el VPS con estado healthy, configuración SSO compatible, configuración Azure y readiness del broker verificados. Smoke interno 7/7; V3 permanece operativa. La instalación usa la revisión `50dc06db160ea710b4a817c7f1084d805a75b9a8` y datos exclusivos. [Evidencia y estado vigente](publication.md).

El servicio está únicamente en su red interna, sin router ni puertos host. La publicación exterior espera confirmar `iamobilityappsinc.com` (SSO/V3 existentes) frente a `mobilityappsinc.com` (otro alojamiento). Los cinco integrantes heredados tienen editor/coordinator; definir reviewer/qa sigue pendiente de decisión humana. No se afirma login interactivo corporativo, lectura Azure real ni UAT ejecutados.

## Publicación exterior completada

El usuario confirmó «si hazlo» para iamobilityappsinc.com. V4 está pública en https://iamobilityappsinc.com/dashboard/onboarding-v4/, healthy en `coolify`, con router exclusivo, reinicio automático y volumen propio. El smoke público pasó 7/7. Chrome confirmó pantalla corporativa sin token local, legibilidad escritorio/móvil y navegación del botón a Microsoft. V3 continúa healthy y responde 200.

[Registro y recibo final](publication.md). Se ejecutó también el preflight dentro del contenedor publicado: runtime/SSO/Azure configurados y broker documental disponible. Se mantienen los límites de evidencia: no login completo con una identidad humana, no lectura corporativa Azure ni inferencia de prueba; UAT y roles reviewer/qa siguen pendientes. Estos puntos no se presentan como completados ni como condiciones necesarias para que la URL publicada responda.

## Corrección publicada: generación con fuentes extensas

Estado vigente del 2026-11-27: revisión `9e323677ebbf00df60f31252fc84c395a69d8b9c`, healthy en la misma URL. Corregido el rechazo de resumen y enriquecimiento por exceso de contexto. Se conserva la fuente completa y la UI indica qué extractos u omisiones tiene la solicitud. [Registro con evidencia y reversión](generation-fix.md).

108/108 pruebas V4 y flujos Chrome, preflight y smoke público 7/7 desde VPS. El expediente afectado pasa la generación simulada en memoria sin modificarlo; no se invocó el proveedor real. Respaldo previo en el VPS y revisión anterior conservada para reversión; no se reinició V3 ni el broker. Continúan los límites históricos de UAT/suite general/roles, fuera del incidente corregido.
