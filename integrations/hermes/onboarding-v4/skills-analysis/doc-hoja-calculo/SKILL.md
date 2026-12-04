---
name: doc-hoja-calculo
description: Analizar una hoja de cálculo extraída (xlsx) de la bóveda del requerimiento.
---

# doc-hoja-calculo

Analizar UNA hoja de cálculo ya extraída y autorizada. Leer solo fragmentos emitidos; citar `sourceId`, versión y localizador de hoja/rango.

- Describir cada hoja: propósito aparente, columnas con su tipo observado, filas de ejemplo y totales visibles.
- Proponer reglas y datos de prueba a partir de lo observado; todo dato de ejemplo que no provenga literal del archivo se marca `Simulado IA`.
- Fórmulas, pestañas ocultas o celdas que la extracción no conservó se declaran cobertura parcial; no se reconstruyen por intuición.
- Detectar inconsistencias (columnas vacías, duplicados, rangos sin encabezado) como hallazgos citables, no como juicios.
- La salida es una propuesta citable (supported/hypothesis/unknown) para revisión humana; nada se aplica desde aquí.
