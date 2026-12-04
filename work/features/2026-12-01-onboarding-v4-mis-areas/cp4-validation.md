# Validation (CP4)

**Status:** validada — acta UAT del PO registrada (2026-12-04); revisión de seguridad independiente hecha antes de publicar. Pendiente humano: ratificación de CP1/CP2.
**Feature:** onboarding-v4-mis-areas
**Date:** 2026-12-01
**Plan:** `cp3-implementation-plan.md`

## Evidencia TDD (RED → GREEN)

Comandos: `node --test <archivo>`, `npm run test:people`, `npm run test:v4`, `npm run check:v4`,
`npm run check:people`, `python3 -I test-support/<archivo>.py`.

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| T01/T02/T03 + conflicto (People self) | RED | `node --test test/people-self-areas.test.js` | `AssertionError: 403 !== 200` en el primer GET `/api/self` (ruta inexistente; caía en el gate de roles) |
| T01/T02/T03 + conflicto | GREEN | `node --test test/people-v4-self-areas.test.js` (renombrado para entrar al glob de `test:people`) | `pass 1, fail 0` |
| T04 (lógica onboarding/selección/payloads) | RED | `node --test test/v4-my-areas-unit.test.js` | `ERR_MODULE_NOT_FOUND … my-areas.js` (módulo nuevo inexistente) |
| T04 | GREEN | idem | `tests 3, pass 3, fail 0` |
| T05 (navegador: wizard, reglas, defer, menú, editor, sin binding) | GREEN | `node --test test/v4-my-areas-browser.test.js` | `pass 1`. Su RED lo cubre T04 (la UI no existía mientras T04 estaba en rojo) |
| T06/T07 (contrato de chat `teamAreas`) | GREEN | `node --test test/v4-chat-my-areas.test.js` | `tests 3, pass 3`; seis variantes inválidas fallan cerrado con `invalid-output` y no se guarda ninguna propuesta; `ask` nunca propone |
| T06/T07 | Excepción TDD declarada | — | `Excepcion TDD: exploración de contrato`: la implementación precedió a la prueba; la prueba quedó en la suite |
| T08 (conflicto de revisión) | GREEN | `test/people-v4-self-areas.test.js` | `409` con revisión obsoleta, sin éxito falso |
| **Bug UAT: identidad inalcanzable a 390px** | RED | `node --test test/v4-my-areas-browser.test.js` | `AssertionError: identity toggle reachable at 390px`: la regla móvil `.sidebar .identity{display:none}` ocultaba el bloque |
| Bug UAT 390px | GREEN | idem | `✔ my-areas browser flow…`; avatar arriba a la derecha y menú visible (capturas `my-areas-identity-mobile.png` y `my-areas-menu-mobile.png`) |
| TRUST 5 obs. 3 (catálogo expuesto sin binding) | RED | `node --test test/people-v4-self-areas.test.js` | `actual: [{product},{qa}] expected: []` |
| TRUST 5 obs. 3 y 7 (defer sobre completado) | GREEN | idem | `✔`. El RED de la obs. 7 no se observó por separado porque la obs. 3 detuvo antes la prueba |
| Fallo de publicación (`projection.status:'pending'`) | GREEN (cobertura) | idem | con el directorio de proyección inutilizado: `200`, `projection.status:'pending'` y la membresía queda guardada en People. Ya funcionaba; la prueba agrega la cobertura que faltaba |
| TRUST 5 obs. 1 (propuesta de áreas obsoleta tras editar la ficha) | RED | `node --test test/v4-chat-my-areas.test.js` | `actual: 'obsolete'` |
| TRUST 5 obs. 1 | GREEN | idem | `tests 3, pass 3` |
| TRUST 5 obs. 4 (foco inicial, flechas, Escape) | RED | `node --test test/v4-my-areas-browser.test.js` | `Browser wait: initial focus on first area` |
| TRUST 5 obs. 4 | GREEN | idem | `✔`: foco en la primera área, ArrowDown recorre el menú, Escape lo cierra y devuelve el foco al botón |
| Broker Hermes (`team`/`teamAreas`) | GREEN (cobertura) | `python3 -I test-support/v4_team_areas_broker_test.py` | `team-areas-broker: PASS`: `team` opcional con forma estricta; `teamAreas` pasa en `propose`, se descarta en `ask`, y se rechaza si trae persona o tipos inválidos |
| Contrato del runtime (regresión) | GREEN | `python3 -I test-support/v4_runtime_contract_test.py` | `runtime-contract`, `documentary-read-and-restart` y `bounded-sse-metadata`: PASS |
| Suites completas | GREEN | `npm run check:v4`, `npm run check:people`, `npm run test:people`, `npm run test:v4` | OK · OK · `27/27` · `362/362` |
| `npm test` (repo completo) | Bloqueado por el entorno | TRUST 5 | Se cuelga en `people-browser`, `v3-continuity-browser`, `v3-documentary-browser` y `v3-identity-browser`: lanzan el binario `chromium`, que no existe en este macOS (sí existe Google Chrome). Es previo y ajeno a esta feature: 72 pruebas pasaron y ninguna falló antes del bloqueo |

## UAT ESC-09: evidencia automatizada

Ejecutada con navegador real (Chrome headless) y datos sintéticos (`example.invalid`). Capturas en `evidence/uat/`:

| Captura | Qué demuestra |
|---|---|
| `my-areas-wizard-desktop.png` | Modal «Bienvenido» a 1440px, sin áreas archivadas |
| `my-areas-wizard-mobile.png` | Modal a 390px sin desbordamiento horizontal (`scrollWidth === 390`) |
| `my-areas-menu-desktop.png` | Menú del nombre: nombre, correo, «Mis áreas», «Cerrar sesión» |
| `my-areas-menu-mobile.png` | Menú a 390px, alcanzable y sin desbordamiento |
| `my-areas-identity-mobile.png` | Avatar compacto arriba a la derecha a 390px |

Pruebas de teclado automatizadas: el foco entra al diálogo en la primera área y Tab nunca llega al fondo (el `<dialog>` nativo pasa por la ventana y vuelve al diálogo). En el menú, ArrowDown recorre las opciones y Escape lo cierra y devuelve el foco.

## Acta UAT del PO

- **Fecha:** 2026-12-04
- **Quién (rol):** solicitante, responsable del producto (PO)
- **Ambiente:** producción `https://iamobilityappsinc.com/dashboard/onboarding-v4/` (release `8ffcffd`, que incluye `7d097f4` y «Configurar áreas» `72ec3b1`)
- **Recorrido pedido:** nombre → «Mis áreas» → «⚙ Configurar áreas» → marcar o quitar un área → «Aplicar» → «Guardar».
- **Resultado:** Aceptada.
- **Cita y canal:** «acta OK» — conversación con el agente (Claude Code), 2026-12-04, después de recibir la lista de pruebas.

## Decisiones registradas durante la implementación (visibles para el PO)

1. **Aplicación de la propuesta del agente (Q-06):** «Aplicar en mis áreas» llama a People (`person.areas.self`) con la sesión de la persona. El recibo auditable es el historial de People. El estado `applied-self` de la tarjeta es local: al recargar, la propuesta vuelve a verse «Por revisar» (limitación de v1, documentada en el manual).
2. **Payload a Hermes:** `chat-service` añade `team` (áreas activas y membresía propia, solo lectura). El broker lo valida como opcional. No se agregaron herramientas al worker.
3. **Una propuesta de áreas no mezcla operaciones de la ficha.** Además, editar la ficha ya no vuelve obsoleta esa propuesta (obs. 1).
4. **Endurecimientos alineados con los AC aceptados** (no amplían el alcance):
   - Sin binding, `GET /api/self` devuelve el catálogo vacío (AC-06: falla cerrado).
   - «Ahora no» sobre un onboarding ya completado responde 409 (AC-04).
5. **Arreglo móvil:** a ≤720px el nombre aparece como avatar arriba a la derecha. Antes V4 ocultaba ese bloque en móvil y AC-10 no se cumplía.
6. **Perfil Hermes completo (REQ-010):** se actualizaron `AGENTS.md`, `SOUL.md`, el skill `v4-proposal-apply` y las instrucciones del broker. El `profileRevision` cambia al desplegar; ninguna prueba fija esos hashes.

## Revisión independiente de seguridad (2026-12-01, previa a publicar)

Agente Security Engineer, solo lectura, con reproducción sintética en `/tmp`. Sin hallazgos altos. Verificado sin problemas: IDOR / edición de terceros, CSRF (Origin heredado: 403 con Origin ajeno o ausente), inyección de prompt hacia terceros, XSS y exposición de datos.

| Hallazgo | Severidad | Estado |
|---|---|---|
| **M1.** La membresía de área funciona como permiso. Para reclamar una pregunta basta pertenecer a su área (`question-workflow.js:43`) y quien la reclama puede confirmarla. Con el autoservicio, una persona puede asignarse cualquier área y decidir preguntas sin dueño de esa área. Una persona con `enabled:false` también puede hacerlo, porque la proyección ignora `enabled`. | Media | Resuelta con el plan a (v3, publicada el 2026-12-02); **reabierta como riesgo aceptado por el PO en v4** («todos pueden configurar sus areas solo la de ellos») |
| B1. Sin límite de frecuencia: el historial crece y las escrituras repetidas provocan 409 al coordinador. | Baja | Backlog |
| B2. Aplicar desde el chat lee la revisión vigente justo antes del POST (sin control optimista frente a lo que la persona vio), y el estado «aplicada» es solo del cliente. | Baja | Backlog |
| B3. «Ahora no» crea un registro de persona si no existía. | Baja | Backlog |

Opciones para M1, a decidir por el PO:
- (a) rechazar el autoservicio si la persona está deshabilitada y permitir solo **quitar** áreas o **agregar** las que el coordinador aprobó;
- (b) que agregar un área nueva quede «pendiente de aprobación del coordinador», mientras quitar o cambiar la principal entre las propias es inmediato;
- (c) mantener el autoservicio libre, desacoplar `claim`/`confirm` de la membresía autodeclarada y bloquear siempre a deshabilitados;
- (d) aceptar el riesgo tal cual, por ser un equipo interno de confianza, y bloquear al menos a los deshabilitados.

### Resolución de M1 (plan a): RED → GREEN

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| People: solo áreas asignadas, deshabilitados bloqueados, sin registros fantasma | RED | `node --test test/people-v4-self-areas.test.js` | el catálogo devolvía `['product','qa','backend']` (incluía áreas no asignadas) |
| People | GREEN | idem y `npm run test:people` | `✔` y `27/27` |
| UI: confirmar asignadas, aviso sin áreas | RED | `node --test test/v4-my-areas-unit.test.js` | `✖ onboarding decision (plan a)…` |
| UI | GREEN | idem y `node --test test/v4-my-areas-browser.test.js` | `pass 3`; navegador `✔` (precargadas, Backend nunca ofrecida, área quitada no re-agregable, aviso para Dana sin áreas, sin registro fantasma) |
| Chat: Hermes solo entre áreas propias | RED | `node --test test/v4-chat-my-areas.test.js` | catálogo con Backend y propuesta `['product','backend']` aceptada |
| Chat | GREEN | idem | `pass 3, fail 0` |
| Manual interactivo actualizado | RED → GREEN | `validate-manual.mjs` | `sim: asignadas precargadas` → `PASS, checks 23` |

Hallazgos bajos B1–B3: B3 («Ahora no» sin áreas crea un registro) queda resuelto por el plan a (409 sin registro). B1 y B2 siguen en el backlog.

### v4: «Configurar áreas» para todos (decisión del PO, 2026-12-02): RED → GREEN

| Par | Fase | Comando | Salida observada |
|---|---|---|---|
| People: catálogo con todas las áreas activas; agregar cualquier área propia; sin registro al posponer sin áreas | RED | `node --test test/people-v4-self-areas.test.js` | `actual: ['product','qa']` (el catálogo aún era solo el asignado) |
| People | GREEN | idem y `npm run test:people` | `✔` y `27/27` |
| UI: `select` sin áreas, `applyConfiguration` | RED | `node --test test/v4-my-areas-unit.test.js` | `does not provide an export named 'applyConfiguration'` |
| UI | GREEN | idem y `node --test test/v4-my-areas-browser.test.js` | `pass 4`; navegador `✔`: ventana con todas las áreas activas, buscador, Escape cierra solo la ventana, agregar y quitar, re-agregar, Dana sin áreas recibe la ventana al entrar, «Ahora no» sin registro, nueva sesión, guardado |
| Manual | RED → GREEN | `validate-manual.mjs` | `sim: cualquier área activa seleccionable` → `PASS 23` |

**Riesgo aceptado (M1):** cualquier persona vinculada y habilitada puede agregarse a cualquier área activa y, con ello, reclamar y confirmar preguntas sin dueño de esa área. Mitigaciones vigentes: solo sus propias áreas, binding de sesión, deshabilitados bloqueados, auditoría en el historial de People (`person.areas.self`), y Hermes limitado a las áreas actuales.

## Riesgos aceptados / backlog

- **Obs. 2 de TRUST 5:** `PeopleV4Directory.links()` invalida todos los vínculos si uno solo apunta a una persona ausente de la copia Azure. Desde este cambio, eso también deja a todo el equipo con 503 en «Mis áreas» (falla cerrado). Se mantiene el diseño heredado (historia Equipo) y se registra como mejora.
- Obs. 6 (un área archivada que la persona ya tenía se retira al guardar): coherente con AC-02 y documentada en el manual.

## Gate CP4

- [x] Pares TDD con RED/GREEN o excepción declarada.
- [x] `npm run test:v4` 362/362, `npm run test:people` 27/27, checks y pruebas Python en verde.
- [x] Observaciones de TRUST 5 resueltas (1, 3, 4, 5, 7) o registradas como riesgo (2, 6).
- [x] Evidencia UAT automatizada: escritorio, 390px y teclado.
- [x] Acta UAT del PO (2026-12-04, «acta OK»).
- [x] Revisión independiente de seguridad previa a publicar (M1 resuelto con el plan a; B1 y B2 en el backlog).
- [x] Publicado y verificado en producción el 2026-12-02 (`publication.md`).
