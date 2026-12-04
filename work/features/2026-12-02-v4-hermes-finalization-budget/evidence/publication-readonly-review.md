# Verificación posterior a la publicación nativa

**Resultado:** PASS, 13/13 comprobaciones de solo lectura a las 16:21:05 UTC del 2026-12-02, antes de reanudar el job desde la interfaz.

El recibo de publicación acredita `3cd3a11af02f0f7d07e175d19e5d75de45e7c7cd` a las 16:20:25 UTC, con dos scripts nativos sustituidos. La imagen Web continúa en `a7869eb97304f82c08c32c61886e96d1221a5d82` y conserva el mismo image ID; no se construyó ni publicó otro Web.

- Caso de validación intacto: revisión 40, versión funcional 6, 516491 bytes, misma huella completa y dos confirmaciones previas. En este corte de evidencia, el job conservaba el fallo anterior y dos intentos; esta auditoría no lo reanudó.
- Hermes disponible sin ejecución activa, perfil/modelo/commit nativo idénticos; los dos scripts coinciden con el release revisado. Web y extractor saludables, gate de mantenimiento ausente.
- El helper verificó 19 archivos del volumen conservados y 61 filas de SQLite con semántica y bytes idénticos. Se conservaron los servicios ajenos y configuración privada.
- Drenaje observado: 109.141 segundos, dos muestras de reposo, cero trabajos activos en las cinco categorías, incluida ecosystem. El gate POST fue verificado públicamente y retirado al concluir.

Esta evidencia separa la publicación de la validación funcional del caso: no acredita todavía ocho etapas completadas, propuesta incorporada, respuestas nuevas confirmadas ni revisión/entrega humana. Esos resultados dependen del recorrido posterior en la interfaz. Tampoco convierte una fixture sintética en evidencia de un caso real.

La auditoría efectuó cero inferencias, escrituras de caso/job y reinicios de servicios. No se exportaron configuración, secretos, textos fuente, filas de SQLite, identificadores del caso ni personas. Solo se versionan estados, conteos y hashes.

Evidencia: [baseline de lectura](publication-readonly-baseline.json), [preflight sanitizado](publication-preflight.json), [publicación sanitizada](publication-deployment.json). Los recibos originales y respaldos permanecen privados en el host.
