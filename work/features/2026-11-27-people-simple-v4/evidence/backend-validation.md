# Evidencia de backend People → V4

Implementación conforme a CP2; sin cambios de permisos, identidades Azure ni catálogos V2/V3. Archivos: `src/people/store.js`, `server.js`, `v4-directory.js` y tres archivos de prueba de dominio, proyección e integración.

| Par | Fase | Comando | Resultado observado |
| --- | --- | --- | --- |
| T01/T02 | RED | `node --test test/people-simple-domain.test.js test/people-v4-projection.test.js` | 12 pruebas: 11 fallan, 1 pasa. Falta `person.areas`; guardado legado pierde principal/extensiones; alias Equipo devuelve 404. Sin fallo de sintaxis ni importación. `backend-red.txt`. |
| T02 | RED | Mismo comando, con casos adicionales | La eliminación accidental del archivo canónico publicaba un directorio vacío en lugar de conservar la última proyección buena. `backend-empty-reset-red.txt`. |
| T01/T02/T05 | GREEN | `node --test test/people.test.js test/people-simple-domain.test.js test/people-v4-projection.test.js test/people-v4-integration.test.js` | 24/24 PASS, incluidos los siete casos del People heredado. `backend-green.txt`. |

También pasaron `node --check` para los tres módulos y `git diff --check`.

## Cobertura ejecutada

- Áreas múltiples, principal automática para una, vacía para cero, elección válida para varias; preservación de campos no editados y desconocidos existentes.
- Preservación del principal al guardar desde la vista completa; retiro del principal con varias áreas exige elección.
- Roles, Origin, confirmación, revisión optimista, identidades del snapshot y campos exactos.
- Archivo canónico guardado antes de publicar; acciones, lecturas y reintentos serializados bajo la misma cola de proceso por ruta canónica (un escritor).
- Publicación fallida conserva decisión People; recuperación mediante GET no crea historia adicional.
- Bindings exactos, duplicados/huérfanos rechazados, ausencia de tenant/oid en DTO público; ninguna escritura del archivo de identidades.
- Revisión semántica estable al cambiar notas o reintentar, incremental al cambiar directorio.
- Áreas archivadas conservadas, altas nuevas en archivadas rechazadas y borrado de área publicada bloqueado.
- Personas sin binding guardan su organización pero no se enrolan ni aparecen como vinculadas.
- Integración con instancia V4 real en datos temporales: el loader observa reemplazos atómicos y el endpoint SSO devuelve el mismo hash/revisión; metadatos legados y permisos intactos.
- Un estado canónico ausente/vacío de revisión 0 no reemplaza una proyección anterior no vacía.

## DTO y operación

`createPeopleServer` admite `v4Directory: {directoryDir,bindingsFile,identitiesFile}`. Variables: `PEOPLE_V4_DIRECTORY_DIR`, `PEOPLE_V4_BINDINGS_FILE`, `PEOPLE_V4_IDENTITIES_FILE`.

`state`, `action` y `v4/publish` devuelven `projection: {status,revision,contentHash,linkedPersonIds,unlinkedCount,message?}`. `linkedPersonIds` son IDs del snapshot Azure, no IDs de actor V4. `published` significa archivo derivado publicado; la UI debe verificar su hash/revisión en V4 y el vínculo de la persona antes de mostrar éxito aplicado. Las áreas/notas nunca conceden permisos.

La recuperación de arranque se expone como `server.ready`; no lanza errores no manejados y un fallo queda recuperable en la siguiente lectura/reintento. El montaje compartido debe ser de directorio completo, con permisos de escritura para People y lectura para V4. La migración debe sembrar primero los datos canónicos reconciliados.
