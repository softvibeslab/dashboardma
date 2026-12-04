# Historia Enriquecida: Reporte de descubrimiento por caso: responsables, progreso al importar y link para el cliente (Onboarding V4)

**Readiness:** EN REVISION
**ID:** HU-V4-2026-011
**Solicitante:** Responsable del producto (PO del dashboard), sesión de Claude Code del 2026-12-03
**Product Owner (aprueba):** Responsable del producto (PO del dashboard)
**Enriquecido por:** Agente IA (Claude), harness Ecosistema 360
**Fecha:** 2026-12-04
**Version:** v2

> v2 reduce la historia a lo que falta. El reporte por requerimiento ya está publicado
> (feature `2026-12-03-v4-reporte-descubrimiento`, release `8ffcffd`):
> `/dashboard/enrich/<id de Azure>/`, plantilla con paridad SFA, análisis de Hermes con plan y WBS,
> y popup con el link al generar. Esta historia agrega tres cosas sobre esa base: el **tablero de
> responsables** dentro del reporte, el **popup de progreso al importar** de Azure y el **link
> externo para el cliente**.
>
> El desarrollo arrancó con `Excepcion Ready` autorizada por el PO
> (`work/features/2026-12-04-v4-reporte-cliente-y-progreso/cp0-intake.md`). Los criterios siguen
> pendientes de su aceptación formal en la UAT.

## 1. Resumen Ejecutivo

- **Que se va a hacer:** (1) El reporte publicado muestra y permite asignar responsables por área,
  con el tablero existente (ADR-012). (2) Al importar de Azure se abre un popup con el progreso
  real del análisis (bóveda, documentos, etapas de Hermes y reporte) que termina con el link.
  (3) Desde el caso, una persona autorizada crea un link externo para el cliente: firmado,
  con caducidad, revocable y sobre una versión congelada sin datos internos.
- **Por que ahora:** El PO lo pidió el 2026-12-03 y lo confirmó el 2026-12-04 («si hazlo y ya
  implementalo y publicalo»). El resto del flujo ya está en producción.
- **Costo de no hacerlo:** Al cliente se le sigue mandando un PDF suelto, la asignación de
  responsables solo existe en el reporte SFA manual, y quien importa no sabe cuándo termina el
  análisis.
- **Alternativa mas barata considerada:** Mandar el PDF impreso del reporte. No tiene versión,
  caducidad ni revocación, y no deja rastro de quién lo abrió.

## 2. Historia

Como **coordinador en Onboarding V4**, quiero **ver el avance del análisis al importar un
requerimiento, asignar responsables en su reporte y compartir con el cliente un link seguro de una
versión congelada**, para **cerrar el descubrimiento con el cliente sin compilar ni mandar archivos
a mano**.

- **Problema actual:** En `/dashboard/enrich/<id>/` el tablero está apagado (`board: null` y la CSP
  sin `connect-src`). El análisis al importar no se ve hasta abrir el caso. El reporte solo se ve
  con sesión corporativa.
- **Metrica de exito:** En la UAT con un ticket de prueba, el PO importa, ve el progreso, abre el
  reporte, asigna un área y abre el link del cliente en una ventana privada, sin pasos fuera de V4.

## 3. Insumos Recibidos

| Insumo | Existe | Ubicacion / referencia | Accion |
|---|---|---|---|
| Descripcion del requerimiento | Si | Chat del 2026-12-03 (4 decisiones) y del 2026-12-04 (aprobación del alcance v2) | usar |
| Diseno (mockup, prototipo, wireframe) | Parcial | Reporte publicado (`discovery-report-template.html`); wireframe del popup y del diálogo en la sección 9 | usar y proponer |
| Criterios de aceptacion | No | — | proponer (Propuesto IA) |
| Escenarios de prueba | No | — | proponer (Propuesto IA) |
| Datos de prueba | Parcial | `test-support/v4-discovery-fixture.js` (caso sintético 3675) | usar y simular |
| Reglas de negocio | Parcial | ADR-012 (tablero), feature `2026-12-03-v4-reporte-descubrimiento` | usar y proponer |
| Contratos o integraciones | Si | `discovery-report.js`, `assignment-boards.js`, `auto-enrich.js`, `vault-ingest.js` en `8ffcffd` | usar |

### Fuentes De Contexto

**Modo de contexto:** workspace

| Fuente | Tipo | Consultada | Referencia | Aporte |
|---|---|---|---|---|
| `dashboardma` | repo workspace | Si | rama `feat/v4-discovery-share-20261204`, base `8ffcffd` (producción) | Código del reporte, tablero, enriquecimiento automático, UI |
| `px-onboarding-mob-gen` | repo workspace | Si | rama `main`, commit `b9f9b98` | Plantilla del expediente y reglas |
| Hermes | base de conocimiento | No | perfil local `hermes: disabled` | No consultada |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Fuente / base | Riesgo si es falso |
|---|---|---|---|
| Hecho | Decisión 1 del PO: «solo para personal pero igual desde esta misma cuenta poder crear un link externo para el cliente con lo que comentas de seguridad» | chat 2026-12-03 | - |
| Hecho | Decisión 2 del PO: «Si automaticamente al importar el requerimiento en azure, aca necesito que se genere un popup o algo que muestre el progreso de el analisis de lo que hermes esta analizando» | chat 2026-12-03 | - |
| Hecho | El PO aprobó el alcance v2 y las recomendaciones: «si hazlo y ya implementalo y publicalo» | chat 2026-12-04 | - |
| Hecho | La feature anterior dejó fuera la publicación sin sesión («Datos reales ⇒ nunca público sin sesión»). La decisión 1 del PO la habilita solo con link firmado, caducidad y revocación | `cp0-intake.md` de `2026-12-03-v4-reporte-descubrimiento` | - |
| Hecho | La plantilla publicada ya trae el módulo del tablero; se activa con `DATA.board` y `connect-src 'self'` | `discovery-report-template.html` | - |
| Hecho | El disparo automático del reporte existe (`discoveryReport.auto`), apagado por defecto | `enrich-config.js` | - |
| Hecho | La ruta `/dashboard/onboarding-v4/` llega a V4 sin autenticación del proxy | `deploy/onboarding-v4-preview.override.yml` | - |
| Supuesto | El volumen de links externos es bajo (decenas): un archivo JSON único basta | uso esperado | Bajo: con miles de links habría que indexar |

## 5. Alcance

**Incluye:**

- **A. Tablero de responsables en el reporte publicado.** Al publicar, el servidor escribe el
  manifiesto `azure-<id>` (preguntas + subtareas del WBS, áreas mapeadas a Equipo como en SFA) y
  activa `DATA.board`. La página publicada puede consultar la API de V4 (`connect-src 'self'`). Si
  el tablero no tiene archivo de acceso propio, usa la lista por defecto `access/_default.json`.
- **B. Popup de progreso al importar.** `GET /api/cases/{id}/analysis-progress` arma el progreso
  desde el estado real del caso: importación, adjuntos en bóveda y su análisis por documento,
  etapas del enriquecimiento y publicación del reporte. Se abre al importar, se puede cerrar y
  reabrir desde un indicador del caso, y termina con «Abrir reporte» y «Copiar link». En
  producción se activan el enriquecimiento automático y el reporte automático.
- **C. Link externo para el cliente.** Panel «Compartir con el cliente» en la pestaña «Reporte ↗»:
  crear (1–90 días, 14 por defecto), copiar (solo al crear), listar con vencimiento y accesos, y
  revocar. La vista externa `/dashboard/onboarding-v4/compartido/<token>` sirve una copia
  congelada sin datos internos.

**No incluye:**

- Reabrir lo ya publicado: plantilla, análisis de Hermes, URL `/dashboard/enrich/<id>/`.
- Readiness en V4 (port de `verify-story`) y PDF ya generado: quedan como mejoras opcionales.
- Correo al cliente, comentarios del cliente o cuentas para el cliente.
- Reintentar desde el popup una etapa fallida del enriquecimiento: el popup lleva al caso, donde ya
  existe la reanudación. Reintentar el reporte sí se puede desde el popup.

## 6. Usuarios, Roles Y Permisos

| Rol | Que puede hacer | Que no puede hacer |
|---|---|---|
| Personal con sesión V4 | Ver el popup, el reporte y la lista de links del caso | Crear o revocar links si no está en la lista para compartir |
| Persona en la lista para compartir (`discovery-shares/access.json`, privada) | Crear y revocar links externos | Crear links sin caducidad o de más de 90 días |
| Asignador (lista del tablero) | Asignar responsables por área en el reporte | — |
| Cliente con link | Ver la versión congelada e imprimir el documento | Ver Bloqueantes, Reglas, personas, horas, enlaces internos u otras versiones |

## 7. Flujos

**Flujo principal:**

1. El coordinador importa un ticket de Azure. Se abre el popup «Analizando el requerimiento #id».
2. El popup muestra los adjuntos que entran a la bóveda y el documento que se está analizando.
3. Avanza por las etapas del enriquecimiento (n de N) y después por la publicación del reporte.
4. Al terminar muestra «Reporte listo» con «Abrir reporte» y «Copiar link».
5. En el reporte, el asignador asigna responsables por área.
6. En «Reporte ↗» del caso, una persona autorizada crea el link para el cliente y lo copia.
7. El cliente abre el link sin sesión y ve la versión congelada.

**Flujos alternos y de error:**

- FA-01: Cerrar el popup → el análisis sigue y el indicador del caso lo reabre.
- FA-02: El enriquecimiento automático está apagado o en pausa por tope → el popup lo dice y ofrece
  ir al caso.
- FA-03: Falla una etapa o el reporte → el popup muestra la causa. Si falló el reporte, ofrece
  «Reintentar»; si falló el enriquecimiento, «Ir al caso».
- FA-04: Link vencido, revocado o con token alterado → página genérica «Este enlace ya no está
  disponible» (410 o 404).
- FA-05: Más de 30 solicitudes por minuto desde una misma IP al link externo → 429.
- FA-06: Se crea el link sin un reporte publicado → 409 «Primero genera y publica el reporte».

## 8. Reglas De Negocio

| ID | Regla | Fuente | Ejemplo |
|---|---|---|---|
| BR-01 | El link externo muestra la copia congelada al crearlo; regenerar el reporte no la cambia | decisión 1 del PO | Se regenera el 3675 → el link sigue igual |
| BR-02 | Todo link caduca: 14 días por defecto, de 1 a 90 | recomendación aprobada | 2026-12-04 + 14 días = 2026-12-18 |
| BR-03 | Token de 256 bits; el servidor guarda solo su SHA-256; la URL completa se muestra una sola vez | recomendación aprobada | La lista muestra «…vence 2026-12-18», sin token |
| BR-04 | Solo personas de `discovery-shares/access.json` crean o revocan; se valida en el servidor | recomendación aprobada | `qa` → 403 |
| BR-05 | La versión del cliente no trae Bloqueantes, Reglas/roles/riesgos, personas, horas, enlaces internos, tablero ni red | recomendación aprobada (Q-04) | La pestaña Tareas sin columna Persona ni horas |
| BR-06 | Respuesta externa con `no-store`, `X-Robots-Tag: noindex`, `Referrer-Policy: no-referrer` y CSP sin red | seguridad | — |
| BR-07 | El popup muestra solo estados registrados en el servidor | decisión 2 del PO | Sin dato → «Esperando…» |
| BR-08 | El tablero del reporte usa el manifiesto que el servidor genera al publicar; las áreas fuera del mapa van a PM / Gobierno | ADR-012 | Área «XX» → PM |
| BR-09 | Ninguna respuesta del tablero, del progreso ni del link lleva correos | NFR-06 de ADR-012 | — |

## 9. Diseno

**Estado del diseno:** Borrador
**Fuente del diseno:** Plantilla publicada y wireframe propuesto (Propuesto IA).

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Tablero en el reporte | Si (plantilla SFA) | carga, no disponible, solo lectura, guardado | Ya existe en la plantilla |
| Popup de progreso | No | esperando, en curso, pausado, apagado, falló, listo | Wireframe abajo |
| Indicador en el caso | No | en curso, listo, falló | Botón en la cabecera |
| Panel «Compartir con el cliente» | No | sin reporte, sin permiso, crear, creado, revocado | Wireframe abajo |
| Vista del cliente | Parcial (plantilla) | vigente, no disponible | 5 pestañas |

```
POPUP «Analizando el requerimiento #3675»
 ✓ Requerimiento importado
 ⟳ Adjuntos en bóveda: 1 de 2 · ficha.pdf (PDF) analizando
 · Etapas de análisis: 3 de 8 · en curso: Reglas
 · Reporte de descubrimiento: recolectar · redactar · renderizar · publicar
 Final: [Abrir reporte ↗] [Copiar link]   ·   Falló: causa + [Reintentar] o [Ir al caso]

PANEL «Compartir con el cliente»
 Vence en [14] días (1–90)  [Crear link]  →  link (solo se muestra ahora) [Copiar]
 Links: creado 2026-12-04 · vence 2026-12-18 · 3 accesos · [Revocar]
```

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| `GET /api/cases/{id}/analysis-progress` | nuevo | Progreso compuesto del caso | Backend |
| `GET/POST /api/cases/{id}/discovery-shares`, `POST .../{shareId}/revoke` | nuevo | Links externos | Backend |
| `GET /dashboard/onboarding-v4/compartido/{token}` | nuevo | Vista externa sin sesión | Backend / Seguridad |
| `discovery-shares/shares.json`, `discovery-shares/<shareId>.html`, `discovery-shares/access.json` | nuevo | Registro, copias congeladas y lista privada | Backend / Admin |
| `assignment-boards/manifests/azure-<id>.json` | nuevo (generado) | Manifiesto del tablero por reporte | Backend |
| `assignment-boards/access/_default.json` | nuevo (privado) | Asignadores por defecto de los tableros sin acceso propio | Admin |
| CSP de `/dashboard/enrich/<id>/` | cambio | `connect-src 'self'` | Seguridad |
| `enrich-config.json` en producción | configuración | `flag.enabled` y `discoveryReport.auto` encendidos | Admin |

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Propuesto IA | Dado un ticket importado, cuando el usuario importa, entonces se abre el popup con «Requerimiento importado» y los pasos de bóveda, etapas y reporte | positivo | Pendiente | |
| AC-02 | Propuesto IA | Dado el análisis en curso, cuando cambia el estado del caso, entonces `analysis-progress` lo refleja: documento y formato en análisis, etapa en curso y «n de N»; el popup lo muestra en ≤ 5 s | positivo | Pendiente | |
| AC-03 | Propuesto IA | Dado el popup abierto, cuando se cierra, entonces el análisis sigue y el indicador del caso lo reabre con el estado actual | borde | Pendiente | |
| AC-04 | Propuesto IA | Dado el enriquecimiento apagado o pausado por tope, cuando se consulta el progreso, entonces el estado es `disabled` o `paused` con su motivo | negativo | Pendiente | |
| AC-05 | Propuesto IA | Dada una etapa o un reporte fallido, cuando se consulta el progreso, entonces el estado es `failed` con su causa; si falló el reporte, «Reintentar» lo vuelve a generar | negativo | Pendiente | |
| AC-06 | Propuesto IA | Dado el reporte publicado, cuando el popup llega al final, entonces muestra «Reporte listo» con el link `/dashboard/enrich/<id>/` | positivo | Pendiente | |
| AC-07 | Propuesto IA | Dado un reporte publicado, cuando se abre con sesión, entonces la pestaña Tareas muestra «Responsables por área» del tablero `azure-<id>`, y un asignador asigna un área y sus subtareas toman a esa persona | positivo | Pendiente | |
| AC-08 | Propuesto IA | Dado un reporte publicado, cuando se lee el manifiesto `azure-<id>`, entonces tiene una entrada por pregunta y por subtarea hoja del WBS, con áreas de Equipo y sin personas | positivo | Pendiente | |
| AC-09 | Propuesto IA | Dada una persona de la lista, cuando crea un link de 14 días, entonces la respuesta trae la URL una sola vez, el registro guarda solo el hash y el link abre sin sesión con «válido hasta» | positivo | Pendiente | |
| AC-10 | Propuesto IA | Dado un link creado, cuando se regenera el reporte con otro contenido, entonces el link sigue mostrando la copia congelada | borde | Pendiente | |
| AC-11 | Propuesto IA | Dado un link vencido, revocado o alterado, cuando se abre, entonces responde 410 o 404 con la misma página genérica y sin datos del caso | negativo | Pendiente | |
| AC-12 | Propuesto IA | Dada la vista del cliente, cuando se abre, entonces no hay pestañas Bloqueantes ni Reglas, ni personas, horas, enlaces internos, correos ni tablero, y los encabezados incluyen `no-store`, `noindex` y `no-referrer` | negativo | Pendiente | |
| AC-13 | Propuesto IA | Dada una persona con sesión fuera de la lista, cuando intenta crear o revocar, entonces recibe 403; sin sesión, 401 | negativo | Pendiente | |
| AC-14 | Propuesto IA | Dadas más de 30 solicitudes en un minuto desde una IP, cuando se pide el link externo, entonces responde 429 | borde | Pendiente | |
| AC-15 | Propuesto IA | Dados links del caso, cuando se listan, entonces se ven creador, fechas, vencimiento, accesos y estado, sin token ni hash | positivo | Pendiente | |
| AC-16 | Propuesto IA | Dado un caso sin reporte publicado, cuando se intenta compartir, entonces responde 409 | negativo | Pendiente | |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-02, AC-04, AC-05, AC-06 | positivo/negativo | Estados simulados del caso | Componer el progreso para cada estado de DS-01 | Estado, paso en curso y motivo correctos | DS-01 | unit | Propuesto IA | Pendiente |
| ESC-02 | AC-01, AC-03, AC-06 | positivo | Servidor con importación simulada | Importar, ver el popup, cerrarlo, reabrirlo desde el indicador | Popup con pasos; indicador reabre; final con link | DS-01 | e2e | Propuesto IA | Pendiente |
| ESC-03 | AC-07, AC-08 | positivo | Reporte publicado del caso 3675 | Leer el manifiesto; abrir la página con sesión; asignar un área como asignador | Manifiesto válido; tablero cargado; asignación guardada | DS-02 | integration + e2e | Propuesto IA | Pendiente |
| ESC-04 | AC-09, AC-10, AC-12, AC-15 | positivo/borde | Reporte publicado; persona en la lista | Crear link; abrirlo sin sesión; regenerar el reporte; abrirlo otra vez; listar | Copia congelada; sin datos internos; encabezados; lista sin token | DS-02, DS-03 | integration | Propuesto IA | Pendiente |
| ESC-05 | AC-11 | negativo | Links de DS-03 | Abrir vencido, revocado y alterado | 410/404 con página genérica | DS-03 | integration | Propuesto IA | Pendiente |
| ESC-06 | AC-13, AC-16 | negativo | Identidades de DS-04 | Crear sin lista, sin sesión y sin reporte | 403, 401 y 409 | DS-04 | integration | Propuesto IA | Pendiente |
| ESC-07 | AC-14 | borde | Link vigente | 31 solicitudes en un minuto | La 31 responde 429 | DS-03 | integration | Propuesto IA | Pendiente |
| ESC-08 | AC-12 | negativo | Vista del cliente en navegador real | Abrir la vista y recorrer las pestañas | 5 pestañas, sin errores de script, sin columna Persona | DS-02 | e2e | Propuesto IA | Pendiente |
| ESC-09 | AC-01..AC-16 | positivo | Producción con un ticket de prueba | El PO importa, sigue el popup, asigna un área en el reporte, crea el link y lo abre en ventana privada | El PO confirma el flujo completo | DS-02 | UAT manual | Propuesto IA | Pendiente |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Estados del caso para el progreso | Simulado IA | 7 estados | BR-07, AC-02, AC-04..AC-06 | Pendiente | |
| DS-02 | Caso sintético 3675 «Exhibición de productos» con análisis sintético (1 pregunta QA, 1 subtarea AN de 6 h) | Simulado IA (fixture existente) | 1 caso | AC-07..AC-10, AC-12 | Pendiente | |
| DS-03 | Links: vigente, vencido, revocado y alterado | Simulado IA | 4 | BR-01..BR-03, AC-09..AC-11, AC-14 | Pendiente | |
| DS-04 | Identidades: `ba` (editor, en la lista), `qa` (fuera de la lista), sin sesión | Simulado IA (fixture existente) | 3 | BR-04, AC-13 | Pendiente | |

### DS-01 - Estados del caso

| Estado del caso | Progreso esperado |
|---|---|
| Sin fuente Azure | `status: none` |
| Fuente Azure, configuración apagada | `status: disabled` |
| Corrida `skipped` con `daily-cap` | `status: paused`, motivo `daily-cap` |
| Corrida `running`, 1 de 2 adjuntos en bóveda, versión en `extracting` | `status: running`, paso `vault`, documento en análisis |
| Job con etapa 3 de 8 `running` | `status: running`, paso `stages`, `3 de 8` |
| Reporte `failed` | `status: failed`, paso `report`, `canRetryReport: true` |
| Reporte `published` | `status: done`, `url: /dashboard/enrich/<id>/` |

### DS-03 - Links

| Link | Creado | Días | Al probar | Esperado |
|---|---|---|---|---|
| L1 | ahora | 14 | vigente | 200 |
| L2 | hace 15 días | 14 | vencido | 410 |
| L3 | ahora, revocado | 14 | revocado | 410 |
| L4 | token de L1 con un carácter cambiado | — | — | 404 |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-02, ESC-09 | DS-01 | cubierto |
| AC-02 | ESC-01 | DS-01 | cubierto |
| AC-03 | ESC-02 | DS-01 | cubierto |
| AC-04 | ESC-01 | DS-01 | cubierto |
| AC-05 | ESC-01 | DS-01 | cubierto |
| AC-06 | ESC-01, ESC-02 | DS-01 | cubierto |
| AC-07 | ESC-03, ESC-09 | DS-02 | cubierto |
| AC-08 | ESC-03 | DS-02 | cubierto |
| AC-09 | ESC-04, ESC-09 | DS-02, DS-03 | cubierto |
| AC-10 | ESC-04 | DS-02 | cubierto |
| AC-11 | ESC-05 | DS-03 | cubierto |
| AC-12 | ESC-04, ESC-08 | DS-02 | cubierto |
| AC-13 | ESC-06 | DS-04 | cubierto |
| AC-14 | ESC-07 | DS-03 | cubierto |
| AC-15 | ESC-04 | DS-03 | cubierto |
| AC-16 | ESC-06 | DS-04 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Frescura | El popup consulta cada 3 s y se detiene al terminar o al cerrarse |
| NFR-02 | Seguridad | Token de 32 bytes aleatorios; comparación por hash; 30 solicitudes por minuto por IP |
| NFR-03 | Privacidad | 0 correos en las respuestas de progreso, links y vista del cliente |
| NFR-04 | Auditoría | Crear, revocar y abrir quedan registrados con fecha y resultado, sin token |
| NFR-05 | Accesibilidad | Popup con `aria-live` y cierre con Escape (diálogo nativo) |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** contenido del requerimiento del cliente en la vista externa. Es
  la primera superficie de V4 sin sesión: ADR-013 y revisión de seguridad en TRUST 5.
- **Permisos y abuso:** lista nominal privada; token con entropía alta, caducidad, revocación,
  límite de solicitudes y registro de accesos. Un link filtrado funciona hasta que vence o se
  revoca (riesgo aceptado por el PO al aprobar la recomendación).
- **Casos borde:** caso borrado (el link deja de funcionar); dos links del mismo caso (ambos
  válidos, cada uno con su copia); reporte publicado con DATA ilegible (409 al compartir); token
  con caracteres fuera de base64url (404).
- **Mensajes de error al usuario:** «Este enlace ya no está disponible. Pide uno nuevo a tu
  contacto.» · «No tienes permiso para compartir este reporte.» · «Primero genera y publica el
  reporte.»

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Entrega | Rama base y orden de despliegue | Rama desde producción | Perder lo publicado | Si | PO | Resuelta por los hechos: la importación y el tablero ya están en producción (`8ffcffd`); la rama sale de esa revisión | Respondida |
| Q-02 | Pregunta | Aprobación | Aprobación de la dependencia | El PO decide | — | Si | PO | La feature de importación ya está cerrada y aprobada (D-08 de esa feature) | Respondida |
| Q-03 | Pregunta | Costo | Etapa de plan y tope de runs | — | — | No | PO | Descartada: el plan ya lo genera el reporte publicado (1 inferencia por sección, origen `discovery-report`) | Descartada |
| Q-04 | Pregunta | Seguridad | Qué ve el cliente | Resumen, Tareas sin personas ni horas, Criterios y pruebas, Fases y Documento | Exponer datos internos | Si | PO | «si hazlo y ya implementalo y publicalo» (chat, 2026-12-04): se adopta la recomendación | Respondida |
| Q-05 | Supuesto | Infraestructura | El link externo no requiere cambiar el proxy | Usar la ruta de V4 | Re-trabajo | No | Arquitectura | Validado en el código: `/dashboard/onboarding-v4/` va directo a V4 | Validado |
| Q-06 | Pregunta | Seguridad | Quién puede crear links | Lista nominal privada; arranque con la lista de asignadores | Links indebidos | Si | PO | Aprobada con el mismo mensaje del 2026-12-04 | Respondida |
| Q-07 | Pregunta | Seguridad | Caducidad y riesgo del link filtrado | 14 días por defecto, máximo 90; aceptar el riesgo con revocación y registro | Links vivos de más | Si | PO | Aprobada con el mismo mensaje del 2026-12-04 | Respondida |
| Q-08 | Pregunta | Técnica | Consulta periódica o eventos | Consulta cada 3 s | Complejidad | No | Arquitectura | Aprobada con el mismo mensaje | Respondida |
| Q-09 | Pregunta | Operación | ¿Se encienden en producción el enriquecimiento automático y el reporte automático? | Sí: la decisión 2 del PO pide que sea automático | Sin popup con contenido | No | PO | Aprobada con el mismo mensaje | Respondida |
| Q-10 | Diferida | Alcance | Readiness en V4 y PDF ya generado | Mejoras opcionales | — | No | PO | Diferida | Diferida |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Riesgo | Primera superficie sin sesión de V4 | ADR-013, pruebas negativas, revisión de seguridad | Seguridad |
| Riesgo | Otra sesión publica desde una rama que no incluye este cambio (la rama `feat/v4-meeting-contributions-20261203` no incluye ni `8ffcffd`) | Antes de publicar, leer la revisión en producción y fusionar sobre ella; queda en `publication.md` | Operación |
| Riesgo | Encender el análisis automático en producción consume inferencias | Topes vigentes (8 por importación, 100 por día) | Admin |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01 | `analysis_progress_reflects_case_state` | unit | DS-01 |
| ESC-02 | `import_opens_progress_popup_with_report_link` | e2e | DS-01 |
| ESC-03 | `published_report_writes_case_board_manifest_and_enables_board` | integration | DS-02 |
| ESC-04 | `share_link_serves_frozen_client_copy_without_internal_data` | integration | DS-02, DS-03 |
| ESC-05 | `expired_revoked_or_tampered_share_returns_generic_page` | integration | DS-03 |
| ESC-06 | `sharing_requires_allowlist_session_and_published_report` | integration | DS-04 |
| ESC-07 | `share_route_is_rate_limited_per_ip` | integration | DS-03 |
| ESC-08 | `client_page_renders_five_tabs_without_people_or_hours` | e2e | DS-02 |

## 20. Documentacion A Producir

- [ ] ADR-013: link externo para el cliente.
- [ ] Runbook en `publication.md`: lista para compartir, revocar y activar la configuración.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** Backend, UI y una superficie nueva sin sesión (seguridad y ADR); más de 2 días.
- **Estimacion gruesa:** M (4 a 7 días con IA y harness).
- **Siguiente paso:** feature `work/features/2026-12-04-v4-reporte-cliente-y-progreso/`.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Pendiente
**Aprobado por (nombre y rol):** Pendiente
**Fecha de aprobacion:** Pendiente
**Evidencia de aprobacion (cita y canal):** Pendiente. Arranque con `Excepcion Ready` autorizado por el PO: «si hazlo y ya implementalo y publicalo» (chat de Claude Code, 2026-12-04)
**Version aprobada:** Pendiente

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-03 | Creación con las 4 decisiones del PO | Pedido del PO |
| v2 | 2026-12-04 | Alcance reducido a tablero, popup y link externo; lo demás ya estaba publicado por `2026-12-03-v4-reporte-descubrimiento` | Análisis de cambios y aprobación del PO del 2026-12-04 |

## 24. Estimacion Para Cotizacion

**Modo de estimacion:** con IA y harness

No se cotiza: el PO pidió implementar y publicar directamente. Referencia: 4 a 7 días.
