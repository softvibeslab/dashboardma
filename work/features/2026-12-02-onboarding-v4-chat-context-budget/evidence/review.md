# Revisión independiente: presupuesto de contexto

Fecha: 2026-12-02. Alcance: `chat-service.js`, `onboarding-v4-hermes-worker.py`, `onboarding-v4-hermes-broker.py` y pruebas del cambio. Revisión sobre código y datos sintéticos, sin leer expedientes productivos.

## Resultado

La solución conserva el límite de 40.000 bytes y lo aplica a la solicitud efectiva, incluyendo JSON anidado. El constructor compartido evita que worker y broker midan formatos distintos. La ventana de historial y los extractos se calculan sobre copias; los textos humanos actuales, fuentes guardadas y pares llamada/resultado permanecen íntegros.

Revisión cerrada sin bloqueos de implementación pendientes. Se identificaron y corrigieron dos observaciones:

1. **Turnos sin respuesta:** el selector inicial conservaba mensajes de usuario de intentos fallidos. Ahora exige intercambios completos; la regresión incluye intentos sin respuesta antes, entre y después de turnos válidos.
2. **Cobertura de historial:** el recorte a 16 KB en Node podía omitir conversación sin que el worker necesitara volver a compactarla. Ahora la copia enviada declara `coverage.partial` y una limitación de la ventana de conversación. La regresión HTTP confirma que el contexto, manifiesto y fuentes del run guardado permanecen originales.

Ambos fallos se reprodujeron en [history-disclosure-red.txt](history-disclosure-red.txt). La implementación corregida y las mismas expectativas pasaron durante esta revisión, sin ajustar las pruebas para acomodar el código.

## Comprobaciones de diseño y trazabilidad

- Las instrucciones de sistema y la petición actual no se recortan para forzar el presupuesto. Un contenido mínimo irreducible que exceda el límite mantiene el rechazo explícito.
- Los resultados nuevos y anteriores se cuentan conjuntamente. UTF-8, comillas, barras y serialización de `content` como cadena forman parte de la medida.
- La compactación conserva identificadores, versión, hash y localizador de cada fuente retenida; marca extractos parciales y omisiones.
- El registro de lecturas acumula únicamente fuentes realmente incluidas en solicitudes de proveedor. Mantiene lecturas de rondas anteriores aunque se reduzcan sus extractos después.
- Las trazas nuevas se inicializan con listas de fuentes vacías y se completan al preparar la solicitud efectiva. Una herramienta ejecutada sin una posterior solicitud al proveedor no se atribuye como fuente leída.
- El traslado del constructor al worker conserva su validación de modelo, herramientas, roles y códigos. El broker continúa siendo la frontera de salida al proveedor.
- No se modifican permisos, APIs, modelos, límites, fuentes originales ni sesiones persistidas.

## Evidencia ejecutada durante la revisión

`node --test test/v4-chat-history-budget.test.js test/v4-provider-context-budget.test.js test/v4-chat-runtime.test.js`: **11/11 PASS** después de corregir las dos observaciones. Incluye cinco casos Python mediante el wrapper de presupuesto y comprobaciones del protocolo del runtime. Sin pruebas omitidas.

El runtime Hermes local disponible es de otra revisión. La conformidad final con el commit fijado debe probarse mediante el smoke nativo, además de estas pruebas aisladas; la revisión no sustituye esa verificación.
