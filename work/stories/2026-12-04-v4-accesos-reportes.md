# Historia Enriquecida: Accesos a reportes publicados y panel para gestionarlos

**Readiness:** LISTA
**ID:** HU-V4-REPORT-ACCESS
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Claude Code
**Fecha:** 2026-12-04
**Version:** v1

## 1. Resumen Ejecutivo

Hoy un reporte de descubrimiento publicado solo lo abre quien está dado de alta en V4 y además
tiene relación con el caso (D-10 de la feature 2026-12-04-v4-reporte-cliente-y-progreso). El PO
pide que lo vea cualquier persona de la organización que entre con su login corporativo de
Azure, y un panel con alta, consulta, cambio y baja para restringir reportes concretos. Desde el
mismo panel debe poder generarse el link seguro para personas externas (ya existe: firmado, con
caducidad, revocable, versión congelada; ADR-013).

## 2. Historia

Como administrador o coordinador de V4, quiero que los reportes publicados sean visibles para
toda la organización por defecto y poder restringir cualquiera a una lista de personas, además de
compartirlo con externos con un link seguro, para que la información llegue a quien la necesita
sin dar de alta a cada persona en V4.

Éxito observable: una cuenta de la organización sin alta en V4 abre un reporte con política
«Toda la organización»; no abre uno «Solo personas autorizadas» si no está en la lista; los
cambios quedan en el historial del panel.

## 3. Insumos Recibidos

| Insumo | Existe | Referencia | Acción |
|---|---|---|---|
| Solicitud | Sí | Sesión Claude Code 2026-12-04 (citas en sección 22 y Q-01..Q-03) | Usar |
| Diseño | No | — | Wireframe textual en sección 9 (Propuesto IA) |
| Criterios | No | — | Propuestos en sección 11 |
| Datos de prueba | No | — | Simulados en sección 13 |
| Link para externos | Sí | `src/onboarding-v4/discovery-shares.js`, ADR-013 | Reusar |

### Fuentes De Contexto

| Fuente | Rama / commit | Uso |
|---|---|---|
| dashboardma (workspace) | `release/v4-base-20261204` @ 7f4cb3b (en producción 9c7c93a) | `server.js` ruta de reporte publicado, `discovery-report.js#readPublished`, `discovery-shares.js`, `src/auth.js` |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Base | Riesgo |
|---|---|---|---|
| Hecho | El login corporativo es de un solo tenant; la sesión guarda `tid`, `oid`, nombre y correo (`src/auth.js`) | Código | — |
| Hecho | Los invitados B2B del tenant también obtienen sesión con el mismo `tid` | Comportamiento de Entra ID de un solo tenant | Sin filtro adicional, verían los reportes |
| Hecho | La ruta del reporte publicado responde 403 «Identidad sin asignación V4» a quien no está en las identidades V4 | `server.js` | — |
| Hecho | El tablero de asignación dentro del reporte usa la API de V4 (requiere alta en V4) | `assignment-boards.js` | Un lector sin alta no puede usar el tablero |
| Supuesto | Los miembros de la organización tienen correo de dominios corporativos y los invitados no | Práctica habitual de Entra ID | Si un invitado tuviera correo corporativo, entraría (Q-04) |

## 5. Alcance

**Incluye:**
- Política por reporte (por caso; aplica a todas sus versiones y a su alias numérico): «Toda la organización» (por defecto) o «Solo personas autorizadas».
- Panel «Accesos a reportes» en V4 para administradores y coordinadores: lista, detalle, cambio de política, alta y baja de personas autorizadas, historial.
- Desde el panel: crear, listar y revocar links seguros para externos (servicio existente).
- Lectores de la organización sin alta en V4: ven el reporte; el tablero se muestra solo lectura o no disponible.

**No incluye:**
- Cambiar el login corporativo compartido (`src/auth.js`) ni pedir claims nuevos a Entra.
- Acceso de invitados externos de Azure (se resuelve con el link seguro).
- Permisos sobre el caso V4 en sí (edición, preguntas, planeación): no cambian.

## 6. Usuarios, Roles Y Permisos

| Rol | Puede |
|---|---|
| Cuenta de la organización (tenant corporativo + dominio corporativo), con o sin alta en V4 | Ver reportes con política «Toda la organización» |
| Persona autorizada (alta en V4, en la lista del reporte) | Ver reportes restringidos |
| Administrador de V4 o coordinador | Todo lo anterior; ver siempre todos los reportes; usar el panel; crear y revocar links externos |
| Invitado externo del tenant / cuenta de otro tenant | Nada; solo vía link seguro |

## 7. Flujos

1. **Abrir reporte (organización):** la persona abre `/dashboard/enrich/{n}/` → sin sesión, va al login → con sesión de la organización y política «Toda la organización» → ve el reporte.
2. **Restringir:** un administrador abre «Accesos a reportes», elige el reporte, cambia a «Solo personas autorizadas», agrega personas y guarda; queda en el historial.
3. **Abrir reporte restringido:** persona fuera de la lista → página «No tienes acceso a este reporte» (403), sin revelar contenido.
4. **Compartir con externo:** desde el detalle del reporte en el panel, «Crear link» con días de vigencia (1–90) → se muestra una sola vez → aparece en la lista con «Revocar».

## 8. Reglas De Negocio

| ID | Regla |
|---|---|
| BR-01 | Por defecto, todo reporte publicado (incluidos los anteriores a esta entrega) tiene política «Toda la organización». |
| BR-02 | «Organización» = sesión corporativa válida cuyo `tid` es el tenant configurado y cuyo correo termina en un dominio de la lista privada de dominios corporativos. |
| BR-03 | Con «Solo personas autorizadas», ven el reporte: personas de la lista, administradores de V4 y coordinadores. |
| BR-04 | La política es por caso y cubre todas sus versiones y su alias numérico. |
| BR-05 | Solo administradores de V4 y coordinadores usan el panel; cada cambio exige la revisión vigente (sin sobrescrituras concurrentes) y se registra con persona, fecha, antes y después. |
| BR-06 | La lista de personas autorizadas se elige entre las identidades V4; no se guardan correos. |
| BR-07 | Los links externos siguen ADR-013 (firmados, caducidad 1–90 días, revocables, versión congelada, sin correos en la versión del cliente). |
| BR-08 | Un caso eliminado deja de servir su reporte (410), como hoy. |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe propuesto en este documento (Propuesto IA), aprobado por el PO con la v1

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| Lista «Accesos a reportes» | Si | carga, vacío, error, éxito | — |
| Detalle de acceso (panel lateral) | Si | carga, error de concurrencia, éxito | Reusa el bloque de links existente |
| Página 403 del reporte | Si | error | Sin contenido del reporte |

Wireframe:

- **Entrada:** botón «Accesos a reportes» en la cabecera de V4, visible solo para administradores y coordinadores.
- **Lista:** buscador; columnas Requerimiento, N.º Azure, Última versión, Publicado, Acceso (chip «Toda la organización» / «Solo autorizados (n)»), Links activos.
- **Detalle (panel lateral):** radio de acceso con las dos opciones; selector de personas (identidades V4, con búsqueda) que aparece solo con «Solo autorizados»; botones «Guardar» y «Cancelar»; sección «Compartir con externos» (el mismo bloque que ya existe en la pestaña Reporte); sección «Historial».
- **Mensajes:** «Guardado.» / «Otra persona cambió este acceso; recarga para ver la versión vigente.» / página 403 «No tienes acceso a este reporte. Pide acceso a un administrador o coordinador de V4.»
- **Estados:** cargando, vacío («Aún no hay reportes publicados»), error de red con reintento.

## 10. Datos, Contratos E Integraciones

- Archivo privado nuevo en el volumen de datos: `report-access/policies.json` (schema `onboarding.v4.report-access.v1`): por `caseId` → `{mode:'org'|'restricted', actorIds:[], revision, updatedAt, updatedBy}` e historial; permisos de archivo 600.
- Configuración privada nueva: dominios corporativos (`V4_ORG_EMAIL_DOMAINS`) y tenant (`V4_ORG_TENANT_ID`, o el `AZURE_TENANT_ID` ya existente). Nada de esto se versiona en Git con valores reales.
- API nueva (solo admins/coordinadores): `GET /api/report-access`, `GET /api/report-access/{caseId}`, `POST /api/report-access/{caseId}` (con `expectedRevision`); reusa `/api/cases/{id}/discovery-shares`.
- La API nunca devuelve correos (NFR-06 vigente).

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Proporcionado | Dado un reporte publicado sin política explícita, cuando lo abre una cuenta de la organización sin alta en V4, entonces ve el reporte (200) | positivo | Aceptado | |
| AC-02 | Propuesto IA | Dado un reporte con política «Toda la organización», cuando lo abre una sesión del tenant con correo de dominio no corporativo (invitado), entonces recibe 403 sin contenido del reporte | negativo | Aceptado | |
| AC-03 | Propuesto IA | Dado un reporte, cuando se abre sin sesión, entonces redirige al login corporativo | negativo | Aceptado | |
| AC-04 | Proporcionado | Dado un reporte «Solo personas autorizadas», cuando lo abre una persona de la lista, entonces lo ve; cuando lo abre una cuenta de la organización fuera de la lista, entonces recibe 403 | positivo/negativo | Aceptado | |
| AC-05 | Propuesto IA | Dado un reporte restringido, cuando lo abre un administrador de V4 o un coordinador que no está en la lista, entonces lo ve | borde | Aceptado | |
| AC-06 | Proporcionado | Dado un administrador o coordinador, cuando abre «Accesos a reportes», entonces ve todos los reportes publicados con su política y número de links activos; una persona sin esos roles no ve la entrada y la API le responde 403 | positivo/negativo | Aceptado | |
| AC-07 | Proporcionado | Dado el detalle de un reporte, cuando cambia a «Solo personas autorizadas», agrega/quita personas y guarda, entonces la política se aplica de inmediato y el historial muestra quién, cuándo, antes y después | positivo | Aceptado | |
| AC-08 | Propuesto IA | Dado que dos personas editan el mismo acceso, cuando la segunda guarda con una revisión vieja, entonces recibe «Otra persona cambió este acceso» y no se pierde el cambio de la primera | borde | Aceptado | |
| AC-09 | Proporcionado | Dado el detalle de un reporte en el panel, cuando un administrador o coordinador crea un link externo, entonces se muestra una sola vez, abre la versión congelada para cliente y puede revocarse desde el mismo panel | positivo | Aceptado | |
| AC-10 | Propuesto IA | Dado un reporte restringido con alias numérico, cuando se abre por `/dashboard/enrich/{n}/` o por cualquier URL de versión, entonces aplica la misma política | borde | Aceptado | |
| AC-11 | Propuesto IA | Dado un lector de la organización sin alta en V4, cuando ve el reporte, entonces el tablero aparece como solo lectura o «no disponible» y no hay errores de script | borde | Aceptado | |
| AC-12 | Propuesto IA | Dado cualquier respuesta de la API del panel, entonces no contiene correos | negativo | Aceptado | |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-03 | positivo | Reporte R1 publicado, sin política | 1. Abrir sin sesión 2. Iniciar sesión como `org-sin-v4` 3. Abrir R1 | 302 al login; luego 200 con el título del reporte | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-02 | AC-02 | negativo | R1 | Abrir como `invitado` | 403, el cuerpo no contiene el título de R1 | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-03 | AC-04, AC-05, AC-10 | positivo/negativo | R2 restringido a `autorizada` | Abrir R2 por alias y por URL de versión como `autorizada`, `org-sin-v4`, `coord`, `admin` | 200, 403, 200, 200 en ambas URL | DS-01, DS-02, DS-03 | integration | Propuesto IA | Aceptado |
| ESC-04 | AC-06, AC-12 | positivo/negativo | R1, R2 | `GET /api/report-access` como `admin` y como `editor-v4` | admin: 2 filas, sin `@`; editor: 403 | DS-01..03 | integration | Propuesto IA | Aceptado |
| ESC-05 | AC-07, AC-08 | positivo/borde | R1 revisión 0 | 1. `coord` restringe R1 a `autorizada` 2. `admin` guarda con revisión 0 | 1: 200 e historial con antes/después 2: 409 | DS-01..03 | integration | Propuesto IA | Aceptado |
| ESC-06 | AC-06, AC-07, AC-09, AC-11 | UAT | Ambiente local con DS-01..03 | 1. Entrar como `coord` 2. Abrir «Accesos a reportes» 3. Restringir R1 4. Crear link de 7 días 5. Abrirlo en ventana privada 6. Revocarlo 7. Entrar como `org-sin-v4` y abrir R2 | Todo visible y coherente; link revocado da 410 (ADR-013); R2 visible con tablero no editable | DS-01..03 | e2e + UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Reportes publicados | Simulado IA | 2 | BR-01, BR-04; AC-01, AC-04, AC-10 | Si | |
| DS-02 | Sesiones corporativas | Simulado IA | 6 | BR-02, BR-03; AC-01..05 | Si | |
| DS-03 | Políticas | Simulado IA | 1 | BR-03, BR-05; AC-04, AC-07, AC-08 | Si | |

### DS-01 - Reportes publicados

| Reporte | Caso | Alias | Nota |
|---|---|---|---|
| R1 | caso sintético A | `/dashboard/enrich/3675/` | sin política: debe valer «Toda la organización» |
| R2 | caso sintético B | `/dashboard/enrich/3676/` | se restringe en DS-03 |

### DS-02 - Sesiones (tenant de prueba `00000000-0000-4000-8000-000000000001`, dominio corporativo `example.test`)

| Persona | Alta V4 | Rol | Correo | Nota |
|---|---|---|---|---|
| `admin` | Sí | admin V4 | admin@example.test | ve todo, usa panel |
| `coord` | Sí | coordinator | coord@example.test | ve todo, usa panel |
| `editor-v4` | Sí | editor | editor@example.test | no usa panel |
| `autorizada` | Sí | editor | autorizada@example.test | en la lista de R2 |
| `org-sin-v4` | No | — | persona@example.test | organización sin alta |
| `invitado` | No | — | invitado@externo.test | mismo tenant, dominio no corporativo |

### DS-03 - Políticas

| Caso | Modo | Personas | Revisión |
|---|---|---|---|
| B (R2) | restricted | `autorizada` | 1 |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01 | DS-01, DS-02 | cubierto |
| AC-02 | ESC-02 | DS-01, DS-02 | cubierto |
| AC-03 | ESC-01 | DS-01, DS-02 | cubierto |
| AC-04 | ESC-03 | DS-01..03 | cubierto |
| AC-05 | ESC-03 | DS-01..03 | cubierto |
| AC-06 | ESC-04, ESC-06 | DS-01..03 | cubierto |
| AC-07 | ESC-05, ESC-06 | DS-01..03 | cubierto |
| AC-08 | ESC-05 | DS-01..03 | cubierto |
| AC-09 | ESC-06 | DS-01..03 | cubierto |
| AC-10 | ESC-03 | DS-01..03 | cubierto |
| AC-11 | ESC-06 | DS-01..03 | cubierto |
| AC-12 | ESC-04 | DS-01..03 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Seguridad | Ninguna respuesta 403/404 incluye contenido del reporte |
| NFR-02 | Privacidad | La API del panel no devuelve correos; las políticas guardan solo ids V4 |
| NFR-03 | Auditoría | 100 % de los cambios de política con persona, fecha, antes y después |
| NFR-04 | Rendimiento | La lista del panel responde en < 1 s con 200 reportes (fixture) |
| NFR-05 | Accesibilidad | Panel operable con teclado; sin desbordes a 390 px |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** contenido de reportes; identidades V4; los dominios corporativos viven solo en configuración privada.
- **Permisos y abuso:** sin rol admin/coordinador, la API del panel responde 403; las URLs de versión no saltan la política; el link externo sigue sus controles de ADR-013.
- **Casos borde:** reporte legacy sin `schema` (alias numérico); caso eliminado (410); persona quitada de V4 que sigue en una lista (se ignora y el panel la marca «sin alta»); lista restringida vacía (solo admins y coordinadores); dominio con mayúsculas (se normaliza).
- **Mensajes de error al usuario:** los de la sección 9.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Permisos | ¿Quién cuenta como «login de Azure»? | Solo cuentas de la organización | Sobreexposición a invitados | Si | PO | «Solo cuentas de la org, pero acá igual que se pueda generar un link para compartir de forma segura con externos» | Validado |
| Q-02 | Pregunta | Permisos | ¿Quién administra el panel? | Solo admins de V4 | Cambios por más personas | Si | PO | «Admins y coordinadores» | Validado |
| Q-03 | Pregunta | Alcance | ¿Opciones por reporte? | Toda la org o solo autorizados | Complejidad | Si | PO | «Toda la org o solo autorizados» | Validado |
| Q-04 | Supuesto | Seguridad | Para excluir invitados del tenant se exige además dominio corporativo del correo (lista privada), sin tocar el login compartido | Aceptar; alternativa más fuerte (claim `acct` de Entra) cambia el login de todos los dashboards | Un invitado con correo corporativo entraría | Si | PO | Aceptado como recomendado al aprobar v1 («apruebo la historia de accesos v1») | Validado |
| Q-05 | Supuesto | Alcance | El link externo del panel lo pueden crear admins y coordinadores (hoy solo la lista privada `sharers`) | Aceptar, es lo que pide Q-01 «acá» | Más personas pueden compartir fuera | Si | PO | Aceptado como recomendado al aprobar v1 («apruebo la historia de accesos v1») | Validado |
| Q-06 | Supuesto | Alcance | En un reporte restringido, admins y coordinadores siempre lo ven aunque no estén en la lista | Aceptar; evita reportes huérfanos | Un coordinador ve algo que se quiso ocultar | No | PO | Aceptado como recomendado al aprobar v1 («apruebo la historia de accesos v1») | Validado |
| Q-07 | Supuesto | Alcance | Lectores sin alta en V4 ven el tablero solo lectura/no disponible | Aceptar | Expectativa de editar | No | PO | Aceptado como recomendado al aprobar v1 («apruebo la historia de accesos v1») | Validado |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | Lista de dominios corporativos y tenant en configuración privada del servidor | Se cargan en el despliegue; sin ellos la política «org» cae a «solo alta V4» (fallo seguro) | PO / Agente |
| Riesgo | Ampliar acceso expone reportes publicados a toda la organización desde el despliegue | BR-01 es lo pedido; el PO puede restringir antes o justo después | PO |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01..03 | `test/v4-report-access.test.js` (ruta real con sesiones firmadas) | integration | DS-01..03 |
| ESC-04..05 | `test/v4-report-access-api.test.js` | integration | DS-01..03 |
| ESC-06 | `test/v4-report-access-browser.test.js` (Chrome aislado, 1440 y 390 px) | e2e | DS-01..03 |

## 20. Documentacion A Producir

- [ ] Notas de versión y acta de publicación en la feature.
- [ ] Runbook: cómo cargar dominios corporativos y tenant en la configuración privada.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** cambia autorización y superficie de acceso; agrega datos persistentes nuevos.
- **Estimacion gruesa:** M (2–3 días)
- **Siguiente paso:** al quedar LISTA, `scaffold-feature` 2026-12-04-v4-accesos-reportes y TDD.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** responsable del producto (PO)
**Fecha de aprobacion:** 2026-12-04
**Evidencia de aprobacion (cita y canal):** "apruebo la historia de accesos v1" - sesión Claude Code 2026-12-04, después de presentar Q-04..Q-07 con recomendación y pedir esa frase si estaba de acuerdo con todo
**Version aprobada:** v1

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-04 | Creacion | Solicitud del PO en sesión Claude Code |
| v1 | 2026-12-04 | Aprobación del PO; Readiness LISTA | Cita en sección 22 |
| v1 | 2026-12-04 | ESC-06: link revocado da 410, no 404 | Alineación con ADR-013 vigente (D-06 de la feature); sin cambio de alcance |

## 24. Estimacion Para Cotizacion

No aplica: desarrollo interno, no se cotiza.
