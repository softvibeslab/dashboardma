# FTD: Entrega con plantilla de documento de requerimientos

**Status:** done
**Lane:** FTD
**Author:** Codex
**Branch:** feat/v4-delivery-template-20261201
**Date:** 2026-12-01
**Ticket:** Solicitud en conversación Codex
**Historia (opcional):** N/A

## Claridad

- **Solicitud:** «en la fase de Entrega, usa este formato como plantilla base ... para mostrar el enriquesimento de la historia». Fuente: `docs/estrella/plantilla.pdf`, proporcionada por el usuario.
- **Entendimiento:** Presentar la ficha funcional guardada y enriquecida siguiendo los tres bloques y tablas de la plantilla, en Entrega y su impresión. La plantilla es referencia de formato; sus ejemplos y textos de ayuda no son requisitos ni datos del caso.
- **Hecho cuando:** Entrega muestra Especificación funcional, Especificación técnica y Control documental con estructura reconocible del PDF; mapea datos existentes sin inventar contenido, firmas o aprobación; conserva alcance, escenarios, preguntas y fuentes en anexos; imprimir produce documento legible sin controles, sin cortar contenido; móvil y escritorio utilizables; permisos, Markdown y handoff existentes siguen funcionando.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: formato y acción solicitados están claros | Usar el PDF como base de presentación. Los campos técnicos/RACI no capturados se muestran pendientes, sin añadir modelos o edición nuevos. | Respondida |

## Intencion

Que el equipo revise y comparta la historia enriquecida como documento de requerimientos estructurado, siguiendo la plantilla que utiliza el solicitante.

## Alcance

- Incluye: presentación frontend de Entrega e impresión/Guardar como PDF del navegador; tablas y secciones del formato base; datos reales del caso guardado, estados de aceptación trazables y faltantes explícitos; anexos para no perder información; wireframe, flujo, pruebas y evidencia.
- No incluye: nuevos campos/API, cambios de esquema o permisos, edición de especificación técnica/RACI, inferencia IA automática, firma electrónica, modificación del paquete inmutable o nuevo export backend. Descargar ficha conserva el Markdown existente, identificado en la etiqueta.
- Capa: frontend HTML/CSS/JavaScript.
- Contrato base: `work/features/2026-11-26-onboarding-v4-team/cp2-spec.md`, documento funcional exportable y entrega técnica sujeta a aceptación vigente. El usuario proporciona y autoriza el formato visual en esta solicitud.
- Diseño: [wireframe](design/wireframe.html) y [flujo](design/flow.svg).

### Correspondencia de secciones

| Plantilla | Datos existentes / tratamiento |
|---|---|
| Encabezado cliente/proyecto | Solo nombres explícitamente disponibles; faltantes identificados, sin traducir IDs a nombres inventados |
| ID / Rol / Épica / Nombre | Identificador verificable del caso/origen, actores, iniciativa identificada como tal, título |
| Historia | Necesidad y resultado esperado guardados, sin reformulación generativa |
| Criterios de aceptación | IDs, texto y resultado esperado; conservar contenido y referencias |
| A. Proceso | Secuencia registrada representada horizontalmente; no inventar bifurcaciones |
| B. Dependencias y precondiciones | Listas existentes y declaraciones No aplica con fundamento |
| C. Reglas / D. Maquetas | Listas existentes; URLs seguras y texto preservado |
| II. Especificación técnica | Diseño y tabla de estructura de datos presentes con estado Pendiente de definir, pues V4 aún no captura esos campos |
| III. Control documental | Responsable/aprobador asignados, decisiones y fechas existentes; Consultado/Informado y firmas sin registro quedan pendientes |
| Control de versiones | Versiones y eventos realmente registrados, con autor/fecha y descripción del tipo de cambio sin inventar detalles |
| Anexos V4 | Alcance, escenarios planificados, preguntas/respuestas/fundamento y fuentes ya guardados |

## Escalamiento

Se acotó la clasificación inicial Contrato a FTD al comprobar que los datos y permisos existentes soportan vista e impresión sin ampliar contratos.

- [x] Una sola capa.
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas.
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Checklist (tests primero)

- [x] T01-test: reproducción RED del formato ausente, mapeo, pendientes, aceptación vigente/histórica, versiones y escape de contenido.
- [x] T01-impl: renderer compartido de documento en módulo frontend ya servido, con secciones y tablas.
- [x] T02-test: RED navegador de Entrega/impresión, integración de toolbar/permisos y documento largo sin pérdida de contenido.
- [x] T02-impl: integrar vista, estilos de pantalla/móvil/impresión y validar PDF generado por navegador.
- [x] Gates: `npm run check:v4`, `npm run test:v4`, revisión independiente y gobierno estricto.
- [x] Publicación aislada y comprobación de archivos publicados.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-delivery-template.test.js` | 9 fallos por formato y comportamiento ausentes; sin fallo de import/sintaxis. [Salida](evidence/t01-red.log). |
| T01 | GREEN | `node --test test/v4-delivery-template.test.js` | 9 aprobadas. Mapeo, aceptación vigente/histórica, versiones, anexos y escape. [Salida](evidence/t01-green.log). |
| T01b | RED | `node --test test/v4-delivery-template.test.js` | 9 aprobadas y 1 fallo: Historia aún fuera de la tabla de identificación. [Salida](evidence/t01-story-row-red.log). |
| T01b | GREEN | `node --test test/v4-delivery-template.test.js` | 10 aprobadas: Historia incorporada en fila con encabezado gris; iniciativa sin dato no se declara registrada. [Salida](evidence/t01-story-row-green.log). |
| T02 | RED | `node --test test/v4-delivery-template-browser.test.js` | Navegador falla por ausencia de la primera sección de la plantilla. [Salida](evidence/browser-red.log). |
| T02 | GREEN | `V4_DELIVERY_EVIDENCE=work/features/2026-12-01-onboarding-v4-delivery-template/evidence node --test test/v4-delivery-template-browser.test.js` | Recorrido aprobado: escritorio/móvil, permiso de handoff, descarga Markdown, impresión y conservación completa de 240 segmentos y 5 marcadores en PDF largo. [Salida](evidence/browser-green.log). |
| T03 | RED | `npm run test:v4` | 345 aprobadas y 1 fallo: prueba de asignación verificaba el segundo POST antes de recibirlo. [Salida intermedia](evidence/release-suite-intermediate-race.txt). |
| T03 | GREEN | `node --test test/v4-area-assignees-browser.test.js` | 1 aprobada al esperar la nueva solicitud; mismas expectativas de UI y payload. [Salida](evidence/browser-assignment-race-green.log). |
| Gates | GREEN | `npm run check:v4` y `npm run test:v4` | Checkout aislado final: sintaxis aprobada; 346 pruebas aprobadas, 0 fallos y 0 omitidas. [Check](evidence/release-check-v4.txt) · [Suite](evidence/release-suite-v4.txt). |
| Gobierno | GREEN | `verify-governance.sh ... --feature <feature> --strict` | Perfil, FTD y adaptadores verificados correctamente. |

Excepcion TDD: wireframe/documentación se validan visualmente. Código productivo con evidencia RED→GREEN.

## TRUST 5 (alcance FTD)

- [x] Tested: RED→GREEN, regresión, móvil y PDF largo inspeccionados.
- [x] Readable: renderer legible y correspondencia de campos documentada.
- [x] Unified: formato del PDF dentro de componentes y flujo V4 existentes.
- [x] Secured: texto escapado, vínculos seguros y sin aprobaciones/firmas inventadas.
- [x] Trackable: plantilla, decisiones de mapeo, pruebas y publicación registradas.

## Siguiente

Trabajo completado. [Publicación y evidencia](publication.md).


## Revisión y decisiones de implementación

- [Revisión independiente](evidence/review.md): sin hallazgos materiales abiertos. Se corrigió la orientación del proceso impreso para mantener el diagrama horizontal de la plantilla; móvil se apila.
- La prueba PDF encontró un enlace de accesibilidad flotante que se imprimía sobre la historia. Se oculta solamente al imprimir Entrega; en pantalla conserva su función. También se corrigió el fondo de impresión y la sangría de actores en la tabla móvil.
- La prueba de navegador tenía una espera de recarga que podía leer el DOM anterior. Se corrigió la espera, sin relajar expectativas; el resultado intermedio queda preservado.
- No se añade un asset JS a la lista del servidor: el renderer se incorpora al módulo frontend ya servido `context.js`.
- [Guía de uso de Entrega](usage.md). La plantilla original aportada por el usuario se conserva en su ubicación local; los artefactos publicados y de prueba contienen datos simulados.

- Regresión detectó otra carrera en el test de asignaciones: esperaba un mensaje de éxito ya visible. Se espera ahora la nueva solicitud POST antes de validar el mismo payload; no cambió el producto ni se relajaron expectativas.
- PDF final con datos simulados: 11 páginas, 240 segmentos y 5 marcadores conservados; 1440/390 px sin desbordamiento. Inspección visual de páginas 1, 2, 9, 10, 11 y ficha móvil.

## Cierre

Publicado el 2026-12-01 13:05 America/Cancun, release `3faa9a7d0bb36814679db40af2b7b3fe77564f48`. Seis comprobaciones públicas aprobadas; tres recursos iguales al commit. Respaldo verificado, datos y servicios preservados. [Recibo](evidence/deployment.json).
