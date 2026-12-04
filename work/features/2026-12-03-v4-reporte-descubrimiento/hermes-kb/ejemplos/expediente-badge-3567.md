# Historia Enriquecida: Badge Círculo Darnel en el Home (HU 3567)

- **ID:** HU 3567 (Azure DevOps, proyecto agileNestCorp · área CustomerApp)
- **Fecha:** 2026-12-03 · **Versión:** v1 · **Readiness:** EN REVISION
- **Solicitante:** funcional responsable del Cliente (vía Estrella, coordinación)
- **PO:** Rogelio Garcia (asumido para esta historia; confirmar)
- **Caso V4:** `795af1bf-df0e-4e12-bc24-d325a42092c9` · Reporte publicado:
  `/dashboard/enrich/3567/`
- Privacy: el cliente se anonimiza como «el Cliente»; «Círculo Darnel» es el nombre del
  programa de lealtad (codename de la historia). Datos de prueba simulados, nunca reales.

## 1. Resumen Ejecutivo

Mostrar en el Home del portal de clientes (app móvil Android y portal web) un **badge con el
nivel del programa Círculo Darnel** (Azul, Plata, Oro, Diamante) debajo de la identificación
principal del cliente. El badge es interactivo: navega a la pantalla de Círculo Darnel que ya
existe. La información sale de los **mismos servicios PeopleSoft** que hoy alimentan esa
pantalla (el servicio ya entrega `data.Nivel_final`; **no se toca**). Si el servicio falla y
hay información previa almacenada, se muestra el último badge válido; si no hay nada previo,
un badge genérico del programa. No se crean pantallas ni servicios nuevos.

## 2. Historia

Como **cliente afiliado a Círculo Darnel**, quiero **ver mi nivel vigente como badge en el
Home y entrar al programa con un toque**, para **identificar fácilmente mi nivel y acceder más
rápido a la sección del programa** (objetivo del Cliente: incrementar la visibilidad del
programa).

## 3. Insumos Recibidos

| Insumo | Fuente | Estado |
|---|---|---|
| Work item 3567 (User Story, Active) | Azure DevOps | Importado al caso V4 (r13) |
| PDF «3567 Badge_circulo_Darnel.pdf» (formato de solicitud v1.0, 5 páginas) | Adjunto del ticket | Extraído en la bóveda (8 fragmentos, 5/5 páginas) |
| 6 comentarios técnicos (revisión, colores, proyectos, corrección del badge genérico) | Ticket (Mauricio, Estrella) | Leídos |
| Imágenes de badges por nivel y genérico | PDF (páginas 3–4) | Referenciadas; no extraídas como assets |

### Fuentes De Contexto

- La descripción del work item solo apunta al PDF («Ver requerimiento en 3567…»); el contenido
  funcional vive en el PDF y en los comentarios.
- Comentario clave (Mauricio): el servicio ya entrega el nivel; es «mostrarlo». Estimación de
  referencia del equipo: **1 día o menos por proyecto**.
- Comentario de corrección (Mauricio): la opción de menú (`mob_sp_CUSTOMER_PORTAL_MENU`) **no
  distingue** a los participantes del programa, por lo que el badge genérico **no puede**
  condicionarse por menú (ver Q-01).

## 4. Hechos Y Supuestos

| # | Tipo | Enunciado | Fuente |
|---|---|---|---|
| H-01 | Hecho | La pantalla de Círculo Darnel ya existe en app móvil (CircleView) y portal web | PDF 3.12 / comentarios |
| H-02 | Hecho | El servicio PeopleSoft entrega participación y nivel (`data.Nivel_final`); no se modifica | Comentarios |
| H-03 | Hecho | Colores por nivel ya definidos en el portal web (`src/modules/circle/Circle.tsx`, `levelStyles`): Azul #DFF4FF/#35A8E0, Plata #D8DCE0, Oro #F7D66A, Diamante #123C4A | Comentario de colores |
| S-01 | Supuesto | Todo cliente del programa tiene un nivel asignado | PDF 3.12 |
| S-02 | Supuesto | Existe mecanismo de almacenamiento de la última información válida por cliente | PDF 3.12 (ver Q-02) |

## 5. Alcance

**Dentro:**
- Portal web (`dar-prt-web-rct`): badge en el Home bajo la información principal del cliente,
  con identidad visual por nivel, navegación a la pantalla del programa, caché de último nivel
  y badge genérico según regla acordada (Q-01).
- App móvil (`ajv-prt-mob-mau`, Android): lo mismo en el Home de la app.
- Pruebas automatizadas desde los escenarios ESC-01…ESC-10 en ambos proyectos.

**Fuera:**
- Cambios al servicio PeopleSoft o a la pantalla de Círculo Darnel existente.
- Pantallas nuevas; cambios visuales para clientes no participantes.
- iOS (el ticket es Android + web; confirmar en Q-03 si web va en esta HU o aparte).

## 6. Usuarios, Roles Y Permisos

| Rol | Puede | No puede |
|---|---|---|
| Cliente afiliado a Círculo Darnel | Ver su badge de nivel en el Home; navegar al programa | Ver nivel de otros clientes |
| Cliente no participante | Usar el Home sin cambios | Ver badge del programa |

## 7. Flujos

**Principal:** Home carga → consulta nivel (mismo servicio de la pantalla del programa) →
badge con identidad del nivel → tap/clic → pantalla de Círculo Darnel.

**Alternos / error:**
- Servicio falla o responde incompleto **y hay caché previa** → último badge obtenido.
- Servicio falla **sin caché previa** → badge genérico (regla exacta: Q-01).
- Cliente no participante → sin badge, Home sin cambios.

## 8. Reglas De Negocio

| ID | Regla | Fuente |
|---|---|---|
| BR-01 | El badge solo aplica a clientes pertenecientes a Círculo Darnel | PDF 3.13 |
| BR-02 | La información proviene exclusivamente de los servicios PeopleSoft existentes | PDF 3.13 |
| BR-03 | La navegación dirige a la pantalla de Círculo Darnel ya existente | PDF 3.13 |
| BR-04 | Badge genérico solo sin respuesta válida del servicio y sin información previa | PDF 3.13 |
| BR-05 | Cada nivel usa su identidad visual (colores H-03) | PDF 3.11 |
| BR-06 | No puede usarse la opción de menú para distinguir participantes | Comentario de corrección |

## 9. Diseño

Estado: **imágenes de referencia en el PDF** (badges por nivel y genérico, páginas 3–4); no hay
maqueta formal del Home con el badge. Propuesto IA: usar los colores vigentes del portal web
(H-03) y validar contraste del nivel Oro (ver Q-04).

## 10. Datos, Contratos E Integraciones

| Elemento | Tipo | Cambio esperado | Responsable |
|---|---|---|---|
| Servicio PeopleSoft de nivel (el de la pantalla del programa) | API existente | Ninguno | Cliente |
| Caché local de último nivel por cliente | Almacenamiento en app/portal | Nuevo o reutilizado (Q-02) | Equipo |
| Home portal web / Home app Android | UI | Badge nuevo | Equipo |

## 11. Criterios De Aceptación

| ID | Criterio (Dado / Cuando / Entonces) | Estado PO |
|---|---|---|
| AC-01 | Dado un cliente participante con nivel conocido, cuando accede al Home, entonces ve el badge de su nivel bajo su identificación principal | Propuesto IA |
| AC-02 | Dado un cliente no participante, cuando accede al Home, entonces no ve ningún badge del programa | Propuesto IA |
| AC-03 | Dado cada nivel (Azul, Plata, Oro, Diamante), cuando se muestra el badge, entonces usa la identidad visual definida para ese nivel | Propuesto IA |
| AC-04 | Dado un badge visible (de nivel o genérico), cuando el cliente lo selecciona, entonces navega a la pantalla de Círculo Darnel existente | Propuesto IA |
| AC-05 | Dado que el servicio falla o responde incompleto y existe información previa, cuando el cliente accede al Home, entonces ve el último badge obtenido exitosamente | Propuesto IA |
| AC-06 | Dado que el servicio falla sin información previa, cuando el cliente (según la regla de Q-01) accede al Home, entonces ve el badge genérico | Propuesto IA |

## 12. Escenarios De Prueba (Funcionales Y De Usuario)

Los 10 escenarios del PDF (sección 4) se adoptan como ESC-01…ESC-10 por plataforma:

| ID | Escenario | AC | Datos |
|---|---|---|---|
| ESC-01 | Cliente participante ve su badge | AC-01 | DS-01 |
| ESC-02 | Cliente no participante sin badge | AC-02 | DS-02 |
| ESC-03…06 | Nivel Azul / Plata / Oro / Diamante con su identidad visual | AC-03 | DS-01 |
| ESC-07 | Navegación desde el badge | AC-04 | DS-01 |
| ESC-08 | Servicio caído con caché → último badge | AC-05 | DS-03 |
| ESC-09 | Servicio caído sin caché → badge genérico | AC-06 | DS-04 |
| ESC-10 | Navegación desde el badge genérico | AC-04 | DS-04 |

## 13. Datos De Prueba

- **DS-01 (Simulado IA):** clientes CLI-AZUL, CLI-PLATA, CLI-ORO, CLI-DIAM, cada uno con su
  `Nivel_final` correspondiente.
- **DS-02 (Simulado IA):** cliente CLI-NOPART sin participación en el programa.
- **DS-03 (Simulado IA):** CLI-ORO con caché previa y servicio simulado caído (timeout / 500 /
  respuesta incompleta).
- **DS-04 (Simulado IA):** cliente con participación conocida, sin caché y servicio caído.

## 14. Mapa De Cobertura

Todos los AC quedan cubiertos por al menos un ESC (AC-01→ESC-01; AC-02→ESC-02;
AC-03→ESC-03…06; AC-04→ESC-07/10; AC-05→ESC-08; AC-06→ESC-09). Hueco declarado: expiración de
la caché (depende de Q-02; se agrega ESC al resolverla).

## 15. Requisitos No Funcionales

| ID | Atributo | Requisito medible (Propuesto IA) |
|---|---|---|
| NFR-01 | Desempeño | El badge no bloquea el render del Home; aparece con la misma consulta que ya hace la pantalla del programa o asíncrono ≤2 s |
| NFR-02 | Resiliencia | Fallo del servicio nunca rompe el Home (fallback silencioso) |
| NFR-03 | Accesibilidad | Contraste AA del texto del badge por nivel (revisar Oro, Q-04) |

## 16. Seguridad, Privacidad Y Casos Borde

- El nivel es dato del propio cliente autenticado; no se expone a terceros ni se registra en
  logs nuevos.
- Borde: respuesta del servicio con participación sin nivel (contradice S-01) → tratar como
  información incompleta (AC-05/AC-06).

## 17. Puntos Abiertos

| ID | Pregunta o supuesto | Recomendación IA | Impacto si se decide mal | Responde | Bloquea | Estado |
|---|---|---|---|---|---|---|
| Q-01 | ¿A quién exactamente se muestra el badge genérico, si el menú no distingue participantes (BR-06)? | Mostrarlo solo con evidencia previa de participación (caché de participación aunque no haya nivel); nunca a clientes sin evidencia | Clientes ajenos al programa verían el badge → confusión y reclamos | Funcional del Cliente + PO | Sí | Abierta |
| Q-02 | ¿La «última información válida» persiste entre sesiones (disco) o solo en memoria? ¿Expira? | Persistir por cliente con el mismo criterio de la pantalla del programa; sin TTL explícito hasta que el Cliente lo defina | Cambia el diseño del caché y ESC-08/09 | Funcional del Cliente | Sí | Abierta |
| Q-03 | El título dice «Android», pero los comentarios incluyen el portal web: ¿ambos proyectos van en esta HU? | Cotizar ambos (los comentarios asignan responsables a los dos); separar en Azure si el Cliente lo pide | Cambia alcance y precio ~50 % | PO | Sí | Abierta |
| Q-04 | Contraste del badge Oro (#F7D66A con texto claro) | Validar AA; ajustar tono del texto sin cambiar la identidad | Badge ilegible; retrabajo visual | UX | No | Abierta |
| Q-05 | ¿Se instrumenta analítica del tap del badge? | Sí, evento simple de navegación | Se pierde la medición del objetivo (visibilidad) | PO | No | Abierta |

### Área de seguimiento por pregunta (Propuesto IA)

Q-01 Backend/Funcional · Q-02 Android+Frontend · Q-03 PM · Q-04 UX · Q-05 Data.

## 18. Dependencias Y Riesgos

| Tipo | Descripción | Mitigación | Responsable |
|---|---|---|---|
| Dependencia | Servicio PeopleSoft disponible en ambientes de prueba | Simular respuestas (DS-03/04) | Equipo/Cliente |
| Riesgo | Regla del badge genérico mal definida (Q-01) muestra el programa a no participantes | Resolver Q-01 antes de codificar ese fallback | PO |
| Riesgo | Identidad visual inconsistente entre web y Android | Fuente única de colores (H-03) referenciada en ambos proyectos | Equipo |

## 19. Estrategia De Pruebas TDD

Pares por comportamiento y plataforma (RED → GREEN): T01 badge por nivel (AC-01/03), T02 sin
badge para no participante (AC-02), T03 navegación (AC-04), T04 caché en fallo (AC-05), T05
genérico sin caché (AC-06). La prueba de cada escenario se escribe primero y falla por la
razón esperada antes de implementar.

## 20. Documentación A Producir

FTD o feature por proyecto con evidencia RED→GREEN; nota de usuario en el release del portal y
de la app («tu nivel de Círculo Darnel ahora se ve en el Home»).

## 21. Carril Recomendado

Con Q-01/Q-02/Q-03 resueltas: **FTD por proyecto** (cambio acotado a una capa por repo, sin
contrato nuevo: BR-02 prohíbe tocar el servicio). Si el Cliente pide el paquete completo con
cotización formal, se mantiene este expediente como base del carril Contrato (ai-specs).

## 22. Aprobación Del Product Owner

- **Readiness:** EN REVISION — pendiente de la decisión del PO sobre AC-01…AC-06,
  ESC-01…ESC-10, DS-01…DS-04 y las preguntas Q-01…Q-03.
- Aprobación citable: pendiente.

## 23. Revisiones

| Versión | Fecha | Cambio | Motivo |
|---|---|---|---|
| v1 | 2026-12-03 | Expediente inicial desde el caso V4 y el reporte publicado | Solicitud del PO («paridad total con sfa») |

## 24. Estimación Para Cotización

**Modo:** con IA y harness (expediente enriquecido; pruebas desde ESC; código asistido con
TDD; documentación y QA con el harness). **Base:** historia v1 EN REVISION; bloqueantes
abiertos: Q-01, Q-02, Q-03 (3).

**Inventario de cambios:** badge + navegación + fallback con caché en (a) Home del portal web
`dar-prt-web-rct` y (b) Home de la app Android `ajv-prt-mob-mau`; pruebas automatizadas de
ESC-01…10 por plataforma; QA manual; UAT con PO; despliegue. El servicio no se toca (BR-02).

| Actividad | Rol | O | P | Pe | PERT |
|---|---|---:|---:|---:|---:|
| Refinamiento y cierre de Q-01…Q-03 | PO/BA | 1 | 2 | 3 | 2,0 |
| Portal web: badge, navegación, fallback | Frontend | 3 | 5 | 8 | 5,2 |
| App Android: badge, navegación, fallback | Android | 4 | 6 | 9 | 6,2 |
| Pruebas automatizadas desde ESC (ambos) | Dev/QA | 2 | 4 | 6 | 4,0 |
| QA manual ESC-01…10 × 2 plataformas | QA | 3 | 4 | 6 | 4,2 |
| UAT con PO y evidencia | QA/PO | 1 | 2 | 3 | 2,0 |
| Despliegue y verificación (2 releases) | DevOps | 1 | 1,5 | 2,4 | 1,6 |
| Gestión y coordinación | PM | 1 | 2 | 3 | 2,0 |
| **Total** | | **16** | | **40,4** | **27,2 h** |

- **Contingencia:** 10 % + 3 % (3 bloqueantes) = 13 % sobre PERT → **≈ 30,7 h** probables.
- **Rango de cotización:** 16 h (optimista) – 40,4 h (pesimista), sin doble contingencia.
- **Duración:** 3–4 días calendario con Frontend y Android en paralelo (coincide con la
  referencia del equipo: «1 día o menos por proyecto» de construcción pura; el rango agrega
  pruebas, QA, UAT y despliegue).
- **Supuestos:** S-01/S-02 ciertos; colores H-03 reutilizables; ambientes de prueba
  disponibles; Q-03 se resuelve como «ambos proyectos».
- **Exclusiones:** cambios al servicio PeopleSoft, iOS, analítica avanzada (solo evento simple
  si Q-05 = sí).
- **Riesgos que cambian el precio:** Q-01 resuelta con lógica nueva de participación en
  backend (fuera de BR-02) → re-estimar (+8–16 h); Q-03 = solo Android → −5,2 h de PERT.
- **Re-estimar si:** cambia el servicio, se pide iOS, o el badge requiere diseño nuevo por
  nivel distinto a H-03. **Validez:** 30 días.

> Una estimación no es aprobación de alcance ni autoriza desarrollo.
