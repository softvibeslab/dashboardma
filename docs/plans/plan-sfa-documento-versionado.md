# Plan: versionado del documento de requerimientos SFA con regeneración ante novedades de V4

**Fecha:** 2026-12-03
**Estado:** F1–F3 ejecutadas el 2026-12-03 (FTD `work/features/2026-12-03-sfa-doc-versionado/`,
decisiones 1–3 por recomendación al autorizar; F2 quedó latente hasta que exista el caso V4 —
decisión 4, paso humano — y el cron de F4 quedó como decisión pendiente por falta de canal)
**Carril previsto:** F1 puede ir como FTD; F2–F4 escalan a Contrato (toca dos superficies,
posible endpoint nuevo en V4 y el total supera 2 días).
**Alcance:** `https://iamobilityappsinc.com/dashboard/enrich/sfa/#documento` (Documento de
requerimientos, plantilla marca blanca v1.1) y su relación con el caso correspondiente en
`https://iamobilityappsinc.com/dashboard/onboarding-v4/`.

## Objetivo

1. Que el documento de requerimientos tenga **versiones numeradas, archivadas y consultables**
   (hoy cada publicación sobreescribe el PDF y el dashboard; el pie dice fijo «Versión 1.1»).
2. Que se **detecte y se emita una versión nueva cuando el caso avance en Onboarding V4**:
   contexto actualizado, preguntas respondidas o confirmadas, o cualquier cambio funcional
   que aporte valor a la historia.

## Estado actual (hechos verificados en el código)

- **Cómo se genera el documento.** `build.py` lee el expediente
  `work/stories/2026-12-01-sfa-rutas-2026.md` + CP0–CP3 y genera `index.html` (la sección
  `#documento` es la plantilla marca blanca v1.1) y su PDF
  (`sfa-rutas-2026-documento-requerimientos.pdf`, Chrome headless con `?print=doc`).
  Se publica por copia al checkout del servidor + `docker cp`, con respaldo y hashes.
- **Ya hay semilla de versionado.** La sección «III.B Control de versiones» del documento
  renderiza la tabla «23. Revisiones» del expediente (`S.revisions`). Es manual y no archiva
  los PDF anteriores; la «Versión 1.1» del pie es el número de la *plantilla*, no del documento.
- **V4 ya versiona todo internamente** (no hay que inventar nada):
  - Fuentes de contexto con **versiones inmutables** y `contentHash`
    (`context-state.js`); `contextDependencyHash(state)` es el digest de la selección de
    contexto vigente — cambia exactamente cuando «se actualiza el contexto».
  - Preguntas con ciclo `answer`/`confirm` e **historial** (`question-state.js`).
  - Caso con `revision`, `functionalVersion`, `functionalHash`, `history` y `audit`
    (`model.js`); y **`GET /api/cases/:id/functional-export?format=json|markdown`** que
    exporta la proyección funcional con `functionalVersion`, `functionalHash` y decisiones.
- **Precedente de integración navegador→V4.** El dashboard SFA ya consume la API de V4 con la
  sesión SSO del usuario (tablero de responsables compartidos, ADR-012,
  `/dashboard/onboarding-v4/api/assignment-boards/sfa-rutas-2026`). Mismo origen, misma cookie.
- **Falta el vínculo.** El expediente SFA aún no cita un `caseId` de V4: el alta en
  Azure y la importación a V4 son los pasos 2–4 de «Siguientes pasos» del propio reporte.
- **Gobernanza.** El expediente markdown es la fuente de verdad del carril Contrato y el
  documento lleva firmas (control documental): una versión nueva **no debe emitirse sin un
  paso humano**, aunque la detección sí puede ser automática.

## Concepto

```
V4 (contexto, preguntas, funcional)          repo (fuente de verdad)             publicado
┌──────────────────────────────┐   sync      ┌──────────────────────┐   build    ┌────────────────┐
│ contextDependencyHash        │ ──asistido─▶│ expediente .md       │ ─build.py─▶│ #documento vN  │
│ preguntas answer/confirm     │  (humano    │  + fila en sección 23│  (sella    │ + PDF vN       │
│ functionalVersion / export   │   aprueba)  │                      │  digests)  │ + versions/    │
└──────────────┬───────────────┘             └──────────────────────┘            └───────┬────────┘
               │                    comparación de digests (banner en el dashboard)      │
               └──────────────────────────────────────────────────────────────────◀──────┘
```

La clave: al publicar una versión, `build.py` **sella en un manifiesto los digests de V4**
(functionalVersion, contextDependencyHash, preguntas abiertas). El dashboard compara en vivo
esos digests contra la API de V4 y avisa cuando el documento quedó atrás; la emisión de la
versión nueva pasa por el expediente (humano aprueba) y por el build.

## Qué dispara una versión nueva (propuesta para el PO)

| Evento en V4 / repo | Señal concreta | Versión |
|---|---|---|
| Pregunta respondida o confirmada | historial de la pregunta / estado deja de ser abierta | menor (v1.x) |
| Contexto actualizado (fuente nueva o versión nueva seleccionada) | cambia `contextDependencyHash` | menor |
| Cambio funcional del caso (secciones, criterios, decisiones) | sube `functionalVersion` | menor; mayor si cambia alcance |
| Edición del expediente que toca secciones del documento | cambia el hash de contenido del documento | según fila de la sección 23 |
| Cambio de plantilla (marca blanca v1.1 → v1.2) | manual | no es versión del documento; se anota aparte |

Regla operativa: **sin fila nueva en la sección «23. Revisiones» no hay versión nueva** — el
build se niega a publicar un documento cuyo contenido cambió sin su resumen de cambio. Así el
«Resumen de cambio con respecto a versión anterior» nunca queda vacío.

## Fases

1. **F1 — Versionado y archivo del documento (FTD, solo artefacto estático).**
   - `doc-versions.json` junto al dashboard: lista de versiones con `{version, fecha,
     resumen (de la sección 23), docHash, digests V4 sellados (vacíos hasta F2)}`.
   - `build.py`: calcula `docHash` (hash del subconjunto de datos que renderiza `#documento`);
     si cambió y hay fila nueva en la sección 23 → nueva entrada y archivo del PDF anterior en
     `versions/vN/`; si cambió sin fila → aborta con mensaje claro.
   - `#documento`: versión vigente visible en encabezado y pie (sustituye el «Versión 1.1»
     fijo por «Plantilla v1.1 · Documento vN»), y selector «Versiones» que lista las
     anteriores (fecha + resumen + enlace al PDF archivado).
   - Publicación: la carpeta `versions/` viaja con la copia al servidor y al contenedor.
2. **F2 — Vínculo con V4 y aviso de novedades (FTD si no hace falta endpoint; si falta un
   digest agregado de solo lectura, escala a Contrato por cambio de contrato API).**
   - Campo `**Caso V4:** <caseId>` en el expediente (se llena cuando se haga el alta
     Azure → import V4 de «Siguientes pasos»); `build.py` lo sella en el manifiesto.
   - Al publicar, sellar `{functionalVersion, contextDependencyHash, preguntas abiertas}`
     leídos de V4 (vía `functional-export?format=json` y la vista del caso).
   - `#documento` consulta V4 con la sesión del usuario (mismo patrón que el tablero
     ADR-012) y muestra banner: «El caso en V4 tiene novedades desde la vN: 2 preguntas
     respondidas, contexto actualizado» con enlace al caso.
   - **Verificación previa de esta fase:** confirmar qué expone la vista del caso a un rol
     lector (si `contextDependencyHash` o un digest de preguntas no están en ninguna
     respuesta existente, se propone un `GET /api/cases/:id/story-digest` de solo lectura —
     y esa parte sigue el carril Contrato).
3. **F3 — Regeneración asistida (sync V4 → expediente → versión).**
   - Script `sync-from-v4.py` (o paso de agente): baja el `functional-export` JSON y el
     estado de preguntas, y **propone** los deltas al expediente: respuestas transcritas en
     «Puntos Abiertos» (marcadas `Propuesto IA` con su cita de V4), contexto nuevo resumido,
     y la fila correspondiente en la sección 23.
   - Un humano revisa/aprueba los deltas (el expediente es la fuente de verdad y el
     documento lleva firmas); después `python3 -I build.py` genera la vN+1 con los digests
     nuevos sellados y se publica con el procedimiento existente (respaldo + copia +
     `docker cp` + smoke).
4. **F4 — Automatización del disparo (según decisión 2 del PO).**
   - Mínimo (ya con F2): el banner aparece al abrir el dashboard.
   - Opcional: cron ligero en el servidor que compara digests y **notifica** (no publica).
   - No propuesto: regeneración y publicación sin humano — contradice el control documental
     con firmas; si el PO la quisiera, amerita ADR propio.

## Decisiones del PO (antes de implementar)

1. **Qué eventos suben versión** y el corte menor/mayor — propuesta en la tabla de arriba.
2. **Nivel de automatización.** Recomendación: detección automática (banner + cron
   notificador) y **emisión asistida** con aprobación humana, por las firmas del documento.
3. **Dónde se archivan las versiones.** Recomendación: `versions/` junto al dashboard
   (mismo mecanismo de publicación y respaldo que hoy); alternativa: volumen de datos de V4,
   pero eso convierte a V4 en dueño de un artefacto que hoy es del repo.
4. **Crear ya el caso V4 del SFA** (alta en Azure + «Traer de Azure»), prerrequisito real de
   F2–F3. Sin caso, F1 funciona sola pero el disparo desde V4 queda en pausa.

## Validación y evidencia (va al ftd.md / feature correspondiente)

- F1: build con contenido sin cambios → no crea versión; con cambio sin fila 23 → aborta;
  con cambio + fila → vN+1, PDF anterior archivado y selector operando (capturas).
- F2: banner reproducido con un caso de prueba en revisión local (`npm run review:v4`),
  sin novedades → sin banner; digests sellados visibles en `doc-versions.json`.
- F3: corrida de sync contra un caso con una pregunta respondida → delta propuesto en el
  expediente, aprobado, versión emitida; evidencia RED→GREEN del script si lleva lógica
  (parser/digest) y Excepción TDD solo en lo puramente visual.
- Siempre: smoke de publicación (302 al SSO sin sesión, vecinos intactos) y TRUST 5.

## Estimación gruesa

F1 0.5–1 día · F2 0.5–1 día (más 0.5–1 si hace falta el endpoint de digest en V4) ·
F3 1–1.5 días · F4 0.5 día → **2.5–4.5 días** en conjunto → el paquete completo va por
carril Contrato (formato ai-specs; F1 puede adelantarse como FTD independiente).
