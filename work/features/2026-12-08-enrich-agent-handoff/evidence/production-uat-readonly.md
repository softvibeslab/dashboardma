# UAT productiva de solo lectura — 8 de diciembre de 2026

**Resultado:** PASS del recorrido autenticado descrito abajo. Versión publicada `9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5`; [recibo de despliegue](deployment-result.json). Esta comprobación complementa las 694 pruebas locales y no equivale a ejecutar una nueva generación en producción.

## Sesión y alcance

El usuario completó Microsoft SSO y confirmó «Ya completé el ingreso» en la conversación Codex. Se utilizó esa sesión corporativa existente en Chrome, perfil MA, sin extraer cookies, tokens ni credenciales. Se abrió una pestaña nueva del expediente existente para conservar la pestaña de trabajo anterior.

Caso verificado: `8b45be19-9fe9-432b-8924-fd40d5a92121`, asociado a la referencia histórica 3567. Reporte vigente observado: versión 1, `e4973a5d-05f0-43c4-a4d4-0b220a892c57`. No se almacenaron nombres de clientes, contenido del expediente ni capturas productivas; sólo identificadores técnicos y resultados.

## Resultados observados en la interfaz publicada

| Comprobación | Resultado |
|---|---|
| Entrada autenticada al caso existente en una pestaña nueva | PASS: expediente accesible con la sesión corporativa. |
| Apertura automática del reporte ya publicado y vigente | PASS: apareció «Tu reporte está listo.» y el foco quedó en la cabecera; enlace al caso y versión observados. |
| Empezar revisión | PASS: abre «Resumen y fuentes» y sitúa el foco en su cabecera. |
| Estado operativo frente a propuesta del informe | PASS: muestra los conteos operativos y límites de lectura; ofrece «Revisar ficha funcional» al no existir una propuesta incorporable. |
| Cuatro pasos | PASS: navegación por Resumen y fuentes, Preguntas bloqueantes, Criterios y escenarios, Confirmación humana; pendientes y controles correspondientes visibles. |
| Ayuda contextual con Hermes | PASS: «Guíame con Hermes» abre el chat, prellena la consulta sobre el pendiente seleccionado y muestra el aviso para revisarla antes de enviar. «Enviar» permaneció sin pulsar. |
| Cierre del chat | PASS: Escape cierra Hermes y devuelve el foco a «Preguntar a Hermes». |

## Límites y preservación

- No se generó ni regeneró un reporte. La transición de generación automática/manual/reintento a publicación, y el CTA de las nuevas versiones, están verificados con pruebas de integración locales y datos sintéticos; esta UAT comprobó el reporte vigente existente.
- No se incorporó contenido, respondió una pregunta, asignó un responsable, aceptó un criterio, solicitó aprobación ni envió una consulta. La sugerencia de chat quedó como borrador local sin enviar.
- Se pulsó «Guía del reporte» para una reapertura adicional, pero el usuario cambió de pestaña durante la comprobación. No se registra esa reapertura como PASS productivo ni como fallo: el resultado no llegó a observarse. Cerrar/reabrir guía, Escape/foco y móvil 390 px están cubiertos por la suite local, con evidencia en [CP4](../cp4-validation.md).
- El histórico 3567 permanece intacto. No se ejecutaron escrituras de negocio para preparar el ensayo. El uso de la guía sólo actualiza su estado de recorrido en la sesión del navegador.

**Excepcion TDD:** acta de validación manual; no cambia código productivo. Observaciones obtenidas por accesibilidad de Chrome con `cua_repl`, después de verificar los hashes HTTP del commit publicado.
