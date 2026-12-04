# Verificación offline del corte web

Se revisó el helper de la feature contra el de `2026-12-02-onboarding-v4-editar-eliminar`, conservando la base `a7bd6d027288ac5663be7ea516c8ad0c9c5c34a3`, el extractor existente y el rollback solo de imagen web. Se detectaron las carreras entre lectura de trabajos/stop y nuevas escrituras durante la verificación del hash. El responsable de integración autorizó concretamente un router temporal POST para corregirlas.

## Comportamiento preparado

- Contenedor de mantenimiento independiente, imagen web anterior, sin volúmenes ni configuración privada; read-only, sin capacidades, no-new-privileges, pids 32, tmpfs y red coolify.
- Router separado, prioridad 13000, mismo host/ruta V4 y método POST. No modifica el router existente ni intercepta GET. El servicio devuelve 503 JSON con código `v4-write-maintenance` y `Retry-After`; su health interno responde 200.
- Antes de tocar web: verificar públicamente POST `/api/login` con JSON vacío → 503/código exacto, y GET `/api/config` → 200 de la web existente.
- Esperar 105 segundos desde la verificación de admisión para cubrir el request timeout de 70 segundos y la cadencia de comprobación de Node; después exigir dos lecturas cero separadas por 2 segundos. Deadline total de drain: 180 segundos, incluyendo límite del subprocess de salud. Si no drena, abortar sin stop y retirar el gate tras verificar la web previa.
- Mantener el gate durante backup, comprobación de hashes, arranque y verificación de web/adapters/egress. Retirarlo en finally solo si la web nueva quedó verificada o la previa se restauró y verificó; rollback incompleto conserva el gate para recuperación operativa.
- Registrar enabled/verified/removed y ownership en recibo privado; retirar únicamente el contenedor del intento actual. El volumen no se restaura automáticamente.
- Prepare ejecuta un contenedor sin red ni montajes que importa `metadata()` desde la imagen nueva; exige revisión metodológica `a0d4f9fdb50482527dd17140f8159e73330c2381`, hash `ca6468e0a1d76ed41df815f632ce83e9fe0ad6caba635d620f78b4a577e54eac` y 27 recursos. La carga valida manifiesto, pin y cada recurso. El recibo de prepare conserva esta prueba y cutover la requiere.

Los contadores no exponen una petición HTTP todavía recibiéndose antes de crear su job. La estabilización basada en el timeout aplicable reduce esa carrera, sin afirmar garantía absoluta para clientes arbitrarios. Si aparece un trabajo después del stop, el helper aborta y verifica la recuperación; no declara publicación correcta.

## Evidencia ejecutada

Comando sin Docker ni red; usa mocks y directorios temporales sintéticos:

```sh
python3 work/features/2026-12-02-onboarding-v4-ecosystem/deploy/test-web-deploy.py
```

- RED inicial: seis comportamientos ausentes, [salida](deploy-gate-red.txt).
- RED de deadline: la salud no recibía el tiempo restante, [salida](deploy-timeout-red.txt).
- RED de rollback/bundle: faltaban verificación de adapters/egress restaurados y bundle de imagen, [salida](deploy-rollback-bundle-red.txt).
- GREEN: **15/15 PASS**, [salida](deploy-gate-green.txt). Incluye aislamiento y labels, verificación pública simulada, drain/timeout con reloj simulado, ownership, éxito del corte, aborto antes de stop, rollback sano, rollback incompleto por web/adapters/egress y pin del bundle.

La sintaxis Python y `git diff --check` pasaron. No se ejecutó Docker, acceso de red, preparación ni publicación desde esta revisión. La ejecución real de prepare/cutover y sus recibos pertenecen al responsable de integración.
