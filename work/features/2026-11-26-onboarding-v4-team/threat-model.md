# Modelo de amenazas — V4 interna

**Estado:** controles del alcance V4 implementados y probados con fixtures; límites de validación en CP4.
**Fecha:** 2026-11-26
**Responsable propuesto:** responsable técnico, con revisión QA.

## Activos y fronteras

Los activos son el contenido funcional de cada expediente, fuentes autorizadas, comentarios, asignaciones, decisiones e identidad de sesión. Navegador, servidor V4, almacenamiento V4 y adaptadores externos son fronteras distintas.

Flujo: identidad autenticada → operación autorizada en servidor → expediente V4 → nueva versión y evento de auditoría. Lectura externa explícita → snapshot de fuente → propuesta editable; nunca una aprobación automática.

## Amenazas específicas y controles verificados

| Categoría | Caso relevante | Control implementado y comprobación |
|---|---|---|
| Suplantación | La UI envía otro autor o identidad | Resolver actor desde sesión; negar identidad sin asignación; prueba HTTP con payload falsificado |
| Alteración | Aceptar una versión anterior tras editar el alcance | Revisar versión y huella del contenido en servidor; devolver conflicto y conservar decisión histórica |
| Repudio | Comentario o aceptación sin actor/objeto identificable | Registrar actor del servidor, fecha, expediente, versión y elemento; no aceptar esos campos del cliente |
| Divulgación | Abrir expediente o archivo por una ruta arbitraria | Aplicar política de acceso de CP2; IDs validados y assets permitidos; archivos de estado fuera de public |
| Denegación de servicio | Enviar contenido o solicitudes ilimitadas | Reutilizar límites existentes de entrada/IA y fijar los límites V4 en CP2; prueba de payload excedido |
| Elevación de privilegios | Cambiar la vista a Negocio para aceptar | Vista no cambia roles; aceptación requiere identidad y asignación exactas; autor no se autoacepta |

El texto de fuentes, comentarios y resultados IA es contenido no confiable: se presenta como texto o mediante el renderizador autorizado; no ejecuta instrucciones ni modifica permisos. Una fuente sin extracción no se anuncia como leída.

## Configuración y límites

SSO reutiliza la verificación existente; el modo local de revisión debe quedar explícito y limitado a fixtures. No se crean usuarios externos ni se amplía acceso a fuentes reales por esta propuesta. Credenciales/configuración del operador permanecen fuera de Git y de respuestas públicas.

El almacenamiento JSON supone un proceso escritor. La bitácora de aplicación no se presenta como evidencia inviolable frente a un administrador del host. La revisión ejecutada cubrió invariantes de identidad, autorización, versiones, rutas y contenido no confiable; no constituye pentest de producción ni certificación. SSO, fuentes y proveedor corporativos reales quedan sin prueba en esta entrega.

## Política de datos

Se siguió database-context/database-context-policy.md del marco: solo contratos, relaciones y datos simulados. No se leyó ni incorporó una base productiva, dump SQL o archivo de credenciales para preparar el diseño.
