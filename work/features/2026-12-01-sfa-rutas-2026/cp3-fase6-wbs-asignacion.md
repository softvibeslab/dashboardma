# Fase 6 — Desglose De Tareas, Validación, Asignación Y Planeación (WBS)

**Status:** draft
**Feature:** sfa-rutas-2026
**Owner:** Product Owner del proyecto (pendiente de nombrar)
**Date:** 2026-12-01
**Plan padre:** `cp3-implementation-plan.md`

> Sexta fase del programa (F0–F4 + esta). Es una fase **transversal de gestión**: se ejecuta
> ahora para F0/F1 y se re-ejecuta en el refinamiento de cada fase siguiente. Su salida es
> el backlog ejecutable: cada tarea/subtarea **validada** por el líder de su área y el PO,
> **asignada** a una persona según el área, y con **horas** registradas para la planeación.
>
> **Horas: modo manual.** Por decisión del solicitante (2026-12-01), las horas se llenan a
> mano por el líder de área. Queda registrado como mejora pendiente integrar la
> **calculadora de contexto** como base de estimación cuando exista; al integrarla, la
> columna `Horas (manual)` pasa a `Horas (calculadora + ajuste)`.

## 1. Áreas Y Asignación De Personas

Cada subtarea se asigna a UNA persona del área. Llenar manualmente; una persona puede
cubrir más de un rol si el equipo es pequeño.

| Área | Rol | Persona asignada (manual) |
|---|---|---|
| PM / Gobierno | Product Owner / coordinador | _pendiente_ |
| UX/UI | Diseñador | _pendiente_ |
| Android | Dev Android | _pendiente_ |
| Backend | Dev Backend | _pendiente_ |
| Frontend | Dev Frontend (BackOffice web) | _pendiente_ |
| Data | Ingeniero de datos / DBA | _pendiente_ |
| Infra / DevOps | DevOps | _pendiente_ |
| QA | QA / automatización | _pendiente_ |
| Seguridad | Revisor de seguridad | _pendiente_ |
| Cliente (Distribuidor) | Contrapartes ERP/WMS/BI/Fiscal | _pendiente_ |

## 2. Flujo De Validación De Tareas

Estados de la columna **Validación**: `Pendiente` → `Validada` | `Ajustar` | `Descartada`.

1. El **líder de área** revisa cada tarea/subtarea de su área: alcance correcto, dependencias
   reales, ni de más ni de menos → marca `Validada` o `Ajustar` (con nota).
2. El **PO** valida el conjunto por fase (que el desglose cubre los REQ de la fase y nada
   fuera de alcance).
3. Solo una subtarea `Validada` puede recibir persona y horas; solo con horas entra a la
   planeación (sección 9).
4. Toda subtarea de código hereda la regla TDD: su "hecho" es el par RED→GREEN en
   `cp4-validation.md`.

## 3. WBS — F0 Fundaciones

| ID | Tarea / Subtarea | Depende de | Persona (manual) | Validación | Horas (manual) |
|---|---|---|---|---|---|
| **F0.PM-01** | **Resolver bloqueantes del expediente** | — | | Pendiente | |
| F0.PM-01.1 | Confirmar build vs buy con el solicitante (Q-01) | — | | Pendiente | |
| F0.PM-01.2 | Sesión fiscal: requisitos de factura en campo DGI (Q-03) | — | | Pendiente | |
| F0.PM-01.3 | Inventario técnico de integración JDE con equipo ERP (Q-05) | — | | Pendiente | |
| F0.PM-01.4 | Inventario técnico WMS: API de devoluciones/retiros (Q-06) | — | | Pendiente | |
| F0.PM-01.5 | Obtener parametrización de redondeo de JDE (Q-13) | F0.PM-01.3 | | Pendiente | |
| F0.PM-01.6 | Aprobar ruta de diseño UI por fases (Q-15) | — | | Pendiente | |
| **F0.PM-02** | **Gobierno del arranque** | F0.PM-01 | | Pendiente | |
| F0.PM-02.1 | Nombrar accountable (PO) y registrar en CP0–CP3 | — | | Pendiente | |
| F0.PM-02.2 | Revisión fila por fila de AC/ESC/DS del expediente con el PO | F0.PM-02.1 | | Pendiente | |
| F0.PM-02.3 | Historia LISTA (aprobación citable + verify-story verde) | F0.PM-02.2 | | Pendiente | |
| F0.PM-02.4 | Aprobación humana de CP1 y CP2 | F0.PM-02.3 | | Pendiente | |
| F0.PM-02.5 | Crear perfil del producto SFA (`active_layers`, `verification.*` por capa) | — | | Pendiente | |
| **F0.UX-01** | **Diseño UI de Fase 1** | F0.PM-01.6 | | Pendiente | |
| F0.UX-01.1 | Login, registro de dispositivo y estados de error | — | | Pendiente | |
| F0.UX-01.2 | Expedición, itinerario y pantalla de parada (asistente / sin asistente) | — | | Pendiente | |
| F0.UX-01.3 | Orden de venta: captura, totales con impuestos, advertencias (stock, sustituto) | — | | Pendiente | |
| F0.UX-01.4 | Voucher impreso y cotización (según Q-03/Q-04) | F0.PM-01.2 | | Pendiente | |
| F0.UX-01.5 | Aprobación del diseño F1 por el PO | F0.UX-01.1–4 | | Pendiente | |
| **F0.IN-01** | **Repos, CI y ambientes** | F0.PM-02.5 | | Pendiente | |
| F0.IN-01.1 | Crear repos `sfa-mobile-android` y `sfa-backoffice` con estructura base | — | | Pendiente | |
| F0.IN-01.2 | Pipelines CI por capa (build + test + lint) | F0.IN-01.1 | | Pendiente | |
| F0.IN-01.3 | Ambientes dev y QA (BackOffice + BD) | F0.IN-01.1 | | Pendiente | |
| F0.IN-01.4 | TLS, certificados y gestión de secretos | F0.IN-01.3 | | Pendiente | |
| **F0.DA-01** | **Esquema base del BackOffice** | F0.IN-01.3 | | Pendiente | |
| F0.DA-01.1 | Tablas de usuarios, roles, permisos y dispositivos | — | | Pendiente | |
| F0.DA-01.2 | Catálogos y parámetros de la app | — | | Pendiente | |
| F0.DA-01.3 | Staging de interoperabilidad JDE (entrada/salida) | F0.PM-01.3 | | Pendiente | |
| F0.DA-01.4 | Eventos/auditoría (fecha, hora, GPS) y migraciones versionadas | — | | Pendiente | |
| **F0.BE-01** | **Servicios externos v1** | F0.DA-01 | | Pendiente | |
| F0.BE-01.1 | Gate de dispositivos registrados (par T01) | — | | Pendiente | |
| F0.BE-01.2 | Login + emisión de sesión por rol (authz en servidor) | F0.BE-01.1 | | Pendiente | |
| F0.BE-01.3 | Generación y descarga de datos operativos por rol (par T02) | F0.BE-01.2 | | Pendiente | |
| F0.BE-01.4 | Cifrado del mensaje app↔BackOffice | F0.BE-01.1 | | Pendiente | |
| **F0.BE-02** | **Interoperabilidad JDE (lectura)** | F0.PM-01.3, F0.DA-01.3 | | Pendiente | |
| F0.BE-02.1 | Conector según mecanismo definido en Q-05 | — | | Pendiente | |
| F0.BE-02.2 | Sincronización de catálogos, listas de precios y promociones | F0.BE-02.1 | | Pendiente | |
| F0.BE-02.3 | Sincronización de itinerarios y solvencia (lectura) | F0.BE-02.1 | | Pendiente | |
| **F0.FE-01** | **BackOffice web base** | F0.BE-01 | | Pendiente | |
| F0.FE-01.1 | Shell + autenticación del administrador | — | | Pendiente | |
| F0.FE-01.2 | CRUD usuarios, roles y permisos | F0.FE-01.1 | | Pendiente | |
| F0.FE-01.3 | Registro y autorización de dispositivos | F0.FE-01.1 | | Pendiente | |
| F0.FE-01.4 | Parámetros y catálogos de la app | F0.FE-01.1 | | Pendiente | |
| **F0.AN-01** | **App Android base** | F0.BE-01, F0.UX-01.1 | | Pendiente | |
| F0.AN-01.1 | Proyecto Kotlin + arquitectura (capas, DI, navegación) | — | | Pendiente | |
| F0.AN-01.2 | Login online/offline (últimas credenciales) | F0.AN-01.1 | | Pendiente | |
| F0.AN-01.3 | BD local cifrada + modelo de datos operativos | F0.AN-01.1 | | Pendiente | |
| F0.AN-01.4 | Descarga de datos operativos y shell de menú por rol | F0.AN-01.2–3 | | Pendiente | |
| **F0.SE-01** | **Seguridad F0** | F0.BE-01 | | Pendiente | |
| F0.SE-01.1 | Threat model (`design/threat-model.md`) | — | | Pendiente | |
| F0.SE-01.2 | Revisión de F0 (dispositivos, TLS, authz, BD cifrada) | F0.SE-01.1 | | Pendiente | |
| **F0.QA-01** | **QA F0** | F0.IN-01.2 | | Pendiente | |
| F0.QA-01.1 | Fixtures DS-01 y armado del ambiente de pruebas | — | | Pendiente | |
| F0.QA-01.2 | Pruebas T01-test y T02-test en RED (evidencia en cp4) | F0.QA-01.1 | | Pendiente | |

## 4. WBS — F1 Preventa

| ID | Tarea / Subtarea | Depende de | Persona (manual) | Validación | Horas (manual) |
|---|---|---|---|---|---|
| **F1.BE-01** | **Motor de cálculo (paridad JDE)** | F0.BE-02, Q-13 | | Pendiente | |
| F1.BE-01.1 | Descuentos por artículo y global por factura | — | | Pendiente | |
| F1.BE-01.2 | Impuestos: ISC % y fijo tras descuento, IVA tras ISC, exentos/exonerados (par T03) | F1.BE-01.1 | | Pendiente | |
| F1.BE-01.3 | Bonificaciones (mismo artículo y alterno) | F1.BE-01.1 | | Pendiente | |
| F1.BE-01.4 | Librería compartible para cálculo móvil offline (par T04, ADR-004) | F1.BE-01.2–3 | | Pendiente | |
| F1.BE-01.5 | Suite de casos dorados extraídos de JDE en CI | F1.BE-01.2–3 | | Pendiente | |
| **F1.BE-02** | **Servicios de pedido** | F1.BE-01 | | Pendiente | |
| F1.BE-02.1 | Disponibilidad + precio/promo en línea (par T05) | — | | Pendiente | |
| F1.BE-02.2 | Venta perdida sin stock (par T06) | F1.BE-02.1 | | Pendiente | |
| F1.BE-02.3 | Sustitución automática con recálculo (par T07) | F1.BE-02.1 | | Pendiente | |
| F1.BE-02.4 | Recepción de pedidos (idempotente, ADR-003) y envío a JDE | F0.BE-02 | | Pendiente | |
| F1.BE-02.5 | Cola de pedidos retenidos + reproceso (par T10) | F1.BE-02.4 | | Pendiente | |
| **F1.BE-03** | **Servicios de clientes** | F0.BE-02 | | Pendiente | |
| F1.BE-03.1 | Alta con validación de cédula/RUC y código temporal (par T08) | — | | Pendiente | |
| F1.BE-03.2 | Regla "sin pedido el mismo día no viaja a JDE" | F1.BE-03.1 | | Pendiente | |
| F1.BE-03.3 | Actualización de datos y coordenadas hacia JDE | F1.BE-03.1 | | Pendiente | |
| **F1.AN-01** | **Expedición e itinerario** | F0.AN-01, F0.UX-01.2 | | Pendiente | |
| F1.AN-01.1 | Pantalla resumen de expedición | — | | Pendiente | |
| F1.AN-01.2 | Modo asistente: guía, saltos con motivo, reordenar saltadas | F1.AN-01.1 | | Pendiente | |
| F1.AN-01.3 | Modo sin asistente | F1.AN-01.1 | | Pendiente | |
| F1.AN-01.4 | Eventos con GPS + seguimiento en segundo plano | F1.AN-01.1 | | Pendiente | |
| F1.AN-01.5 | Motivo de no atención obligatorio (par T09) | F1.AN-01.2 | | Pendiente | |
| F1.AN-01.6 | Navegación a parada vía Google Maps/Waze | F1.AN-01.1 | | Pendiente | |
| **F1.AN-02** | **Clientes en campo** | F0.AN-01, F1.BE-03 | | Pendiente | |
| F1.AN-02.1 | Alta de cliente (formulario baseline + GPS) | — | | Pendiente | |
| F1.AN-02.2 | Edición, captura de coordenadas y llamada | F1.AN-02.1 | | Pendiente | |
| **F1.AN-03** | **Orden de venta** | F1.BE-01.4, F0.UX-01.3 | | Pendiente | |
| F1.AN-03.1 | Captura de líneas con totales en vivo (online/offline) | — | | Pendiente | |
| F1.AN-03.2 | Pedido sugerido (4 modalidades) | F1.AN-03.1 | | Pendiente | |
| F1.AN-03.3 | Advertencias: sin stock, sustituto, numeración BR-05 | F1.AN-03.1 | | Pendiente | |
| F1.AN-03.4 | Voucher impreso y cotización (correo/impresión) | F1.AN-03.1, Q-04 | | Pendiente | |
| F1.AN-03.5 | Mantenimiento de pedidos no enviados + cola offline/sync | F1.AN-03.1 | | Pendiente | |
| **F1.FE-01** | **BackOffice de preventa** | F1.BE-02 | | Pendiente | |
| F1.FE-01.1 | Pantalla de pedidos retenidos y reproceso | — | | Pendiente | |
| F1.FE-01.2 | Catálogos de preventa (sustitutos, sugeridos, consultas) | — | | Pendiente | |
| **F1.QA-01** | **QA F1** | F1.BE-01.5 | | Pendiente | |
| F1.QA-01.1 | Suite offline=online automatizada | — | | Pendiente | |
| F1.QA-01.2 | e2e de preventa (ESC-02..ESC-08, ESC-14, ESC-16) | F1.AN-03 | | Pendiente | |
| F1.QA-01.3 | UAT de preventa en 1 ruta piloto (acta con PO) | F1.QA-01.2 | | Pendiente | |
| **F1.UX-01** | Diseño UI de Fase 2 (entrega, devoluciones, alisto) | F0.UX-01.5 | | Pendiente | |

## 5. WBS — F2 Reparto Y Devoluciones

| ID | Tarea / Subtarea | Depende de | Persona (manual) | Validación | Horas (manual) |
|---|---|---|---|---|---|
| **F2.AN-01** | **Entrega de preventa** | F1, F1.UX-01 | | Pendiente | |
| F2.AN-01.1 | Detalle de mercadería y captura de cantidades (≤ facturado) | — | | Pendiente | |
| F2.AN-01.2 | Entrega parcial: devolución con motivo + bonificación proporcional | F2.AN-01.1 | | Pendiente | |
| F2.AN-01.3 | Cobro contra entrega (contado) e impresiones (factura, comprobante, recibo) | F2.AN-01.1 | | Pendiente | |
| F2.AN-01.4 | Hoja de alisto (picking de camión) imprimible | — | | Pendiente | |
| **F2.AN-02** | **Devoluciones fuera de ruta (móvil)** | F2.BE-01 | | Pendiente | |
| F2.AN-02.1 | Solicitud de devolución (factura, producto, cantidad, motivo) | — | | Pendiente | |
| F2.AN-02.2 | Recepción del retiro por el gestor + voucher | F2.AN-02.1 | | Pendiente | |
| **F2.BE-01** | **Servicios de entrega y WMS** | Q-06 | | Pendiente | |
| F2.BE-01.1 | Recepción de entregas/devoluciones en ruta y recálculo de bonificación | F1.BE-01 | | Pendiente | |
| F2.BE-01.2 | Interop WMS: solicitudes, órdenes de retiro, confirmaciones | — | | Pendiente | |
| F2.BE-01.3 | Flujo de aprobación en JDE y nota de crédito | F2.BE-01.2 | | Pendiente | |
| **F2.FE-01** | Monitoreo de entregas y devoluciones en BackOffice | F2.BE-01 | | Pendiente | |
| **F2.QA-01** | e2e entrega parcial (ESC-09) + ciclo devolución + UAT reparto | F2.AN-01 | | Pendiente | |
| **F2.UX-01** | Diseño UI de Fase 3 (cobranza, depósitos, CEDI, cierre) | F1.UX-01 | | Pendiente | |

## 6. WBS — F3 Cobranza Y Liquidación

| ID | Tarea / Subtarea | Depende de | Persona (manual) | Validación | Horas (manual) |
|---|---|---|---|---|---|
| **F3.AN-01** | **Cobranza móvil** | F2, F2.UX-01 | | Pendiente | |
| F3.AN-01.1 | Cobro de facturas vencidas (parcial/total, medios de pago) | — | | Pendiente | |
| F3.AN-01.2 | Recibo por moneda y cheque posfechado aparte (BR-06) | F3.AN-01.1 | | Pendiente | |
| F3.AN-01.3 | Estado de cuenta en línea | — | | Pendiente | |
| F3.AN-01.4 | Depósitos bancarios con descarga de caja rodante | F3.AN-01.1 | | Pendiente | |
| **F3.AN-02** | **CEDI y cierre de día** | F3.BE-01 | | Pendiente | |
| F3.AN-02.1 | Salida del CEDI: credenciales del guarda + kilometraje + solvencia | — | | Pendiente | |
| F3.AN-02.2 | Entrada al CEDI y entrada temporal | F3.AN-02.1 | | Pendiente | |
| F3.AN-02.3 | Cierre de día: arqueo + envío de pendientes + última factura | — | | Pendiente | |
| **F3.BE-01** | **Servicios de valores** | F1.BE-02 | | Pendiente | |
| F3.BE-01.1 | Recibos, depósitos y numeración SY (BR-05) | — | | Pendiente | |
| F3.BE-01.2 | Solvencia de expediciones (lectura/validación con Cartera y Cobro) | F0.BE-02.3 | | Pendiente | |
| F3.BE-01.3 | Soporte de liquidación (cotejo, pendientes por usuario) | F3.BE-01.1 | | Pendiente | |
| **F3.FE-01** | BackOffice de Cartera y Cobro (solvencias, cotejo, asignación de cobros) | F3.BE-01 | | Pendiente | |
| **F3.QA-01** | Integración multimoneda (ESC-10, ESC-11), solvencia (ESC-13), cierre (ESC-15) + UAT | F3.AN-01–02 | | Pendiente | |
| **F3.UX-01** | Diseño UI de Fase 4 (venta directa, encuestas, supervisión) | F2.UX-01 | | Pendiente | |

## 7. WBS — F4 Venta Directa, Supervisión Y BI

| ID | Tarea / Subtarea | Depende de | Persona (manual) | Validación | Horas (manual) |
|---|---|---|---|---|---|
| **F4.AN-01** | **Venta directa** | F3, F3.UX-01 | | Pendiente | |
| F4.AN-01.1 | Bodega rodante: inventario, traslados, arqueo | — | | Pendiente | |
| F4.AN-01.2 | Facturación con serie propia y secuencial (BR-14) | F4.AN-01.1 | | Pendiente | |
| F4.AN-01.3 | Pago y envío de venta/recibo a JDE | F4.AN-01.2 | | Pendiente | |
| **F4.AN-02** | **Mercadeo y supervisión** | F1 | | Pendiente | |
| F4.AN-02.1 | Encuestas definidas en BackOffice | — | | Pendiente | |
| F4.AN-02.2 | Inventario del cliente (propio y competencia) | — | | Pendiente | |
| F4.AN-02.3 | Funciones de supervisión de ruta | — | | Pendiente | |
| F4.AN-02.4 | Estadísticas de expedición y consultas generales | — | | Pendiente | |
| **F4.BE-01** | Servicios de venta directa, encuestas, consultas definibles | F3.BE-01 | | Pendiente | |
| **F4.DA-01** | **ETL hacia Oracle BI** | Q-07, modelo BI | | Pendiente | |
| F4.DA-01.1 | Modelo de datos de indicadores (cuotas, eficiencia, efectividad, venta cruzada, recuperación) | — | | Pendiente | |
| F4.DA-01.2 | Pipeline ETL BackOffice → datawarehouse + validación con equipo BI | F4.DA-01.1 | | Pendiente | |
| **F4.FE-01** | Reportes y estadísticas de ruta en BackOffice | F4.BE-01 | | Pendiente | |
| **F4.QA-01** | e2e venta directa (ESC-12) + regresión global + UAT paridad final (ESC-17) | F4.AN-01 | | Pendiente | |

## 8. Resumen Por Área

| Área | Subtareas F0 | F1 | F2 | F3 | F4 | Total |
|---|---|---|---|---|---|---|
| PM / Gobierno | 11 | — | — | — | — | 11 |
| UX/UI | 5 | 1 | 1 | 1 | — | 8 |
| Infra / DevOps | 4 | — | — | — | — | 4 |
| Data | 4 | — | — | — | 2 | 6 |
| Backend | 7 | 13 | 3 | 3 | 1 | 27 |
| Frontend | 4 | 2 | 1 | 1 | 1 | 9 |
| Android | 4 | 13 | 6 | 7 | 7 | 37 |
| QA | 2 | 3 | 1 | 1 | 1 | 8 |
| Seguridad | 2 | — | — | — | — | 2 |
| **Total** | **43** | **32** | **12** | **13** | **12** | **112** |

## 9. Planeación (Se Llena Al Validar Y Asignar)

Regla: la planeación de una fase solo se arma cuando TODAS sus subtareas están `Validada`,
con persona y con horas. Mientras tanto esta sección queda en plantilla.

| Fase | Horas totales (suma manual) | Personas | Fecha inicio | Fecha fin | Hito de salida | Aprobada por PO |
|---|---|---|---|---|---|---|
| F0 Fundaciones | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ | Login e2e en piloto técnico | Pendiente |
| F1 Preventa | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ | Piloto preventa en 1 ruta | Pendiente |
| F2 Reparto | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ | Piloto de reparto | Pendiente |
| F3 Cobranza | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ | Ciclo de valores completo | Pendiente |
| F4 VD + BI | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ | Paridad funcional total | Pendiente |

Notas de planeación:

- Capacidad: horas disponibles por persona/semana se registran aquí al asignar (manual).
- **Mejora pendiente (decisión registrada):** integrar la *calculadora de contexto* como
  base de las horas; hasta entonces las horas son estimación manual del líder de área y el
  PO las aprueba junto con la planeación.
- Las dependencias de cliente (Q-01, Q-03, Q-05, Q-06, Q-13, columna "Depende de") entran a
  la planeación como hitos externos con fecha compromiso.

## Gate Fase 6

- [ ] Todas las subtareas de la fase a planear en estado `Validada` (líder de área + PO).
- [ ] Toda subtarea validada tiene persona asignada de su área en el tablero compartido de Onboarding V4
  (`sfa-rutas-2026`, tarjeta «Responsables por área» del reporte; decisión D-04 de
  `work/features/2026-12-03-v4-asignacion-responsables/decision-log.md`).
- [ ] Toda subtarea validada tiene horas registradas (manual).
- [ ] Tabla de planeación de la fase llena y aprobada por el PO.
- [ ] Bloqueantes externos de la fase con fecha compromiso del Distribuidor.
