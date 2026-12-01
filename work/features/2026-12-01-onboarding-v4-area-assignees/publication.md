# Publicación · personas responsables por área

**Estado:** publicada y verificada.
**Fecha local:** 2026-12-01 12:50 (America/Cancun).
**Release:** `e49d9271b0c39efe78526eebc01efb943f6f32d5`.
**Base productiva:** `ce3534d3a67878406219f8005127696b595bd43b`; checkout aislado desde `1117bcc` (solo documentación adicional sobre esa base).

## Resultado

Preguntas y popup de propuestas comparten filtro por pertenencia al área usando exclusivamente las personas elegibles del caso. Multiárea conserva todas sus membresías. Cambiar área preserva responsable compatible y limpia el incompatible en borrador. Sin área mantiene asignación individual. Un responsable histórico incompatible se informa fuera de las opciones y requiere elección explícita; si no hay candidatos, Dejar en la bandeja del área prepara esa elección sin guardar automáticamente.

## Verificación

- `npm run check:v4` PASS y `npm run test:v4`: 335 aprobadas, 0 fallos y 0 omitidas en el checkout aislado con código final.
- RED→GREEN de candidatos incorrectos y de bandeja con dueño incompatible; interfaz real en navegador local, preguntas y popup, polling y payloads.
- Wireframe: 12 checks de presentación y 26 interacciones; capturas del producto y diseño inspeccionadas en escritorio/móvil.
- Gobierno estricto FTD PASS. Revisión independiente: un P2 resuelto y sin otros hallazgos materiales.
- Artefacto del commit exacto transferido con SHA256 verificado; build web-only y configuración validada antes de cutover.
- Respaldo comprobado por hash; cero trabajos activos al corte. Datos, configuración, extractor y otros servicios se conservaron según recibo.
- V4 saludable; 6 comprobaciones públicas, tres JS byte a byte iguales al release y respuestas sin caché. Las pruebas públicas son de lectura, no modifican asignaciones reales.

### Corrección de la comprobación operativa

La primera sonda esperaba `/api/health` público, pero el producto no expone esa ruta de salud y devolvió 401. Se contrastó `Dockerfile.onboarding-v4`: la sonda existente es `/api/config`. Se corrigió el verificador, sin cambiar el producto ni sus permisos. Se conservan el resultado inicial y el final en evidencia.

## Evidencia

- [Recibo de despliegue](evidence/deployment.json)
- [Preparación](evidence/preflight.json)
- [Artefacto verificado](evidence/release.json)
- [Comprobación pública final](evidence/public-smoke.json)
- [Regresión final](evidence/release-suite-v4.txt)
- [Wireframe](design/wireframe.html) · [Flujo](design/flow.svg)

El alcance desplegado contiene tres módulos de frontend. No modifica contratos, backend ni permisos, y no incluye la integración SharePoint o el CRUD de archivos aún en revisión.
