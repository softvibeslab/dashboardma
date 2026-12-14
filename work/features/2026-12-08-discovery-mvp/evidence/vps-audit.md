# Auditoría VPS previa al MVP de tres pasos

Fecha UTC: 2026-12-08T10:11:14.189608+00:00. Operaciones remotas de solo lectura; evidencia adjunta al expediente del MVP. El instante de la auditoría se conserva; no constituye una nueva lectura remota al copiarla.

- Revisión desplegada: `22b42c19deb111ef1da8acfea10edc5c04d12cd0`. Tag y label OCI coinciden; el commit existe en Git local.
- Base local inspeccionada: `d9eddc43fd66e68d1e0e40641cbf1c49532a7510`, worktree `.runtime/v4-enrich-handoff`. Su fuente productiva es idéntica a la desplegada; el commit posterior contiene documentación de cierre.
- Fuente de la release remota frente al commit local: **186/186 hashes iguales**, sin archivos adicionales o faltantes en las rutas auditadas.
- Archivos dentro del contenedor web frente al commit local: **156/156 hashes iguales**, sin adicionales o faltantes en las rutas empaquetadas.
- Web, extractor, People, V3 y V2: running/healthy, mismos IDs, imágenes y fechas de arranque que el último recibo; restartCount=0.
- Runtime observado del web: Node `v24.23.0`.
- **No se detectaron cambios de fuente/runtime remotos que integrar** dentro del alcance auditado. Para implementar, usar la base del worktree verificado, no la raíz anterior y sus cambios ajenos.

## Alcance y límites

Se leyeron metadatos concretos de Docker y hashes de `package.json`, Dockerfiles V4, `src/auth.js`, fuentes V2/V3/V4, assets V4, metodología empaquetada, manifests deploy y scripts extractor/egress. Dentro del contenedor se limitaron las lecturas a las rutas de código copiadas por el Dockerfile. No hubo symlinks ni rutas faltantes en ese conjunto.

No se leyeron expedientes, chats, preguntas, contactos, archivos del volumen, claves, `.env`, configuración privada ni `.Config.Env`. No se auditó contenido o cambios de configuración privada montada. No hubo escritura remota, build, restart ni deploy. Los hashes son evidencia de correspondencia de código, no del estado funcional ni de permisos de usuarios.

## Evidencias

- `vps-audit-source-runtime.json`: metadata de servicios y manifests SHA-256 remotos.
- `vps-audit-local-manifest.json`: hashes del commit desplegado disponible en Git local.
- `vps-audit-comparison.json`: diferencias y comparación con el recibo previo; todas las listas de diferencias están vacías.
