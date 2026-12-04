# CP0 — Conexión del expediente con código y evidencia de CI

**Status:** discovery
**Fecha:** 2026-12-02
**Carril:** Contrato — backend, frontend e integración externa.
**Producto:** dashboardma / Onboarding V4.
**Origen:** el usuario respondió «hazlo porfa» al siguiente paso propuesto: validar el requerimiento real y, después, conectar CP3–CP5 al repositorio y sus pruebas.

## Objetivo

Vincular el expediente con revisiones concretas del código del producto y consultar pruebas ya ejecutadas. Hoy CP3 registra referencias técnicas y CP4 registra evidencia declarada por una persona. El portal no consulta Git ni certifica ejecuciones de CI.

La autorización permite investigar y preparar esta conexión. Se confirmó acceso de lectura a referencias y definiciones de CI de Web/MAUI; falta acordar el conjunto objetivo y comprobar sus resultados de ejecución. No se ha aprobado un contrato de integración específico ni se ha implementado este nuevo flujo.

## Alcance propuesto

1. Relacionar cada capa con uno o varios repositorios y commits inmutables. Una rama es una referencia de navegación; el commit identifica la versión evaluada.
2. Consultar ejecuciones existentes de CI correspondientes a esos commits y mostrar su resultado, fecha, origen y cobertura disponible.
3. Revisar e incorporar evidencia comprobable al expediente. Separar pruebas, seguridad y TRUST 5. Un pipeline verde por sí solo no acredita las tres categorías.
4. Invalidar la vigencia cuando cambien el código objetivo, el plan o el funcional que sustenta la evidencia.
5. Mantener la revisión independiente y el cierre humano de CP3, CP4 y CP5.

Este alcance inicial no incluye lanzar pipelines, desplegar el producto, cambiar sus ramas, ampliar permisos ni aprobar checkpoints automáticamente.

## Estado comprobado

- La fuente del requerimiento sí menciona repositorios de aplicación móvil, Web y servicios; el marco y el portal no son sustitutos del código del producto.
- Se localizaron seis copias Git del producto en el servidor, incluidas ramas relacionadas con la historia. La consulta REST posterior confirmó que los commits remotos de Web y las dos ramas móviles coinciden con los snapshots locales.
- La autenticación de `git ls-remote` falló. Como alternativa, la conexión Azure ya configurada para V4 permitió leer metadatos, referencias y definiciones de pipelines de Web/MAUI mediante REST (HTTP 200). No se cambiaron credenciales, permisos, checkouts ni referencias.
- Las definiciones de CI y sus plantillas deben comprobarse para determinar qué pruebas producen y dónde se conservan sus resultados.
- Las definiciones de Web/MAUI están habilitadas, pero sus consultas por las tres ramas concretas no devolvieron ejecuciones. Las plantillas referenciadas devolvieron HTTP 404; no se puede concluir si falta el repositorio o su visibilidad. No se verificó su contenido ni se lanzaron pipelines.
- La validación interactiva del caso real requiere la sesión de Microsoft del usuario, solicitada en la conversación. La auditoría de solo lectura se conserva separada de una incorporación o aprobación.

## Decisiones pendientes antes de CP2

| Decisión | Motivo | Recomendación |
|---|---|---|
| Referencia objetivo por capa | Existen dos ramas móviles de la historia y checkouts distintos; se confirmaron sus commits remotos. | Elegir el conjunto de commits de la primera parte del requerimiento. |
| Conexión de lectura a repositorios y ejecuciones | REST funciona con la conexión Azure existente; Git CLI requiere configuración distinta. | Definir el contrato sobre la conexión de lectura comprobada, sin ampliar permisos ni guardar secretos en formularios/evidencias. |
| Pipeline y resultados comprobables | Una definición no demuestra que una ejecución terminó ni qué comprobó. | Identificar ejecución, commit, suite, resultado y artefacto por categoría. |
| Contrato de integración | El registro actual admite un solo repositorio; el producto cruza varios. | Proponer contrato aditivo, compatibilidad de registros anteriores y pruebas de vigencia, permisos e idempotencia. |

## Diseño y validación prevista

Ver [wireframes](design/wireframe.html) y [diagrama](design/flow.md). Son propuestas con datos sintéticos, no pantallas publicadas.

El contrato deberá cubrir casos sin acceso, sin ejecución, ejecución fallida, en curso, resultados incompletos, evidencia de otro commit y cambio de versión durante la consulta. Las pruebas del portal no se registrarán como pruebas del producto. Ninguna investigación marca CP3–CP5 como aprobados.

**Excepción TDD:** documentación y diseño propuesto; no hay cambio de código productivo. La implementación requerirá historia lista, CP2 y evidencia RED → GREEN.
