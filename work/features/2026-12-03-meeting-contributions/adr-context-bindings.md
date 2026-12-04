# ADR · compatibilidad del contexto y seguimiento de contradicciones

Estado: implementado bajo contrato CP2 aprobado, 2026-12-03.

El perfil solo entra en hashes cuando existe, preservando hashes legacy. Un cambio material crea versión funcional y de perfil e invalida decisiones; guardar los mismos valores solo conserva recibo idempotente. Los labels nunca cambian bindings ACL del catálogo.

La confirmación de una respuesta cambia diagnosisInputHash. Usar ese hash como única vigencia de una revisión impediría resolver cualquier contradicción. Se persiste una huella de compatibilidad separada con campos funcionales, identidad/versiones de preguntas, declaraciones y contexto de fuentes; excluye texto de respuesta y confirmación, cuya validez sigue evaluando questionIsConfirmed. Cambios de requisito, preguntas, selección o fuentes vuelven stale la revisión. Las nuevas revisiones sí exigen diagnóstico íntegro y vigente, y revalidan evidencia con los permisos del actor actual.

Las versiones candidatas permanecen fuera de selección hasta extracción completa o promoción parcial explícita. Se conserva la selección histórica explícita ya soportada; bloquear todas las versiones no activas rompería expedientes anteriores. No hay fallback silencioso ni nueva inferencia al promover o revisar un hallazgo.
