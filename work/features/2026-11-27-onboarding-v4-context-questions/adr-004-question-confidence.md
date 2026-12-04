# ADR-004 — confianza y pertenencia en preguntas de V4

Estado: aceptado como concreción del plan aprobado, 2026-11-27.

Separar metadatos questionDetails del DTO funcional legado permite guardar borradores/sugerencias sin convertirlos en decisiones. Confirmación explícita del responsable pasa por el dominio y cambia bindings relevantes; editar el borrador de una pregunta ya gestionada no invalida aprobación ni se vuelve evidencia.

La pertenencia de área es directorio privado por identidad, independiente de permisos. Asignar no concede acceso. La elegibilidad se calcula antes de cambiar ownerId porque el acceso a casos sin clasificar ya considera asignaciones.

El conocimiento compartido se limita en esta entrega a ficha/fuentes vinculadas visibles en el caso, antes de recuperar contenido externo. El chat general conserva búsqueda RK-001. Una futura ampliación compartida a otras fuentes requiere validar audiencia/reutilización; no asumir que permiso de lectura individual equivale a publicar al equipo.

Se conservan historial, IDs y gate previo del legado sin inventar confirmaciones. Una acción explícita activa gestión nueva. Esa primera activación, incluso al guardar el primer borrador, incrementa functionalVersion y cambia su hash para dejar pendiente una aceptación anterior al nuevo gate. Adoptar un duplicado legado conserva su respuesta/responsable y agrega seguimiento; adoptar un duplicado gestionado no modifica sus decisiones. Los cambios relevantes invalidan confirmaciones; no usar functionalVersion global como dependencia ni el agregado de preguntas que incluye la respuesta que acaba de confirmarse.
