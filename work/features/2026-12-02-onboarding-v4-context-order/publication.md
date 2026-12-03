# Publicación: orden del contexto

Publicado el 2 de diciembre de 2026 a las 06:46 (America/Cancun).

- Revisión: `f0809c2c03568a3b79572a458ccea0d3e170066d`.
- Base preservada: `804309cace21dcef36f64c7cf1dfde45c48271af`, con la optimización del presupuesto de Hermes y la corrección previa de la guía.
- Cambio: Azure → Archivos del requerimiento → Recursos y límites. La lista compacta, grafo y acciones mantienen su comportamiento.
- Alcance productivo: solo web. Datos, configuración privada, extractor y otros servicios conservados; respaldo verificado antes de sustituir el contenedor.
- Validación: 381/381 pruebas, sintaxis, revisión independiente, escritorio/móvil y caso manual. Cinco comprobaciones públicas aprobadas; los dos JavaScript publicados coinciden byte por byte con el commit y se sirven con `no-store`.
- Salud de web y disponibilidad de Hermes/extractor comprobadas durante el despliegue. No se escribieron casos productivos para validación.

[Recibo del despliegue](evidence/deployment.json) · [Comprobación pública](evidence/public-smoke.json) · [Revisión visual](evidence/validation-visual.md).

La receta [web-deploy.py](deploy/web-deploy.py) conserva la versión previa para reversión de web con la política de red existente; no restaura datos automáticamente.
