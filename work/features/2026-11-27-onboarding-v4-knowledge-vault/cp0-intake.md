# CP0 — perfil Hermes y chat contextual de V4

**Aprobación vigente (2026-11-27):** «Apruebo el contrato y la historia; implementa y publica» — solicitante/PO, conversación de Codex. Contrato e historia v1 aprobados; implementación y publicación autorizadas. Los textos de planificación de abajo se conservan como línea base; la ejecución y su evidencia se registran en CP4/CP5.

**Estado:** intake documentado; paquete en revisión humana, sin avance de implementación.
**Fecha:** 2026-11-27.
**Historia:** work/stories/2026-11-27-onboarding-v4-hermes-chat.md

[Historia enriquecida](../../stories/2026-11-27-onboarding-v4-hermes-chat.md).
**Accountable:** solicitante / responsable del producto.
**Carril:** Contrato CP0–CP5; backend, frontend, datos de conversaciones e infraestructura del perfil.

## Solicitud y resultado esperado

El solicitante pide un perfil Hermes exclusivo para `onboarding-v4`, con SOUL, conocimiento, contexto, skills y automatizaciones, y un botón flotante inferior derecho que abra un popup para preguntar y pedir tareas sobre el expediente actual. Los resultados deben reflejarse en https://iamobilityappsinc.com/dashboard/onboarding-v4/.

Confirmó que completar/enriquecer produce una propuesta y que «aplica estos cambios» la guarda. Confirmó que esta vuelta prepara el contrato detallado para implementar y publicar; no solicita ejecutar aquí ese despliegue.

## Contexto comprobado

- V4 publicada usa un broker documental sin herramientas; no equivale a una conversación con un perfil Hermes.
- Existe un puente nativo candidato en el repositorio, probado con datos sintéticos, que no está integrado en V4 y solo permite lectura de contexto. Se tomará como referencia, no como capacidad ya desplegada.
- En el VPS, Hermes reconoce perfiles; el perfil `onboarding-v4` todavía no existe. Runtime Git observado: `ae2a81ccc00e9b7c06301523e5bb09608397149c`.
- La UI ya conserva borradores y resuelve conflictos; su render de `#main` exige que el chat mantenga un contenedor/estado independientes.
- La bóveda y el grafo conectado están descritos en el [plan](plan.md). El chat debe declarar su cobertura real mientras esas entregas se incorporan.

## Alcance

Perfil, identidad/contexto/skills propios, mediador nativo, sesiones y trabajos por ámbito, popup contextual, respuestas/propuestas, aplicación explícita, actualización de UI, automatizaciones ligadas a capacidades disponibles y despliegue verificable.

No incluye aprobar funcionales en nombre de personas, publicar cambios en Azure, conceder roles, convertir el chat en consola libre del VPS ni habilitar acceso global a proyectos. La descarga/OCR general y el catálogo documental completo siguen en las entregas de bóveda del plan y requieren sus contratos correspondientes.

## Siguientes documentos

[CP1](cp1-srs.md), [CP2](cp2-spec.md), [ADR](adr-003-hermes-profile-chat.md), [perfil/SOUL](hermes-profile-design.md), [pruebas](chat-test-plan.md), [plan de implementación](cp3-chat-implementation-plan.md).

Los documentos CP1/CP2 y el plan de tareas son borradores preparados para revisión conjunta; su existencia no acredita los gates humanos ni trabajo de CP3 ejecutado.
