# CP3 — Plan de implementación

**Estado:** IMPLEMENTADO, VALIDADO Y PUBLICADO; historia LISTA y CP2 aprobado. T01–T06 con evidencia RED/GREEN en CP4; suite 694/694 PASS. Publicación y UAT documentadas en CP4/CP5.

## Repo Paths

Base de referencia: `.runtime/v4-analysis-scroll`, `de05776`; verificar su correspondencia con publicación `fbce530` antes de crear checkout de implementación. No aplicar encima de la rama raíz sin comparar.

| Capa | Contrato → código existente / propuesto |
|---|---|
| Frontend | REQ-01/03 → `public/onboarding-v4/app.js`, `analysis-panel.js`, `report.js`; nuevo módulo `enrich-handoff.js` y `enrich-handoff.css` |
| Frontend | REQ-02/04/06 → integración con `ecosystem-ui.js`, `guide.js`, `chat.js`; estilos propios de `enrich-handoff.css` |
| Backend | REQ-05 → `src/onboarding-v4/discovery-report.js`, `discovery-data.js`, `discovery-report-template.html`; exclusión de metadata en copia externa |
| Pruebas | AC/ESC/DS de historia → `test/v4-enrich-handoff*.test.js` propuestos y regresiones de reportes/guía/chat |
| Evidencia | Historia/CP2 → `cp4-validation.md`; cierre y pendientes → `cp5-closure.md` |

## Pares de tareas ejecutados y en validación

| Par | Tarea-test: hecha con RED observado | Tarea-impl: hecha con misma prueba GREEN |
|---|---|---|
| T01 | Publicación manual/automática y versión vigente, AC-01/07 | Convergencia de observadores y revalidación de reporte |
| T02 | Propuesta vs incorporado y gates, AC-02/08 | Guía desde proyección operativa y flujos existentes |
| T03 | Posponer/reabrir/borradores/respuestas tardías, AC-03/07 | Estado por sesión, foco y cancelación de contexto UI |
| T04 | Compositor vacío/ocupado y cero envíos, AC-04 | Integración con `chat.guide` sin sobrescrituras |
| T05 | Mismo UUID, hash histórico y exclusión externa, AC-05/06 | Metadata/CTA en nuevas versiones y límites de acceso |
| T06 | Teclado, 390 px y entrega bloqueada, AC-08 | Ajustes de presentación y acciones según permisos |

Registrar comandos/salida RED→GREEN en CP4. La demo sintética y la documentación no prueban la integración productiva. No cambiar expectativas para ajustarlas al código.

## Verificación y entrega

Con aprobación registrada: `install/verify-story.sh` desde el marco con ruta de historia; después `npm run check:v4` y `npm run test:v4` en checkout de implementación, regresiones de reporte/chat/guía pertinentes y UAT ESC-01/02/08. Ejecutar TRUST 5 y `install/verify-governance.sh` del marco contra producto/feature; si un gate no corre, registrar bloqueo.

No se prevén cambios al paquete central; sus gates de paquete/generados solo aplican si se modifica. Revisión independiente verificará permisos, vigencia y reportes inmutables antes de proponer publicación. Rollback propuesto: revertir código de guía/plantilla a base verificada, conservar versiones y recibos previos; no borrar reportes.
