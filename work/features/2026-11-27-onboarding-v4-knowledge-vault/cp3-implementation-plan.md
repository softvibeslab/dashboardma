# CP3 — implementación aprobada del chat V4

Plan de tareas y Repo Paths: [cp3-chat-implementation-plan.md](cp3-chat-implementation-plan.md).
Aprobación del PO: «Apruebo el contrato y la historia; implementa y publica», conversación de Codex, 2026-11-27.

El primer incremento implementa T01–T10 y prepara T11–T12 del plan. La evidencia ejecutada y el estado de publicación se registran en [CP4](cp4-validation.md) y [CP5](cp5-closure.md). La bóveda binaria y la generación de grafos siguen siendo entregas posteriores del plan general.

Además de las rutas previstas, `profile-documentary.js` adapta los botones existentes al mismo perfil; `scripts/v4-profile-real-smoke.mjs` verifica con datos sintéticos la inferencia real y aplicación idempotente sin acceder a casos de producción. `deploy/onboarding-v4-hermes.override.yml` conecta el socket privado y catálogo.
