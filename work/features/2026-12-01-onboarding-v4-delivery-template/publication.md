# Publicación · Entrega con plantilla

**Estado:** publicada y verificada.
**Fecha local:** 2026-12-01 13:05 (America/Cancun).
**Release:** `3faa9a7d0bb36814679db40af2b7b3fe77564f48`.
**Base productiva:** `e49d9271b0c39efe78526eebc01efb943f6f32d5`; checkout aislado desde `cf8307c` (documentación adicional sobre esa base).

## Resultado

La fase Entrega presenta la historia funcional guardada siguiendo la plantilla PDF suministrada: Especificación funcional, Especificación técnica y Control documental. Conserva los anexos de alcance, escenarios planificados, preguntas/respuestas y referencias. Incluye impresión/Guardar PDF y mantiene descarga Markdown y paquete de entrega con sus permisos existentes.

Los campos técnicos y documentales ausentes quedan explícitos. La aceptación exige evidencia vigente para versión, hash y aprobador actuales; una asignación no se convierte en firma. No se incorporan propuestas pendientes ni se cambia el contenido del caso al consultar o imprimir.

## Verificación

- `npm run check:v4` aprobado; `npm run test:v4`: **346 aprobadas, 0 fallos y 0 omitidas** en checkout aislado final.
- TDD con RED→GREEN de formato, datos y estados; navegador con UI real y API sintética, escritorio 1440/móvil 390 sin desbordamiento.
- PDF largo final de 11 páginas: 240 segmentos y 5 marcadores finales conservados. Inspección visual de tablas, control documental y anexos; sin controles de aplicación ni pérdida de contenido.
- Revisión independiente final: 10/10 pruebas focalizadas, sin hallazgos materiales abiertos. Gobierno estricto aprobado.
- Un fallo intermedio de regresión reveló una espera prematura en el test de asignaciones; se corrigió solo sincronización, manteniendo las mismas expectativas de UI/payload.
- Artefacto del commit exacto transferido con SHA256 verificado; configuración y construcción aprobadas antes de publicar.
- Respaldo verificado por hash; cero trabajos activos al corte. Datos, configuración, extractor y servicios People/V2/V3 preservados. V4 saludable.
- Seis comprobaciones públicas aprobadas. `app.js`, `context.js` y `styles.css` coinciden byte a byte con el commit y se sirven sin caché. Comprobaciones públicas de lectura, sin modificar expedientes reales; el recorrido funcional se validó con datos simulados localmente.

## Evidencia

- [Despliegue](evidence/deployment.json) · [Preparación](evidence/preflight.json) · [Artefacto](evidence/release.json).
- [Comprobación pública](evidence/public-smoke.json) · [Regresión final](evidence/release-suite-v4.txt) · [Navegador y PDF](evidence/browser-validation.md).
- [Guía de uso](usage.md) · [Wireframe](design/wireframe.html) · [Diagrama](design/flow.svg).

El alcance productivo modifica tres archivos de frontend, sin cambios de backend, contratos, datos ni permisos. No incluye la integración SharePoint o CRUD de archivos que permanece en otro expediente.
