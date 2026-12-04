# Decision log

| ID | Fecha | Decisión | Motivo | Quién |
|---|---|---|---|---|
| D-01 | 2026-12-04 | Un envío con al menos un token válido consume el link; los inválidos del mismo envío requieren link nuevo | BR-02 «se consume con el primer guardado exitoso» | PO (aprobado en v1) |
| D-02 | 2026-12-04 | Fallas de red con Azure no cuentan como intento fallido | NFR-03; no castigar caídas ajenas | Agente |
| D-03 | 2026-12-04 | Corrección de prueba (T02): la lista `/api/cases` responde `items`, no `cases` | Error de la prueba al leer el contrato existente; la implementación no cambió | Agente |
| D-04 | 2026-12-04 | AC-12 se verifica como «la identidad nueva lee Azure» (conexiones visibles). Ver un caso concreto sigue la regla existente de proyecto/participación (`knowledge-catalog.js`), que esta feature no cambia | La expectativa inicial de T03 exigía que `nueva` abriera un caso sin relación; eso cambiaría una regla de acceso que nadie pidió cambiar | Agente (informado al PO) |
| D-05 | 2026-12-04 | Datos de prueba extra en DS-02: token sin `agileNestCorp` y token con caída de red | Necesarios para probar `missing-required-project` y D-02; solo datos sintéticos | Agente |
| D-06 | 2026-12-04 | `V4_SECRETS_KEY` mal formada es error de configuración (el arranque y `--check-config` fallan); ausente = función apagada | Evita arrancar creyendo que hay cifrado cuando la llave es inválida | Agente |
