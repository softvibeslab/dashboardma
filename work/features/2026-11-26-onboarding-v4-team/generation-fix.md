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

Corrección publicada en la revisión `9e323677ebbf00df60f31252fc84c395a69d8b9c`, servicio healthy. [Decisión técnica](adr-002-bounded-documentary-context.md). Las comprobaciones públicas y el cierre se registran al final.

## Evidencia UI y errores

| Par | Estado | Comando | Resultado observado |
|---|---|---|---|
| G02/G03 | RED | `node --test test/v4-http-integrations.test.js test/v4-ui.test.js` | 3 fallos esperados: código `input-limit` sustituido por genérico, explicación ausente y preview sin aviso parcial. `evidence/generation-ui-red.log`. |
| G02/G03 | GREEN | `node --test test/v4-http-integrations.test.js test/v4-ui.test.js` | 19/19 pasan; códigos conocidos visibles, error crudo no expuesto, cobertura parcial en preview y propuesta. `evidence/generation-ui-green.log`. |

La acción Generar consulta primero el preview; cuando es parcial, su confirmación existente lo indica y deja visible la lista de referencias afectadas. Cancelar no inicia inferencia. Las fuentes conservadas no se recortan y ninguna propuesta se incorpora automáticamente.

## Validación y publicación

- `npm run check:v4`: exit 0. `npm run test:v4`: **108/108**, cero fallos/omitidas, incluyendo tres recorridos Chrome. Revisión independiente: 39/39 focalizadas, sin hallazgos bloqueantes.
- [Broker y constructor Python](evidence/generation-context-tdd.md): solicitudes UTF8/extensas y derivados revisados pasan; originales y guía intactos. [Chrome escritorio](evidence/screenshots/v4-generation-desktop.png) y [móvil](evidence/screenshots/v4-generation-mobile.png) inspeccionados: estados de propuestas visibles, aviso parcial legible, sin desborde.
- [Reproducción del expediente productivo](evidence/generation-production-dry-run.json): revisión 10, copia en memoria y volumen montado solo lectura. Resumen: 32 218 bytes; enriquecimiento: 32 217. Ambos llegan al transporte simulado y validan propuesta; expediente idéntico antes/después, cero consultas al proveedor. La proyección usa tres referencias parciales y omite dieciocho; ese alcance se informa en la UI.
- [Preflight](evidence/generation-preflight.json): runtime/SSO/Azure y disponibilidad documental válidos.
- [Publicación](evidence/generation-publication.json): revisión `9e323677ebbf00df60f31252fc84c395a69d8b9c`, healthy, respaldo del volumen en VPS antes del cambio. V3 y el PID del broker compartido permanecen iguales. No se modificó el worker ni se reejecutaron trabajos fallidos.
- [Smoke público desde VPS](evidence/generation-public-smoke-vps.json): **7/7**. [Asset servido](evidence/generation-public-assets.json) coincide byte a byte con la versión revisada. [Chrome público](evidence/generation-public-browser.json): SSO sin token local, 1440/390 sin desborde ni excepciones y botón que llega a Microsoft. Dos consultas iniciales desde esta estación excedieron el límite de cinco segundos; el segundo recorrido Chrome y la descarga posterior respondieron correctamente. Se preservan las salidas de esos timeouts, sin presentarlas como resultados verdes.

TRUST 5 proporcional: Tested (108/108, RED→GREEN y caso productivo en memoria); Readable (mensajes y cobertura comprensibles, inspección visual); Unified (CP2 y ADR-002); Secured (citas limitadas a lo enviado, errores conocidos sin detalle privado, fuentes intactas); Trackable (revisión aislada, respaldo y evidencia de publicación). Gobierno estricto del marco y perfil del producto: exit 0.

Límite de verificación: no se generó contenido con el proveedor real durante estas pruebas ni se modificó el expediente del usuario. La corrección del rechazo por tamaño está comprobada; el siguiente intento solicitado por el usuario ejercerá la inferencia real. No equivale a UAT ni resuelve los pendientes históricos de la suite global heredada o los roles de revisión del equipo.
