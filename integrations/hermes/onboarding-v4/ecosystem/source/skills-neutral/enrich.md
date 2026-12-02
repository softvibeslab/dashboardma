---
name: enrich
description: Enriquece una historia de usuario o requerimiento en un expediente unico y detallado antes de desarrollo - preguntas abiertas por categoria con recomendacion, estado del diseno, criterios de aceptacion, escenarios de prueba funcionales y de usuario (UAT), datos de prueba por escenario (simulados si no los hay) y aprobacion citable del PO; corre el gate verify-story. Usar siempre que llegue una historia, requerimiento, ticket o transcripcion para el carril Contrato o Descubrimiento (antes de estimar o desarrollar); una solicitud rapida (FTD) solo necesita la seccion Claridad del ftd.md.
---

# Enriquecer Historia (Gate Antes De Desarrollo)

Nada pasa a desarrollo sin saber que se va a hacer. Esta skill produce el expediente unico
`work/stories/<yyyy-mm-dd>-<slug>.md` desde `templates/story-enrichment-template.md` (en la
raiz del producto que se esta usando, nunca dentro de `.ecosystem360/` ni en el paquete fuente
del marco: `rules-neutral/harness-generic.md`). Guia y banco de preguntas:
`docs/story-readiness.md`. Regla: `rules-neutral/workflow-ready.md`. Apoyo: agentes
`product-manager` y `qa-test-strategist`.

## Pasos

1. **Fuente.** Reune historia, ticket, transcripcion o notas. Anonimiza datos reales,
   secretos y nombres de clientes antes de escribir nada.
2. **Expediente.** Copia la plantilla COMPLETA (todas las secciones; las que no aplican se
   llenan con `No aplica` y la razon). `Readiness: BORRADOR`.
3. **Contexto (workspace y Hermes).** Lee `knowledge` del perfil local
   (`team-bootstrap/project-profile.local.yml`). Si `hermes: enabled` y
   `default_context: ask` (o no hay perfil), pregunta: "repos del workspace + Hermes" o "solo
   repos del workspace". Con `workspace` usa solo lo local.
   - **Conectar Hermes (si falta configuracion).** Corre `install/hermes-enrich.sh --check`
     (Windows: `install/hermes-enrich.ps1 -Check`). Si sale con codigo 3 (sin URL o token) y
     el perfil no dice `hermes: disabled`, o si el usuario pregunta por Hermes en cualquier
     momento, no te limites a explicar como configurarlo: pregunta
     "¿Quieres usar Hermes como base de conocimiento para enriquecer esta historia?".
     - **No:** sigue solo con el workspace. Si existe el perfil, ofrece registrar la decision
       con `install/configure-knowledge.sh <perfil> --no-hermes` para no volver a preguntar.
     - **Si:** pide en un solo mensaje la URL de Hermes (`https://`) y el token. Ofrece la
       alternativa de que la persona corra `install/setup-hermes.sh` (o `.ps1`) en su propia
       terminal, donde el token se escribe oculto; si lo pega en el chat, avisa en una linea
       que queda en el historial de la conversacion y que debe rotarlo si lo compartio en
       otro lugar.
     - **Guardar:** pasa el token por stdin, nunca como argumento:
       `printf '%s\n' '<token>' | install/setup-hermes.sh --url <url> --token-stdin`
       (Windows: `'<token>' | pwsh -File install/setup-hermes.ps1 -Url <url> -TokenFromStdin`).
       Queda en `~/.ecosystem360/hermes.env` (permisos 600, fuera de cualquier repo) y el
       script verifica `/health`. Codigo 4: token rechazado, pidelo de nuevo; codigo 5: red,
       dilo y sigue con el workspace.
     - **Habilitar:** si existe el perfil, `install/configure-knowledge.sh <perfil> --hermes
       --context ask` (Windows: `-ProfileFile <perfil> -Hermes -Context ask`).
     - **Nunca repitas el token** en tus respuestas, ni lo escribas en el repo, el perfil, el
       expediente, la memoria del agente o un archivo distinto de `hermes.env`. Confirma solo
       "Hermes conectado" con el resultado de `/health`.
   - **Workspace:** identifica los repos del workspace (carpetas de trabajo con git; nombre
     exacto = ultimo segmento del remoto sin `.git`) y busca codigo, docs y contratos
     relevantes. Registra cada repo en "Fuentes de contexto" con rama y commit.
   - **Hermes:** `install/hermes-enrich.sh` (o `.ps1`) con `--title`, `--description`,
     `--repo <nombre exacto>` por repo, `--branch`, `--stage` (CP0 o Descubrimiento) y
     `--client`/`--project` del perfil; `--out work/stories/<fecha>-<slug>.hermes.json`. Si
     falla (codigo 3 configuracion, 4 token, 5 red), dilo y sigue solo con el workspace.
   - **Mapeo de la respuesta** (su forma varia; lee estados como VERIFICADO, PENDIENTE,
     PROPUESTO): preguntas -> seccion 17; criterios -> 11; escenarios / `qa_traceability` ->
     12; datos -> 13; reglas -> 8; riesgos y decisiones pendientes -> 17/18; diseno -> 9;
     impacto tecnico -> 10; estimacion -> 24. Todo entra como `Origen: Propuesto Hermes` y
     `Estado PO: Pendiente`.
   - **Fuentes:** registra el `request_id` y solo las fuentes que Hermes declara consultadas
     (`evidence`, `sources_used`), con sus limitaciones (p. ej. rama no disponible). Un HTTP
     200 no prueba consulta. Nunca copies el token ni lo menciones en el expediente.
4. **Insumos recibidos (seccion 3).** Para diseno, criterios, escenarios, datos, reglas e
   integraciones registra si existen, donde, y la accion: usar o construir.
5. **Entender antes de preguntar.** Llena resumen, historia, hechos vs supuestos (con base y
   riesgo), alcance, roles, flujos, reglas BR-xx y datos/contratos afectados con lo que la
   fuente dice. Lo que puedas averiguar en el repo o la documentacion no es pregunta.
6. **Diseno (seccion 9).** Declara el estado: `Aprobado`, `Borrador`, `No existe` o
   `No aplica`. Si hay interfaz y no existe diseno, propone un wireframe textual (estructura,
   campos, acciones, mensajes, estados) para que el PO lo apruebe o pida diseno formal.
7. **Criterios de aceptacion (seccion 11).** Binarios y observables en Dado/Cuando/Entonces;
   positivos, negativos y borde. Los que construyes van `Origen: Propuesto IA`,
   `Estado PO: Pendiente`. Un criterio que requiere juicio humano se reescribe o se vuelve
   pregunta.
8. **Escenarios (seccion 12).** Cada AC tiene al menos un escenario; incluye escenarios de
   prueba de usuario (`UAT manual`) para el flujo principal. Pasos concretos, resultado
   observable, nivel de prueba y set de datos `DS-xx`.
9. **Datos (seccion 13).** Por cada escenario, datos concretos. Si el solicitante no los da,
   simulalos (`Simulado IA`): valores realistas, limites y casos que ejerciten cada regla, con
   la columna "Por que aplica" y `Validado PO: Pendiente`. Calcula los resultados esperados y
   verificalos dos veces: un dato simulado incorrecto engana al PO. Nunca datos reales.
10. **Cobertura (seccion 14).** Mapa AC -> escenarios -> datos; marca `HUECO` lo que falte.
11. **NFR, seguridad, bordes, dependencias, TDD y documentacion (15-20)** solo con lo que
    aplica y es verificable.
12. **Puntos abiertos (seccion 17).** Recorre el banco de preguntas por categoria. Registra
    solo lo que cambia alcance, criterios, datos, diseno o esfuerzo; tipo `Pregunta`,
    `Supuesto` o `Diferida`; cada una con tu recomendacion e impacto; marca si `Bloquea`.
    No hagas preguntas que dependen de otra pendiente.
13. **Carril (seccion 21)** con `rules-neutral/workflow-lanes.md`. Si piden cotizacion,
    sigue con `/estimate`.
14. **Paquete de revision para el PO.** `Readiness: EN REVISION` y entrega en el chat, breve:
    preguntas bloqueantes numeradas con recomendacion; AC, escenarios y datos `Propuesto IA`
    o `Simulado IA` que debe aceptar; supuestos tomados. Pide decisiones fila por fila.
15. **Aplicar respuestas.** Cada respuesta actualiza la fila (`Estado PO`, `Validado PO`,
    `Estado` del punto abierto) y se refleja en AC, reglas o alcance. Los rechazos se anotan
    en Revisiones; el documento no se reinicia.
16. **Aprobacion y gate.** Solo cuando el PO aprueba explicitamente en un intercambio aparte,
    registra decision, nombre y rol, fecha y la cita textual con su canal; pon
    `Readiness: LISTA` y corre `install/verify-story.sh <ruta>` (o `.ps1 -StoryFile`). Si
    falla, vuelve a `EN REVISION` y muestra los pendientes.

## Reglas

- Enriquecer no autoriza implementacion. Sin historia LISTA no hay codigo.
- No inventes APIs, rutas, metricas ni datos como hechos: lo propuesto se marca como tal.
- Nunca pongas `LISTA` ni `Aceptado` por tu cuenta; solo el PO acepta.
- Devuelve al final: ruta del expediente, Readiness, conteo de AC/escenarios/datos,
  preguntas bloqueantes y resultado de `verify-story`.
