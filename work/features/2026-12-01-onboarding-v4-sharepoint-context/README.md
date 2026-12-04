# Gestión de archivos y enlaces SharePoint en contexto V4

**Estado:** análisis y diseño propuestos; sin implementación ni publicación.
**Carril:** Contrato CP0–CP5, con historia en revisión.
**Fecha:** 2026-12-01.

El usuario solicita importar enlaces corporativos de SharePoint que requieren sesión y agregar **Actualizar** y **Eliminar** a **Archivos del requerimiento**. Confirmó que la eliminación es solo de V4 y conserva los originales. El enlace real recibido no se guarda en el repositorio; los diseños y pruebas usan datos simulados.

- [Historia y criterios propuestos](../../stories/2026-12-01-onboarding-v4-sharepoint-context.md).
- [Análisis técnico y decisiones propuestas](analysis.md).
- [Wireframe navegable: escritorio, móvil y estados](design/wireframe.html).
- [Wireframe de escritorio](design/wireframe-desktop.png) · [móvil](design/wireframe-mobile.png).
- [Menú por archivo](design/wireframe-actions.png) · [actualización](design/wireframe-update.png) · [eliminación](design/wireframe-delete.png).
- [Diagramas del flujo y relaciones](design/flow.md) · [importación](design/flow.svg) · [actualizar y eliminar](design/crud-flow.svg).
- [Intake](cp0-intake.md).

El diseño conserva la lista compacta de adjuntos Azure. La acción nueva **Importar y agregar al contexto** expresa una intención que persiste en servidor. La lectura completa se incorpora automáticamente; la lectura parcial requiere revisión explícita. El guardado y las decisiones del requerimiento continúan siendo humanos.

El menú **⋯** ofrece actualización por proveedor y **Eliminar de V4**. Al actualizar se conserva la última versión válida hasta completar la nueva lectura; una versión parcial requiere aceptación. Azure usa **Actualizar lista desde Azure** y explica que vuelve a leer el requerimiento completo. Al eliminar se retira la fuente activa y se invalidan sus dependencias, conservando trazabilidad histórica y el original remoto. Una actualización o trabajo tardío no la reincorpora.

## Validación del análisis

Se revisaron autenticación, captura, almacenamiento, selección, visor, grafo y UI existentes. Se consultó documentación oficial Microsoft Graph/Entra. No se leyó el documento protegido, no se reutilizaron cookies del navegador, no se solicitó consentimiento Microsoft ni se hicieron cambios productivos.

El permiso exacto y la descarga efectiva deberán probarse en el tenant autorizado. El diseño no equivale a una conexión operativa ni a aprobación del contrato. Evidencia de revisión visual y enlaces en `evidence/`.
