---
name: doc-imagen
description: Analizar una imagen extraída (png, jpg, webp) de la bóveda, incluyendo texto OCR cuando exista.
---

# doc-imagen

Analizar UNA imagen ya procesada y autorizada. Leer solo los fragmentos OCR emitidos con sus localizadores; citar `sourceId`, versión y unidad OCR.

- Si hay texto OCR, transcribir y estructurar lo legible citando cada fragmento; marcar baja confianza cuando el OCR lo indique.
- Describir lo que la imagen documenta (maqueta, diagrama, captura de pantalla, pizarra) separando descripción (`hypothesis`) de texto leído (`supported`).
- Una maqueta o wireframe se traduce a elementos funcionales propuestos, nunca a requisitos confirmados.
- Sin OCR disponible o con unidades fallidas, declararlo cobertura parcial con su motivo; no inventar el contenido de la imagen.
- La salida es una propuesta citable (supported/hypothesis/unknown) para revisión humana; nada se aplica desde aquí.
