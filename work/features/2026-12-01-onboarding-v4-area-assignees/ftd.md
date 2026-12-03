# FTD: Filtrar personas responsables por área

**Status:** done
**Lane:** FTD
**Author:** Codex
**Branch:** feature/onboarding-v4-team
**Date:** 2026-12-01
**Ticket:** Solicitud en conversación Codex
**Historia (opcional):** N/A

## Claridad

- **Solicitud:** «actualiza los spinners de seleccionar a las personas dependiendo el area y que filtre a las personas para asignarlas».
- **Entendimiento:** Corregir los selectores dependientes de Área responsable y Persona responsable en Preguntas y revisión de propuestas. Ya existe contrato aprobado que entrega áreas y personas elegibles con membresías. El frontend dejará de tratar personas sin membresía o al responsable histórico incompatible como integrantes de todas las áreas.
- **Hecho cuando:** Con área seleccionada, solo aparecen sus miembros elegibles (incluidas membresías secundarias); cambiar área conserva una persona compatible y limpia una incompatible; sin miembros se permite bandeja del área con mensaje; Sin área conserva asignación individual; responsable histórico fuera del filtro se informa sin cambiar datos al cargar; se guarda exclusivamente al confirmar, y borradores/polling no reintroducen opciones incompatibles.

| # | Pregunta | Respuesta | Estado |
|---|---|---|---|
| 1 | Ninguna: la solicitud es clara | Contrato vigente define la elegibilidad y permite asignación individual Sin área. El cambio solicitado es el filtro del selector. | Respondida |

## Intencion

Que el coordinador elija entre las personas que realmente pertenecen al área seleccionada, usando las membresías publicadas desde Equipo y la elegibilidad existente del caso.

## Alcance

- Incluye: filtro compartido de UI, cambio dependiente, estado vacío, visibilidad de asignación histórica incompatible, coherencia entre preguntas y popup, pruebas y documentación de usuario.
- No incluye: modificar roles, ACL, proyección de Equipo, contratos/payloads/backend, alta de personas, sincronización nueva o la propuesta SharePoint/CRUD pendiente de aprobación.
- Capa: frontend (HTML/CSS/JavaScript).
- Contratos vigentes: [Preguntas CP2](../2026-11-27-onboarding-v4-context-questions/cp2-spec.md), [Equipo CP2](../2026-11-27-people-simple-v4/cp2-spec.md), [Propuestas CP2](../2026-11-27-onboarding-v4-proposal-review/cp2-spec.md). Se conservan asignación individual, archivadas actuales y permisos de servidor.
- Diseño: [wireframe](design/wireframe.html) y [diagrama](design/flow.svg), con datos sintéticos; ajuste de selectores existentes solicitado explícitamente, sin flujo contractual nuevo.

## Escalamiento

La clasificación inicial Contrato se acotó tras revisar la API/CP2 existente: los datos y las operaciones necesarias ya están disponibles y no cambian.

- [x] Una sola capa.
- [x] Sin cambio de contrato (API/OpenAPI, eventos, payloads).
- [x] Sin cambio de esquema ni migraciones.
- [x] Sin auth, autorizacion, datos sensibles ni superficie externa nueva.
- [x] Sin dependencias nuevas.
- [x] Sin decision que amerite ADR.
- [x] Menos de 2 dias.

## Checklist (tests primero)

- [x] T01-test: reproducir opciones incorrectas de área, vacío, multiarea y responsable histórico mediante render real; falla por candidatos ajenos/sin membresía.
- [x] T01-impl: centralizar filtro y opciones dentro de módulos de frontend; pruebas de render pasan.
- [x] T02-test: reproducir cambio dependiente en preguntas/popup, preservación selectiva, borrador/poll y payload guardado en navegador local; falla por mezcla de opciones o selección.
- [x] T02-impl: integrar la misma regla en ambos lugares, respetar guardado explícito y borradores; browser PASS.
- [x] Validación: `npm run check:v4`, `npm run test:v4`, wireframes escritorio/móvil y gobierno estricto FTD.

## Evidencia

| Tarea | Fase | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | `node --test test/v4-question-workspace-ui.test.js` | 10 pasan y 4 fallan: se incluyen personas sin área/ajenas; falta estado vacío y etiqueta individual. Salida: `unit-red.txt`. |
| T01 | GREEN | `node --test test/v4-question-workspace-ui.test.js` | 14 pruebas aprobadas; `unit-green.txt`. |
| T02 | RED | `node --test test/v4-area-assignees-browser.test.js` | Falla porque QA incluye persona sin área; `evidence/browser-red.txt`. |
| T02 | GREEN | `node --test test/v4-area-assignees-browser.test.js` | Flujo real de app y módulo popup aprobado con cambios, borradores, polling y payload de guardado; `evidence/browser-green.txt`. |
| T02-bandeja | RED | `node --test test/v4-area-assignees-browser.test.js` | Falta acción para elegir bandeja cuando solo queda opción vacía y responsable anterior incompatible; `evidence/browser-inbox-red.txt`. |
| T02-bandeja | GREEN | `node --test test/v4-area-assignees-browser.test.js` | Preguntas y popup permiten elección local explícita de bandeja y guardado posterior; `evidence/browser-inbox-green.txt`. |
| Regresión inicial | PASS | `npm run check:v4` y `npm run test:v4` | Sintaxis válida, 335 pruebas aprobadas antes de la corrección adicional de bandeja. Validación final de release separada. |
| Release final | GREEN | `npm run check:v4` y `npm run test:v4` en checkout aislado | Sintaxis PASS; 335 pruebas aprobadas, 0 fallos, 0 omitidas, incluyendo bandeja. Ver `evidence/release-*.txt`. |
| Gobierno | PASS | `verify-governance.sh` con perfil del producto y `--feature --strict` | Exit 0; estructura FTD, claridad y evidencia válidas; `evidence/governance.txt`. |
| Publicación | PASS | Prepare/cutover aislado y lectura HTTP pública | Release `e49d9271b0c39efe78526eebc01efb943f6f32d5` healthy; 6 comprobaciones públicas, 3 assets exactos; datos/config/extractor/servicios previos conservados. |
| Diseño | PASS | `node work/features/2026-12-01-onboarding-v4-area-assignees/design/render.mjs` | 12 comprobaciones de presentación y 26 interacciones aprobadas a 1280/390; sin HTTP externo. Capturas inspeccionadas. |

Excepcion TDD: documentación y wireframes se validan visualmente; el código productivo sigue RED→GREEN.

## TRUST 5 (alcance FTD)

- [x] Tested: evidencia RED→GREEN y regresión proporcional en verde.
- [x] Readable: filtro compartido y textos breves en español.
- [x] Unified: selectores nativos y patrones de borrador/guardado existentes.
- [x] Secured: lista exclusivamente `team.eligibleActors`; sin ampliar permisos ni exponer identidades adicionales; pruebas sintéticas.
- [x] Trackable: alcance, evidencia, rutas y limitaciones registrados aquí.

## Revisión independiente

Un hallazgo P2 corregido con RED→GREEN: área sin candidatos + responsable incompatible mostraba bandeja ya seleccionada, sin evento change que habilitara Guardar. Se añadió «Dejar en la bandeja del área», únicamente como elección local explícita; la persistencia sigue requiriendo Guardar. Resto de borradores, foco, permisos, escape y recuperación revisados sin hallazgos materiales.

## Uso

1. Elige Área responsable. Persona responsable muestra solo integrantes elegibles de esa área.
2. Si cambias de área, una persona compartida se conserva; una incompatible se limpia en tu borrador.
3. Elige persona o Bandeja del área y pulsa Guardar asignación. Sin área permite asignación individual.
4. Si aparece un responsable anterior no disponible, corrige la selección o usa Dejar en la bandeja del área antes de guardar.
5. Si falta una persona, verifica su área en Equipo y el acceso previo al requerimiento.

## Siguiente

Publicado y verificado. Recargar V4 para usar el selector filtrado. Sin trabajo pendiente de esta corrección; el paquete SharePoint/CRUD permanece separado en revisión.

## Publicación

Publicado 2026-12-01 12:50 (America/Cancun), commit `e49d9271b0c39efe78526eebc01efb943f6f32d5`, rama aislada `fix/v4-area-assignees-20261201`. Ver [recibo](evidence/deployment.json), [verificación pública](evidence/public-smoke.json) y [detalle](publication.md). No se modificaron expedientes reales durante las pruebas.
