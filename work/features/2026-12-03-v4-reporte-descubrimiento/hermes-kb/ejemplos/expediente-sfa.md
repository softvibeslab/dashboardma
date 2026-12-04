# Historia Enriquecida: Sistema de Tareas en Campo (SFA Rutas 2026)

**Readiness:** EN REVISION
**ID:** HU-SFA-2026-001
**Solicitante:** Gerencia Comercial del Distribuidor (vía Alvaro, contacto comercial)
**Product Owner (aprueba):** Product Owner del proyecto (pendiente de nombrar)
**Enriquecido por:** Agente IA (Claude) — harness Ecosistema 360
**Fecha:** 2026-12-01
**Version:** v1
**Caso V4:** Pendiente (alta en Azure y «Traer de Azure» sin realizar; al crear el caso en Onboarding V4, poner aquí su id)

> Expediente unico de la historia: todo lo necesario para decidir **que** se va a construir
> antes de escribir codigo. Enriquecer **no autoriza implementacion**. El desarrollo solo
> inicia cuando `Readiness: LISTA` y el verificador lo confirma.
>
> Privacy by default: el cliente se referencia como "el Distribuidor" (empresa de consumo
> masivo que opera en Nicaragua). Los documentos fuente originales viven en
> `dashboardma/Alvaro/` y no se copian datos reales a este expediente.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** Un Sistema de Tareas en Campo (SFA) compuesto por una aplicación
  móvil Android para los operativos de campo (asesor de venta, gestor de entrega, gestor de
  cobro, agente de venta directa, supervisor de ruta) y un BackOffice web (administración +
  servicios), integrado con el ERP JD Edwards, el WMS y Oracle BI del Distribuidor.
- **Por que ahora:** El Distribuidor quiere reemplazar su herramienta SFA actual por una que
  acerque al cliente a la empresa, mejore las herramientas de los ejecutivos de campo
  alineadas a la estrategia comercial y permita el crecimiento del negocio (objetivos
  declarados en el documento comercial).
- **Costo de no hacerlo:** Continuar atado a la herramienta actual, cuyo reemplazo es el
  objetivo explícito del proyecto; sin ella no se habilitan mejoras de experiencia de compra
  ni la evolución de los indicadores comerciales.
- **Alternativa mas barata considerada:** Mantener/extender el SFA actual. Descartada por el
  solicitante: el objetivo (c) del documento comercial es reemplazarla.

## 2. Historia

Como **operativo de campo del Distribuidor** (asesor de venta, gestor de entrega, gestor de
cobro, agente de venta directa o supervisor), quiero **una app móvil que me guíe por mi
expedición diaria y me permita vender, entregar, cobrar, depositar y liquidar — con o sin
conexión —**, para **cumplir la estrategia comercial, reducir errores de cálculo y dar al
cliente una mejor experiencia de compra**.

- **Problema actual:** La herramienta SFA en uso no asegura los objetivos comerciales ni el
  crecimiento; el ciclo preventa → despacho (WMS) → reparto → cobro → liquidación depende de
  ella de punta a punta.
- **Metrica de exito:** Paridad funcional con la operación descrita (39 funciones móviles +
  8 módulos de BackOffice) medida en UAT por rol; indicadores de ruta (eficiencia,
  efectividad, cumplimiento de cuota, venta cruzada, recuperación de cartera) disponibles en
  Oracle BI. Metas numéricas: pendiente PO (Q-14).

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | PDF "Características Técnicas y Funcionales de Sistema de Rutas 2026" (16 págs, `dashboardma/Alvaro/`) | usar como baseline funcional |
| Contexto comercial y de procesos | Si | DOCX "Info comercial" (`dashboardma/Alvaro/`) | usar (procesos, impuestos, promociones, indicadores) |
| Diseno (mockup, prototipo, wireframe) | No | — | pedir diseno; wireframes por módulo se propondrán por fase (sección 9) |
| Criterios de aceptacion | No | — | proponer (Propuesto IA, sección 11) |
| Escenarios de prueba | No | — | proponer (Propuesto IA, sección 12) |
| Datos de prueba | No | — | simular (Simulado IA, sección 13) |
| Reglas de negocio | Parcial | Dispersas en ambos documentos | consolidar como BR-xx (sección 8) |
| Contratos o integraciones | Parcial | Menciones a JD Edwards, WMS (eWMS), Oracle BI (OBIEE), Google Maps/Waze | preguntar detalle técnico (Q-05, Q-06, Q-10) |

### Fuentes De Contexto

**Modo de contexto:** workspace (Hermes deshabilitado en el perfil local)

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| Carpeta `dashboardma/Alvaro/` | documento | Si | PDF técnico-funcional (16 págs) + DOCX comercial, leídos 2026-12-01 | Baseline funcional completo y contexto comercial |
| Repo `dashboardma` | repo workspace | Si | rama `feature/onboarding-v4-team`, commit `1480139` | Solo aloja el harness y los artefactos de trabajo; no contiene código del SFA |
| Hermes | base de conocimiento | No | `knowledge.hermes: disabled` en perfil local | No consultada |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | La app móvil es únicamente Android | PDF, pág. 1 | - |
| Hecho | El ERP es JD Edwards; el BI es Oracle BI (OBIEE); existe un WMS (eWMS) | PDF y DOCX | - |
| Hecho | ISC se aplica después del descuento; puede haber dos tipos de ISC (porcentual y monto fijo) en un mismo producto; IVA se aplica al subtotal después del ISC; hay productos exentos y clientes exonerados | DOCX, sección impuestos | - |
| Hecho | Promociones: descuentos (% por artículo, global por factura) y bonificaciones (mismo artículo o alterno), con vigencia mensual | DOCX | - |
| Hecho | Operación: ~1261 visitas programadas/día, ~815 efectivas; entrega 24 h zona capital / 48 h fuera | DOCX | - |
| Hecho | El cálculo de precios/descuentos/promos debe usar el mismo algoritmo que JD Edwards, online y offline | PDF, func. 21 | - |
| Hecho | Formas de pago: efectivo, cheque, cheque posfechado, depósito, transferencia, tarjeta; monedas córdobas y dólares; no se mezclan monedas en un recibo; cheques posfechados van en recibo aparte | DOCX + PDF func. 34 | - |
| Supuesto | El PDF describe el sistema **deseado** (baseline de paridad funcional para el reemplazo), no un sistema que ya se compró | El PDF usa lenguaje descriptivo del sistema; el DOCX pide reemplazar la herramienta actual | Alto: si en realidad es la ficha de un producto de un tercero, el proyecto sería evaluación/integración, no construcción (Q-01) |
| Supuesto | El BackOffice web se construye nuevo junto con la app | PDF lo describe como componente del sistema | Alto: duplicar algo existente o dejar hueco de soporte (Q-10) |
| Supuesto | El CRM + integración con planta telefónica para televentas queda FUERA de este alcance | DOCX lo menciona como "deseable", no como requerimiento | Medio: expectativa comercial no cubierta (Q-08) |
| Supuesto | Las facturas impresas en campo cumplen requisitos fiscales vigentes de Nicaragua con la numeración/serie que genera el sistema | El PDF describe impresión de factura con serie por bodega rodante | Alto: incumplimiento fiscal (Q-03) |

## 5. Alcance

**Incluye:**

- App móvil Android con las 39 funcionalidades del baseline, organizadas en épicas:
  - EP-01 Seguridad y dispositivos (registro de dispositivo, login, roles, credenciales, descarga de datos operativos)
  - EP-02 Expedición e itinerario (modo asistente / sin asistente, guía GPS, eventos con GPS, estadísticas)
  - EP-03 Clientes (alta, actualización, coordenadas, llamada, encuesta, inventario de cliente y competencia, motivo de no atención, estado de cuenta)
  - EP-04 Preventa (orden de venta, selección y sustitutos, pedido sugerido, precios/descuentos/promos/impuestos, bodega por zona, voucher, cotización, pedidos no enviados)
  - EP-05 Reparto (entrega de preventa, entregas parciales con devolución y bonificación proporcional, hoja de alisto, impresiones)
  - EP-06 Devoluciones fuera de ruta (solicitud, aprobación en JDE, orden de retiro vía WMS, recepción)
  - EP-07 Cobranza y valores (cobro de facturas vencidas, medios de pago, multimoneda, depósitos en banco)
  - EP-08 Venta directa (bodega rodante, serie de factura propia, facturación en sitio)
  - EP-09 Cierre y liquidación (cierre de día, arqueo, entrada/salida del CEDI con solvencia)
- BackOffice web: frontend administrativo, servicios (externos cifrados, internos de negocio,
  interoperabilidad), parámetros y catálogos, reportes/consultas, pedidos retenidos,
  usuarios/roles/dispositivos.
- Integraciones: JD Edwards (pedidos, clientes nuevos, actualización de clientes), WMS
  (devoluciones en ruta y fuera de ruta), Oracle BI (ETL de indicadores de gestión de rutas).

**No incluye:**

- CRM ni integración con planta telefónica para televentas (deseo declarado, no requerido — Q-08).
- Cambios dentro de JD Edwards, el WMS u OBIEE más allá de los puntos de integración.
- App iOS (el baseline es Android únicamente — Q-02).
- Hardware (teléfonos, impresoras portátiles) y su logística; sí la compatibilidad de impresión (Q-04).
- Módulo de planificación/optimización de rutas (la planificación de paradas vive en JDE).

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Asesor de Venta | Clientes nuevos y actualización, pedidos/órdenes (preventa), inventario de cliente, cotización, encuestas, cobro de facturas vencidas asignadas, consultas, estadística de expedición, cierre de día | Entregar mercadería; cambiar bodega de despacho; aprobar devoluciones |
| Supervisor de Venta | Actualización de clientes, encuestas, consultas, inventario de cliente, seguimiento de gestores | Registrar pedidos o cobros a nombre de otro rol |
| Gestor de entrega | Entrega de preventa, hoja de alisto, registro de depósitos, entrada/salida del CEDI, cobro contra entrega (contado), recepción de devolución fuera de ruta, cierre de día | Modificar montos de factura; entregar más de lo facturado |
| Gestor de cobro | Cobro de facturas vencidas, estado de cuenta, depósitos bancarios, cierre de día | Registrar pedidos |
| Agente de venta directa | Todo el ciclo de venta directa con su bodega rodante y serie de factura | Facturar fuera de su serie/bodega rodante |
| Administrador BackOffice | Usuarios, roles, dispositivos, catálogos, parámetros, consultas, reproceso de pedidos retenidos | Operaciones de campo |
| Guarda de seguridad (CEDI) | Autorizar salida/entrada del CEDI con sus credenciales | Nada más dentro de la app |

## 7. Flujos

**Flujo principal (preventa → entrega → liquidación):**

1. El asesor inicia sesión en un dispositivo registrado; descarga datos operativos.
2. La app muestra la expedición del día (paradas por día/semana/secuencia); en modo
   asistente lo guía parada a parada (con Google Maps/Waze si hay coordenadas).
3. Al llegar a una parada se habilitan las actividades; registra la orden de venta
   (disponibilidad, precio, descuento, promoción e impuestos calculados).
4. El pedido viaja al BackOffice y de ahí a JD Edwards; WMS prepara; se arman rutas de reparto.
5. El gestor de entrega recibe su expedición (facturas), sale del CEDI con autorización del
   guarda y solvencia de Cartera y Cobro, entrega (total o parcial con devolución), cobra
   facturas de contado e imprime comprobantes.
6. Repartidor/vendedor deposita en banco lo recaudado cuando aplica y registra el depósito.
7. Cierre de día: arqueo, envío de ventas/recibos/depósitos pendientes, liquidación en caja
   general y bodega; se emite solvencia.

**Flujos alternos y de error:**

- FA-01: Sin conexión → la app opera offline (login con últimas credenciales, cálculo local
  con datos de la descarga operativa, almacenamiento local y envío diferido).
- FA-02: Artículo sin disponibilidad → la línea NO se cancela; advertencia y registro de
  venta perdida; si cliente y artículo aceptan sustituto, el servicio sustituye con aviso.
- FA-03: Parada no atendida o saltada → motivo obligatorio; paradas saltadas pueden
  reordenarse y ejecutarse después.
- FA-04: Entrega parcial → cantidades entregadas ≤ facturadas; devolución con motivo;
  bonificaciones recalculadas proporcionalmente (ver BR-03).
- FA-05: Pedido falla al enviarse a JDE → queda retenido en BackOffice; el administrador lo
  reprocesa.
- FA-06: Cliente nuevo sin pedido el mismo día → no se traslada a JDE.
- FA-07: Expedición sin solvencia de Cartera y Cobro → el guarda no puede autorizar la salida.

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | Impuestos: el ISC se aplica después del descuento; un producto puede tener dos ISC (porcentual y monto fijo); el IVA se aplica al subtotal después del ISC; hay productos exentos y clientes exonerados; porcentajes diferenciados por producto | DOCX impuestos | Ver DS-02 |
| BR-02 | Promociones mensuales: descuento % por artículo, descuento global por factura, bonificación del mismo artículo o de artículo alterno; asignables por cliente, segmento o tipo de cliente | DOCX promociones | Ver DS-03 |
| BR-03 | En entrega parcial, la bonificación se recalcula proporcionalmente a lo que el cliente recibe; la diferencia (vendida + bonificada) se registra como devolución | PDF func. 26 | Factura 48+8 bonif.; cliente acepta 24 → entrega 24+4; devolución 24+4 |
| BR-04 | Cliente nuevo: validación de cédula/RUC contra duplicados; código temporal asignado por la app; el definitivo lo asigna JDE; solo se traslada a JDE si tiene pedido en la misma fecha de ingreso | PDF func. 14 | FA-06 |
| BR-05 | Numeración: pedido = código de empleado + aamm + día + hora + minuto + segundos; recibo = "SY" + código de empleado + aaaa + mm + día + hora + minuto + segundos | PDF func. 17 y 26 | — |
| BR-06 | Un recibo de cobro no mezcla monedas; cheques posfechados se registran en recibo aparte | PDF func. 34 | DS-06 |
| BR-07 | En entrega no se puede registrar cantidad mayor a la facturada por artículo; entregar menos exige motivo y genera devolución | PDF func. 26 | ESC-09 |
| BR-08 | El cálculo de precios, descuentos y promociones usa el mismo algoritmo que JD Edwards, tanto online (servicio) como offline (datos de la descarga operativa) | PDF func. 21 | ESC-04 |
| BR-09 | La salida del CEDI requiere autorización del guarda (sus credenciales + kilometraje) y solvencia de Cartera y Cobro de la expedición anterior | PDF func. 36 | ESC-13 |
| BR-10 | Solo dispositivos previamente registrados en el BackOffice acceden a los servicios | PDF func. 1 | ESC-01 |
| BR-11 | La bodega de despacho se determina por la zona del cliente (configurada en JDE); el usuario no puede modificarla en la orden | PDF func. 22 | — |
| BR-12 | Las actividades de una parada solo se habilitan al llegar a la parada; en viaje solo se permiten tareas no asociadas a parada | PDF func. 9 | — |
| BR-13 | Sin disponibilidad no se cancela la línea: se permite el ingreso con advertencia (estadística de venta perdida) | PDF func. 17 | ESC-06 |
| BR-14 | Venta directa: factura con la serie única de la bodega rodante, secuencial a partir del último número cargado en los datos operativos | PDF func. 36 | ESC-12 |
| BR-15 | Toda actividad registra fecha, hora y coordenada GPS; el seguimiento GPS corre recurrente en segundo plano | PDF func. 8 | — |

## 9. Diseno

**Estado del diseno:** No existe
**Fuente del diseno:** Pendiente. Por el tamaño del sistema (≈25 pantallas móviles + BackOffice),
no se propone un wireframe único aquí: se propone producir diseño por fase (ver sección 21),
empezando por la Fase 1 (login, expedición/itinerario, parada, orden de venta, voucher).

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Login + registro de dispositivo | No | — | Fase 0; incluye estado "dispositivo no autorizado" |
| Expedición / itinerario / parada | No | — | Fase 1; modos asistente y sin asistente |
| Orden de venta (selección, sustitutos, sugerido, totales con impuestos) | No | — | Fase 1; estados offline/online visibles |
| Entrega de preventa + devolución en ruta | No | — | Fase 2 |
| Cobro / recibo / depósito | No | — | Fase 3 |
| Venta directa | No | — | Fase 4 |
| BackOffice (admin, catálogos, retenidos, reportes) | No | — | Transversal por fase |

La historia no puede quedar LISTA sin que el PO apruebe la ruta de diseño por fases (Q-15).

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Servicios externos del BackOffice (app móvil ↔ BackOffice, mensaje cifrado) | nuevo | API versionada: login, descarga operativa, disponibilidad/precio, envío de pedidos, clientes, recibos, depósitos, eventos, cierres, encuestas, consultas | Backend |
| Base de datos del BackOffice | nuevo | Esquema propio del SFA (operación, staging hacia JDE) | Backend / Data |
| Base de datos local móvil | nuevo | SQLite cifrada con datos operativos y cola de envío | Android |
| Interfaz JD Edwards | nuevo | Creación de órdenes de venta, clientes nuevos, actualización de clientes; lectura de catálogos, precios, promociones, listas, itinerarios, solvencia | Backend / equipo ERP del Distribuidor |
| Interfaz WMS (eWMS) | nuevo | Devoluciones en ruta y fuera de ruta; órdenes de retiro | Backend / equipo WMS |
| ETL hacia Oracle BI (OBIEE) | nuevo | Datos de gestión de rutas desde la BD del BackOffice al datawarehouse | Data / equipo BI |
| Google Maps / Waze | lectura | Deep-link de navegación hacia coordenadas de la parada | Android |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un dispositivo NO registrado en el BackOffice, cuando intenta consumir cualquier servicio (incluido login), entonces la petición es rechazada y la app muestra "dispositivo no autorizado" | negativo | Pendiente | |
| AC-02 | Propuesto IA | Dado un usuario válido con rol asignado en un dispositivo registrado, cuando inicia sesión, entonces se descarga su archivo de datos operativos y la app habilita solo las funciones de su rol | positivo | Pendiente | |
| AC-03 | Propuesto IA | Dado un asesor en una parada con conexión, cuando ingresa código y cantidad de un artículo, entonces la app consulta al BackOffice y muestra disponibilidad, precio, descuento y promoción vigentes | positivo | Pendiente | |
| AC-04 | Propuesto IA | Dado el mismo pedido y los mismos datos operativos, cuando se calcula offline y online, entonces los totales (precio, descuentos, promociones e impuestos) son idénticos | borde | Pendiente | |
| AC-05 | Propuesto IA | Dado un artículo con descuento, dos ISC (porcentual y monto fijo) e IVA, cuando se totaliza la línea, entonces el ISC se aplica sobre el precio con descuento, el IVA sobre el subtotal después del ISC, y el total coincide con el valor esperado del set de datos | positivo | Pendiente | |
| AC-06 | Propuesto IA | Dado un artículo sin disponibilidad y sin sustituto aplicable, cuando se ingresa a la orden, entonces la línea se conserva, se muestra advertencia y se registra la venta perdida | borde | Pendiente | |
| AC-07 | Propuesto IA | Dado un cliente y artículo configurados para sustitución y sin stock suficiente, cuando se envía la orden, entonces el servicio sustituye por el artículo sustituto en las mismas cantidades, recalcula precios/promos y la app muestra la advertencia de sustitución | positivo | Pendiente | |
| AC-08 | Propuesto IA | Dado un cliente nuevo cuyo número de identificación ya existe, cuando el asesor intenta registrarlo, entonces el sistema lo rechaza por duplicado; y dado un cliente nuevo sin pedido en su misma fecha de ingreso, entonces NO se traslada a JDE | negativo | Pendiente | |
| AC-09 | Propuesto IA | Dada una factura de 48 unidades + 8 bonificadas, cuando el cliente acepta solo 24 unidades y existe promoción 24+4, entonces la entrega registra 24 vendidas + 4 bonificadas y la devolución 24 vendidas + 4 bonificadas, con motivo obligatorio | borde | Pendiente | |
| AC-10 | Propuesto IA | Dado un cobro con efectivo en córdobas y dólares y un cheque posfechado, cuando se registra el pago, entonces el sistema genera un recibo por cada moneda y un recibo separado para el cheque posfechado | negativo | Pendiente | |
| AC-11 | Propuesto IA | Dado un gestor con efectivo recaudado, cuando registra un depósito bancario, entonces el efectivo depositado se descarga de su caja rodante y queda sustituido por el depósito para el arqueo | positivo | Pendiente | |
| AC-12 | Propuesto IA | Dado un agente de venta directa con bodega rodante y serie cargada (último número N), cuando factura una venta, entonces la factura usa su serie con número N+1 y descuenta el inventario de la bodega rodante | positivo | Pendiente | |
| AC-13 | Propuesto IA | Dada una expedición cuyo agente NO tiene solvencia de Cartera y Cobro, cuando el guarda intenta autorizar la salida del CEDI, entonces la salida es rechazada indicando la falta de solvencia | negativo | Pendiente | |
| AC-14 | Propuesto IA | Dada una parada no atendida o saltada, cuando el usuario la cierra sin venta, entonces la app exige un motivo de no atención antes de continuar | negativo | Pendiente | |
| AC-15 | Propuesto IA | Dado un usuario con registros no enviados (ventas, recibos, depósitos), cuando ejecuta el cierre de día, entonces se envía toda la información pendiente más el último número de factura de su serie (si aplica) y el cierre queda registrado con fecha, hora y GPS | positivo | Pendiente | |
| AC-16 | Propuesto IA | Dado un pedido que falló al enviarse a JDE, cuando el administrador lo reprocesa desde el BackOffice, entonces el pedido se crea en JDE y sale del estado retenido | positivo | Pendiente | |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 | negativo | Dispositivo con IDs no registrados | 1. Abrir app 2. Intentar login | HTTP rechazado; mensaje "dispositivo no autorizado"; evento auditado | DS-01 | integration | Propuesto IA | Pendiente |
| ESC-02 | AC-02 | positivo | Usuario rol Asesor en dispositivo registrado | 1. Login 2. Esperar descarga | Datos operativos descargados; menú solo con funciones de Asesor | DS-01 | e2e | Propuesto IA | Pendiente |
| ESC-03 | AC-03 | positivo | Parada activa; conexión | 1. Iniciar orden 2. Ingresar ART-001 x10 | Línea con precio, descuento y promo de la lista vigente; disponibilidad confirmada | DS-02, DS-03 | integration | Propuesto IA | Pendiente |
| ESC-04 | AC-04 | borde | Mismos datos operativos cargados offline | 1. Capturar pedido en modo avión 2. Repetirlo online 3. Comparar | Totales idénticos centavo a centavo | DS-02, DS-03 | integration | Propuesto IA | Pendiente |
| ESC-05 | AC-05 | positivo | Artículo ART-001 con 10% desc., ISC 15% + ISC fijo, IVA 15% | 1. Línea de 10 unidades 2. Totalizar | Total = valor esperado de DS-02 (fila a fila) | DS-02 | unit | Propuesto IA | Pendiente |
| ESC-06 | AC-06 | borde | ART-002 sin stock, cliente sin sustitutos | 1. Ingresar ART-002 x5 2. Confirmar advertencia | Línea conservada; venta perdida registrada | DS-02 | integration | Propuesto IA | Pendiente |
| ESC-07 | AC-07 | positivo | CLI-003 acepta sustitutos; ART-002 sin stock; sustituto ART-003 | 1. Enviar orden con ART-002 x5 | Orden llega con ART-003 x5, precios recalculados, advertencia mostrada | DS-02, DS-04 | integration | Propuesto IA | Pendiente |
| ESC-08 | AC-08 | negativo | RUC de CLI-001 ya existe | 1. Alta de cliente con mismo RUC 2. Alta de CLI-NEW sin pedido | Duplicado rechazado; CLI-NEW no viaja a JDE ese día | DS-04 | integration | Propuesto IA | Pendiente |
| ESC-09 | AC-09 | borde | Factura FAC-100: 48 und ART-001 + 8 bonif. | 1. Entregar 24 2. Indicar motivo 3. Cerrar entrega | Entrega 24+4; devolución 24+4; comprobante impreso | DS-05 | e2e | Propuesto IA | Pendiente |
| ESC-10 | AC-10 | negativo | FAC-200 (C$) y FAC-201 (US$) vencidas; cheque posfechado | 1. Registrar pago mixto | Tres recibos: C$ efectivo, US$ efectivo, cheque posfechado aparte | DS-06 | integration | Propuesto IA | Pendiente |
| ESC-11 | AC-11 | positivo | Gestor con C$ 50,000 recaudados | 1. Depositar C$ 30,000 2. Registrar depósito 3. Arqueo | Caja rodante: C$ 20,000 efectivo + depósito C$ 30,000 | DS-06 | integration | Propuesto IA | Pendiente |
| ESC-12 | AC-12 | positivo | Bodega rodante BR-01, serie A, último nro. 1000 | 1. Venta directa ART-001 x12 2. Cobrar y facturar | Factura A-1001; inventario BR-01 −12 | DS-07 | e2e | Propuesto IA | Pendiente |
| ESC-13 | AC-13 | negativo | Expedición EXP-02 sin solvencia | 1. Guarda ingresa credenciales y kilometraje | Salida rechazada: "sin solvencia de Cartera y Cobro" | DS-08 | integration | Propuesto IA | Pendiente |
| ESC-14 | AC-14 | negativo | Parada programada, cliente cerrado | 1. Marcar no atención sin motivo 2. Con motivo | Sin motivo: bloqueo; con motivo: parada cerrada como no atendida | DS-08 | e2e | Propuesto IA | Pendiente |
| ESC-15 | AC-15 | positivo | Ventas y un recibo sin enviar; modo offline durante el día | 1. Recuperar conexión 2. Cierre de día | Pendientes enviados + último nro. de factura; cierre con GPS | DS-07 | e2e | Propuesto IA | Pendiente |
| ESC-16 | AC-16 | positivo | Pedido PED-900 retenido (JDE caído al enviar) | 1. Admin abre retenidos 2. Reprocesar | PED-900 creado en JDE; sale de retenidos; auditoría | DS-05 | integration | Propuesto IA | Pendiente |
| ESC-17 | AC-02,03,05,09,15 | positivo | Ambiente UAT con datos completos | Día completo: login → expedición → visita → pedido → (despacho simulado) → entrega → cobro → depósito → cierre | Ciclo completo sin intervención técnica; comprobantes correctos | DS-01..DS-08 | UAT manual | Propuesto IA | Pendiente |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Usuarios, roles y dispositivos (registrado y no registrado) | Simulado IA | 6 | BR-10, AC-01, AC-02 | Pendiente | |
| DS-02 | Catálogo de artículos con casos de impuestos (ISC %, ISC fijo, exento) y stock | Simulado IA | 4 | BR-01, BR-13, AC-04..AC-07 | Pendiente | |
| DS-03 | Lista de precios, descuentos y promociones vigentes | Simulado IA | 4 | BR-02, BR-08, AC-03 | Pendiente | |
| DS-04 | Clientes: normal, exonerado, acepta sustitutos, RUC duplicado | Simulado IA | 4 | BR-04, AC-07, AC-08 | Pendiente | |
| DS-05 | Facturas para entrega y pedido retenido | Simulado IA | 3 | BR-03, BR-07, AC-09, AC-16 | Pendiente | |
| DS-06 | Facturas vencidas multimoneda y formas de pago | Simulado IA | 4 | BR-06, AC-10, AC-11 | Pendiente | |
| DS-07 | Bodega rodante, serie de factura y cola offline | Simulado IA | 3 | BR-14, AC-12, AC-15 | Pendiente | |
| DS-08 | Expediciones e itinerarios (con y sin solvencia; parada no atendida) | Simulado IA | 3 | BR-09, BR-12, AC-13, AC-14 | Pendiente | |

### DS-01 - Usuarios y dispositivos

| Usuario | Rol | Dispositivo | Registrado | Nota |
|---|---|---|---|---|
| U-ASV01 | Asesor de Venta | DEV-A1 | Si | Camino feliz AC-02 |
| U-GEN01 | Gestor de entrega | DEV-B1 | Si | ESC-09, ESC-13 |
| U-GCO01 | Gestor de cobro | DEV-C1 | Si | ESC-10, ESC-11 |
| U-VDI01 | Agente venta directa | DEV-D1 | Si | ESC-12 |
| U-ADM01 | Administrador BackOffice | (web) | N/A | ESC-16 |
| U-ASV02 | Asesor de Venta | DEV-X9 | **No** | Rechazo AC-01 |

### DS-02 - Artículos e impuestos (precios en C$; cálculo por 10 unidades de ART-001)

| Artículo | Precio lista | Descuento | ISC % | ISC fijo/und | IVA | Stock | Nota |
|---|---|---|---|---|---|---|---|
| ART-001 | 100.00 | 10% | 15% | 2.00 | 15% | 500 | Base: 10 und → 900.00; ISC = 135.00 + 20.00; subtotal 1,055.00; IVA 158.25; **total 1,213.25** (redondeo a 2 decimales por línea — política pendiente Q-13) |
| ART-002 | 80.00 | 0% | 0% | 0 | 15% | **0** | Sin stock: venta perdida / sustitución |
| ART-003 | 82.00 | 0% | 0% | 0 | 15% | 300 | Sustituto de ART-002 |
| ART-004 | 50.00 | 0% | 0% | 0 | **Exento** | 200 | Producto exento de IVA |

### DS-03 - Promociones vigentes (mes de la prueba)

| Promo | Tipo | Alcance | Regla | Nota |
|---|---|---|---|---|
| PR-01 | Descuento % artículo | ART-001, segmento Detalle | 10% | Alimenta AC-05 |
| PR-02 | Descuento global factura | Clientes tipo Mayorista | 2% sobre factura | Verifica orden de aplicación |
| PR-03 | Bonificación mismo artículo | ART-001 | 24 → +4 (48 → +8) | AC-09 proporcionalidad |
| PR-04 | Bonificación artículo alterno | ART-004 por compra de ART-003 x50 | +2 ART-004 | Cobertura de alterno |

### DS-04 - Clientes

| Cliente | Identificación | Segmento | Exonerado | Acepta sustitutos | Nota |
|---|---|---|---|---|---|
| CLI-001 | RUC J0310000000001 (ficticio) | Detalle | No | No | Cliente base |
| CLI-002 | Cédula 001-000000-0000A (ficticia) | Detalle | **Si** | No | Sin impuestos AC-05 variante |
| CLI-003 | RUC J0310000000003 (ficticio) | Mayorista | No | **Si** | Sustitución AC-07 |
| CLI-NEW | RUC J0310000000001 (duplicado) | Detalle | No | No | Rechazo AC-08 |

### DS-05 - Facturas para entrega / pedido retenido

| Documento | Cliente | Contenido | Estado | Nota |
|---|---|---|---|---|
| FAC-100 | CLI-001 | ART-001 x48 + 8 bonif. (PR-03) | Por entregar, contado | ESC-09 |
| FAC-101 | CLI-003 | ART-003 x50 + 2 ART-004 bonif. | Por entregar, crédito | Entrega total |
| PED-900 | CLI-001 | ART-001 x10 | **Retenido** (fallo JDE) | ESC-16 |

### DS-06 - Cobranza multimoneda

| Documento | Moneda | Monto | Forma de pago en prueba | Nota |
|---|---|---|---|---|
| FAC-200 | C$ | 10,000.00 | Efectivo C$ | Recibo 1 |
| FAC-201 | US$ | 300.00 | Efectivo US$ | Recibo 2 (no se mezcla con C$) |
| FAC-202 | C$ | 8,000.00 | Cheque posfechado | Recibo 3 separado (BR-06) |
| DEP-01 | C$ | 30,000.00 | Depósito bancario | AC-11; caja inicial C$ 50,000 |

### DS-07 - Venta directa y cola offline

| Elemento | Valor | Nota |
|---|---|---|
| Bodega rodante BR-01 | ART-001 x100, ART-004 x50 | Inventario inicial del agente |
| Serie de factura | "A", último número 1000 | Siguiente = A-1001 (BR-14) |
| Cola offline | 2 ventas + 1 recibo sin enviar | Insumo de ESC-15 |

### DS-08 - Expediciones

| Expedición | Usuario | Solvencia | Paradas | Nota |
|---|---|---|---|---|
| EXP-01 | U-GEN01 | Si | 5 (3 con factura) | Camino feliz |
| EXP-02 | U-GEN01 | **No** | 4 | Rechazo de salida (AC-13) |
| EXP-03 | U-ASV01 | N/A | 8 (1 cliente cerrado) | No atención (AC-14) |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01 | cubierto |
| AC-02 | ESC-02, ESC-17 | DS-01 | cubierto |
| AC-03 | ESC-03, ESC-17 | DS-02, DS-03 | cubierto |
| AC-04 | ESC-04 | DS-02, DS-03 | cubierto |
| AC-05 | ESC-05, ESC-17 | DS-02 | cubierto |
| AC-06 | ESC-06 | DS-02 | cubierto |
| AC-07 | ESC-07 | DS-02, DS-04 | cubierto |
| AC-08 | ESC-08 | DS-04 | cubierto |
| AC-09 | ESC-09, ESC-17 | DS-05 | cubierto |
| AC-10 | ESC-10 | DS-06 | cubierto |
| AC-11 | ESC-11 | DS-06 | cubierto |
| AC-12 | ESC-12 | DS-07 | cubierto |
| AC-13 | ESC-13 | DS-08 | cubierto |
| AC-14 | ESC-14 | DS-08 | cubierto |
| AC-15 | ESC-15, ESC-17 | DS-07 | cubierto |
| AC-16 | ESC-16 | DS-05 | cubierto |
| Épicas sin AC detallado aún (encuestas, inventario de cliente, estado de cuenta, cotización, pedido sugerido, hoja de alisto, devolución fuera de ruta, supervisión, estadísticas, consultas generales, ETL BI) | — | — | **HUECO declarado**: se detallan por fase en su propio refinamiento antes de implementar cada épica (ver sección 21) |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Offline | Todas las operaciones de campo del rol funcionan sin red durante una jornada completa; sincronización al recuperar conexión sin pérdida ni duplicados |
| NFR-02 | Seguridad transporte | Canal cifrado (TLS 1.2+) en servicios externos; el baseline exige mensaje cifrado app↔BackOffice |
| NFR-03 | Seguridad acceso | Solo dispositivos registrados; credenciales con hash; sesión por rol; BD local móvil cifrada |
| NFR-04 | Rendimiento | Descarga de datos operativos de un usuario promedio < 3 min en red móvil 4G (umbral a validar con Q-07) |
| NFR-05 | Exactitud | Cálculo de totales idéntico al algoritmo JDE (diferencia = C$0.00) online y offline |
| NFR-06 | Batería/GPS | Seguimiento GPS en segundo plano sin exceder consumo que impida la jornada (medible en piloto) |
| NFR-07 | Auditoría | Toda actividad con fecha, hora y GPS consultable en BackOffice |
| NFR-08 | Disponibilidad | Servicios BackOffice disponibles en horario operativo de campo (objetivo a definir con Q-07) |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** datos personales de clientes (nombre, identificación,
  teléfono, dirección, coordenadas), montos cobrados, geolocalización continua de empleados.
- **Permisos y abuso:** funciones fuera del rol ocultas y rechazadas en servidor (no solo en
  UI); dispositivo no registrado sin acceso; guarda solo autoriza salidas; reproceso de
  retenidos solo Administrador.
- **Casos borde:** sin red todo el día; pérdida del dispositivo con datos locales (BD
  cifrada + revocación de dispositivo); reloj del dispositivo alterado (numeración BR-05
  depende de fecha/hora local → colisiones, ver Q-16); doble envío del mismo pedido
  (idempotencia); cambio de lista de precios a mitad de jornada; cliente eventual no
  programado; impresión fallida a mitad de entrega.
- **Mensajes de error al usuario:** siempre indicar causa y acción (p. ej. "Dispositivo no
  autorizado: contacte al administrador"); nunca exponer detalles técnicos internos.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Alcance | ¿El PDF describe el sistema a CONSTRUIR (baseline de paridad para reemplazo) o es la ficha de un producto existente a evaluar/comprar? | Tratarlo como baseline de construcción con paridad funcional; confirmarlo con el solicitante antes de CP1 | Proyecto equivocado (build vs buy) | **Si** | Solicitante / PO | | Abierta |
| Q-02 | Pregunta | Alcance | ¿Android únicamente (como el baseline) o se desea iOS? | Android nativo (Kotlin) únicamente en fase 1 | Doble plataforma duplica esfuerzo | No | PO | | Abierta |
| Q-03 | Pregunta | Legal/fiscal | ¿Qué requisitos fiscales aplican a facturas impresas en campo (numeración/serie autorizada, facturación electrónica DGI Nicaragua)? | Validar con contabilidad del Distribuidor antes de diseñar impresión y series | Facturas inválidas fiscalmente | **Si** | Distribuidor (fiscal) | | Abierta |
| Q-04 | Pregunta | Hardware | ¿Qué impresoras portátiles se usan (marca/modelo, Bluetooth)? ¿Formato de voucher/factura? | Inventariar hardware actual y mantener compatibilidad | Reimpresión de hardware o vouchers inservibles | No | Distribuidor (TI) | | Abierta |
| Q-05 | Pregunta | Integración | ¿Versión de JD Edwards y mecanismo de integración disponible (Orchestrator/AIS, BSFN, tablas Z/interfaz batch)? ¿Quién desarrolla el lado JDE? | Levantar inventario de interfaces con el equipo ERP en CP1 | Rediseño de toda la capa de interoperabilidad | **Si** | Distribuidor (TI/ERP) | | Abierta |
| Q-06 | Pregunta | Integración | ¿Qué WMS es (eWMS) y qué API/mecanismo expone para devoluciones y órdenes de retiro? | Igual que Q-05: inventario técnico en CP1 | Igual que Q-05 | **Si** | Distribuidor (TI) | | Abierta |
| Q-07 | Pregunta | Dimensionamiento | ¿Cuántos usuarios móviles, clientes activos, artículos y listas de precios? (el DOCX da visitas/día pero no tamaños de catálogo) | Pedir cifras para dimensionar descarga operativa, BD y NFR-04/NFR-08 | NFRs mal calibrados | No | Distribuidor | | Abierta |
| Q-08 | Supuesto | Alcance | CRM + planta telefónica para televentas queda fuera de este alcance (el DOCX lo marca "deseable") | Excluir de fase 1; registrar como iniciativa futura | Expectativa comercial no cumplida | No | PO | | Abierta |
| Q-09 | Pregunta | Transición | ¿Estrategia de corte con el SFA actual: piloto por ruta, migración de datos (clientes eventuales, históricos), convivencia? | Piloto por ruta/zona con rollback al SFA actual | Parálisis operativa en el corte | No | PO / Distribuidor | | Abierta |
| Q-10 | Supuesto | Alcance | El BackOffice web se construye nuevo (frontend + servicios); el ETL de OBIEE se re-apunta a la nueva BD | Confirmar que no existe intención de reusar el BackOffice del SFA actual | Duplicación o hueco de soporte | No | PO | | Abierta |
| Q-11 | Pregunta | Seguridad | El baseline usa pregunta/respuesta secreta para reset de contraseña (práctica débil). ¿Se replica igual o se permite mecanismo más fuerte? Regla "no decidir lo no pedido": no se endurece sin aprobación | Permitir reset vía administrador u OTP; decisión del PO | Riesgo de cuenta comprometida vs. desviarse del baseline | No | PO / Seguridad | | Abierta |
| Q-12 | Pregunta | Negocio | Operación multimoneda: ¿cuál es la fuente de la tasa de cambio C$/US$ y con qué vigencia se distribuye al móvil? | Tasa diaria distribuida en la descarga operativa, origen JDE | Cobros/recibos mal valorados | No | Distribuidor (finanzas) | | Abierta |
| Q-13 | Pregunta | Negocio | Política de redondeo de impuestos y totales (por línea vs por documento, 2 decimales, regla de redondeo) — debe igualar a JDE | Replicar exactamente la parametrización JDE; obtenerla en CP1 | Descuadres de centavos en liquidación (NFR-05) | **Si** | Distribuidor (ERP/finanzas) | | Abierta |
| Q-14 | Pregunta | Éxito | ¿Metas numéricas de éxito (adopción, efectividad, tiempos de liquidación)? | Definir 3 KPIs medibles en OBIEE antes del piloto | No se puede demostrar el valor | No | PO | | Abierta |
| Q-15 | Pregunta | Diseño | No existe diseño UI. ¿Se aprueba producir diseño por fases (empezando por login/expedición/orden de venta) antes de implementar cada fase? | Sí: diseño por fase, aprobado por PO antes del código de esa fase | Retrabajo de UI | **Si** | PO | | Abierta |
| Q-16 | Pregunta | Técnica | La numeración BR-05 usa fecha/hora del dispositivo: ¿cómo se evitan colisiones/abusos si el reloj está alterado? | Validar contra hora de servidor al sincronizar y registrar desviaciones | Documentos duplicados o inconsistentes | No | PO / Arquitectura | | Abierta |

### Área de seguimiento por pregunta (Propuesto IA)

Área interna (mismas áreas de la Fase 6) que da seguimiento a cada pregunta y absorbe su
impacto. "Para quien" sigue indicando quién responde. Propuesto IA el 2026-12-03; el PO puede
cambiar cualquier fila.

| ID | Area | Motivo |
|---|---|---|
| Q-01 | PM | Decisión de alcance (construir o comprar) |
| Q-02 | AN | Define la plataforma móvil |
| Q-03 | BE | Numeración fiscal y facturación electrónica del lado servidor |
| Q-04 | AN | Impresión Bluetooth desde la app |
| Q-05 | BE | Integración con JD Edwards |
| Q-06 | BE | Integración con el WMS |
| Q-07 | IN | Dimensionamiento de infraestructura |
| Q-08 | PM | Límite de alcance (CRM y telefonía) |
| Q-09 | DA | Corte y migración de datos |
| Q-10 | FE | BackOffice web nuevo |
| Q-11 | SE | Mecanismo de recuperación de contraseña |
| Q-12 | BE | Fuente y distribución de la tasa de cambio |
| Q-13 | BE | Motor de impuestos y redondeo igual a JDE |
| Q-14 | PM | Metas de éxito del programa |
| Q-15 | UX | Ruta de diseño por fases |
| Q-16 | AN | Numeración con reloj del dispositivo |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Equipo ERP del Distribuidor para interfaces JDE (pedidos, clientes, catálogos, solvencia) | Inventario de interfaces en CP1; contratos versionados en CP3 | Distribuidor (ERP) |
| Dependencia | Equipo WMS para devoluciones y órdenes de retiro | Igual que arriba | Distribuidor (TI) |
| Dependencia | Equipo BI para ETL hacia OBIEE | Definir modelo de datos de indicadores en CP2 de la fase correspondiente | Distribuidor (BI) |
| Riesgo | Paridad del algoritmo de precios/impuestos con JDE (BR-08, NFR-05) | Suite de casos dorados generada desde JDE y corrida contra el motor local en CI | Backend / QA |
| Riesgo | Operación offline con sincronización (duplicados, pérdidas) | Diseño idempotente con IDs de cliente + pruebas de cola offline | Arquitectura |
| Riesgo | Cumplimiento fiscal de facturas en campo (Q-03) | Resolver Q-03 antes del diseño de impresión | PO / fiscal |
| Riesgo | Alcance grande (plataforma completa) con expectativa de entrega única | Entrega por fases con piloto por ruta (sección 21, Q-09) | PO |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `device_registry_rejects_unregistered_device` | integration | DS-01 |
| ESC-02 | `login_downloads_operational_data_and_filters_menu_by_role` | e2e | DS-01 |
| ESC-03 | `order_line_resolves_price_discount_promo_online` | integration | DS-02, DS-03 |
| ESC-04 | `pricing_engine_offline_equals_online_totals` | integration | DS-02, DS-03 |
| ESC-05 | `tax_engine_applies_isc_after_discount_and_vat_after_isc` | unit | DS-02 |
| ESC-06 | `order_keeps_line_and_logs_lost_sale_when_no_stock` | integration | DS-02 |
| ESC-07 | `backoffice_substitutes_article_and_recalculates` | integration | DS-02, DS-04 |
| ESC-08 | `new_customer_duplicate_id_rejected_and_no_order_no_jde` | integration | DS-04 |
| ESC-09 | `partial_delivery_recalculates_bonus_proportionally` | e2e | DS-05 |
| ESC-10 | `payment_split_by_currency_and_postdated_check_separate_receipt` | integration | DS-06 |
| ESC-11 | `bank_deposit_offloads_cash_from_mobile_cashbox` | integration | DS-06 |
| ESC-12 | `direct_sale_invoice_uses_rolling_warehouse_series_sequence` | e2e | DS-07 |
| ESC-13 | `cedi_exit_rejected_without_solvency` | integration | DS-08 |
| ESC-14 | `skipped_stop_requires_no_attention_reason` | e2e | DS-08 |
| ESC-15 | `day_close_flushes_pending_queue_and_last_invoice_number` | e2e | DS-07 |
| ESC-16 | `backoffice_reprocesses_retained_order_into_jde` | integration | DS-05 |

## 20. Documentacion A Producir

- [ ] Manual de usuario por rol (asesor, gestor de entrega, gestor de cobro, venta directa, supervisor, administrador)
- [ ] Documentación de API (servicios externos del BackOffice) y contratos de integración JDE/WMS/BI
- [ ] Runbook de operación (pedidos retenidos, resincronización, revocación de dispositivos)
- [ ] Notas de versión por fase

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** Cumple prácticamente todos los criterios de escalamiento: multi-capa
  (android + backend + frontend + data), contratos nuevos (API móvil, JDE, WMS, BI), esquema
  de datos nuevo, autenticación y datos sensibles, dependencias externas, decisiones que
  ameritan ADR y estimación >> 2 días.
- **Estimacion gruesa:** XL (programa multi-fase, varios meses). Propuesta de fases:
  F0 Fundaciones (auth, dispositivos, descarga operativa, BackOffice base, interfaz JDE
  lectura) → F1 Preventa → F2 Reparto y devoluciones → F3 Cobranza, valores y liquidación →
  F4 Venta directa, supervisión y BI. Cada fase refina sus propias historias
  (cierra los HUECOS de la sección 14) antes de su CP3.
- **Siguiente paso:** `/intake` → feature `work/features/2026-12-01-sfa-rutas-2026/`
  (CP0–CP3 generados en esta misma sesión); `/estimate` si se requiere cotización formal.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Pendiente
**Aprobado por (nombre y rol):** —
**Fecha de aprobacion:** —
**Evidencia de aprobacion (cita y canal):** —
**Version aprobada:** —

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-01 | Creacion | Enriquecimiento desde los dos documentos fuente de `dashboardma/Alvaro/` |

## 24. Estimacion Para Cotizacion

No aplica en esta iteración: el carril es Contrato y no se pidió cotización. Si se
requiere, correr `/estimate` sobre este expediente (las preguntas bloqueantes Q-01, Q-03,
Q-05, Q-06, Q-13 y Q-15 suben la contingencia mientras sigan abiertas).
