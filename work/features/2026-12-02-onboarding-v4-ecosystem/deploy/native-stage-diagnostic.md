# Diagnóstico nativo aislado

Herramienta operativa para una sola etapa del smoke sintético. No inicia ni reinicia servicios, no instancia `Broker`, no consulta su socket o `jobs.sqlite` y no escribe casos del producto. Llama directamente a `run_native(real=True)` del broker indicado; ejecutarla sí realiza inferencia real, con los límites y aislamiento existentes.

```sh
python3 native-stage-diagnostic.py /ruta/desplegada/scripts/onboarding-v4-hermes-broker.py /ruta/temporal/payload-sintetico.json --profile-dir /ruta/perfil/onboarding-v4
```

El payload debe ser el request sintético exacto preservado por el smoke, sin secretos ni variables de entorno, con `actorId` igual a `synthetic-ecosystem-smoke`. El script lo verifica antes de importar el broker y luego usa `validate_request`. El perfil predeterminado es `integrations/hermes/onboarding-v4` respecto de la raíz del broker. Usar `--profile-dir` cuando el servicio monte un perfil en otra ruta.

La salida JSONL contiene hashes del código/payload, número de solicitud al proveedor, bytes, tiempos, conteos de herramientas, usage numérico y tipos estructurales de `operations`, `evidenceRefs` y `citations`. Las excepciones incluyen solamente clase, código de una lista fija y frames `{file:basename,line,name}`. No emite texto de respuestas, prompts, referencias, argumentos, credenciales, traceback con líneas de código/locals ni `worker.log`. El stdout/stderr incidental se descarta y el scratch privado se elimina al terminar.

Esto permite distinguir un límite de inferencias, una forma de salida inválida o una excepción de transporte que el endpoint normal resume como `profile-unavailable`. Una reproducción sintética nueva no garantiza repetir un fallo no determinista. Conservar siempre el registro del fallo original.

## Validación local sin red

`python3 work/features/2026-12-02-onboarding-v4-ecosystem/deploy/test-native-stage-diagnostic.py`: 4/4 PASS con broker falso. Prueba rechazo de actor antes de importar, ejecución sin daemon/base, supresión de texto sensible en stdout/stderr, tipos de referencias y excepción/stack seguros.

TDD: [RED: cuatro aserciones por ausencia del script](../evidence/native-stage-diagnostic-red.txt), [GREEN: cuatro pruebas aprobadas](../evidence/native-stage-diagnostic-green.txt). No se ejecutó el diagnóstico contra el proveedor durante esta validación local.
