# ADR · destinos y activación de integraciones

**Estado:** implementado conforme al CP2 aprobado (D-04). Verificación consolidada en CP4.

## Azure y reportes

La identidad de un recurso externo es organización + proyecto + ID, y la conexión es una
referencia privada estable. `AzureConnections` comprueba las listas de lectores de conexión
y proyecto en cada operación; el catálogo sigue decidiendo el acceso al expediente. El
registro no concede acceso a repositorios ni cambia la clasificación comercial del caso.

V4 usa un conector acotado por destino, conservando V2/V3 sin modificaciones. Las URLs
introducidas se interpretan localmente; las consultas se construyen desde el registro. Se
mantienen límites, timeouts, política de lectura y rechazo de redirecciones del conector
existente. La metadata `azureConnectionId` queda fuera del snapshot firmado por hash.

El selector recibe `legacyDefault` solo si el destino fijo está autorizado; nunca se escoge
la primera conexión disponible. La configuración legacy sin registro conserva su destino
anterior. Configurar el registro exige declarar expresamente ese default si se desea seguir
admitiendo peticiones sin selección.

Los reportes tienen identidad por caso y versiones inmutables. El alias numérico antiguo
queda ligado a su tuple original; una colisión en otra organización usa la URL por caso.
El HTML se sirve después de autorizar el caso y su destino, no directamente desde disco.
En revisión local se emite una segunda cookie de la misma sesión limitada a
`/dashboard/enrich`; cerrar sesión elimina ambas. La sesión SSO mantiene su implementación.

## Documentos Microsoft

El adaptador autenticado es una dependencia de servidor inyectada, desactivada sin provider,
clave de cifrado, callback y hosts autorizados. El provider debe completar la validación
criptográfica OIDC/PKCE y la descarga segura. No se implementa un validador JWT propio ni se
adivinan scopes corporativos. La interfaz y el contrato del provider están en
`src/onboarding-v4/document-connections.js` y `microsoft-document-reader.js`.

Tokens, estado y nonce permanecen en almacenamiento privado cifrado con AES-256-GCM, clave
externa y archivos 0600. La clave y los tokens no forman parte del expediente ni del cliente.
Una intención pendiente puede retomarse tras conexión válida; solo una extracción completa
entra automáticamente al contexto. La extracción parcial exige promoción explícita.

La configuración concreta de Entra y el provider de producción siguen siendo DOC-01. Las
referencias oficiales consultadas para esta frontera son la
[autorización por código](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow),
[lectura de contenido](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content?view=graph-rest-1.0)
y [resolución de enlaces compartidos](https://learn.microsoft.com/en-us/graph/api/shares-get?view=graph-rest-1.0).

## Colaboración y notificaciones

People es el único escritor de contactos externos; V4 consume su proyección v2, compatible
con directorios v1. La participación externa usa sesiones diferentes y preguntas asignadas
individualmente. Sus aportaciones son propuestas; la confirmación conserva su dueño interno.

El outbox persiste un registro por pendiente/versión/umbral/canal y separa correo de Teams.
El modo predeterminado es `disabled`. La política aprobada observa 24 horas y vencimiento;
un transporte debe confirmar su resultado antes de mostrar aceptación por proveedor.
Un resultado incierto no se reenvía automáticamente. La API proyecta solo estados reducidos.

No se agregó una dependencia de npm, no se realizaron envíos y no se habilitó escritura Azure.
