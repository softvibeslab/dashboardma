# CP5 — entrega local V4

**Status:** delivered-local; global-closure-environment-blocked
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
