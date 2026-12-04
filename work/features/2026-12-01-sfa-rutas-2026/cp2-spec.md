# Spec (CP2)

**Status:** draft
**Feature:** sfa-rutas-2026
**Product:** Sistema de Tareas en Campo del Distribuidor (SFA Rutas 2026)
**Owner:** Product Owner del proyecto (pendiente de nombrar)
**Date:** 2026-12-01

> Basada en `cp1-srs.md` y en el expediente `work/stories/2026-12-01-sfa-rutas-2026.md`.
> Spec a nivel de plataforma: cada fase (F0–F4) detallará sus historias y criterios finos
> antes de su propio CP3 ejecutable.

## 1. Problem

El Distribuidor decidió reemplazar su SFA actual. Los equipos de campo necesitan ejecutar
todo el ciclo comercial de ruta (visita, pedido, entrega, cobro, depósito, liquidación) con
exactitud fiscal y de precios, con o sin conexión, y la gerencia necesita los indicadores de
esa operación en su BI. Hoy eso depende de una herramienta que no asegura los objetivos del
negocio.

## 2. Users And Areas

| User / Area | Need |
|---|---|
| Asesor de Venta | Pedidos exactos en parada, online/offline |
| Gestor de entrega | Entregas totales/parciales con devolución y cobro contado |
| Gestor de cobro | Cobranza multimoneda y depósitos |
| Agente de venta directa | Facturación en sitio contra bodega rodante |
| Supervisor de ruta | Seguimiento, encuestas, consultas |
| Guarda CEDI | Autorización de entrada/salida |
| Administrador / Cartera y Cobro | Administración, solvencia, retenidos, cotejo |
| Gerencia Comercial / BI | Indicadores de gestión de rutas en OBIEE |

## 3. Goal

Reemplazar el SFA actual con paridad funcional del baseline (39 funciones móviles + 8
módulos BackOffice), verificada por UAT por rol y piloto por ruta, con paridad de cálculo
JDE (diferencia C$0.00) e indicadores fluyendo a OBIEE.

## 4. Scope

Included:

- App móvil Android (épicas EP-01..EP-09 del expediente, sección 5).
- BackOffice web: frontend administrativo + servicios externos/internos/interoperabilidad.
- Integraciones JDE, WMS y ETL hacia OBIEE.

Excluded:

- CRM/planta telefónica de televentas; iOS; cambios internos de JDE/WMS/OBIEE;
  hardware y su logística; optimización de rutas (ver no-goals de CP0).

## 5. Requirements (Functional)

Seguridad y acceso (NEED-001, 002):

- REQ-001: Cuando un dispositivo no registrado invoque cualquier servicio, el sistema lo rechazará y auditará el intento.
- REQ-002: El sistema autenticará usuarios con ID y clave asociados a un código de colaborador y habilitará funciones exclusivamente según el rol asignado (validado también en servidor).
- REQ-003: El sistema permitirá cambio de credenciales y restablecimiento según el mecanismo que decida Q-11.
- REQ-004: Al iniciar sesión, el sistema generará y entregará al usuario sus datos operativos del día (itinerario, catálogos, precios, promociones, facturas a cobrar, inventario de bodega rodante y última numeración, según rol).

Operación online/offline (NEED-003):

- REQ-005: En línea, la app consultará servicios del BackOffice para login, disponibilidad, cálculo de precios y envío de documentos.
- REQ-006: Sin conexión, la app operará con la base local (login con últimas credenciales, cálculo local, almacenamiento y envío diferido) produciendo resultados idénticos al modo en línea.
- REQ-007: Toda actividad registrará fecha, hora y coordenada GPS, incluido el seguimiento recurrente en segundo plano, y se enviará al BackOffice.

Expedición e itinerario (NEED-004):

- REQ-008: El sistema presentará la expedición del día (paradas por día/semana/secuencia) con pantalla resumen (clientes, paradas, documentos, artículos, facturas a cobrar y monto).
- REQ-009: En modo asistente, la app guiará parada a parada permitiendo saltos con motivo y reordenamiento de saltadas; en modo sin asistente mostrará las paradas sin guiar; en ambos se registran ida, llegada y fin de visita, y las actividades de parada solo se habilitan al llegar (con contador de tiempo).
- REQ-010: La app ofrecerá navegación a la parada vía Google Maps/Waze y estadísticas de expedición (tiempos promedio, completadas/pendientes).

Clientes (NEED-005):

- REQ-011: La app permitirá alta de clientes con los campos del baseline, validación de cédula/RUC contra duplicados, código temporal local y traslado a JDE solo si existe pedido en la misma fecha.
- REQ-012: La app permitirá actualizar datos y coordenadas del cliente y llamarlo; los cambios viajan a JDE vía BackOffice para validación.

Preventa (NEED-006):

- REQ-013: La app registrará órdenes de venta en parada con numeración `empleado+aammddhhmmss`, edición/eliminación mientras no se envíen, y envío automático, diferido o a demanda.
- REQ-014: Sin disponibilidad, la línea se conservará con advertencia y registro de venta perdida.
- REQ-015: Si cliente y artículo admiten sustitución y no hay stock suficiente, el BackOffice sustituirá el artículo (mismas cantidades, recálculo completo) con advertencia al usuario; si el cliente no admite sustitutos, la app ofrecerá la lista de sustitutos disponibles.
- REQ-016: La app ofrecerá pedido sugerido (última compra, promedio 6 meses, mayor pedido 6 meses, venta cruzada 6 meses) según configuración del BackOffice.
- REQ-017: El cálculo de precios, descuentos, promociones e impuestos (ISC % y fijo tras descuento; IVA tras ISC; exentos; exonerados) replicará el algoritmo de JDE con el mismo resultado online y offline.
- REQ-018: La bodega de despacho se asignará por zona del cliente (no editable); toda orden tendrá voucher imprimible; se podrán crear cotizaciones (imprimibles o enviables por correo).

Reparto (NEED-007):

- REQ-019: La entrega de preventa validará cantidades ≤ facturadas, generará devolución con motivo por diferencias, recalculará bonificaciones proporcionalmente, registrará el pago en facturas de contado e imprimirá factura, comprobante de devolución y recibo.
- REQ-020: El sistema generará la hoja de alisto (picking de camión) imprimible por parada.

Devoluciones fuera de ruta (NEED-008):

- REQ-021: El sistema soportará el ciclo completo: solicitud en campo (factura, producto, cantidad, motivo) → aprobación en JDE → orden de retiro asignada en WMS → recepción por el gestor con voucher → nota de crédito.

Cobranza y valores (NEED-009, 010):

- REQ-022: El cobro de facturas vencidas aceptará pagos parciales/totales con los medios del baseline, un recibo por moneda, cheques posfechados en recibo aparte y numeración `SY+empleado+aaaammddhhmmss`.
- REQ-023: El registro de depósitos bancarios descargará el efectivo/cheques de la caja rodante y los sustituirá por el depósito para el arqueo.

Venta directa (NEED-011):

- REQ-024: La venta directa facturará contra el inventario de la bodega rodante con la serie única asignada y numeración secuencial desde el último número cargado, enviando venta y recibo al BackOffice y de ahí a JDE.

CEDI y cierre (NEED-012, 013):

- REQ-025: La salida del CEDI requerirá autorización del guarda (credenciales + kilometraje + observaciones) y solvencia de Cartera y Cobro; la entrada se registrará con GPS; existirá entrada temporal que solo requiere al guarda.
- REQ-026: El cierre de día arqueará la caja, enviará todo lo no enviado (ventas, recibos, depósitos, eventos) y el último número de factura de la serie, dejando la expedición lista para liquidar.

BackOffice (NEED-014):

- REQ-027: El BackOffice administrará usuarios, roles, permisos, dispositivos, catálogos y parámetros de la app, y ofrecerá reportes/consultas de las actividades de ruta.
- REQ-028: El BackOffice listará y permitirá reprocesar pedidos retenidos por fallo de envío a JDE, y definirá consultas generales (con su procedimiento almacenado) asignables por rol.

Integraciones (NEED-015):

- REQ-029: Interfaz con JDE para creación de órdenes, clientes nuevos y actualizaciones, y lectura de catálogos, listas, itinerarios y solvencia.
- REQ-030: Interfaz con WMS para devoluciones en ruta y fuera de ruta y órdenes de retiro.
- REQ-031: ETL desde la BD del BackOffice hacia Oracle BI para los indicadores de gestión de rutas (cuotas, eficiencia, efectividad, venta cruzada, recuperación).

Mercadeo y supervisión (NEED-016):

- REQ-032: La app soportará encuestas definidas en BackOffice, captura de inventario del cliente (propio y competencia) y motivo obligatorio de no atención.
- REQ-033: El supervisor dispondrá de funciones de seguimiento (encuestas a clientes, consultas) y el sistema expondrá estadísticas de expedición.

## 6. Requirements (Non-Functional)

| Type | Requirement | Target | Verified In |
|---|---|---|---|
| Offline | NFR-001: operación de campo completa sin red + sync sin pérdida/duplicados | 100% funciones de rol offline; 0 duplicados en pruebas de cola | CP4 suite integración |
| Security | NFR-002: TLS 1.2+ en servicios externos; BD móvil cifrada; authz por rol en servidor; solo dispositivos registrados | Revisión de seguridad + pruebas negativas | CP4 security review |
| Exactitud | NFR-003: paridad de cálculo con JDE | Diferencia C$0.00 en suite de casos dorados | CP4 suite unit/integración |
| Performance | NFR-004: descarga operativa | < 3 min en 4G (usuario promedio; calibrar Q-07) | CP4 benchmark |
| Availability | NFR-005: servicios BackOffice en horario operativo | Objetivo numérico pendiente Q-07 | CP4 / piloto |
| Auditability | NFR-006: eventos con fecha/hora/GPS consultables | 100% de actividades | CP4 integración |
| Battery | NFR-007: GPS background sin agotar jornada | Medición en piloto | Piloto F1 |

## 7. Security Considerations

- [x] Datos sensibles identificados: datos personales de clientes, montos, geolocalización
      continua de empleados (expediente, sección 16). Minimización y acceso restringido.
- [x] Autorizacion definida por endpoint/pantalla: matriz de roles del expediente (sección 6);
      regla: toda autorización se valida en servidor, no solo en UI.
- [x] Threat model requerido: SÍ (auth, datos sensibles, superficie externa móvil). Producir
      `design/threat-model.md` en F0 con `threat-model-template.md`.
- [x] Sin secretos ni datos reales en esta spec (cliente anonimizado; datos simulados).
- Pendiente de decisión: mecanismo de reset de credenciales (Q-11) — no se endurece ni se
  debilita sin decisión del PO (regla "no decidir lo no pedido").

## 8. RACI

- Accountable: Product Owner del proyecto SFA (pendiente de nombrar).
- Responsible: equipo de desarrollo (android, backend, frontend, data) + QA.
- Consulted: TI del Distribuidor (ERP JDE, WMS, BI, redes), Cartera y Cobro, Distribución,
  Fiscal/Contabilidad, Seguridad.
- Informed: Gerencia Comercial, equipos de campo (pilotos).

## 9. Layer Profile

Capas activas de esta feature (requiere extender el perfil local, ver nota en CP0 §6):

- android (app de campo, Kotlin, offline-first)
- backend (servicios externos/internos/interoperabilidad)
- frontend (BackOffice web)
- data (esquema SFA, staging, ETL a OBIEE)
- infra (despliegue, TLS, monitoreo, disponibilidad)

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Build vs buy sin confirmar (Q-01) | Proyecto equivocado | No aprobar CP1/CP2 sin respuesta |
| Interfaces JDE/WMS distintas a lo asumido (Q-05/Q-06) | Rediseño de interoperabilidad | Inventario técnico antes de CP3 ejecutable de F0 |
| Paridad de cálculo con JDE (Q-13) | Descuadres en liquidación | Casos dorados extraídos de JDE en CI desde F1 |
| Fiscalidad de facturas de campo (Q-03) | Facturas inválidas | Validación fiscal antes del diseño de impresión |
| Sincronización offline | Duplicados/pérdidas | Protocolo idempotente + pruebas de cola |
| Adopción big-bang | Parálisis operativa | Fases F0–F4 + piloto por ruta con rollback |

## 11. Test Plan (initial)

| REQ / NFR | How to verify | Type |
|---|---|---|
| REQ-001..004 | Pruebas de integración de registro de dispositivo, roles y descarga operativa | integration |
| REQ-005..007 | Suite offline=online; verificación de eventos GPS | integration |
| REQ-008..010 | e2e de itinerario (asistente/sin asistente, saltos con motivo) | e2e |
| REQ-011..012 | Alta con duplicado, código temporal, regla "sin pedido no viaja a JDE" | integration |
| REQ-013..018 | Casos dorados de cálculo (unit) + flujo de orden completo (integration) | unit + integration |
| REQ-019..021 | Entrega parcial con bonificación proporcional; ciclo de devolución (WMS stub) | e2e + integration |
| REQ-022..023 | Cobro multimoneda, cheque posfechado, depósito/arqueo | integration |
| REQ-024..026 | Venta directa (serie/secuencia), solvencia CEDI, cierre de día | e2e + integration |
| REQ-027..028 | Administración y reproceso de retenidos | integration |
| REQ-029..031 | Pruebas de contrato por interfaz (JDE, WMS, BI) con dobles en dev | contract |
| REQ-032..033 | Encuestas, inventarios, no atención, supervisión | integration + UAT |
| NFR-001..007 | Suites dedicadas + security review + benchmark + piloto | per NFR |

## 12. Acceptance Criteria

Criterios plenos (Dado/Cuando/Entonces) en el expediente, sección 11; aquí el enlace
AC → REQ → prueba nombrada (sección 19 del expediente):

| ID | Criterion (Given / When / Then) | REQ | Test (nombre) |
|---|---|---|---|
| AC-01 | Dispositivo no registrado → servicio rechazado | REQ-001 | `device_registry_rejects_unregistered_device` |
| AC-02 | Login descarga datos y filtra menú por rol | REQ-002, 004 | `login_downloads_operational_data_and_filters_menu_by_role` |
| AC-03 | Línea de pedido resuelve precio/desc/promo online | REQ-005, 013, 017 | `order_line_resolves_price_discount_promo_online` |
| AC-04 | Totales offline = online | REQ-006, 017 | `pricing_engine_offline_equals_online_totals` |
| AC-05 | ISC tras descuento, IVA tras ISC, exento/exonerado | REQ-017 | `tax_engine_applies_isc_after_discount_and_vat_after_isc` |
| AC-06 | Sin stock: línea conservada + venta perdida | REQ-014 | `order_keeps_line_and_logs_lost_sale_when_no_stock` |
| AC-07 | Sustitución automática con recálculo y aviso | REQ-015 | `backoffice_substitutes_article_and_recalculates` |
| AC-08 | Duplicado rechazado; sin pedido no viaja a JDE | REQ-011 | `new_customer_duplicate_id_rejected_and_no_order_no_jde` |
| AC-09 | Entrega parcial recalcula bonificación proporcional | REQ-019 | `partial_delivery_recalculates_bonus_proportionally` |
| AC-10 | Recibo por moneda; posfechado aparte | REQ-022 | `payment_split_by_currency_and_postdated_check_separate_receipt` |
| AC-11 | Depósito descarga caja rodante | REQ-023 | `bank_deposit_offloads_cash_from_mobile_cashbox` |
| AC-12 | Venta directa usa serie/secuencia de bodega rodante | REQ-024 | `direct_sale_invoice_uses_rolling_warehouse_series_sequence` |
| AC-13 | Salida CEDI rechazada sin solvencia | REQ-025 | `cedi_exit_rejected_without_solvency` |
| AC-14 | No atención exige motivo | REQ-009, 032 | `skipped_stop_requires_no_attention_reason` |
| AC-15 | Cierre de día envía pendientes + última factura | REQ-026 | `day_close_flushes_pending_queue_and_last_invoice_number` |
| AC-16 | Retenido reprocesado llega a JDE | REQ-028, 029 | `backoffice_reprocesses_retained_order_into_jde` |

Los módulos sin AC fino todavía (REQ-010, 016, 018, 020, 021, 027, 030, 031, 033) heredan el
HUECO declarado del expediente (sección 14) y se detallan en el refinamiento de su fase.

## Gate CP2 -> CP3

- [x] Requisitos funcionales y no funcionales con identificador (REQ-/NFR-).
- [x] Seccion de seguridad completada.
- [x] Criterios de aceptacion testeables, cada uno con su prueba nombrada.
- [x] Plan de pruebas inicial enlazado a requisitos.
- [ ] Aprobacion humana del accountable (**bloqueado**: PO pendiente de nombrar; Q-01, Q-03,
      Q-05, Q-06, Q-13, Q-15 abiertas).
