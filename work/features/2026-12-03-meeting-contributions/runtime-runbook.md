# Continuación en Cursor y activación

La aprobación D-04 habilitó esta implementación. No se necesita volver a aprobar el mismo
contrato para revisar o ejecutar sus pruebas locales. La rama es
`feat/v4-meeting-contributions-20261203`, creada desde `aaa9605` en el worktree
`.runtime/v4-meeting-contributions` del producto; el checkout principal conserva sus cambios.

## Revisión local

Abrir el worktree en Cursor. Leer primero `cp2-spec.md`, `cp4-validation.md` y este documento.
Ejecutar `npm run check:v4`, `npm run test:v4`, `npm run check:people` y `npm run test:people`.
Para una revisión manual usar el procedimiento existente `npm run review:v4`; no reutilizar
tokens o datos productivos en las pruebas. Las pruebas de navegador usan perfiles Chrome
temporales y datos sintéticos, sin operar las sesiones del usuario.

Recorrido: Contexto (declaración, fuentes y consistencia) → Preguntas (reformular, propuestas
documentales, responsable, fecha e invitaciones) → Revisión → Entrega (WBS, revisión,
estimación, fechas y borrador Azure) → Reporte (histórico y versiones). Los contactos externos
se administran en la vista Personas existente y se publican al directorio V4.

## Azure de varias organizaciones

`V4_AZURE_CONNECTIONS_FILE` apunta a un JSON privado, legible solo por el proceso de V4.
`secretRef` es el nombre de una variable de entorno con prefijo `V4_AZURE_PAT_`; nunca su
valor. Ejemplo sintético:

```json
{
  "schema": "onboarding.v4.azure-connections.v1",
  "revision": 1,
  "legacyDefault": null,
  "connections": [{
    "id": "demo",
    "label": "Organización de prueba",
    "organization": "https://dev.azure.com/example",
    "enabled": true,
    "secretRef": "V4_AZURE_PAT_DEMO",
    "readerActorIds": ["synthetic-reader"],
    "writerActorIds": [],
    "projects": [{
      "project": "Demo",
      "readerActorIds": ["synthetic-reader"],
      "writerActorIds": []
    }]
  }]
}
```

Configurar también los bindings/grants del catálogo de conocimiento que correspondan.
El registro se carga al iniciar: aplicar cambios de archivo mediante reinicio controlado del
proceso. El servicio consulta los grants del registro activo en cada operación. Las capturas
existentes se concilian por tuple sin reescribir hashes. Si una conexión desaparece, no se
usa otra como fallback. El estado de escritura continúa `read-only`.

## Activaciones pendientes

| Capacidad | Dependencia concreta | Comportamiento actual |
|---|---|---|
| Microsoft privado | Provider OIDC/Graph, app/scopes autorizados, callback HTTPS, hosts y clave externa 32 bytes | `disabled`; implementación local y pruebas con provider sintético |
| Correo + Teams | Adaptadores y resolución autorizada de destinatarios | `disabled`; bandeja y estados disponibles, sin envíos |
| Azure multiorganización real | Registro privado, grants, credenciales y bindings de catálogo | Conector probado con transporte sintético; legacy conserva configuración previa |
| Publicación de tareas Azure | Contrato A2 de tipos/campos, jerarquías y traducción de personas | Borrador local inmutable; confirmación devuelve `azure-write-disabled` |
| Calendario automático | Calculadora vigente no localizada y reglas operativas | Fechas/sprint manuales; no cálculo inventado |
| Dependencias 5% | Confirmar base y condición de aplicación | Subtotal PERT + 10% comprobado; ajuste manual explícito o pendiente |

Microsoft se configura mediante `createV4Server({documentConnectionOptions})` con los métodos
documentados del provider. No existe carga automática de un módulo arbitrario desde el entorno.
Notificaciones se configuran con `questionNotificationOptions`: modo `disabled`, `dry-run` o
`live`, adaptadores separados y `resolveDestination`. Con un modo activo, el proceso evalúa
el outbox cada minuto y al iniciar; `server.runQuestionNotifications()` permite una ejecución
controlada en pruebas. Configurar primero `dry-run`. Un recibo `unknown` requiere conciliación,
no reintento ciego. Credenciales/destinatarios no se almacenan en el repo.

## Publicación y reversión

Esta entrega no modifica el servicio publicado. Antes de publicar, comparar la revisión de
release vigente, realizar copia del almacén y probar UAT con identidades autorizadas. No
considerar una prueba con adaptadores sintéticos como validación de Graph, Hermes o Azure real.
Las nuevas estructuras son aditivas; conservar copia antes de usar un binario anterior, pues
un directorio People v2 requiere el lector actualizado. Revertir código no elimina versiones
de reportes, invitaciones o outbox: la restauración de datos debe ser deliberada.
