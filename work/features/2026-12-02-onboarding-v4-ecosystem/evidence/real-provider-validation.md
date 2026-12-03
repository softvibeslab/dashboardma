# Validación del proveedor Hermes real

Perfil `onboarding-v4`, modelo configurado sin modificar SOUL, permisos ni límites globales. Metodología `a0d4f9fdb50482527dd17140f8159e73330c2381`.

La segunda ejecución completó ocho etapas en una sola pasada: 14 operaciones, 10 apartados y 3 preguntas. Entradas entre 14.2 KB y 16.8 KB; máximo contractual 34 KB por solicitud. La inferencia preservó el funcional; una incorporación explícita de un apartado sintético produjo un recibo idempotente. Sin aprobaciones ni escrituras de casos productivos. El almacenamiento temporal se eliminó al terminar.

Fuentes: snapshot Azure sintético y texto agregado sintético. La extracción se simula en este smoke; las pruebas separadas existentes verifican el extractor real. No se afirma validación del contenido de un cliente.

La primera ejecución terminó en `profile-unavailable` durante reglas y conservó las dos etapas anteriores; el adaptador usa ese código para varias causas, por lo que no se atribuye a caída de Hermes. Se comprobó credencial vigente y hashes iguales del broker/worker. La segunda ejecución completa pasó. La reanudación explícita desde etapa pendiente y el máximo de tres intentos se probaron con transporte determinista, incluidos fallos y reinicios. No hay reintentos automáticos.

Evidencias: [ejecución completa](real-provider.json), [salida](real-provider.txt), [primer fallo preservado](real-provider-initial-failure.txt).
