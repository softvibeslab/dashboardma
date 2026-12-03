# ADR-005 — People canónico, V4 derivado
Estado: aceptado como detalle del plan aprobado 2026-11-27.
Contexto: edición People separada de JSON privado V4; bind de archivo retiene inode al reemplazar.
Decisión: un escritor People para áreas/membresías; proyección versionada en directorio compartido, sin nuevo servicio ni credenciales al navegador. Vinculación privada exacta a roles V4, sin crear permisos. active opcional conserva historia y excluye nuevas asignaciones. Verificación de aplicación por revision/hash leídos por V4.
Alternativas: segundo CRUD duplica decisiones; mutar volumen V4 desde People mezcla responsabilidades; polling SSH y reinicio por cada cambio no es adecuado.
Consecuencias: se requiere montaje directorio y una actualización compatible V4; publicación puede quedar pendiente sin perder guardado. Áreas previamente compartidas se archivan en vez de borrarse desde legado. Snapshot Azure conserva cadencia y cobertura existentes.

Recuperación: se retira el lock de archivo wx heredado, que podía quedar huérfano tras guardar People y antes de publicar. Todas las operaciones conservan cola compartida de proceso por ruta y escritura atómica. Un único proceso People es precondición de despliegue; no se habilita réplica de escritura. Los locks antiguos no se interpretan como leases ni se borran. Prueba ejecutada: reinicio con estado avanzado y proyección anterior recupera sin duplicar historia (RED503→GREEN).
