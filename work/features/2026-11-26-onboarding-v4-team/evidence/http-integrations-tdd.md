# Evidencia HTTP — lifecycle Azure/IA V4

Fecha: 2026-11-26. Servidor HTTP real V4, almacenamiento temporal separado, identidades sintéticas y adaptadores documentales reales con transporte fixture. Sin Azure remoto, inferencia pagada ni credenciales operativas.

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| HTTP Azure/IA | RED | `node --test test/v4-http-integrations.test.js` | 4 pasan y 2 fallan: reusar clientRequestId de una importación de ticket ya vinculado con otro ticket devuelve 200, esperado 409; reusar executionId de otro expediente completado devuelve 202, esperado 409. Aserciones funcionales, exit 1. |
| HTTP Azure/IA | GREEN | `node --test test/v4-http-integrations.test.js test/v4-integrations.test.js` | 16 pruebas pasan, 0 fallan: 6 recorridos HTTP reales y 10 pruebas del adaptador. Los dos replays cruzados devuelven 409. Exit 0. |

Los cuatro recorridos que ya pasan verifican: importación/refresco/replay con preservación de contenido humano y reconciliación; ledger IA completo y adopción seleccionada/replay; orientación y resumen revisado en el contrato documental real; respuesta tardía obsoleta tras editar sin contaminación de otro expediente.

Se detectaron además por inspección dos incompatibilidades de wiring, corregidas por el responsable del servidor antes de esta ejecución: conservar estado `generated-pending-review` de la propuesta y pasar a la mutación funcional solo sus campos permitidos. Los recorridos de adopción y revisión de resumen cubren las correcciones.

Ajuste de preparación de la prueba después de corregir la idempotencia: el enlace a un ticket ya importado ahora conserva un recibo/auditoría y devuelve una revisión global nueva. La siguiente edición usa esa respuesta vigente; usar la lectura anterior generaba correctamente 409. Se mantiene la expectativa de un único expediente y se añade que la versión funcional no cambia por registrar el recibo. No se relajó ninguna expectativa de idempotencia, permisos o pérdida de cambios.
