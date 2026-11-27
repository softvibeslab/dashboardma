# CP2 — contrato de Equipo y publicación del directorio
Estado: formalización del plan y wireframe aprobados por «ok hazlo» el 2026-11-27. No requiere cambio de tecnología: continúa Node ESM y HTML/CSS/JavaScript del producto. No modifica Azure, permisos ni V2/V3.

## Criterios de aceptacion y trazabilidad
Los criterios AC-01…AC-07 y escenarios de la historia son normativos: REQ-001/AC-01 se concreta en secciones 2/5; REQ-002/AC-02 en 1/2; REQ-003/AC-03 en 1/4; REQ-004/AC-04 en 3; REQ-005/AC-05 en 3/6; REQ-006/AC-06 en 2/3/5; REQ-007/AC-07 en 5/6. Cada criterio tiene evidencia en CP4.

Seguridad y requisitos no funcionales: NFR-001 conserva SSO exacto, Origin, RBAC, revisión y auditoría; NFR-002 escritura atómica y último archivo válido ante fallos; NFR-003 sin CDN ni datos reales/secretos en pruebas; NFR-004 sin cambios a roles/grants; NFR-005 interfaz a 390px sin desbordamiento y control de foco/teclado. La recuperación requiere un único proceso escritor.

## 1. Fuente y modelo
People conserva archivo {revision,areas,people,history}. Area {id,name,active}. Person añade primaryAreaId:string|null a {id,areas,responsibilities,enabled,notes}. IDs estables. Una área→principal automática; cero→null; varias→principal explícita incluida. Omisión en person.save legado conserva principal si sigue seleccionado; de otro modo con varias se rechaza con mensaje para elegir. Formulario viejo incorpora selector compatible. No convertir enabled organizativo en revocación de acceso.
Archivar conserva membresías existentes, nombres y referencias V4. Prohibidas nuevas membresías en archivada; puede retirarse una anterior. Nueva UI no ofrece borrado. El borrado legado permanece para áreas no compartidas; cuando un área ya se publicó a V4, devuelve 409 con indicación de archivar, pues puede tener referencias históricas. No leer todos los expedientes desde People para inferir ausencia de uso.

## 2. HTTP People / UI alterna
Se conservan /dashboard/people/api/health, /api/state y /api/action y sus contratos.
Se sirven assets estáticos /dashboard/equipo/, /index.html, /app.js, /styles.css (y módulo UI si necesario) desde el mismo proceso People. SSO devuelve returnTo de Equipo cuando la petición viene de la nueva vista, mediante GET /dashboard/equipo/api/state y POST /dashboard/equipo/api/action como alias de la API con mismas autorizaciones; no duplicar almacenamiento.
POST action agrega type=person.areas, id, revision, confirm:true, data:{areas,primaryAreaId}. Solo coordinator, Origin exacto, campos exactos, revisión vigente, persona en snapshot. Cambia únicamente áreas/principal, preserva otros campos y audita. person.save acepta primaryAreaId opcional y preserva desconocidos existentes.
GET state agrega projection:{status:'published'|'pending'|'disabled',revision,contentHash,linkedPersonIds,unlinkedCount,message?} sin tenant/oid/bindings privados. Respuesta action añade projection y conserva state. El guardado canónico exitoso no se reporta fallido si solo falla publicación.
POST /api/v4/publish (ambos prefijos) exige coordinator/Origin, {revision,confirm:true}; reintento idempotente de proyección, no guarda otra vez ni duplica historia.
GET state y arranque reintentan proyección pendiente de forma acotada; las llamadas concurrentes se serializan con la escritura para impedir publicar revisiones antiguas después de nuevas.

## 3. Proyección / identidad
PEOPLE_V4_DIRECTORY_DIR: directorio derivado dedicado, montaje People rw y V4 ro; archivo team-directory.json.
PEOPLE_V4_BINDINGS_FILE: privado schema people.v4-bindings.v1, bindings:[{personId,actorId,tid,oid}]. IDs únicos y vínculo exacto con PEOPLE_V4_IDENTITIES_FILE (array roles V4 actual); no inferir por correo/nombre. Vínculo huérfano/duplicado o archivo inválido rechaza publicación completa y conserva última buena. Sin áreas para persona no se publica membresía; personas sin binding permanecen People y se muestran pendientes de vinculación, no se autoenrolan.
Publicador usa fuente canónica vigente, áreas ordenadas/miembros ordenados y {schema:'onboarding.v4.team-directory.v1',revision,areas,memberships}. active se normaliza a true salvo false. Membership usa actorId/primaryAreaId/areaIds. Conserva área archivada y membresías para continuidad. Los IDs de área iniciales son los ya existentes en V4, reconciliados.
Revisión derivada es monotónica desde archivo anterior; mismo contenido conserva revisión. Publicación nueva es anterior+1 (primera inicialización no reduce revisión existente). Cambio de notas no invalida diagnóstico. JSON se valida y se escribe atómicamente en directorio; no sustituir último archivo bueno por vacío si un input falla.
Un archivo debe caber en límites TeamDirectory vigentes. Error de escritura deja People guardado y estado pending. Cola de proceso única por ruta canónica serializa act/read+publish/retry; el arranque repara estado persistido pendiente. People exige un solo proceso escritor: no usa locks persistentes que bloqueen tras un crash. El despliegue detiene el proceso anterior antes de iniciar el nuevo. No historial nuevo por republicar idéntico.
V4 monta directorio completo y relee por operación. GET /dashboard/onboarding-v4/api/team-directory-status usa SSO actual y devuelve solo {revision,contentHash}, calculado con teamDirectoryHash. UI dice Aplicado en V4 solo si ambos coinciden; si no verifica, dice guardado/pendiente. Persona sin binding recibe mensaje propio, nunca éxito V4 para esa asignación.

## 4. Extensión V4 archivado
TeamDirectory areas admite active?:boolean (omitido=true); exporta teamDirectoryHash, hash SHA256 sobre áreas normalizadas {id,name,active} y membresías (semántica/orden estable del publicador). La detección de cambios misma revisión incluye active.
Diagnóstico y validador de salida solo aceptan áreas activas para nuevas preguntas. Adopción rechaza clasificar en archivada. Asignación solo permite activa, o conservar la misma archivada que ya tiene esa pregunta. Selector muestra activas más actual archivada identificada. Preguntas previas siguen visibles/filtrables, con sus nombres. Claim de una pregunta existente archivada permanece permitido para miembro elegible; draft/confirm no cambian. No alterar roles/grants/elegibilidad.
El endpoint de estado no expone nombres/miembros ni modifica casos.

## 5. UI aprobada
Personas: búsqueda nombre/correo, filtro áreas/Sin área, listado nombre/correo/chips y Editar áreas. Drawer accesible: identidad readonly, checks multiselección, selector principal solo seleccionadas, Cancelar/Guardar áreas. Único guardado explícito; sin checkbox redundante. Advertir al salir con cambios y conservar borrador en fallo/409; refrescar base explícitamente antes de reintentar, sin pisar decisiones concurrentes.
Áreas: nombre, conteo, Nueva área; menú Renombrar/Archivar y restaurar archivadas desde filtro. Archivo confirmado con efecto claro; controles deshabilitados para lector. Vue/React/CDN no requeridos.
Fecha real de snapshot; no llamar Sincronizar Azure a recargar copia. Texto simple, estado aria-live, Escape/foco al cerrar drawer, navegación teclado, 390px sin overflow. Vista completa y V4 mediante enlaces. Responsabilidades/frentes/notas no se repiten en vista simple.

## 6. Migración/publicación
Reconciliar bajo respaldo la copia Azure con bindings autorizados y once membresías actuales; People vacío comprobado. Abortar si aparecieron registros/conflictos inesperados. Sembrar mismo directorio actual revision1 como base y luego publicar derivado. Roles y grants idénticos. No guardar nombres/correos corporativos en Git.
Restaurar fuentes People exactas ac4450d con procedencia registrada antes de extenderlas; no publicar V2/V3 local divergente. Backups privados; drenar trabajos V4, construir imágenes y preflight temporal sin segundo escritor. Reemplazar solo People/V4; preservar volúmenes e historial. Smoke dos vistas/SSO/status y comparación V2/V3. Rollback restaura runtime/montajes compatible con active, nunca volumen antiguo sobre nuevas escrituras.
