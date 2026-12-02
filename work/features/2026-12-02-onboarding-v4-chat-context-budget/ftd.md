# FTD: Presupuesto completo del contexto de Hermes

**Status:** done
**Lane:** FTD
**Author:** Codex
**Branch:** fix/v4-chat-context-budget-20261202
**Date:** 2026-12-02
**Ticket:** Reporte del usuario en conversación Codex
**Historia (opcional):** N/A

## Claridad

- **Solicitud:** «optimiza como se genera el contexto para que no exceda el limite», después del error del agente «El contexto supera el límite; reduce la selección».
- **Entendimiento:** Cumplir el presupuesto existente de 40.000 bytes para toda la inferencia, incluyendo historial, instrucciones, esquemas y lecturas sucesivas. Seleccionar una ventana reciente y compactar extractos con cobertura explícita. Las fuentes y conversaciones originales se conservan.
- **Hecho cuando:** El caso sintético equivalente al fallo y conversaciones largas terminan sin exceso; cuatro lecturas y sucesivas rondas permanecen dentro del presupuesto serializado; la petición actual y los controles de acceso se conservan; solo se permiten citas realmente enviadas; regresión y prueba nativa aprobadas antes de publicar.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la solicitud es clara | Reparar el presupuesto del contexto del agente bajo sus límites actuales. | Respondida |

## Intencion

Que una conversación acumulada no obligue al usuario a quitar documentos del requerimiento para seguir preguntando.

## Alcance

- Incluye: ventana de historial por bytes en backend; presupuesto de mensajes serializados del runtime; extractos parciales trazables y validación real; publicación de los componentes backend necesarios.
- No incluye: nuevos límites, APIs, permisos, modelos, UI, migraciones ni modificaciones de fuentes o conversaciones guardadas.
- Capa: backend Node/Python. Implementa el presupuesto ya aprobado en [contrato del chat](../2026-11-27-onboarding-v4-knowledge-vault/chat-domain-contract.md).
- Se verificaron únicamente medidas y estados del expediente reportado; su contenido no se copia a evidencias. El historial previo al fallo sumaba aproximadamente 17 KB. Las pruebas y artefactos usan datos sintéticos.
- No hay nuevo flujo de interfaz; se documenta el procesamiento interno con diagrama.

## Escalamiento

- [x] Una sola capa.
- [x] Sin cambio de contrato (mismos campos, rutas y límites aprobados).
- [x] Sin esquema ni migraciones.
- [x] Sin cambios de autenticación, autorización o superficie externa.
- [x] Sin dependencias nuevas.
- [x] Sin decisión que amerite ADR: se restaura el presupuesto existente.
- [x] Menos de 2 días.

## Checklist (tests primero)

- [x] T01-test: historial grande, ventana reciente completa, sin alterar sesión ni petición actual; RED observado.
- [x] T01-impl: ventana por bytes antes del transporte privado; GREEN.
- [x] T02-test: reproducción de 40 KB con historial, herramientas acumuladas, Unicode y JSON anidado; trazas de fuentes realmente enviadas; RED.
- [x] T02-impl: presupuesto de la solicitud efectiva, preservando protocolo y cobertura; GREEN.
- [x] T03: regresión V4, runtime fijado con fixture y proveedor real, revisión y gobierno.
- [x] T04: publicación aislada con respaldo y comprobación posterior.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-chat-history-budget.test.js` | 5 fallos; segundo chat tras respuesta de 32 KB termina con context-limit. [Salida](evidence/history-budget-red.txt). |
| T01b | RED | misma prueba ampliada | Turnos fallidos incluidos y ventana reducida sin cobertura explícita. [Salida](evidence/history-disclosure-red.txt). |
| T01 | GREEN | `node --test test/v4-chat-history-budget.test.js test/v4-provider-context-budget.test.js test/v4-chat-runtime.test.js` | 11/11; conversación y captura durable intactas. [Salida](evidence/budget-green.txt). |
| T02 | RED | `node --test test/v4-provider-context-budget.test.js` | 3 escenarios reproducen context-limit con historial/lecturas acumuladas. [Salida](evidence/provider-red.txt). |
| T02 | GREEN | misma prueba | Seis escenarios Python: JSON real/Unicode, cuatro herramientas, dos rondas, citas omitidas rechazadas e instrucción intacta. [Salida](evidence/budget-green.txt). |
| T03 | GREEN | `npm run check:v4`; `node --test --test-concurrency=1 test/v4*.test.js` | Sintaxis aprobada y 381/381 pruebas, sin omitidas. [Suite](evidence/suite-v4.txt). |
| T03 | GREEN | `v4_context_budget_native_smoke.py` sobre runtime fijado | Cuatro lecturas en una/dos tandas; máximos 40.000/39.995 bytes, dentro de límite. [Nativo](evidence/native-budget.json). |
| T03 | GREEN | `v4_native_runtime_smoke.py` | ask/propose/documentary/diagnose con aislamiento y citas verificados. [Regresión nativa](evidence/native-regression.json). |
| T03 | GREEN | `v4_context_budget_native_smoke.py --real-only` | Proveedor real: respuesta y citas válidas, dos solicitudes, máximo 37.695 bytes; cero escrituras productivas. [Real](evidence/real-provider.json). |
| Operación | GREEN | `deploy/validate-offline.py` | 9/9: preparación, publicación, marcadores periódicos y reversión de web/scripts conservando datos. [Salida](deploy/offline-tests.txt). |

## TRUST 5 (alcance FTD)

- [x] Tested: reproducción y suite completa.
- [x] Readable: política de presupuesto explícita.
- [x] Unified: mismos contratos de Hermes y citas.
- [x] Secured: aislamiento, límites, instrucciones humanas y fuentes originales conservados.
- [x] Trackable: evidencia y publicación en esta feature.

## Siguiente

Completado y publicado. [Publicación y prueba HTTP real posterior](publication.md).

## Revisión y decisiones

[Revisión independiente](evidence/review.md) sin bloqueos. [Flujo técnico](design/flow.md). El historial se limita a turnos completos recientes (16 KB y 12 mensajes) antes del transporte; la copia de inferencia declara la ventana parcial, sin cambiar la captura durable. En cada envío al proveedor se mide el cuerpo real y su conversión, incluyendo instrucciones, herramientas y JSON anidado. Se conservan pares de llamadas/resultados; las trazas acumulan únicamente fuentes efectivamente enviadas en alguna ronda. La petición actual y las instrucciones del sistema no se truncan; si ellas solas no caben, se mantiene el error explícito.

No se cambian los límites de 40.000 bytes, cuatro herramientas ni tres solicitudes al proveedor. No hay nueva interfaz ni inferencia para resumir el historial. No se copian expedientes reales a las pruebas.

## Actualización concurrente de base

La primera preparación se detuvo al detectar que otra publicación había cambiado la base de producción a `5e6deb6`. No alcanzó a modificar servicios. Se incorporó esa versión (corrección del botón Ir de la guía y documentación) como padre del release; los tres archivos backend del arreglo no tienen conflictos. El despliegue exige ahora esa base y preserva la guía publicada.

## Comprobación operativa del perfil

Antes de detener servicios, el despliegue detectó cambios exclusivamente en dos marcadores periódicos de actividad (`cron/ticker_heartbeat`, `cron/ticker_last_success`), con scripts, proceso y revisión de perfil iguales. Se corrigió la comparación para excluir únicamente esos dos marcadores, sin editarlos; se mantiene la verificación de todos los demás archivos. RED y GREEN en `deploy/ticker-red.txt` y `deploy/offline-tests.txt`; nueve pruebas operativas. No hubo cambios productivos en ese intento.

## Cierre

Publicación verificada sobre la base vigente. 381/381 pruebas y prueba posterior HTTP con respuesta real y conservación del historial de 32 KB aprobadas. Seis comprobaciones públicas y datos/servicios preservados. [Acta de publicación](publication.md).
