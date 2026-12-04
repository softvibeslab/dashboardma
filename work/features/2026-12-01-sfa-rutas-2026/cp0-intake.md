# Intake (CP0)

**Status:** draft
**Feature:** sfa-rutas-2026
**Product:** Sistema de Tareas en Campo del Distribuidor (SFA Rutas 2026)
**Owner:** Product Owner del proyecto (pendiente de nombrar)
**Date:** 2026-12-01
**Historia:** `work/stories/2026-12-01-sfa-rutas-2026.md` (Readiness: EN REVISION — debe estar LISTA antes de desarrollo)

> Salida de CP0 del ciclo feature-lifecycle. No autoriza implementacion.

## 1. Entrada

Origen de la solicitud: archivos (carpeta `dashboardma/Alvaro/`: PDF de características
técnicas y funcionales del Sistema de Rutas 2026 + DOCX de información comercial y procesos).

Resumen en una frase:

Construir el Sistema de Tareas en Campo (app móvil Android + BackOffice web) que reemplace
la herramienta SFA actual del Distribuidor, cubriendo preventa, reparto, cobranza,
devoluciones, venta directa y liquidación, integrado con JD Edwards, WMS y Oracle BI.

## 2. Contexto

- El Distribuidor opera rutas de venta en Nicaragua: preventa por asesores con app móvil,
  despacho vía WMS, reparto con entrega en 24 h (capital) / 48 h (resto), cobro en campo y
  liquidación diaria contra el ERP (JD Edwards).
- Volumen de referencia: ~1,261 visitas programadas/día, ~815 efectivas.
- Fiscalidad compleja: ISC (porcentual y monto fijo, hasta dos por producto) después del
  descuento; IVA después del ISC; productos exentos; clientes exonerados.
- Promociones mensuales: descuentos por artículo o por factura; bonificaciones del mismo
  artículo o alterno, con recálculo proporcional en entregas parciales.
- El baseline funcional del PDF define 39 funcionalidades móviles y 8 módulos de BackOffice;
  la operación es offline-first con sincronización.
- Objetivos declarados: acercar al cliente, mejorar herramientas de campo alineadas a la
  estrategia comercial y reemplazar la herramienta actual.

## 3. Fuentes

| Fuente | Tipo | Acceso | Sensible |
|---|---|---|---|
| PDF características técnicas y funcionales (16 págs.) | doc | `dashboardma/Alvaro/` | si (nombre de cliente; anonimizado en artefactos) |
| DOCX información comercial y procesos | doc | `dashboardma/Alvaro/` | si (idem) |
| Expediente enriquecido de la historia | doc | `work/stories/2026-12-01-sfa-rutas-2026.md` | no |
| Equipo ERP/WMS/BI del Distribuidor | persona | pendiente de contacto (Q-05, Q-06) | n/a |

## 4. Preguntas Abiertas

Detalle completo con recomendación en la sección 17 del expediente. Bloquean CP1→CP2:

- [ ] Q-01 — ¿Baseline de construcción (paridad) o ficha de producto a evaluar (build vs buy)?
- [ ] Q-03 — Requisitos fiscales de facturas impresas en campo (DGI Nicaragua).
- [ ] Q-05 — Versión de JD Edwards y mecanismo de integración disponible.
- [ ] Q-06 — API/mecanismo del WMS para devoluciones y retiros.
- [ ] Q-13 — Política de redondeo de impuestos/totales (paridad con JDE).
- [ ] Q-15 — Aprobación de la ruta de diseño UI por fases.
- [ ] No bloqueantes: Q-02, Q-04, Q-07, Q-08, Q-09, Q-10, Q-11, Q-12, Q-14, Q-16.

## 5. No-Goals

- CRM e integración con planta telefónica para televentas (deseo futuro, Q-08).
- App iOS (baseline Android únicamente, salvo decisión en Q-02).
- Cambios internos en JD Edwards, WMS u OBIEE fuera de los puntos de integración.
- Optimización/planificación de rutas (la planificación vive en JDE).
- Provisión de hardware (teléfonos, impresoras) y su logística.

## 6. Capas Afectadas (preliminar)

- [x] backend (BackOffice: servicios externos/internos/interoperabilidad)
- [x] frontend (BackOffice web administrativo)
- [x] android (app móvil de campo)
- [ ] maui
- [x] data (esquema SFA, staging JDE, ETL hacia OBIEE)
- [x] infra (despliegue, cifrado, disponibilidad horario operativo)

> Nota: el perfil local de este workspace solo declara `backend` y `frontend` como
> `active_layers`; antes de CP3 ejecutable debe extenderse el perfil (o crear el perfil del
> producto SFA) con las capas `android`, `data` e `infra` y sus layer-packs.

## 7. Responsables Preliminares

- Accountable propuesto: Product Owner del proyecto SFA (pendiente de nombrar).
- Areas a consultar: Gerencia Comercial del Distribuidor, TI del Distribuidor (ERP JDE, WMS,
  BI, redes), Cartera y Cobro, Distribución, Fiscal/Contabilidad, Seguridad.

## 8. Tamano Estimado

Mayor a 2 dias (programa multi-fase, XL) — CP1/CP2 obligatorios.

## Gate CP0 -> CP1

- [x] Contexto y fuentes ubicados.
- [x] No-goals escritos.
- [ ] Accountable preliminar definido (rol propuesto; falta nombrar persona).
- [x] Preguntas abiertas registradas (pueden seguir abiertas, no ignoradas).
