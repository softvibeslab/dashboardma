# Onboarding del equipo — Onboarding V4

Para integrarte a **usar**, **operar** o **desarrollar** V4. Edición 2026-12-01; el comportamiento publicado corresponde a las entregas del 26–27 de noviembre de 2026 ([informe completo](informe-2026-11.md)).

## Qué es V4 en una frase

El espacio donde el equipo analiza un requerimiento **antes** de construirlo: se completa la ficha funcional, la IA diagnostica qué falta, cada pregunta la responde y confirma una persona responsable, y un aprobador independiente acepta la versión funcional exacta antes de la preparación técnica.

## Primer día como usuario

1. **Acceso.** Entra a https://iamobilityappsinc.com/dashboard/onboarding-v4/ con **Ingresar con mi cuenta** (Microsoft). Si no entras, un operador debe agregar tu identidad (tid+oid) al archivo privado de identidades y roles, y recrear V4; tu nombre o correo no bastan.
2. **Tu rol.** `editor` crea y edita; `coordinator` asigna responsables en V4; `reviewer` puede aceptar o devolver el funcional cuando es el aprobador asignado e independiente; `reviewer` o `qa` revisan sus criterios asignados con independencia. Responder y confirmar una pregunta depende de ser su responsable y tener acceso al expediente, no de tener rol `qa`. Puedes combinar roles. Administrar áreas en Equipo requiere coordinación en People, configurada por separado.
3. **Tu área.** La pertenencia a un área (Backend, QA, Producto/BA…) la administra un coordinador en [Equipo](https://iamobilityappsinc.com/dashboard/equipo/); no se deduce de tu rol ni de tu correo. Si ves «Sin área asignada», pídele al coordinador que revise tu pertenencia.
4. **Primer recorrido.** Abre un requerimiento en **Equipo** y recorre Contexto → Funcional → Preguntas → Revisión → Entrega. Lee el [catálogo de casos de uso](casos-de-uso.md) para saber qué puedes hacer en cada pantalla, y la [guía de usuario](user-guide.md) para los pasos exactos.

### Las cinco reglas que no cambian

1. La IA **propone**; tú **decides**. Ninguna sugerencia se guarda sola.
2. Solo el **responsable** de una pregunta confirma su respuesta, con fundamento.
3. **Ver un adjunto no significa que Hermes lo haya leído**: revisa los contadores de cobertura.
4. Cambiar contenido **invalida** las decisiones que dependían de él; se reconfirma, no se asume.
5. La **aceptación funcional** es una decisión independiente sobre una versión exacta.

## Primer día como desarrollador

1. **Requisitos:** Node.js 20+, Google Chrome (o `CHROME_BIN`) para pruebas de navegador.
2. **Arranque local:**

   ```sh
   npm run review:v4
   # abre http://127.0.0.1:4194/dashboard/onboarding-v4/
   ```

   Genera cuatro identidades sintéticas (`ba`, `qa`, `reviewer`, `dev`) cuyas claves quedan en `.runtime/onboarding-v4-review/users.json`, fuera de Git. El modo local deshabilita Azure/IA, escucha solo en 127.0.0.1 y persiste en `data/onboarding-v4-local-review`.
3. **Verificar:**

   ```sh
   npm run check:v4    # sintaxis
   npm run test:v4     # suite V4 completa (330 pruebas al cierre de nov-2026)
   npm run smoke:v4    # comprobación anónima de la publicación
   ```

4. **Mapa de código:** módulos en `src/onboarding-v4/` y UI en `public/onboarding-v4/`; responsabilidades por archivo en [arquitectura](arquitectura.md) y [referencia técnica](technical-reference.md).
5. **Cómo trabajamos:** cada cambio sigue el harness del workspace — carril declarado, historia/contrato antes del código, tests primero con evidencia RED→GREEN, TRUST 5 antes de cerrar, y el estado vive en `work/features/<fecha>-<slug>/`, no en la conversación. Preferencia permanente del producto (en `AGENTS.md`): **todo flujo o interfaz nueva se presenta con wireframes y diagramas antes de implementar**.
6. **Lee primero:** [arquitectura](arquitectura.md) (fronteras que no se cruzan), el CP2 de la feature que vayas a tocar, y los [ADRs](arquitectura.md#decisiones-de-arquitectura-adrs).

## Primer día como operador

1. **Servicios:** `dashboardma-onboarding-v4` (web), `dashboardma-onboarding-v4-hermes` (perfil IA), `onboarding-v4-extractor` (lectura/OCR, arranque explícito) y `dashboardma-people` (Equipo). V2 y V3 no se tocan.
2. **Configuración:** variables y archivos privados (identidades, directorio de áreas, catálogo de conocimiento, claves) descritos en la [guía de V4](../README.md#configuración-interna); nunca entran a Git.
3. **Despliegue y rollback:** receta en [deploy.md](../deploy.md) y [manual de contexto § Operación](../context-files-and-proposal-review.md#operación). Rito obligatorio: drenar trabajos, respaldar, cambiar solo V4, smoke y verificación de preservación.
4. **Después de un reinicio del host:** reaplicar el [control de egress](../context-egress.md) con su recibo y arrancar el extractor antes de habilitar captura/extracción. No hay daemon que lo haga solo.
5. **Diagnóstico de errores:** tabla de códigos (`stale-revision`, `diagnosis-stale`, `team-directory-invalid`, `question-workflow-required`…) en la [referencia técnica](technical-reference.md#operación-y-validación).

## Pendientes que conviene conocer al llegar

- UAT formal y cierre global de la suite heredada (entorno Linux) siguen pendientes ([detalle](informe-2026-11.md#pendientes-y-riesgos-conocidos)).
- Faltan designar `reviewer`/`qa` corporativos para revisiones independientes.
- 17 identidades del snapshot Azure no tienen vínculo V4; las vincula operación, no la UI.

## Ruta de lectura sugerida

| Si eres… | Lee en este orden |
| --- | --- |
| Usuario nuevo | Esta página → [casos de uso](casos-de-uso.md) → [guía de usuario](user-guide.md) |
| PO / negocio | [Informe](informe-2026-11.md) → [casos de uso](casos-de-uso.md) → CP5 de la feature que te interese |
| Dev nuevo | Esta página → [arquitectura](arquitectura.md) → [referencia técnica](technical-reference.md) → CP2/ADRs de tu feature |
| Operador | [deploy.md](../deploy.md) → [context-egress.md](../context-egress.md) → [hermes-chat-operations.md](../hermes-chat-operations.md) → [manual de Equipo](../../people/equipo.md) |
