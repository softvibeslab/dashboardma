# Revisión independiente — 2026-12-08

Dos agentes revisaron UI, metadata y la integración con el flujo existente. Hallazgos resueltos:

1. Respuesta v1 tardía sobre apertura v2: secuencia de intención y epoch; prueba dirigida RED/GREEN.
2. Vista consultada anterior a la revisión local: registrar revisión consultada y revalidar.
3. Diálogo aparecido durante respuesta y cierre/reapertura: diferir e invalidar solicitudes anteriores.
4. Foco perdido por rerender: conservar control, encabezado y scroll; Escape/foco probado.
5. Propuesta antigua que oculta otra vigente: selector único por elegibilidad actual y permisos.
6. Reintento desde progreso sin observación: reiniciar watcher tras establecer diálogo/token. Reutilizar diálogo, evitando close atrasado que invalidaba token nuevo.
7. Navegación tardía: comprobar contador de navegación, actor, caso, borrador y diálogo después del GET.

Revisión final: sin hallazgos materiales pendientes. No se introducen endpoints, dependencias ni permisos. Reportes anteriores mantienen bytes/hash; copias externas no contienen metadata handoff. UI nunca incorpora, asigna, acepta ni envía chat por sí sola. La suite completa final pasa 694/694; preparación de despliegue revisada, publicación todavía pendiente en este commit.
