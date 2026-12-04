# Evidencia de contexto acotado V4

Fecha: 2026-11-27. Corrección del incidente descrito en `../generation-fix.md`. Solo fixtures sintéticos: no se consultó el proveedor ni se guardó contenido corporativo.

| Par | Estado | Comando | Salida observada |
|---|---|---|---|
| G01 | RED | `node --test test/v4-context-budget.test.js` | 0/5 pasan. Resumen/enriquecimiento con fuente extensa: `input-limit` antes del transporte. Resto: falta `contextCoverage`; semilla/resumen extenso vuelve a `input-limit`. |
| G01 | GREEN | `node --test test/v4-context-budget.test.js test/v4-integrations.test.js` | 20/20 pasan, 0 fallos. Incluye seis escenarios de presupuesto y 14 regresiones de integración. |

## Comprobaciones ejecutadas

- Resumen y enriquecimiento de fuentes sintéticas mayores de 150 KB, con UTF8, emoji y comillas: llegan al broker auténtico con runtime simulado y una solicitud menor de 40 KB.
- Cada payload atraviesa el constructor Python real `build_request` y cabe también en el límite de 48 KB del worker, incluida su reserva de 2048 bytes. Se importa la función en memoria sin ejecutar inferencia, credenciales ni red.
- `preview.snapshot` y `preview.sourceRefs` coinciden exactamente con el payload enviado; cobertura y hashes coinciden con la propuesta. El estado original permanece idéntico.
- Fuentes pequeñas conservan el snapshot y hash documental anteriores. Referencias de adjuntos mantienen su índice y los comentarios su ID/versión.
- Se rechazan citas a contenido omitido. Las propuestas siguen vigentes tras generarse; la validación usa las referencias de la proyección, no toda la evidencia original.
- Semilla humana y resumen revisado conservan su contenido completo. Las citas del resumen reciben espacio antes de ampliar otros extractos. Derivados que por sí mismos exceden el presupuesto dan `context-limit` sin llamar al transporte ni mutar el expediente.

## Decisiones de prueba

La regresión anterior `test/v4-integrations.test.js` exigía 413 para una descripción de 50 KB. Ese requisito es precisamente el comportamiento corregido: ahora la fuente se acota y llega al transporte. Se mantiene el propósito de la prueba (rechazar una cita falsa a archivo de solo metadatos), esperando `invalid-output`; no se rebajó la validación de citas.

La prueba adicional de derivados excesivos inicialmente usó seis elementos y cabía en el presupuesto; se ajustó el fixture a siete, todavía dentro del contrato de salida documental, para ejercer realmente el límite. No cambió la expectativa ni la implementación para aceptar truncado de instrucciones humanas.

## Límites

Los extractos son parciales y se declaran con `contextCoverage`; no equivalen a una lectura íntegra. El presupuesto cubre el JSON anidado y deja margen conservador. No se modificó V3 ni el worker compartido. Esta evidencia demuestra contrato y transporte simulado; no declara inferencia real ni aprobación semántica del usuario.

## Chrome real: flujo completo observado

Comando `node --test test/v4-generation-browser.test.js`: 1/1 pasa, 0 fallos, 7.4 segundos. Chrome real contra servidor V4 real, con fuente extensa sintética y transporte de inferencia simulado.

- La vista previa muestra cobertura parcial y no llama al transporte.
- Cancelar la confirmación mantiene cero llamadas y cero ejecuciones reservadas.
- Confirmar genera resumen visible; revisar ese resumen permite incluirlo en un enriquecimiento posterior visible.
- Ambas solicitudes caben en 40 KB. Las dos propuestas muestran cobertura parcial. La necesidad humana y la evidencia original quedan intactas; no se incorpora contenido automáticamente.
- Sin excepciones, errores de consola ni errores de seguridad. Sin desbordamiento horizontal a 1440 y 390 píxeles.
- Capturas sintéticas desktop/mobile: `/var/folders/st/6m6rs6vd4dx8mv_52r4c1d8w0000gn/T/v4-generation-browser-D1euKX/generation-desktop.png` y `generation-mobile.png` en el mismo directorio temporal. No contienen datos corporativos.
