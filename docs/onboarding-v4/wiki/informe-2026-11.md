# Informe — Onboarding V4: todo lo realizado (26–27 de noviembre de 2026)

**Audiencia:** equipo de producto, desarrollo, QA y operación.
**Edición:** 2026-12-01. Fuente de verdad: los expedientes CP0–CP5 de cada feature en `work/features/`.
**Versión publicada:** https://iamobilityappsinc.com/dashboard/onboarding-v4/ — última revisión de código `ce3534d` (2026-11-27 18:38, America/Cancun).

## Resumen ejecutivo

En dos días de trabajo (26 y 27 de noviembre de 2026) se construyó y publicó **Onboarding V4**, el espacio del equipo para analizar requerimientos antes de construirlos: expedientes funcionales compartidos, diagnóstico de contexto con IA, preguntas por área con respuesta humana confirmable, carga de fuentes propias con OCR, grafo de evidencia y aceptación funcional por versión. Se entregaron **seis features completas con ciclo CP0–CP5**, cada una con contrato aprobado, evidencia RED→GREEN, publicación verificada y rollback documentado. V4 convive con V2 y V3 sin tocarlas: tiene proceso, ruta, cookie, datos e imágenes Docker propios.

## Qué existía antes

- **V2** (directorio, clasificaciones y staffing) y **V3** (intake documental de siete fases con resúmenes IA supervisados) seguían publicadas.
- La petición de origen de V4: «haz una version 4 enfocada a el equipo». El objetivo: que cada integrante sepa qué funcionalidad se trabaja, qué falta acordar, quién debe actuar y qué versión se revisa — y que la ficha funcional se **acepte antes** de la preparación técnica.

## Las seis entregas

### 1. Espacio del equipo (base V4) — 26-nov

Expediente: [2026-11-26-onboarding-v4-team](../../../work/features/2026-11-26-onboarding-v4-team/README.md)

- Bandeja **Mi trabajo / Equipo** con expedientes por funcionalidad: etapa, responsables, preguntas bloqueantes y siguiente acción.
- Ficha funcional completa (necesidad, alcance, reglas, proceso, criterios), comentarios contextuales por sección o criterio, conservación de borradores y resolución de conflictos de guardado concurrente.
- Revisión por criterio, aprobador independiente y **aceptación funcional por versión exacta**; una devolución exige motivo.
- Aislamiento total de V3 ([ADR-001](../../../work/features/2026-11-26-onboarding-v4-team/adr-001-v4-isolation.md)) con herencia controlada de configuración (`--inherit-v3`).
- Validación: 98/98 pruebas locales (incluido Chrome real), smoke público 7/7. **Pendientes declarados:** regresión heredada en entorno Linux, UAT formal y designación de reviewer/qa corporativos.

### 2. Equipo/People conectado a V4 — 27-nov 10:40

Expediente: [2026-11-27-people-simple-v4](../../../work/features/2026-11-27-people-simple-v4/cp5-closure.md)

- Vista sencilla [Equipo](https://iamobilityappsinc.com/dashboard/equipo/): buscar personas de la copia Azure, asignar varias áreas y la principal; crear, renombrar, archivar y restaurar áreas.
- People publica un **directorio derivado versionado** que V4 relee sin reiniciarse; la UI verifica revisión y huella antes de anunciar «Aplicado en V4».
- Se conservaron 9 áreas y 11 membresías aprobadas; copia Azure de 28 personas (snapshot del 2026-11-13; no se afirma sincronización en vivo).
- Manual: [Equipo](../../people/equipo.md).

### 3. Perfil Hermes y chat contextual — 27-nov

Expediente: [2026-11-27-onboarding-v4-knowledge-vault](../../../work/features/2026-11-27-onboarding-v4-knowledge-vault/cp5-closure.md)

- Perfil nativo `onboarding-v4` registrado en Hermes (SOUL, conocimiento y 8 skills versionados en `integrations/hermes/onboarding-v4/`), servido por un servicio propio (`dashboardma-onboarding-v4-hermes.service`).
- Chat flotante con sesiones privadas por persona y expediente. **Preguntar responde; completar/enriquecer propone; el modelo nunca escribe directo**: la incorporación es selectiva y humana.
- Regla de ámbito **RK-001**: primero el proyecto del requerimiento, luego proyectos autorizados del mismo cliente, luego la biblioteca común aprobada. Nunca el conjunto global de proyectos internos.
- Operación: [hermes-chat-operations.md](../hermes-chat-operations.md).

### 4. Visor de adjuntos — 27-nov 11:40

Expediente: [2026-11-27-onboarding-v4-attachment-viewer](../../../work/features/2026-11-27-onboarding-v4-attachment-viewer/cp5-closure.md)

- **Ver archivo** dentro de V4: texto UTF-8 (TXT, MD, SQL, CSV, JSON), imágenes (PNG, JPEG, WebP) y PDF nativo; Office y demás formatos por **Descargar original**.
- Límites visibles: 1 MiB/500.000 caracteres para texto; 20 MiB para imágenes, PDF y descargas. Ver un archivo **no** implica que Hermes lo haya leído.
- Validación: 258/258 pruebas; lectura real contra Azure 6/6 desde el servicio autorizado.

### 5. Diagnóstico de contexto y preguntas por área — 27-nov

Expediente: [2026-11-27-onboarding-v4-context-questions](../../../work/features/2026-11-27-onboarding-v4-context-questions/cp5-closure.md)

- **Analizar contexto**: Hermes dictamina `sufficient`, `enrichable`, `needs-answers` o `partial`, con hallazgos («qué está claro y qué falta»), contadores de fuentes leídas/parciales/sin procesar y candidatos a pregunta.
- Preguntas clasificadas por área, sugerencia IA (`supported`/`hypothesis`/`unknown`) **siempre separada** de la respuesta humana; asignación por coordinador, toma de responsabilidad, borrador privado, confirmación con fundamento y **reconfirmación automática** cuando cambia la evidencia citada.
- Chat vinculado a cada pregunta con copia al borrador; el chat general conserva RK-001.
- Validación: 225/225 pruebas; sonda real con Hermes (14 fuentes leídas, 2 preguntas propuestas). Base de la wiki y manual de usuario de esta edición.

### 6. Fuentes propias, OCR, grafo y revisión de propuestas — 27-nov 13:15 (+ corrección 18:38)

Expediente: [2026-11-27-onboarding-v4-proposal-review](../../../work/features/2026-11-27-onboarding-v4-proposal-review/cp5-closure.md)

- Carga de documentos propios y captura de URLs con **versionado** (20 fuentes, 60 versiones, 200 MiB por expediente); lectura/OCR español-inglés acotada (PDF hasta 200 páginas, OCR hasta 50, presupuestos de tiempo explícitos).
- **Servicio extractor nuevo** (`onboarding-v4-extractor`): sin red, sin credenciales, sin privilegios, un trabajo a la vez; comparte originales en solo lectura por socket Unix privado.
- **Selección explícita de contexto**: cargar o capturar no incorpora nada; «Agregar al contexto» guarda la selección y preserva hashes y permisos. Cobertura parcial exige aceptación explícita.
- **Grafo de evidencia** con fragmentos verificables: líneas continuas = procedencia y asignaciones humanas; discontinuas = citas o sugerencias IA. El grafo histórico es inmutable.
- **Puntos de propuesta por área** incorporables a Preguntas y asignables desde el popup de resultado.
- **Control de egress de red** por IP de contenedor con recibo privado para reaplicación y rollback ([context-egress.md](../context-egress.md)).
- **Corrección de contexto compacto** (mismo día, revisión `ce3534d`): el PO reportó 54 fuentes mezcladas en varias páginas; se entregó una sola lista de adjuntos Azure con «Añade fuentes al requerimiento» debajo. El bloque pasó de 5659→614 px en escritorio y 7616→718 px en móvil. 330/330 pruebas.
- Manual: [Contexto, grafo y revisión de propuestas](../context-files-and-proposal-review.md).

## Métricas de la entrega

| Indicador | Valor |
| --- | --- |
| Features CP0–CP5 cerradas | 6 |
| ADRs aceptados | 9 (ADR-001 … ADR-009) |
| Pruebas de la última suite V4 | 330/330 PASS, 0 omitidas |
| Publicaciones verificadas en producción | 6 (cada una con smoke, hashes y respaldo previo) |
| Servicios nuevos | `dashboardma-onboarding-v4`, `dashboardma-onboarding-v4-hermes`, `onboarding-v4-extractor`, `dashboardma-people` (Equipo) |
| Servicios preservados sin reinicio | V2, V3 (imagen, ID y arranque intactos en cada corte) |

## Garantías que se mantuvieron en todas las entregas

1. **La IA propone, la persona decide.** Ninguna ruta permite que el modelo escriba la ficha, confirme respuestas o acepte el funcional.
2. **Procedencia y lectura real.** Un diagnóstico sin lecturas reales se rechaza; «disponible» no es «leído»; cobertura parcial queda registrada.
3. **Aislamiento.** Datos, proceso y cookies propios; Azure en solo lectura; egress controlado; extractor sin red ni credenciales.
4. **Reversibilidad.** Respaldo privado antes de cada corte, hashes de datos antes/después, receta de rollback por release.
5. **Sin secretos en Git.** Identidades, catálogo, directorio y claves viven en archivos privados del servidor.

## Pendientes y riesgos conocidos

| Pendiente | Detalle | Dónde consta |
| --- | --- | --- |
| Cierre global de la base V4 | La suite heredada necesita su entorno Linux/Hermes/Chromium; 10 fallos/14 omisiones ajenos a V4 | [CP5 base](../../../work/features/2026-11-26-onboarding-v4-team/cp5-closure.md) |
| UAT formal | La aprobación del PO cubrió contratos; falta UAT del producto con usuarios | mismo CP5 |
| Roles reviewer/qa corporativos | Se heredaron 5 integrantes editor/coordinator; faltan designaciones para revisión independiente | [publication.md](../../../work/features/2026-11-26-onboarding-v4-team/publication.md) |
| Egress tras reinicio | El control de red se reaplica a mano con su recibo tras reiniciar host/firewall; no hay daemon | [context-egress.md](../context-egress.md) |
| Extractor con arranque explícito | `restart: no`; debe iniciarse y estar saludable antes de habilitar captura/extracción | [manual de contexto](../context-files-and-proposal-review.md#operación) |
| Identidades sin vínculo V4 | 17 de las 28 personas del snapshot Azure no tienen vínculo V4; requiere verificación de operación | [CP5 Equipo](../../../work/features/2026-11-27-people-simple-v4/cp5-closure.md) |
| Ramas locales sin push | El código V4 vive en ramas locales (`feat/v4-*-20261127`, `release/onboarding-v4-*`) y la rama de trabajo tiene archivos sin commitear; consolidar y empujar al remoto | estado del repositorio, 2026-12-01 |

## Qué quedó explícitamente fuera (por contrato)

- Acceso externo de clientes, estimaciones automáticas, calculadoras, cronograma y publicación de vuelta en Azure (decisiones del CP2 base).
- Bóveda binaria automatizada, grafos Graphify e indexación global: entregas posteriores del [plan de knowledge-vault](../../../work/features/2026-11-27-onboarding-v4-knowledge-vault/plan.md).
- OCR automático de adjuntos Azure (se puede cargar una copia explícita como fuente propia).

## Dónde seguir leyendo

- [Índice de la wiki](README.md) — todas las páginas.
- [Onboarding del equipo](onboarding-equipo.md) — para integrarse a usar u operar V4.
- [Casos de uso](casos-de-uso.md) — qué hace cada quién, con diagramas.
- [Arquitectura](arquitectura.md) — servicios, datos y fronteras de seguridad.
