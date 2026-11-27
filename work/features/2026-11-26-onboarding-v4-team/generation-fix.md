# Corrección de generación con contexto extenso

Fecha: 2026-11-27. Carril: Contrato — corrección de REQ-008/REQ-010 del CP2 aprobado, por solicitud «No genera la propuesta … ni para Resumir contexto ni para Enriquecer funcional».

## Diagnóstico comprobado

Las cuatro solicitudes del incidente terminaron en unos 40 ms con mensaje genérico. Una reproducción en memoria dentro del servicio, sustituyendo el transporte por un centinela que nunca consulta al proveedor, confirmó `input-limit` / 413 en ambos propósitos y cero llamadas al transporte. El contexto proyectado ocupa aproximadamente 142 KB frente al límite de 48 KB. No se copiaron contenidos corporativos a fixtures ni evidencia. La fuente original permanece intacta.

Los assets publicados no contienen Google Fonts. El aviso CSP informado no explica el rechazo de generación y no se ampliará la política de estilos para ocultarlo.

## Corrección dentro del contrato

Conservar el contrato acotado del broker, el snapshot original y la incorporación humana explícita. Construir una proyección determinista de contexto cuando el original exceda el presupuesto, con margen para instrucciones, referencias y derivados. Conservar referencias estables y declarar contenido parcial/omitido en la vista previa y propuesta. No presentar un extracto como lectura íntegra. Entradas pequeñas mantienen su comportamiento; no cambiar V3 ni el worker compartido. Si los derivados por sí solos impiden una solicitud válida, mostrar un error comprensible sin inferir ni truncar instrucciones humanas silenciosamente.

| Par | RED | GREEN |
|---|---|---|
| G01 | Fuentes sintéticas extensas fallan antes del transporte en resumen y enriquecimiento | Proyección acotada, UTF8, referencias verificadas y original inmutable; broker real con runtime simulado |
| G02 | `input-limit` se convierte en `generation-failed` y la UI no muestra el motivo | Código conocido conservado y explicación legible; nunca mostrar mensajes crudos ni secretos |
| G03 | UI no declara cobertura parcial | Aviso de alcance usado en preview/propuesta sin aceptar ni aplicar contenido automáticamente |

Repo Paths: `src/onboarding-v4/integrations.js`, helper de contexto V4, `server.js`, `public/onboarding-v4/app.js`, pruebas V4. No hay nueva ruta HTTP ni cambio de esquema original; la cobertura es metadata de la proyección documental. Validación local, reproducción del caso sin proveedor y despliegue de revisión aislada con respaldo del volumen existente. No reejecutar solicitudes fallidas automáticamente, no modificar expedientes del usuario ni generar cargos de prueba por cuenta propia.

## Estado

Implementación en curso. El despliegue y su verificación se registrarán aquí; no se declara resuelto hasta comprobar ambos propósitos y publicar la corrección.

## Evidencia UI y errores

| Par | Estado | Comando | Resultado observado |
|---|---|---|---|
| G02/G03 | RED | `node --test test/v4-http-integrations.test.js test/v4-ui.test.js` | 3 fallos esperados: código `input-limit` sustituido por genérico, explicación ausente y preview sin aviso parcial. `evidence/generation-ui-red.log`. |
| G02/G03 | GREEN | `node --test test/v4-http-integrations.test.js test/v4-ui.test.js` | 19/19 pasan; códigos conocidos visibles, error crudo no expuesto, cobertura parcial en preview y propuesta. `evidence/generation-ui-green.log`. |

La acción Generar consulta primero el preview; cuando es parcial, su confirmación existente lo indica y deja visible la lista de referencias afectadas. Cancelar no inicia inferencia. Las fuentes conservadas no se recortan y ninguna propuesta se incorpora automáticamente.
