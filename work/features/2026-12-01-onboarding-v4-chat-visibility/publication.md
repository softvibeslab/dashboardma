# Publicación: chat visible y seguimiento Hermes

Publicado: **2026-12-01 14:02:32 (America/Cancun)**.

- URL: https://iamobilityappsinc.com/dashboard/onboarding-v4/
- Código: `4372bd26e1f19cf034b9f21639e03595222e7662`.
- Imagen web: `dashboardma-onboarding-v4:4372bd26e1f19cf034b9f21639e03595222e7662`.
- Tres archivos productivos: `app.js`, `chat.js`, `chat.css`; cinco archivos de pruebas nuevos/ajustados.
- Artefacto aislado del resto de cambios del workspace; SHA-256 en [release](evidence/release-artifact.json).
- UI: conversación desplazable, controles visibles en ventanas bajas, indicador flotante real, registro de lo incorporado y apertura automática que respeta diálogos y edición.

## Validación

- Sintaxis V4 aprobada.
- Regresión completa secuencial: **355/355 PASS**, sin omitidas. Se conservan las incidencias transitorias de la ejecución paralela y su explicación en el FTD.
- Cinco viewports con métricas y capturas sintéticas; respuesta, enviar y cerrar visibles; borradores conservados.
- Proveedor Hermes real: propuesta, adopción explícita/idempotencia, resumen, enriquecimiento, diagnóstico, conversación de pregunta, reanálisis y grafo. Almacén temporal eliminado; cero escrituras en expedientes productivos.
- Extractor disponible; no se ejecutó una nueva prueba de OCR. Detalles de cobertura en [conexiones](connections.md).
- Publicación: **6 comprobaciones HTTP**; los tres recursos servidos coinciden byte por byte con el commit y tienen `Cache-Control: no-store`.
- V4 saludable, Hermes y extractor disponibles después de publicar.

## Operación

Respaldo verificado, 13 archivos preservados, configuración privada y servicios vecinos conservados. Se actualizó únicamente el contenedor web. El extractor mantiene su imagen previa. La política de red vigente fue reaplicada y verificada. Las comprobaciones públicas no escriben datos.

Recargar la página activa el código nuevo. El indicador informa del requerimiento abierto y conserva actividad en memoria de la sesión; no reabre resultados históricos al entrar. El registro de operaciones describe las respuestas confirmadas de la API y no genera una inferencia adicional.

[Despliegue](evidence/deployment.json) · [Recursos públicos](evidence/public-smoke.json) · [Conexiones posteriores](evidence/postpublish-connections.json) · [Wireframe](design/wireframe.html) · [Diagrama](design/activity-flow.svg).
