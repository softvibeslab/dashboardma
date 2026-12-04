# CP5 — perfil y chat V4 publicados

**Estado:** primer incremento del contrato implementado y publicado el 2026-11-27.
**URL:** https://iamobilityappsinc.com/dashboard/onboarding-v4/
**Autorización:** «Apruebo el contrato y la historia; implementa y publica» — PO, conversación de Codex, 2026-11-27.

## Entrega

Perfil nativo `onboarding-v4` registrado en Hermes, SOUL/AGENTS y ocho skills cargadas por el runtime fijado. Botón flotante inferior derecho y conversación contextual con sesiones privadas por persona/caso. Preguntar responde; completar/enriquecer propone; Aplicar selección o «aplica estos cambios» guarda exactamente la selección y conserva borradores. Los botones documentales existentes comparten el perfil. El modelo no puede escribir directamente.

La consulta aplica RK-001: proyecto del requerimiento primero, luego proyectos autorizados del mismo cliente y biblioteca común aprobada. **El catálogo productivo permanece sin bindings ni grants inventados**: hasta recibir la clasificación autoritativa, se opera sobre la ficha y sus fuentes vinculadas bajo permisos del caso. No se consulta el conjunto global de proyectos internos. El lector de documentos externos, bóveda binaria, OCR y grafos Graphify son entregas posteriores del [plan](plan.md).

## Revisión y operación

- Código publicado: `bfe549439a60c7057fe8299428310c3bcb8532be`, rama local `feat/v4-hermes-chat-20261127`.
- Imagen: `dashboardma-onboarding-v4:bfe549439a60c7057fe8299428310c3bcb8532be`.
- ID Docker: `sha256:6a72728153521bd5f5ff6728617d72e000e6da89f477861a5ffcac3e327ac122`.
- Revisión del perfil: `560a233f4942d33bd784f870af5451a423fcef905f0817eb452ca6dab064e7bc`.
- Hermes: `ae2a81ccc00e9b7c06301523e5bb09608397149c`; modo `real-provider`.
- Servicio propio habilitado: `dashboardma-onboarding-v4-hermes.service`. Contenedor V4 saludable; cero trabajos activos al conmutar. Perfil/worker con siete propiedades de aislamiento verificadas.
- Respaldo privado previo: `/root/.config/dashboardma-onboarding-v4/backups/chat-cutover-20261127T124937Z`.
- Configuración activa referenciada desde `deploy.env`: archivo privado `releases/bfe549439a60c7057fe8299428310c3bcb8532be/private/runtime.env`. La copia anterior `runtime.env` se conserva para reversión.
- Guía de operación/reversión: [hermes-chat-operations.md](../../../docs/onboarding-v4/hermes-chat-operations.md). No hay secretos en Git.

## Verificación ejecutada

| Comprobación | Resultado / evidencia |
|---|---|
| Sintaxis y suite V4 | PASS; **152/152 pruebas**, sin omitidos. [Suite](evidence/v4-suite-green.txt), [sintaxis](evidence/check-v4.txt). |
| Navegador con HTTP real | PASS: propuesta, aplicación, ficha actualizada, resumen y enriquecimiento; inferencia determinista identificada como tal. [Evidencia](evidence/chat-e2e.txt). |
| Proveedor real con datos sintéticos | PASS: propuesta, aplicación exacta/replay, resumen y enriquecimiento por el perfil nativo. [Evidencia](evidence/runtime-real-green.txt). Cero escrituras en casos reales. |
| URL pública | **7/7 PASS**: assets/configuración y rechazo anónimo. [Smoke](evidence/public-smoke.json). |
| Nuevos assets y Azure | Cinco archivos coinciden con la revisión publicada; chat anónimo 401; login 302 a `login.microsoftonline.com`. [Smoke adicional](evidence/public-chat-smoke.json). |
| Configuración del contenedor publicado | SSO, Azure y perfil documental disponibles. [Configuración sin secretos](evidence/live-config.json). |
| Preservación de datos | El expediente preexistente conserva exactamente sus bytes. [Evidencia](evidence/data-preservation.json). |
| V3 | Misma imagen y fecha de arranque, saludable; no recreada. [Publicación](evidence/publication.txt). |
| Compatibilidad de reversión | Versión anterior lee/escribe un caso sintético nuevo y conserva recibos; la versión nueva recupera replay sin duplicar cambios. [Evidencia](evidence/rollback-compatibility.json). No se revirtió producción. |
| Gobierno e historia | PASS estricto e historia LISTA con aprobación citable. [Gobierno](evidence/governance.txt). |

El preflight de imagen con `docker run --env-file` informó Azure no configurado por conservar las comillas del archivo dotenv; la configuración efectiva de Compose publicada, comprobada dentro del contenedor, informa Azure disponible. No se cambiaron permisos ni credenciales Azure.

El primer ensayo de proveedor real descubrió un tope incorrecto de bytes SSE. Se corrigió con RED/GREEN y se repitió el recorrido completo satisfactoriamente, sin elevar los 2000 tokens de salida aprobados. Se conservan ambos registros en CP4.

## Límites y continuidad

No se ejecutó un inicio de sesión Azure humano ni una pregunta sobre un expediente corporativo. El acceso de Computer Use a Chrome no estaba disponible; sí se ejecutaron Chrome automatizado local, pruebas HTTP reales, inferencia real sintética y comprobación pública del redirect Azure. La UAT del usuario sobre su propio caso queda diferenciada de estas pruebas técnicas.

Para habilitar conexiones entre proyectos faltan cliente y lectores autorizados del proyecto Azure existente, y las fuentes aprobadas para reutilización. No habilitar todo el equipo como sustituto. La bóveda, extracción de adjuntos y grafos completos continúan en el plan general; no se declaran implementados por haber publicado el chat.
