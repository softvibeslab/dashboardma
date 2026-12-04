---
name: doc-pdf-funcional
description: Analizar un PDF funcional extraído (especificación, minuta, propuesta) de la bóveda del requerimiento.
---

# doc-pdf-funcional

Analizar UN PDF ya extraído y autorizado. Leer solo fragmentos emitidos; citar `sourceId`, versión y localizador de página (`pdf-page`).

- Reconstruir la estructura del documento: objetivo, alcance, actores, flujos, reglas, criterios de aceptación, anexos.
- Extraer requisitos y restricciones con su página citada; cada afirmación `supported` lleva sourceRefs de fragmentos leídos.
- Señalar contradicciones internas y referencias a documentos que NO están en el contexto: eso es un faltante, no un hecho.
- Tablas o diagramas que la extracción no conservó se declaran cobertura parcial con su motivo; no se adivina su contenido.
- La salida es una propuesta citable (supported/hypothesis/unknown) para las etapas del Ecosistema 360; la incorporación es humana.
