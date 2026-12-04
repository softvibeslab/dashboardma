# Decision log

| ID | Fecha | Decisión | Motivo | Quién |
|---|---|---|---|---|
| D-01 | 2026-12-04 | Un envío con al menos un token válido consume el link; los inválidos del mismo envío requieren link nuevo | BR-02 «se consume con el primer guardado exitoso» | PO (aprobado en v1) |
| D-02 | 2026-12-04 | Fallas de red con Azure no cuentan como intento fallido | NFR-03; no castigar caídas ajenas | Agente |
| D-03 | 2026-12-04 | Corrección de prueba (T02): la lista `/api/cases` responde `items`, no `cases` | Error de la prueba al leer el contrato existente; la implementación no cambió | Agente |
| D-04 | 2026-12-04 | AC-12 se verifica como «la identidad nueva lee Azure» (conexiones visibles). Ver un caso concreto sigue la regla existente de proyecto/participación (`knowledge-catalog.js`), que esta feature no cambia | La expectativa inicial de T03 exigía que `nueva` abriera un caso sin relación; eso cambiaría una regla de acceso que nadie pidió cambiar | Agente (informado al PO) |
| D-05 | 2026-12-04 | Datos de prueba extra en DS-02: token sin `agileNestCorp` y token con caída de red | Necesarios para probar `missing-required-project` y D-02; solo datos sintéticos | Agente |
| D-06 | 2026-12-04 | `V4_SECRETS_KEY` mal formada es error de configuración (el arranque y `--check-config` fallan); ausente = función apagada | Evita arrancar creyendo que hay cifrado cuando la llave es inválida | Agente |
| D-07 | 2026-12-04 | TRUST 5 F1: archivos de tokens dañados o ilegibles ya no tumban V4; la función queda apagada (`storage: unreadable`) sin sobrescribir nada, y V4 sigue con el token heredado. También se restaura la memoria si falla la escritura (O4) | Hallazgo medio confirmado por el verificador | Agente |
| D-08 | 2026-12-04 | TRUST 5 G1: se alinean los nombres con el marco (`cp1-srs.md`, `cp3-implementation-plan.md`) y la cp2 gana AC, NFR y Seguridad; `cp5-closure.md` se escribe al cerrar | Brecha de convención repo/marco | Agente |
| D-09 | 2026-12-04 | TRUST 5 O1-O3 quedan como observaciones: precedencia todo o nada (documentada en ADR-015 y en el comentario de `server.js`); sin `V2_AZURE_PAT`, los casos de MobileappsAmerica dependen del token nuevo (en producción el token existe); el código viaja en la ruta (mitigado: un uso, caducidad, hash) | Riesgos bajos documentados | Pendiente PO |
| D-10 | 2026-12-04 | TRUST 5 (2.ª corrida) N1-N3 se corrigen: toda escritura es transaccional (si falla, la memoria vuelve a lo que hay en disco) y entradas mal formadas marcan el almacenamiento como ilegible | Defectos del código de esta feature contra requisitos ya aprobados (BR-01 revocar, F1); no agregan comportamiento | Agente |
