# CP5 — Entrega de contexto y revisión de propuestas V4

**Estado:** publicada y verificada el 2026-11-27 a las 13:15 (America/Cancun).

**Autorización:** «hazlo y publicalo» para la entrega V4; alcance de archivos/OCR/URLs y diseño v3 aprobado con «hazlo», conversación Codex 2026-11-27. No requiere repetir la autorización de ese alcance.

## Entregable

Carga/versiones de documentos propios y capturas URL; lectura/OCR acotada; selección de fuentes; grafo de evidencia con fragmentos verificables; estado real de Hermes y popup de resultado; puntos por área incorporables a las preguntas existentes y asignables desde el popup. Preferencia permanente de wireframes/diagramas guardada en AGENTS.md del producto.

## Referencias

- [Manual](../../../docs/onboarding-v4/context-files-and-proposal-review.md).
- [Wireframes aprobados](design/wireframes.html) y [diagramas](design/diagrams.md).
- [Validación y TRUST5](cp4-validation.md).

## Publicación

- Ruta: https://iamobilityappsinc.com/dashboard/onboarding-v4/
- Revisión de código: `ee15c662a64489203a01bc3b5b0494588570c0d1`.
- Imagen web: `sha256:9d87dd627375eead7682f7475dc0c4da89e77453465032b825193586cdffeb60`.
- Imagen extractor: `sha256:84d717f9cdfed7f58de7f4eb8c928c84d036431336577c6022d9cf8090762a19`.
- Ambos servicios saludables. Trabajos documental/contexto/chat/archivos y ejecuciones Hermes activos: 0 antes del cambio.
- Datos conservados: hashes idénticos de los 4 archivos existentes. Configuración privada intacta. Equipo/People, V2 y V3 conservaron ID, imagen y tiempo de arranque.
- Respaldo privado: `/root/.config/dashboardma-onboarding-v4/backups/context-review-20261127T181444Z`; contiene datos, configuración previa y hashes.
- Control de red aplicado, hash `55c7e4e15e6e23a8f7fe884cc119e4b100e4127b07ba3d343d2f617fbe7c5775`; recibo privado `/var/lib/dashboardma-v4-egress/cd9d4dc465.json`.

Recibo: [deployment.json](evidence/deployment.json). La publicación usa el archivo del commit exacto, construye las dos imágenes, verifica configuración, espera al extractor, drena trabajos, detiene V4, respalda datos y cambia solo V4. El rollback automatizado conserva el volumen actual y restaura la imagen anterior `11a07919c2bef44d6be7537d77c2a8400e2fb512`; retira sus reglas propias y detiene el extractor, incluso si falla la primera acción de limpieza.

## Comprobaciones posteriores

- [Smoke público](evidence/production-public.json): 7/7, configuración SSO, HTML, assets y rechazo anónimo.
- [Rutas y lectura autorizada](evidence/production-authenticated-readonly.json): 9/9, un expediente existente consultado, extractor/OCR eng+spa y Hermes disponibles. Sesión técnica temporal firmada en memoria; no equivale a un inicio de sesión humano de Microsoft.
- [Contenido publicado](evidence/production-assets.json): 9 archivos coinciden con la revisión. El HTML se compara tras la sustitución documentada de `__V4_BASE__`, igual que el servidor; los JS/CSS coinciden byte a byte.
- [Red desde V4](evidence/production-network.json): DNS y HTTPS públicos disponibles; socket directo a metadatos rechazado con ECONNREFUSED.
- [Conservación final](evidence/production-preservation.json): datos idénticos después de las consultas; servicios protegidos intactos y ambas imágenes saludables con etiqueta de la revisión publicada.
- Todas las comprobaciones son de solo lectura; ninguna generó propuestas ni modificó expedientes productivos. La inferencia nativa real y el OCR se comprobaron antes con datos sintéticos, como detalla CP4.

## Operación posterior

Después de reiniciar el host/firewall o recrear V4 hay que reaplicar el control de red con el mismo recibo y comprobar DNS/HTTPS/salud. El extractor tiene arranque explícito (`restart: no`); debe iniciarse y quedar saludable antes de habilitar la captura/extracción. No se agregó un daemon de reaplicación. Receta y límites en [control de red](../../../docs/onboarding-v4/context-egress.md) y [manual](../../../docs/onboarding-v4/context-files-and-proposal-review.md).

## Corrección de contexto compacto

Solicitada después de la entrega original; implementación/publicación de la corrección pendiente. La evidencia de la entrega ee15c66 anterior se conserva y no se presenta como comprobación de la nueva interfaz.
