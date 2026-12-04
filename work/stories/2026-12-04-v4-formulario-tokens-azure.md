# Historia Enriquecida: Formulario público y seguro para cargar los tokens de Azure

**Readiness:** LISTA
**ID:** HU-V4-AZURE-TOKEN-FORM
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Enriquecido por:** Claude Code
**Fecha:** 2026-12-04
**Version:** v1

## 1. Resumen Ejecutivo

Para activar las dos organizaciones de Azure DevOps (`MobilityAppsInc` y `MobileappsAmerica`), hoy alguien debe entrar al servidor y escribir los tokens en consola. El PO pide un formulario HTML con las instrucciones para obtener el token, que los guarde de forma segura y cuyo link sea público. Decisiones del PO: link público **con código de un solo uso que caduca** y activación **automática** al guardar.

## 2. Historia

Como administrador de V4, quiero generar un link público y temporal con instrucciones para que quien administra Azure cargue los tokens de una o ambas organizaciones, para activar la lectura de Azure sin acceso al servidor y sin que el token quede expuesto.

Éxito observable: con un link vigente se guarda un token válido, V4 muestra los proyectos de esa organización para importar sin reiniciar, y el token no aparece en ninguna respuesta, log ni archivo sin cifrar.

## 3. Insumos Recibidos

| Insumo | Existe | Referencia | Acción |
|---|---|---|---|
| Solicitud | Sí | Sesión Claude Code 2026-12-04: «crea un formulario en html con las instrucciones de donde sacar el token y que se puedan agregar de forma segura y que el link sea publico» | Usar |
| Decisiones | Sí | Misma sesión: «Público con código (Recomendado)», «Automática (Recomendado)» | Usar (Q-01, Q-02) |
| Diseño | No | — | Wireframe textual en sección 9 (Propuesto IA) |
| Registro multi-organización | Sí | `azure-connections.js`, `scripts/v4-azure-registry.mjs`, FTD 2026-12-04-v4-azure-multiorg | Reusar validación y forma del registro |
| Patrón de link público | Sí | Links para cliente, ADR-013 (`discovery-shares.js`) | Reusar el patrón: token aleatorio, hash en disco, caducidad, revocación, límite por IP |

### Fuentes De Contexto

| Fuente | Rama / commit | Uso |
|---|---|---|
| dashboardma (workspace) | `release/v4-base-20261204` @ 9a83843 (producción 6f2e21c) | `server.js` (arranque y uso de `azureConnections`), `azure-connections.js`, `azure-intake.js`, `discovery-shares.js`, `admin.html/js` |

## 4. Hechos Y Supuestos

| Tipo | Enunciado | Base | Riesgo |
|---|---|---|---|
| Hecho | El contenedor de V4 tiene sistema de archivos de solo lectura salvo su volumen de datos | `deploy/onboarding-v4.compose.yml` | Los tokens deben vivir en el volumen, cifrados |
| Hecho | Con el registro multi-organización activo, quien no está en él deja de ver los expedientes importados de Azure | TRUST 5 M2 del FTD multi-org | Las personas lectoras se recalculan siempre (BR-06) |
| Hecho | Hoy se lee `MobileappsAmerica/agileNestCorp` con un token ya configurado | `runtime.env` (solo nombres), `azure-intake.js` | Activar sin esa conexión cortaría los casos importados (BR-07) |
| Hecho | El registro solo se lee al arrancar | `server.js` | Se cambia a recarga en caliente (BR-05) |
| Supuesto | Quien carga el token puede ver los nombres de los proyectos de su organización | Tiene el token | Se muestran nombres de proyectos como confirmación |

## 5. Alcance

**Incluye:**
- En la página de administración de V4 (`/admin`, solo admins de V4): estado por organización y alta, consulta y revocación de links para cargar tokens.
- Página pública `/dashboard/onboarding-v4/azure-token/{código}` con instrucciones paso a paso y un campo por organización del link.
- Validación del token contra Azure, guardado cifrado y activación automática sin reinicio.
- Rotación: un token nuevo para la misma organización reemplaza al anterior.

**No incluye:**
- Escribir en Azure (V4 sigue siendo solo lectura).
- Organizaciones distintas de las dos indicadas; agregar otra es un cambio de configuración aparte.
- Mostrar, descargar o exportar un token guardado.

## 6. Usuarios, Roles Y Permisos

| Rol | Puede |
|---|---|
| Administrador de V4 (allowlist del servidor) | Ver estado, crear y revocar links de carga |
| Persona con un link vigente (sin sesión) | Ver instrucciones y guardar tokens de las organizaciones del link, una sola vez |
| Cualquier otra persona | Nada: link inexistente, usado, vencido o revocado responde «Este link ya no está disponible» |

## 7. Flujos

1. **Crear link:** admin abre `/admin` → «Conexiones de Azure» → elige organizaciones y vigencia (horas) → «Crear link» → el link se muestra una sola vez para copiarlo.
2. **Cargar tokens:** la persona abre el link → lee las instrucciones → pega el token en cada organización → «Validar y guardar» → por organización ve «Conectada: N proyectos (lista)» o el error concreto.
3. **Activación:** al guardar al menos un token válido, V4 recalcula el registro y desde ese momento la importación muestra la organización y sus proyectos.
4. **Fin del link:** tras un guardado exitoso el link queda usado; si todos los intentos fallan, sigue vigente hasta agotar intentos o vencer.

## 8. Reglas De Negocio

| ID | Regla |
|---|---|
| BR-01 | Solo admins de V4 crean y revocan links; vigencia entre 1 y 168 horas (por defecto 48); el código es aleatorio de 256 bits y en disco solo se guarda su hash. |
| BR-02 | El link es de un solo uso: se consume con el primer guardado exitoso. Acepta hasta 5 intentos fallidos; después queda bloqueado. Límite de solicitudes por IP como en los links de cliente. |
| BR-03 | Un token se acepta solo si en su organización puede listar proyectos (Project and Team: Read) y leer tipos de work item en al menos un proyecto (Work Items: Read). En `MobileappsAmerica` debe ver además `agileNestCorp`. |
| BR-04 | Los tokens se guardan cifrados (AES-256-GCM) con una llave de la configuración privada (`V4_SECRETS_KEY`). Sin llave válida la función está apagada (503) y no se guarda nada. |
| BR-05 | La activación es automática y sin reinicio: tras guardar, V4 reconstruye el registro y lo usa en la siguiente operación. Al arrancar, lo reconstruye desde lo guardado, sin llamar a Azure. |
| BR-06 | Lectores del registro = todas las identidades V4 vigentes, recalculadas en cada arranque y en cada guardado (nadie pierde casos por alta nueva). |
| BR-07 | La conexión por defecto sigue siendo `MobileappsAmerica/agileNestCorp`. Si `MobileappsAmerica` no tiene token nuevo, se usa el token actual solo para `agileNestCorp`. |
| BR-08 | Ningún token aparece en respuestas, páginas, logs, auditoría ni Git. La auditoría guarda: link, organización, resultado, número de proyectos, fecha y hash de la IP. |
| BR-09 | Un token nuevo de una organización reemplaza al anterior solo si es válido; uno inválido no toca lo vigente. |

## 9. Diseno

**Estado del diseno:** Aprobado
**Fuente del diseno:** wireframe propuesto en este documento (Propuesto IA), aprobado por el PO con la v1

| Pantalla / componente | Existe en el diseno | Estados cubiertos (carga, vacio, error, exito) | Observaciones |
|---|---|---|---|
| `/admin` · Conexiones de Azure | Si | carga, sin conexiones, error, éxito | Junto a la configuración existente |
| Página pública de carga | Si | link válido, no disponible, error por organización, éxito | Sin sesión |

**`/admin` · «Conexiones de Azure»:** tabla por organización (Conectada · N proyectos · validada el dd/mm/aaaa / Sin token / Token actual solo para agileNestCorp); formulario «Crear link para cargar tokens» con casillas de organizaciones y vigencia en horas; link creado mostrado una vez con «Copiar»; lista de links (Vigente hasta… / Usado / Vencido / Revocado / Bloqueado) con «Revocar».

**Página pública:** título «Conectar Azure DevOps con Onboarding V4»; aviso «Este link es personal, de un solo uso y vence el dd/mm/aaaa hh:mm»; instrucciones:
1. Entra a `https://dev.azure.com/{organización}` con una cuenta que tenga acceso a los proyectos (de preferencia una cuenta de servicio).
2. Arriba a la derecha, **User settings** (ícono de persona con engrane) → **Personal access tokens** → **+ New Token**.
3. Nombre: «Onboarding V4 – lectura». **Organization:** la misma organización (no «All accessible organizations»). **Expiration:** la mayor que permita tu política (máximo 1 año); anota la fecha para renovarlo.
4. **Scopes:** «Custom defined» → **Work Items: Read** y **Project and Team: Read** (en «Show all scopes» si no aparece). Nada más.
5. **Create** y copia el token (Azure solo lo muestra una vez). Pégalo abajo. Si tu organización restringe la creación de tokens, pide al administrador que lo permita.

Campos: uno por organización del link (tipo contraseña, sin autocompletar, opcional cada uno, al menos uno), botón «Validar y guardar». Resultado por organización: «Conectada: N proyectos (nombres)» o error concreto: token rechazado, sin permiso de proyectos, sin permiso de work items, no ve agileNestCorp. Al terminar: «Listo. Puedes cerrar esta página.» Mensajes de link inválido: «Este link ya no está disponible. Pide uno nuevo a un administrador de Onboarding V4.»

## 10. Datos, Contratos E Integraciones

- Volumen de datos: `azure-credentials/credentials.json` (600): por organización `{organization, iv, tag, ciphertext, projects:[nombres], validatedAt, validatedBy:'link:{id}'}`; `azure-credentials/links.json`: `{id, codeHash, organizations, expiresAt, createdAt, createdBy, usedAt, revokedAt, failedAttempts, audit:[…]}`.
- Configuración privada nueva: `V4_SECRETS_KEY` (32 bytes en base64), generada en el servidor sin imprimirse.
- API admin (allowlist): `GET /api/admin/azure-credentials` (estado + links), `POST /api/admin/azure-credentials/links` `{organizations, hours, clientRequestId}`, `POST /api/admin/azure-credentials/links/{id}/revoke`.
- Público: `GET /azure-token/{código}` (HTML), `POST /azure-token/{código}` (JSON `{tokens:{organización: token}}`), con `Origin` igual al sitio y límite por IP.
- Azure: `GET {org}/_apis/projects` y `GET {org}/{proyecto}/_apis/wit/workitemtypes` con autenticación Basic, solo hacia `dev.azure.com`.

## 11. Criterios De Aceptacion

| ID | Origen | Criterio (Dado / Cuando / Entonces) | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Proporcionado | Dado un admin de V4, cuando crea un link para una o ambas organizaciones con vigencia válida, entonces ve el link una sola vez y en la lista aparece «Vigente hasta…» | positivo | Aceptado | |
| AC-02 | Propuesto IA | Dado una persona sin rol admin, cuando llama a la API de links, entonces recibe 403 | negativo | Aceptado | |
| AC-03 | Proporcionado | Dado un link vigente, cuando se abre sin sesión, entonces se ven las instrucciones y un campo por organización del link | positivo | Aceptado | |
| AC-04 | Propuesto IA | Dado un link usado, vencido, revocado, bloqueado o inexistente, cuando se abre o se envía, entonces responde «Este link ya no está disponible» sin revelar cuál de los casos es | negativo | Aceptado | |
| AC-05 | Proporcionado | Dado un token válido para `MobilityAppsInc`, cuando se guarda, entonces se muestra «Conectada: N proyectos» y, sin reiniciar, la importación de V4 ofrece esa organización y sus proyectos | positivo | Aceptado | |
| AC-06 | Propuesto IA | Dado un token rechazado o sin alguno de los dos permisos, cuando se guarda, entonces se muestra el error concreto, no se guarda nada y el link sigue vigente | negativo | Aceptado | |
| AC-07 | Propuesto IA | Dado 5 intentos fallidos con el mismo link, cuando llega el sexto, entonces el link queda bloqueado | borde | Aceptado | |
| AC-08 | Propuesto IA | Dado un guardado exitoso, cuando se reabre el mismo link, entonces ya no está disponible | borde | Aceptado | |
| AC-09 | Propuesto IA | Dado cualquier respuesta, página, log o archivo, entonces el token no aparece en claro | negativo | Aceptado | |
| AC-10 | Propuesto IA | Dado solo `MobilityAppsInc` conectada, entonces los casos ya importados de `MobileappsAmerica/agileNestCorp` siguen visibles y actualizables | regresión | Aceptado | |
| AC-11 | Propuesto IA | Dado tokens guardados, cuando V4 reinicia, entonces la conexión sigue activa sin llamar a Azure al arrancar | borde | Aceptado | |
| AC-12 | Propuesto IA | Dado una identidad V4 nueva, cuando V4 reinicia o se guarda otro token, entonces esa persona lee Azure y ve los casos importados | borde | Aceptado | |
| AC-13 | Propuesto IA | Dado sin `V4_SECRETS_KEY`, cuando se abre `/admin` o un link, entonces la función aparece como no disponible y nada se guarda | negativo | Aceptado | |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel de prueba | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01, AC-02 | positivo/negativo | Admin y editor | 1. Admin crea link para ambas, 48 h 2. Editor intenta crear | 1: 201 y link de 43 caracteres 2: 403 | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-02 | AC-03, AC-04, AC-08 | positivo/negativo | Link vigente, usado, vencido, revocado | Abrir cada uno sin sesión | Vigente: instrucciones y 2 campos; demás: mismo mensaje «no disponible» | DS-01, DS-02 | integration | Propuesto IA | Aceptado |
| ESC-03 | AC-05, AC-09, AC-10, AC-11 | positivo | Azure simulado con 3 proyectos | 1. Guardar token válido de MobilityAppsInc 2. Consultar conexiones Azure como editor 3. Abrir caso legacy de agileNestCorp 4. Reiniciar servidor | 1: «Conectada: 3 proyectos» 2: aparece la organización 3: visible 4: conexión activa sin llamadas a Azure; el token no aparece en respuestas ni archivos | DS-02 | integration | Propuesto IA | Aceptado |
| ESC-04 | AC-06, AC-07 | negativo/borde | Azure simulado | Enviar token rechazado (401), sin permiso de proyectos y sin permiso de work items; luego 5 fallos | Errores concretos; nada guardado; al sexto, bloqueado | DS-02 | integration | Propuesto IA | Aceptado |
| ESC-05 | AC-12, AC-13 | borde/negativo | Identidad nueva; servidor sin llave | 1. Agregar identidad y guardar otro token 2. Servidor sin `V4_SECRETS_KEY` | 1: la persona lee Azure 2: 503 «no disponible», sin archivos | DS-01 | integration | Propuesto IA | Aceptado |
| ESC-06 | AC-01, AC-03, AC-05 | UAT | Producción | 1. Admin crea link 2. Quien administra Azure sigue las instrucciones y pega los dos tokens 3. Importar un requerimiento de MobilityAppsInc | Ambas organizaciones conectadas; el requerimiento se importa (tokens reales del PO, fuera del expediente) | DS-01 | e2e + UAT manual | Propuesto IA | Aceptado |

## 13. Datos De Prueba

| ID | Descripcion | Origen | Registros | Por que aplica (regla / AC) | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|
| DS-01 | Identidades V4 sintéticas (admin, editor, nueva) | Simulado IA | 3 | BR-01, BR-06; AC-01, AC-02, AC-12 | Si | |
| DS-02 | Azure simulado: tokens `valido`, `rechazado` (401), `sin-proyectos` (403 en projects), `sin-work-items` (403 en workitemtypes); MobilityAppsInc con 3 proyectos, MobileappsAmerica con `agileNestCorp` | Simulado IA | 4 tokens | BR-03, BR-07, BR-09; AC-05..07, AC-10 | Si | |

## 14. Mapa De Cobertura

| AC | Escenarios | Datos | Estado |
|---|---|---|---|
| AC-01 | ESC-01, ESC-06 | DS-01 | cubierto |
| AC-02 | ESC-01 | DS-01 | cubierto |
| AC-03 | ESC-02, ESC-06 | DS-01, DS-02 | cubierto |
| AC-04 | ESC-02 | DS-01, DS-02 | cubierto |
| AC-05 | ESC-03, ESC-06 | DS-02 | cubierto |
| AC-06 | ESC-04 | DS-02 | cubierto |
| AC-07 | ESC-04 | DS-02 | cubierto |
| AC-08 | ESC-02 | DS-01, DS-02 | cubierto |
| AC-09 | ESC-03 | DS-02 | cubierto |
| AC-10 | ESC-03 | DS-02 | cubierto |
| AC-11 | ESC-03 | DS-02 | cubierto |
| AC-12 | ESC-05 | DS-01 | cubierto |
| AC-13 | ESC-05 | DS-01 | cubierto |

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| NFR-01 | Seguridad | 0 apariciones del token en respuestas, HTML, logs, auditoría y archivos fuera del cifrado (verificado por prueba con token sintético) |
| NFR-02 | Seguridad | Página pública con `noindex`, `no-referrer`, `no-store`, CSP sin red externa ni frames |
| NFR-03 | Disponibilidad | Si Azure no responde en 20 s, se informa y no cambia la conexión vigente |
| NFR-04 | Accesibilidad | Formulario operable con teclado y sin desbordes a 390 px |

## 16. Seguridad, Privacidad Y Casos Borde

- **Datos sensibles involucrados:** tokens de Azure DevOps (secretos de producción); llave de cifrado en configuración privada.
- **Permisos y abuso:** link adivinable: no (256 bits, comparación por hash); fuerza bruta: límite por IP y 5 intentos por link; reemplazo malicioso: requiere link vigente y token válido para la organización; un token inválido no toca lo vigente (BR-09).
- **Casos borde:** link con una sola organización; ambos campos vacíos (400); token con espacios (se recorta); Azure caído (NFR-03); dos envíos simultáneos con el mismo link (solo uno lo consume); llave cambiada (los tokens guardados no se pueden descifrar: estado «Requiere volver a cargar», sin caerse).
- **Mensajes de error al usuario:** los de la sección 9.

## 17. Puntos Abiertos

| ID | Tipo | Categoria | Pregunta o supuesto | Recomendacion IA | Impacto si se decide mal | Bloquea | Para quien | Respuesta / decision | Estado |
|---|---|---|---|---|---|---|---|---|---|
| Q-01 | Pregunta | Seguridad | ¿Cómo es el link público? | Público con código de un solo uso que caduca | Reemplazo o corte de tokens por terceros | Si | PO | «Público con código (Recomendado)» | Validado |
| Q-02 | Pregunta | Alcance | ¿Cómo se activa? | Automática | Paso manual | Si | PO | «Automática (Recomendado)» | Validado |
| Q-03 | Supuesto | Seguridad | Solo admins de V4 (allowlist) crean links, no coordinadores | Aceptar: son secretos de toda la plataforma | Más personas podrían cambiar la conexión | Si | PO | Aceptado como recomendado al aprobar v1 («apruebo la historia de tokens v1») | Validado |
| Q-04 | Supuesto | UX | Vigencia por defecto 48 h, máximo 7 días; 5 intentos fallidos | Aceptar | Links vivos demasiado tiempo | No | PO | Aceptado como recomendado al aprobar v1 («apruebo la historia de tokens v1») | Validado |
| Q-05 | Supuesto | Alcance | La página muestra los nombres de los proyectos encontrados como confirmación | Aceptar; quien tiene el token ya los ve | Exposición menor si se filtra el link antes de usarse | No | PO | Aceptado como recomendado al aprobar v1 («apruebo la historia de tokens v1») | Validado |

## 18. Dependencias Y Riesgos

| Tipo | Descripcion | Mitigacion | Responsable |
|---|---|---|---|
| Dependencia | `V4_SECRETS_KEY` en la configuración privada del servidor | Se genera en el servidor durante el despliegue, sin imprimirse | Agente |
| Riesgo | Perder la llave impide descifrar los tokens | Respaldo de la configuración privada; recuperación = volver a cargar tokens con un link nuevo | PO / Agente |
| Riesgo | Recarga en caliente del registro toca rutas de Azure en uso | Pruebas de regresión de importación, actualización y adjuntos | Agente |

## 19. Estrategia De Pruebas TDD

| Escenario | Prueba automatizada prevista | Nivel | Datos (fixture) |
|---|---|---|---|
| ESC-01, ESC-02 | `test/v4-azure-token-links.test.js` | integration | DS-01, DS-02 |
| ESC-03, ESC-04 | `test/v4-azure-token-save.test.js` (Azure simulado por `fetcher`) | integration | DS-02 |
| ESC-05 | `test/v4-azure-token-boot.test.js` | integration | DS-01 |
| ESC-06 (parte automatizable) | `test/v4-azure-token-browser.test.js` (Chrome, 1440 y 390 px) | e2e | DS-01, DS-02 |

## 20. Documentacion A Producir

- [ ] Instrucciones en la propia página pública.
- [ ] Runbook: generar `V4_SECRETS_KEY`, rotar tokens, recuperar si se pierde la llave.
- [ ] Acta de publicación.

## 21. Carril Recomendado

- **Carril:** Contrato CP0-CP5
- **Razon:** maneja secretos de producción, abre una superficie pública nueva, cambia la activación de Azure (decisión que amerita ADR-015).
- **Estimacion gruesa:** M (2–3 días)
- **Siguiente paso:** al quedar LISTA, feature `2026-12-04-v4-formulario-tokens-azure` con TDD.

## 22. Aprobacion Del Product Owner

**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** responsable del producto (PO)
**Fecha de aprobacion:** 2026-12-04
**Evidencia de aprobacion (cita y canal):** "apruebo la historia de tokens v1" - sesión Claude Code 2026-12-04, después de presentar Q-03..Q-05 con recomendación y pedir esa frase si estaba de acuerdo con todo
**Version aprobada:** v1

## 23. Revisiones

| Version | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-04 | Creacion | Solicitud del PO en sesión Claude Code |
| v1 | 2026-12-04 | Aprobación del PO; Readiness LISTA | Cita en sección 22 |

## 24. Estimacion Para Cotizacion

No aplica: desarrollo interno, no se cotiza.
