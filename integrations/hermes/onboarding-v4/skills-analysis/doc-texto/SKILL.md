---
name: doc-texto
description: Analizar un documento de texto extraído (txt, md, sql, csv, json, docx) de la bóveda del requerimiento.
---

# doc-texto

Analizar UN documento de texto ya extraído y autorizado. Leer solo los fragmentos emitidos con sus localizadores; citar siempre `sourceId` y versión.

- Identificar lo relevante para el requerimiento: necesidad, alcance, reglas de negocio, criterios, escenarios, datos y definiciones.
- En csv/sql/json, describir la estructura (columnas, tablas, llaves) sin inventar significados; un dato de ejemplo se marca `Simulado IA` si no proviene del documento.
- Distinguir hechos citables (`supported` con sourceRefs) de interpretaciones (`hypothesis`) y de lo ausente (`unknown`). No convertir supuestos en hechos.
- La salida es una propuesta estructurada citable para revisión humana: nada se guarda, aprueba ni ejecuta desde aquí.
- Si la extracción es parcial o falta contenido, declararlo como cobertura parcial con su motivo; no rellenar vacíos.
