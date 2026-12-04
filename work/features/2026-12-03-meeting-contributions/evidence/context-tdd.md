# Evidencia CTX · implementación local

Fecha: 2026-12-03. CP2 aprobado por el usuario «que sigue apruebo todo»; gate `story-gate-approved.txt`: LISTA. Fixtures sintéticos, directorios temporales eliminados; ninguna llamada remota ni dato productivo.

| Par | Fase | Comando | Resultado observado |
|---|---|---|---|
| CTX-01..07 | RED | `node --test test/v4-meeting-context.test.js` | 0/6 pasan, exit 1. Aserciones: acción context-profile no admitida; coverageSummary inexistente; reemplazo fallido deja activeVersion=2 en vez de 1. |
| CTX-01..07 | GREEN | Mismo comando | 6/6 pasan, exit 0. Perfil, hashes legacy, roles/referencias, fuente citable, cobertura y promoción parcial. |
| CTX-09..11 | RED | `node --test test/v4-meeting-context-findings.test.js` | 0/3 pasan, exit 1. Aserción export ContextFindingsService undefined; import ausente capturado para alcanzar aserción. |
| CTX-09..11 | GREEN | Mismo comando | 3/3 pasan. Respuesta borrador no resuelve; confirmación sí; target modificado vuelve stale; replay/ACL; aristas explícitas. |
| CTX-03/12 | RED | `node --test test/v4-meeting-context-ui.test.js` | 0/2 pasan: ruta profile devuelve false y renderContextProfile no implementado. |
| CTX-03/12 | GREEN | Mismo comando | 2/2 pasan: rutas profile/findings/promote; escape HTML y ausencia de diagnóstico diferenciada. |
| CTX-07 UI | RED | Mismo comando con test candidata | 2/3 pasan: falta v2 candidata y acción de aceptación parcial. |
| CTX-07 UI | GREEN | Mismo comando | 3/3 pasan con versión efectiva/candidata separadas y aceptación explícita. |
| Regresión | GREEN | `node --test test/v4-meeting-context*.test.js test/v4-context-ui.test.js test/v4-case-brief.test.js test/v4-context-files.test.js test/v4-context-graph.test.js test/v4-context-http.test.js test/v4-context-edit-delete-http.test.js` | 54/54 pasan, exit 0 (2902 ms). HTTP sintético, almacenamiento/extracción, grafo y renders. |

Ajuste de pruebas anteriores por contrato aprobado §5: dos expectativas exigían promoción inmediata al reservar reemplazo. Ahora comprueban efectiva anterior en respuesta queued y promoción solo después de drain exitoso; no se cambiaron expectativas para ocultar un fallo. Se conserva selección histórica explícita previa, pero la candidata pending no puede elegirse antes de promoción. Un primer ensayo RED suspendió su cleanup por extractor diferido; el fixture se ajustó para completar el extractor antes de afirmar sobre la proyección capturada y se repitió RED hasta exit 1 normal.

Integración pendiente del root: instanciar ContextProfileService y ContextFindingsService con catálogo/users, pasar `profileService` y `findingsService` a handleContextRoutes; findings recibe `graphService`. UI `createContextProfileWorkspace({request,onCaseChanged,notice})`, `.update(view,mount)` antes de fuentes, `.refresh()`, `.destroy()`. Las callbacks onChanged deben regenerar brief y avisar chat.sourceChanged. No se ejecutó UAT humana ni Microsoft real; el gate final compartido corresponde al root.

## Ampliación DOC y revisión final · 2026-12-04

| Par | Fase | Comando | Resultado observado |
|---|---|---|---|
| DOC-01..05 | RED | `node --test test/v4-meeting-context-documents.test.js` | 0/6 pasan; aserción DocumentConnectionService undefined. Módulo ausente capturado para alcanzar aserción, sin fallo de importación. |
| DOC-01..05 | GREEN | Mismo comando | 6/6 pasan: default disabled, cuenta verificada, callback de un uso, cifrado privado, intención reanudable, parcial y login HTML sin evidencia. |
| DOC rutas/UI | RED | Mismo comando ampliado | 8/9 pasan: falta export del handler; cancelación de fuente/disconnect ya pasan. |
| DOC rutas/UI | GREEN | Mismo comando | 9/9 pasan; rutas y estado disabled sin campo de tokens. |
| DOC replay | RED | Mismo comando ampliado | 9/10 pasan; repetir disconnect viejo deja desconectada una sesión autorizada después. |
| DOC replay | GREEN | Mismo comando | 10/10 pasan; recibo de desconexión no cancela una autorización posterior. |
| CTX candidatas | RED | `node --test test/v4-meeting-context.test.js` | 6/7 pasan; una candidata reemplazada por otra aún podía seleccionarse mientras extraía. |
| CTX candidatas | GREEN | Mismo comando | 7/7 pasan; solo versión promovida pasa a evidencia efectiva. Selecciones históricas previamente promovidas se conservan. |
| DOC reconexión | RED | `node --test test/v4-meeting-context-documents.test.js` | 10/11 pasan; 401 remoto seguía mostrando connected. |
| DOC reconexión | GREEN | Mismo comando | 11/11 pasan; expired + awaiting-connection y reanudación solo tras callback verificado. |
| DOC sin fallback | RED | Mismo comando ampliado | 11/12 pasan; captura pública de una fuente Microsoft privada no rechazaba. |
| DOC sin fallback | GREEN | Mismo comando | 12/12 pasan; captura/reemplazo público rechaza document-connection-required y no llama al lector público. |
| CSP | RED | Suite integrada del root, `integration-tests-second.txt` | Chrome detecta atributos inline style en nuevo perfil. |
| CSP | GREEN | `node --test test/v4-meeting-context-ui.test.js` y browser abajo | Clases CSS existentes/externas; sin inline styles ni relajación CSP. |
| Regresión | GREEN | `node --test test/v4-meeting-context.test.js test/v4-meeting-context-findings.test.js test/v4-meeting-context-ui.test.js test/v4-meeting-context-documents.test.js test/v4-context-files.test.js test/v4-context-dependencies.test.js test/v4-context-recovery.test.js test/v4-context-graph.test.js test/v4-case-brief.test.js test/v4-knowledge-catalog.test.js` | 64/64 pasan antes del último caso sin fallback; después DOC+UI+UI legacy 26/26 pasan. |
| Browser integrado | GREEN | `V4_CONTEXT_PROFILE_SCREENSHOTS=work/features/2026-12-03-meeting-contributions/evidence node --test test/v4-meeting-context-browser.test.js` | 1/1, 891 ms: guarda perfil, 409 conserva borrador y permite guardar de nuevo, Microsoft disabled, sin overflow a 1440/390px ni errores CSP/JavaScript. |

Capturas sintéticas revisadas visualmente: `context-profile-desktop.png`, `context-profile-mobile.png`, `document-connection-mobile.png`. La guía inicial se cerró para comprobar los campos; formulario apilado y tarjeta disabled legibles. Ajustes de espaciado CSS: excepción TDD visual, respaldada por captura y ausencia de overflow.

La suite documental usa un provider sintético con operaciones de servidor inyectadas. No existe cliente Graph/OIDC de producción incorporado ni se ha autorizado tenant, app o scopes. `documentConnectionOptions` sin provider/llave/hosts/callback válidos permanece disabled. Las comprobaciones criptográficas OIDC y la descarga Graph segura son obligaciones del provider que debe aprobarse/configurarse antes de activar; esta prueba no sustituye su UAT.

Regresión final tras impedir fallback público Microsoft: `node --test test/v4-context-files.test.js test/v4-context-edit-delete-http.test.js test/v4-meeting-context-documents.test.js` → **34/34 PASS**, exit 0, 424 ms. No quedan fallos observados en el dominio local. Governance/TRUST 5 integrados y cierre global siguen en manos del coordinador.
