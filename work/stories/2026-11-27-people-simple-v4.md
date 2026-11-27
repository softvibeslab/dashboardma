# Historia: Equipo, personas y áreas
**Readiness:** LISTA
**ID:** HU-PEOPLE-SIMPLE-V4
**Solicitante:** responsable del producto
**Product Owner (aprueba):** responsable del producto
**Fecha:** 2026-11-27
**Version:** v1

## 1. Resumen Ejecutivo
Crear la vista alterna Equipo para buscar una persona Azure, elegir áreas y guardar. Conservar Personas completa y conectar su directorio organizativo con V4.
## 2. Historia
Como coordinador quiero asignar una o varias áreas fácilmente para que el equipo vea primero sus preguntas en V4.
## 3. Insumos Recibidos
Plan de seis pasos y wireframe de tres vistas aprobados en conversación. Fuentes consultadas: People publicado ac4450d, V4 publicado b911161, documentación 800185d y sus módulos/directorio. Modo de contexto: workspace; no inferencia Hermes para definir esta historia.
## 4. Hechos Y Supuestos
People obtiene 28 personas de una copia Azure; su almacén organizacional está vacío. V4 ya tiene once asignaciones privadas. La identidad no se deduce por nombre o correo. Se conserva el runtime HTML/CSS/JavaScript y Node existentes.
## 5. Alcance
Incluye /dashboard/equipo/, Personas/Áreas, selector múltiple y principal, archivado, compatibilidad vista completa, proyección V4, migración reconciliada, documentación y publicación. No añade altas Azure, sincronización Azure en vivo, permisos, grants ni cambios V2/V3.
## 6. Usuarios, Roles Y Permisos
Sesión corporativa y roles actuales de People. Coordinator escribe; otras cuentas ya autorizadas consultan. Área y permiso permanecen independientes.
## 7. Flujos
Buscar → Editar áreas → seleccionar → elegir principal si varias → Guardar. Nueva área y renombrar/archivar desde pestaña Áreas. Vista completa preservada. Fallo de propagación no pierde lo guardado; conflicto conserva borrador.
## 8. Reglas De Negocio
Una área determina principal; varias requieren principal entre seleccionadas; sin áreas principal null. Áreas archivadas conservan historia y asignaciones existentes, sin nuevas membresías. Fuente Azure mantiene nombre/correo de solo lectura.
## 9. Diseno
**Estado del diseno:** Aprobado
Wireframe: work/features/2026-11-27-people-simple-v4/design/approved-wireframe.png. Tokens del wireframe: superficie blanca, borde gris, selección oliva, botón principal oscuro; tipografía del sistema y espaciado del producto. Estados carga/vacío/error/sin permisos/guardando/guardado y V4 pendiente se concretan sin añadir acciones.
## 10. Datos, Contratos E Integraciones
People es la fuente organizativa; V4 lee una proyección versionada. Contrato detallado en CP2; fuente única, miembros Azure sin vínculo V4 permanecen visibles sin enrolamiento automático.
## 11. Criterios De Aceptacion
| ID | Origen | Criterio | Tipo | Estado PO | Comentario PO |
|---|---|---|---|---|---|
| AC-01 | Proporcionado | Ruta alterna ofrece buscar/filtrar personas Azure y conserva la vista completa. | positivo | Aceptado | Plan y wireframe aprobados |
| AC-02 | Proporcionado | Guardar una o varias áreas y principal preserva los otros campos. | positivo | Aceptado | Plan y wireframe aprobados |
| AC-03 | Proporcionado | Crear, renombrar y archivar preserva referencias históricas y excluye nuevas asignaciones a archivadas. | borde | Aceptado | Plan y wireframe aprobados |
| AC-04 | Proporcionado | Cambios desde ambas vistas se publican en V4, con estado verdadero y recuperación de pendientes. | integración | Aceptado | Plan aprobado |
| AC-05 | Proporcionado | Conserva identidad Azure, roles, grants, datos V4 y V2/V3; no duplica directorios editables. | regresión | Aceptado | Plan aprobado |
| AC-06 | Propuesto IA derivado | Conflictos/red/sesión caducada preservan el borrador y no anuncian éxito falso. | negativo | Aceptado | Concreta conservación del plan |
| AC-07 | Propuesto IA derivado | Teclado y móvil permiten completar el flujo; documentación y publicación verificadas. | accesibilidad | Aceptado | Concreta entrega del plan |
## 12. Escenarios De Prueba
| ID | AC cubiertos | Tipo | Precondicion | Pasos | Resultado esperado | Datos | Nivel | Origen | Estado PO |
|---|---|---|---|---|---|---|---|---|---|---|
| ESC-01 | AC-01 AC-02 | positivo | directorio sintético | Buscar, editar varias áreas y guardar | Principal y campos preservados | DS-01 | unit/HTTP/browser | Propuesto IA derivado | Aceptado |
| ESC-02 | AC-02 AC-03 | borde | área activa y membresía | Archivar, intentar nueva membresía, responder pregunta existente | Historial conservado y nuevas selecciones bloqueadas | DS-01 | unit/HTTP | Propuesto IA derivado | Aceptado |
| ESC-03 | AC-04 AC-05 | integración | binding verificado y lector V4 | Guardar desde ambas vistas, comprobar hash, simular error/reintentar | Una fuente; proyección recuperada sin grants ni duplicado | DS-01 | integración | Propuesto IA derivado | Aceptado |
| ESC-04 | AC-05 AC-06 | negativo | revisión obsoleta/usuario lector | Guardar concurrentemente, enviar otro origen, fallar publicación | Rechazo correcto, borrador retenido y guardado separado de publicación | DS-01 | HTTP/browser | Propuesto IA derivado | Aceptado |
| ESC-05 | AC-01 AC-07 | UAT | navegador sintético | Escritorio/móvil, teclado, edición/áreas/vista completa | Flujo legible y accesible con evidencia | DS-01 | browser/UAT | Propuesto IA derivado | Aceptado |
## 13. Datos De Prueba
| ID | Descripcion | Origen | Registros | Por que aplica | Validado PO | Comentario PO |
|---|---|---|---|---|---|---|---|
| DS-01 | Personas ficticias example.com, áreas activas/archivada, bindings sintéticos y permisos lector/coordinador | Simulado IA | 4 personas, 4 áreas | Todos los escenarios | Si | Wireframe de ejemplo aprobado; identificadores técnicos simulados |
## 14. Mapa De Cobertura
AC-01/02→ESC-01; AC-03→ESC-02; AC-04/05→ESC-03; AC-05/06→ESC-04; AC-07→ESC-05.
## 15. Requisitos No Funcionales
NFR-001: SSO/Origin/RBAC/revisión/auditoría actuales. NFR-002: persistencia atómica y último directorio válido ante error. NFR-003: sin CDN ni secretos/datos reales en fixtures. NFR-004: no cambiar roles ni grants. NFR-005: no desbordamiento horizontal a 390px; foco y etiquetas accesibles.
## 16. Seguridad, Privacidad Y Casos Borde
Nombre y correo privados tras SSO. Binding explícito actor/persona validado contra identidades, nunca correo inferido. Datos reales y respaldo solo VPS. Personas no vinculadas pueden configurarse en People, pero se informa que falta vínculo V4.
## 17. Puntos Abiertos
Sin preguntas bloqueantes. Altas Azure y cambios de permisos quedan fuera del alcance aprobado.
## 18. Dependencias Y Riesgos
Copia Azure anterior; mostrar fecha real. Archivo montado por inode: sustituir por directorio. Datos existentes: reconciliación con respaldo y conteos exactos, abortar conflictos no esperados.
## 19. Estrategia De Pruebas TDD
T01 People dominio/HTTP; T02 publicación; T03 V4 archivado; T04 UI; T05 integración. Cada comportamiento nuevo tiene RED→GREEN. Configuración, documentación y recuperación sin modificaciones de la fuente publicada tienen excepción TDD con comparación de hashes/validación.
## 20. Documentacion A Producir
Manual Equipo, referencia técnica, operación y rollback, wireframe y evidencia sintética.
## 21. Carril Recomendado
Contrato CP0–CP5: varias capas y contrato compartido.
## 22. Aprobacion Del Product Owner
**Decision del PO:** Aprobada
**Aprobado por (nombre y rol):** solicitante, responsable del producto
**Fecha de aprobacion:** 2026-11-27
**Evidencia de aprobacion (cita y canal):** «ok hazlo» — conversación de Codex tras el plan y el wireframe. Autoriza implementación de la vista alterna y conexión V4 descritas; no autoriza permisos adicionales.
**Version aprobada:** v1 del plan/wireframe; formalización técnica en CP2.
## 23. Revisiones
v1: formalización previa al código.
