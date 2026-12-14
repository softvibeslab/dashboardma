# CP3 · Implementación

**Status:** ready

- T01-test → T01-impl: pruebas backend RED; participación independiente, snapshot inmutable y adopción/mapping; GREEN.
- T02-test → T02-impl: pruebas controlador RED; tres pasos, borradores, externos, teclado y ámbito; GREEN.
- T03-test → T03-impl: integración de aplicación en navegador real RED; entrada/carga/publicación, operaciones sintéticas y retorno al dashboard; GREEN.
- T04: revisión independiente de contratos/autorización/concurrencia y reparación de hallazgos con RED/GREEN.
- T05: check:v4, suite V4 serial, gobierno estricto, commit revisado. Revalidar VPS antes de publicar; respaldo y sustitución web, preservar vecinos/config/datos. Smoke/hashes y UAT con sesión existente sin escrituras de negocio.

Repo Paths y contratos: CP2. Rama aislada `feat/v4-discovery-mvp-20261208`. No se fusiona ni sobrescribe trabajo ajeno del checkout raíz. Diseño: design/README.md, wireframe-desktop.svg, wireframe-mobile.svg y flow.md antes de código. Tareas repartidas por archivos; root integra app y browser test, backend servicio/rutas, UI wizard.
