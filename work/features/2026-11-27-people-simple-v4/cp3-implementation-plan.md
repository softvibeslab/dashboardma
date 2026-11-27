# CP3 — implementación y Repo Paths
Guía ui-from-design aplicada al wireframe aprobado; tecnología se conserva: Node ESM y HTML/CSS/JS. Tokens: blanco/gris, oliva seleccionado y botón oscuro; mapa lista→table/cards, editar→dialog lateral, catálogo→lista/menu, notificaciones→aria-live. No migrar framework. Se preserva vista actual.
| Par | Test RED | Implementación GREEN | Repo Paths |
|---|---|---|---|
| T01 | áreas/principal/concurrencia/campos/auth | store y HTTP compatibles | src/people/store.js, server.js; test/people*.test.js |
| T02 | bindings/revisión/error/retry/status | publicación serial y estado | src/people/v4-directory.js; test/people-v4*.test.js |
| T03 | active/hash/historia/diagnóstico/status | extensión V4 compatible | src/onboarding-v4/team-directory.js, question-workflow.js, diagnosis-service.js, server.js; public/onboarding-v4/question-workspace.js; test/v4*.test.js |
| T04 | buscar/editar/multiarea/error/móvil/lector | UI alterna, principal vista completa | public/equipo/*, public/people/app.js; test/people-simple*.test.js |
| T05 | recorrido People→V4 y legado | unión API/proyección y despliegue | test/people-v4-integration.test.js, deploy, Dockerfiles |
Documentar RED antes de producción. Recuperación íntegra de People ac4450d: Excepcion TDD por código heredado sin modificación, comparar fuente y correr regresión.
