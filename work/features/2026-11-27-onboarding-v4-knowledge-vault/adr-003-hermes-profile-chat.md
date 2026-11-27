# ADR-003 — perfil nativo dedicado y acciones mediadas en V4

**Aprobación vigente (2026-11-27):** «Apruebo el contrato y la historia; implementa y publica» — solicitante/PO, conversación de Codex. Contrato e historia v1 aprobados; implementación y publicación autorizadas. Los textos de planificación de abajo se conservan como línea base; la ejecución y su evidencia se registran en CP4/CP5.

**Estado:** propuesto, pendiente de aprobación con CP2.
**Fecha:** 2026-11-27. **Decisor:** responsable del producto / responsable técnico.

## Contexto

El usuario pide un perfil Hermes propio y un chat que consulte el trabajo actual y permita completar/enriquecer mediante propuestas, guardadas por una orden explícita. El broker documental existente no ejecuta herramientas ni carga un perfil; el puente nativo candidato es de solo lectura. V4 tiene sesiones SSO, escrituras por revisión, recibos y recuperación de borradores que deben preservarse.

## Decisión propuesta

Crear el perfil `onboarding-v4` y cargar SOUL/contexto/skills explícitamente mediante un mediador propio y núcleo nativo AIAgent fijado a una revisión probada. Conectar la app por socket Unix privado. Mantener permisos, selección de fuentes, almacenamiento de conversación y mutaciones funcionales en el backend de V4.

Perfil compartido significa identidad de producto, no memoria indiscriminada de usuarios/clientes. Conversaciones y recuperaciones se vinculan al actor, cliente, proyecto y expediente; los archivos globales de memoria solo contienen conocimiento aprobado para reutilización. Un único escritor administra el perfil.

Consultar/proponer no escribe la ficha. Aplicar requiere una solicitud estructurada originada por la persona, propuesta y selección exactas, permisos vigentes y comprobación de versión. El modelo no puede autorizar su propia escritura. El dominio existente guarda el resultado y un recibo idempotente; la UI combina esa versión con borradores locales.

## Alternativas consideradas

| Alternativa | Evaluación |
|---|---|
| Renombrar el broker actual a Hermes | No carga perfil, skills ni herramientas; no cumple lo solicitado |
| Conectar el navegador al gateway personal | Mezcla ámbito/configuración y no aplica permisos V4 a cada consulta/acción |
| Basarse en endpoints recientes de Hermes sin comprobar runtime | La documentación actual no demuestra compatibilidad de la versión instalada |
| Permitir al agente editar JSON directamente | Evita el dominio, control de versiones y recibos; arriesga pérdida de borradores |
| Perfil nativo y mediador propio | Permite identidad y herramientas reales con contratos de V4 y pruebas reproducibles |

## Consecuencias

Nuevo servicio, recursos de perfil y almacenamiento de chat; límites operativos y evidencia real de integración necesarios. Reutilización de validadores y funciones del dominio, pero adaptación explícita para propuestas de chat y expedientes manuales. La cola con escritor único evita prometer escalado multiproceso sobre los ficheros actuales.

El esquema legado continúa legible y los brokers de V3 no se modifican. La bóveda/OCR se integra por capacidades declaradas a medida que sus contratos se implementan; el chat no afirma haber leído contenidos pendientes.

El [anexo de dominio](chat-domain-contract.md) añade un catálogo privado explícito porque los roles actuales no son permisos por proyecto. Las citas externas quedan en manifiestos/recibos, sin falsear snapshots Azure. El mediador solo ofrece herramientas de lectura; la aplicación procede de una solicitud humana autenticada y operaciones tipadas, conservando metadatos del dominio.

## Validación requerida

Matriz [AC-CHAT-001…028](chat-test-plan.md), marcador sintético de SOUL/skills cargados, denegación de herramientas fuera de ámbito, ausencia de memoria privada compartida, permisos antes de recuperar/aplicar, idempotencia tras reinicio, conservación de borradores, Chrome y prueba real acotada en expediente sintético. No ejecutadas todavía.

## Detalle operativo validado — 2026-11-27

El perfil nativo registrado es `/root/.hermes/profiles/onboarding-v4`; el mediador carga explícitamente SOUL, AGENTS, ocho skills y el manifiesto validado. Estos recursos se montan en solo lectura en `/profile`. Hermes crea logs y estado temporal durante el arranque: por eso cada worker usa un `HERMES_HOME` efímero dentro de su namespace, con enlaces a los recursos inmutables. Ese directorio se destruye al finalizar. Las conversaciones durables pertenecen al almacenamiento V4, nunca a la memoria global de Hermes.

El supervisor lee la credencial existente del proveedor; el worker AIAgent no puede verla ni abrir red. El catálogo vacío expresa clasificación pendiente, sin ampliar permisos por conveniencia. La receta de servicio es exclusiva de V4 y no inicia canales, gateway ni cron compartidos.
