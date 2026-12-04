# Configuración operativa del directorio de equipo

Fecha: 2026-11-27. Carril: Contrato — operación del directorio privado previsto en [CP2, sección 2](cp2-spec.md), sin cambio de código ni contrato.

## Solicitud y alcance

El solicitante autorizó añadir el área IA/Lead y configurar once personas con las áreas indicadas, vinculadas a sus cuentas Azure. La relación nominativa permanece únicamente en configuración privada del VPS. Se conserva el ID `product` con etiqueta Product Manager / Product Owner y `mobile` con etiqueta Móvil / Android; se añade `ai-lead`. Las demás áreas se conservan.

Cinco identidades existentes conservan ID, tenant, object ID y roles. Las seis altas reciben identidad Azure verificada y membresía, inicialmente sin roles de edición, revisión, QA o coordinación. El área no concede permisos. La preferencia de permisos adicionales está pendiente de respuesta del solicitante; no se presume aprobación de ninguno. No se modifican grants de cliente/proyecto.

## Preparación y validación

- Identidades verificadas contra Azure DevOps Graph, con origen AAD, tenant coincidente, correo/UPN exactos y object ID. Las cinco existentes coinciden con el vínculo SSO previo. Se excluye una identidad antigua marcada con conflicto de UPN; no se selecciona por nombre.
- Candidato privado: once identidades, once membresías, nueve áreas y revisión 1.
- Archivo de identidades propio de V4: la fuente de roles V3 compartida se conserva sin cambios.
- Compose válido. Preflight del candidato con la imagen publicada y datos temporales: runtime, SSO, Azure y Hermes disponibles; once identidades válidas. No se abre un segundo escritor del volumen productivo.
- Publicación verificada con la misma imagen de código: nueve áreas, once membresías y once identidades cargadas; todas resuelven su área principal. El contenedor está saludable y Hermes está disponible.
- Smoke público definitivo: 7/7 PASS, SSO configurado, assets disponibles y rechazo anónimo correcto. No se realizó inicio de sesión interactivo de una persona Azure.
- Se conservaron en bytes los cuatro archivos del volumen, el catálogo de conocimiento y los roles V3. El contenedor V3 conserva identidad, imagen y fecha de inicio. Respaldo privado y recibo en [evidencia de publicación](evidence/team-directory-publication.json); [smoke público](evidence/team-directory-public-smoke.json).
- Gobierno estricto con el perfil del producto y la feature: PASS; [salida](evidence/team-directory-governance.txt). `git diff --check`: PASS.
- La primera comprobación pública tras recrear encontró redirecciones/404 mientras el contenedor esperaba su healthcheck de 30 segundos. Con estado `healthy`, la comprobación definitiva pasó. No se modificó routing ni código.

Excepcion TDD: configuración operativa y documentación, sin modificación de código productivo. Se valida el candidato con los validadores y runtime publicados, se verifica preservación y se ejecuta smoke de la publicación; no se introducen pruebas que repliquen los datos personales.

## Administración existente y pendiente

El CRUD está en [Personas](https://iamobilityappsinc.com/dashboard/people/), bajo el rol coordinador. Administra áreas y organización de personas que ya existen en la copia Azure; no crea identidades ni concede roles. La guía y referencia técnica describen los pasos.

People todavía no alimenta TeamDirectory V4. Pendiente para una historia posterior: reutilizar People mediante una proyección explícita de identidad Azure a actor V4, definición de área principal, revisión, auditoría y sincronización. No hay un segundo CRUD implementado dentro de V4.

## TRUST 5

- Tested: preflight con imagen publicada y candidato válido; smoke 7/7 y preservación ejecutada. Sin cambio de código, no se repite la suite de 225 pruebas ya validada para esta misma imagen.
- Readable: documentación funcional en español y diferencia explícita entre área y permisos.
- Unified: configuración conforme a CP2, IDs existentes conservados y sin duplicar el CRUD.
- Secured: identidades y evidencias nominativas fuera de Git; sin roles elevados nuevos ni grants inferidos.
- Trackable: autorización en la conversación, candidato/recibo privado y evidencia operativa sanitizada en esta feature.
