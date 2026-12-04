# SRS (CP1)

**Status:** draft
**Feature:** sfa-rutas-2026
**Owner:** Product Owner del proyecto (pendiente de nombrar)
**Date:** 2026-12-01
**Intake:** `cp0-intake.md`

> Software Requirements Specification. Salida de CP1. Requiere aprobacion humana antes de CP2.

## 1. Problem

Los equipos de campo del Distribuidor (asesores de venta, gestores de entrega, gestores de
cobro, agentes de venta directa y supervisores) dependen de una herramienta SFA que la
empresa decidió reemplazar porque no asegura sus objetivos comerciales: acercar al cliente a
la empresa, dar mejores herramientas al campo alineadas a la estrategia comercial y
sostener el crecimiento del negocio. La operación diaria — visitar según itinerario, tomar
pedidos con precios/promociones/impuestos exactos, entregar, cobrar en varias monedas,
depositar y liquidar — debe funcionar con y sin conexión, y hoy depende de esa herramienta
de punta a punta.

## 2. Users And Needs

| User / Area | Need | Priority |
|---|---|---|
| Asesor de Venta | Tomar pedidos en la parada con precio/promoción/impuesto exactos, con o sin red | must |
| Gestor de entrega | Entregar (total o parcial con devolución y bonificación proporcional), cobrar contado e imprimir comprobantes | must |
| Gestor de cobro | Cobrar facturas vencidas multimoneda y registrar depósitos | must |
| Agente de venta directa | Facturar en sitio contra su bodega rodante con su serie de factura | must |
| Supervisor de ruta | Dar seguimiento a gestores, encuestas y consultas | should |
| Guarda de seguridad CEDI | Autorizar entrada/salida con solvencia y kilometraje | must |
| Administrador BackOffice | Administrar usuarios/roles/dispositivos/catálogos y reprocesar pedidos retenidos | must |
| Cartera y Cobro | Solvencia de expediciones, asignación de cobros, cotejo de liquidación | must |
| Gerencia Comercial | Indicadores de ruta en Oracle BI (eficiencia, efectividad, cuotas, venta cruzada, recuperación) | must |
| TI del Distribuidor | Integración limpia con JDE, WMS y OBIEE sin modificar su interior | must |

## 3. Vision

Una plataforma de tareas en campo offline-first (app Android + BackOffice web) que ejecuta
todo el ciclo comercial de ruta con la exactitud de cálculo de JD Edwards y alimenta los
indicadores del negocio, reemplazando al SFA actual sin interrumpir la operación.

## 4. Needs (Functional)

- NEED-001: Controlar el acceso por dispositivo registrado, usuario, rol y credenciales.
- NEED-002: Entregar a cada usuario sus datos operativos del día al iniciar sesión.
- NEED-003: Operar en línea y fuera de línea con resultados idénticos y sincronización segura.
- NEED-004: Guiar la expedición por itinerario (modo asistente y sin asistente) con eventos GPS auditables.
- NEED-005: Gestionar clientes en campo (alta con validación de identidad, actualización, coordenadas, llamada).
- NEED-006: Registrar pedidos de preventa con disponibilidad, sustitutos, sugeridos, promociones e impuestos exactos (paridad JDE).
- NEED-007: Entregar pedidos con control de cantidades, devoluciones en ruta y recálculo proporcional de bonificaciones.
- NEED-008: Gestionar el ciclo completo de devoluciones fuera de ruta (solicitud → aprobación → retiro → recepción) con WMS.
- NEED-009: Cobrar facturas con todos los medios de pago, sin mezclar monedas y con cheques posfechados separados.
- NEED-010: Registrar depósitos bancarios que descargan la caja rodante.
- NEED-011: Ejecutar venta directa contra bodega rodante con serie de factura propia.
- NEED-012: Controlar entrada/salida del CEDI con autorización del guarda y solvencia de Cartera y Cobro.
- NEED-013: Cerrar el día enviando todo lo pendiente y dejando la expedición liquidable.
- NEED-014: Administrar el sistema desde un BackOffice (usuarios, roles, dispositivos, catálogos, parámetros, consultas, retenidos).
- NEED-015: Integrarse con JD Edwards (pedidos, clientes, catálogos, solvencia), WMS (devoluciones) y Oracle BI (indicadores).
- NEED-016: Apoyar labores de mercadeo y supervisión (encuestas, inventario de cliente y competencia, motivo de no atención, estadísticas).

## 5. Needs (Non-Functional)

| Type | Need | Target |
|---|---|---|
| Offline | Jornada completa sin red por rol | 100% de operaciones de campo disponibles offline; sync sin pérdida ni duplicados (NFR-01) |
| Performance | Descarga de datos operativos | < 3 min en 4G para usuario promedio (calibrar con Q-07) (NFR-04) |
| Exactitud | Paridad de cálculo con JDE | Diferencia C$0.00 online/offline (NFR-05) |
| Security | Transporte y acceso | TLS 1.2+, dispositivos registrados, BD móvil cifrada, autorización por rol en servidor (NFR-02/03) |
| Availability | Servicios BackOffice | Horario operativo de campo; objetivo numérico pendiente Q-07 (NFR-08) |
| Auditability | Actividades con fecha/hora/GPS | 100% de eventos consultables en BackOffice (NFR-07) |
| Battery | GPS en segundo plano | No impide completar la jornada; medir en piloto (NFR-06) |

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| Malinterpretar el PDF (build vs buy, Q-01) | high | med | Confirmar con solicitante antes de aprobar este SRS |
| Interfaces JDE/WMS no disponibles o distintas a lo asumido (Q-05/Q-06) | high | med | Inventario técnico con TI del Distribuidor como entregable de CP1 |
| Paridad del motor de precios/impuestos con JDE (Q-13) | high | med | Suite de casos dorados extraída de JDE, corrida en CI |
| Incumplimiento fiscal de facturas de campo (Q-03) | high | med | Validación fiscal antes del diseño de impresión/series |
| Sincronización offline con duplicados o pérdidas | high | med | Protocolo idempotente, IDs generados en cliente, pruebas de cola |
| Big-bang de adopción | med | med | Fases F0–F4 y piloto por ruta con rollback (Q-09) |
| Geolocalización continua de empleados (privacidad laboral) | med | low | Política informada del empleador; minimización y acceso restringido |

## 7. Traceability Matrix

| NEED | Source (CP0) | Future REQ (CP2) | Verification |
|---|---|---|---|
| NEED-001 | PDF func. 1–4 | REQ-001..003 | Pruebas de integración de registro/roles |
| NEED-002 | PDF func. 5 | REQ-004 | Prueba e2e de login+descarga |
| NEED-003 | PDF func. 6–8, 24 | REQ-005..007 | Suite offline=online; pruebas de cola |
| NEED-004 | PDF func. 9–12, 38 | REQ-008..010 | e2e de itinerario; auditoría de eventos |
| NEED-005 | PDF func. 13–16 | REQ-011..012 | Integración alta/duplicados |
| NEED-006 | PDF func. 17–23, 25; DOCX impuestos/promos | REQ-013..018 | Casos dorados de cálculo; integración |
| NEED-007 | PDF func. 26–27 | REQ-019..020 | e2e entrega parcial |
| NEED-008 | PDF func. 28–29 | REQ-021 | Integración WMS (stub en dev) |
| NEED-009 | PDF func. 30, 34; DOCX cobros | REQ-022 | Integración multimoneda |
| NEED-010 | PDF func. 35 | REQ-023 | Integración caja rodante |
| NEED-011 | PDF func. 36 | REQ-024 | e2e venta directa |
| NEED-012 | PDF func. 36 (CEDI) | REQ-025 | Integración solvencia |
| NEED-013 | PDF func. 36; DOCX liquidación | REQ-026 | e2e cierre de día |
| NEED-014 | PDF BackOffice 1–4, 8 | REQ-027..028 | Integración BackOffice |
| NEED-015 | PDF BackOffice 5–7; DOCX BI | REQ-029..031 | Pruebas de contrato por interfaz |
| NEED-016 | PDF func. 31–33, 37, 39 | REQ-032..033 | Integración + UAT |

## 8. Human Approval

- [ ] Problema y necesidades validados con accountable.
- Approved by: PENDIENTE (Product Owner) — Date: —

## Gate CP1 -> CP2

- [x] Problema escrito sin solucion.
- [x] Necesidades funcionales y no funcionales listadas.
- [x] Riesgos visibles.
- [x] Matriz de trazabilidad iniciada.
- [ ] Aprobacion humana registrada (**bloqueado**: requiere PO; además Q-01 abierta).
