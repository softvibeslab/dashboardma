# ADR-001 — entrada V4 y expedientes separados

**Status:** accepted
**Date:** 2026-11-26
**Owner:** responsable técnico y responsable del producto

## Contexto

La solicitud pide una versión nueva centrada en el equipo. El servidor V3 sirve assets de public/onboarding-v3 y conserva un único state.json. Su revisión documental no equivale a una aceptación funcional de Negocio. Reemplazar ese modelo en sitio aumentaría el impacto sobre la versión existente.

## Decisión propuesta

Crear una entrada V4 con UI, servidor y almacenamiento propios. Reutilizar módulos estables de identidad, verificación SSO e intake Azure por sus interfaces; reutilizar adaptadores documentales solo cuando estén configurados y sin atribuir al puente nativo candidato una conexión inexistente. No montar el servidor V3 como servidor V4 ni realizar una migración silenciosa.

Representar cada funcionalidad como un expediente versionado. La aceptación funcional es un objeto propio, asociado al contenido y al responsable configurado en servidor. Los filtros o vistas por área no conceden permisos. La preparación técnica referencia la versión funcional aceptada.

## Consecuencias

- Positivas: V3 puede conservarse; los expedientes no se reemplazan entre sí; los cambios de alcance y las decisiones se pueden comprobar de forma independiente.
- Costes: nueva superficie HTTP y pruebas específicas; evolución futura de datos mediante una migración explícita.
- Límite: el piloto con JSON será de un proceso escritor. No se anuncia concurrencia multiproceso ni transacciones distribuidas.

## Alternativas consideradas

| Alternativa | Evaluación |
|---|---|
| Cambiar únicamente etiquetas de V3 | No resuelve múltiples expedientes ni aceptación funcional previa |
| Montar createV3Server bajo otra ruta | Conserva assets y almacenamiento lógico de un expediente; acopla V4 a fases técnicas |
| Duplicar íntegramente V3 | Crea deriva en adaptadores y controles; preferir composición de módulos reutilizables |
| Adoptar nueva base de datos y framework | No requerido para validar el primer flujo; añade decisiones y dependencias |

## Validación prevista

Pruebas de independencia de expedientes, permisos en servidor, aceptación exacta e invalidación; regresión V3; comprobación de que ninguna escritura V4 modifica la fuente V3. Las pruebas no han sido ejecutadas porque la implementación depende de la aprobación del contrato.

## Decisión humana

Aceptado junto con el paquete v1: «si» — usuario solicitante, responsable del producto, conversación del proyecto, 2026-11-26.
