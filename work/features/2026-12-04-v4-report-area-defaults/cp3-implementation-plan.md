# CP3 — Plan propuesto

**Status:** pendiente de CP2; no autoriza implementación

## Repo Paths

- Frontend: `src/onboarding-v4/discovery-report-template.html` y adaptador de presentación para reportes existentes si se aprueba el ADR.
- Backend: `src/onboarding-v4/assignment-boards.js`, configuración de runtime y composición del servicio en `server.js`.
- Manifiesto: `src/onboarding-v4/discovery-data.js`.
- Entrega de HTML existente: `src/onboarding-v4/discovery-report.js`, conservando su control de integridad.
- Pruebas: `test/v4-assignment-boards-http.test.js`, `test/v4-discovery-page-browser.test.js` y pruebas de reportes.

## Tareas test → implementación

| Par | Capa | RED esperado | GREEN requerido |
|---|---|---|---|
| T01-test / T01-impl | Frontend | Se muestran áreas 0/0 | Sólo áreas con padre u hoja, incluyendo vacío |
| T02-test / T02-impl | Backend | Área sin elección carece de respaldo | Respaldo válido y coherencia de propietarios |
| T03-test / T03-impl | Backend | Default pisa desasignación o decisión manual | Decisiones explícitas conservadas |
| T04-test / T04-impl | Backend/Frontend | HTML previo no recibe filtro o cambia snapshot | Presentación actualizada sin alterar artefacto guardado |

## Gates

Antes de código: historia LISTA, `verify-story` y CP2 aprobado. Después: evidencia RED/GREEN, `npm run check:v4`, suite V4 en serie por sensibilidad conocida de pruebas de navegador concurrentes, prueba visual y TRUST 5. Gobernanza desde el paquete central con `--feature --strict`.

## Publicación

Preparar release sobre la revisión productiva vigente, respaldo y receta de V4 existente. La configuración privada del respaldo se verifica sin exponer la identidad en archivos de producto. Registrar verificación del reporte existente y nuevos reportes con datos sintéticos.
