# Revisión operativa del cutover web

Fecha: 2026-12-02. Revisión independiente por lectura del helper y ejecución de mocks locales. No se ejecutó Docker, red, cutover ni consultas a datos productivos durante esta revisión.

Archivo revisado: `deploy/web-deploy.py`, SHA256 `ae41444019646efce61ef3172562404e58b89f4baaeb24d3db355c331e06e0d0`.

## Resultado

Sin hallazgos bloqueantes pendientes en la versión revisada. `python3 work/features/2026-12-02-onboarding-v4-ecosystem/deploy/test-web-deploy.py`: 15/15 pruebas aprobadas. Los mocks cubren éxito, aborto antes de detener web, reversión completa, reversión incompleta, indisponibilidad de adaptadores, egress no verificado, límites de drenaje y metodología de la imagen.

Verificaciones de código:

- Base web fijada en `a7bd6d027288ac5663be7ea516c8ad0c9c5c34a3`; extractor conservado con su revisión y pin previos. Compose usa servicio explícito y `--no-deps`.
- Contenedor de mantenimiento con la imagen anterior, sin montajes ni inyección de variables/configuración privadas; raíz de solo lectura, capacidades retiradas y propietario de gate por UUID.
- Router separado para host exacto y ruta exacta/prefijo V4, solo POST, prioridad13000 frente a12000 del web. El helper exige POST503 con marcador propio y GET200 del web por la URL pública HTTPS antes de detenerlo. Esta revisión comprobó el código y mocks; la prueba DNS/TLS efectiva corresponde al cutover.
- Estabilización105s, dos muestras en cero y drenaje máximo180s. La consulta de salud recibe el tiempo restante para no ampliar por sí sola el presupuesto total.
- El gate se conserva mientras se detiene web, se copia el volumen y se verifica el hash de respaldo/origen; después exige imagen nueva sana, adaptadores disponibles, política de salida verificada, datos y servicios protegidos sin cambios.
- Una reversión incompleta conserva el gate. El hallazgo inicial —salud de adaptadores/egress no comprobada tras restaurar web anterior— fue corregido y tiene pruebas específicas. La reversión completa valida web anterior, adaptadores y política de salida antes de reabrir escrituras.
- No existe restauración automática del volumen. El respaldo se copia desde el volumen detenido; cualquier recuperación conserva los datos actuales y queda registrada en `rollback.json` con `dataRestored:false`.

## Límite operativo aceptado

`requestTimeout=70000` de Node limita recepción de solicitudes, no la duración completa de un handler que ya recibió su cuerpo. Una lectura Azure admitida antes del gate puede seguir trabajando sin aparecer todavía como job persistido: la lectura puede recorrer hijos y adjuntos con varios tiempos de red. Los105s y las muestras en cero reducen esa carrera y cubren los jobs registrados; no prueban que todo HTTP anterior haya terminado.

Se conserva este límite explícito, aceptado en la revisión del responsable de entrega, sin ampliar ahora el contrato. La protección sigue siendo cerrar nuevas escrituras POST, revisar jobs registrados/adaptadores, copiar y verificar con web detenido, conservar el volumen durante reversión y mantener recibos idempotentes. Como trabajo futuro, evaluar seguimiento explícito de handlers en curso antes de afirmar un drenaje completo de solicitudes HTTP. No se implementó esa ampliación en esta entrega.
