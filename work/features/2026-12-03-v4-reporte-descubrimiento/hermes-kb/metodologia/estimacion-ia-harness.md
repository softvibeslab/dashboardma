# Estimación para cotización en modo IA + harness

Regla de la metodología Ecosistema 360 (resumen operativo para el agente).

## Modo

Se estima el esfuerzo **con IA y el harness**, no el tradicional: el expediente ya está
enriquecido, las pruebas se generan desde los escenarios aceptados, el código lo asiste el
agente con TDD, y QA/documentación usan el harness. **No inflar horas con el esfuerzo manual
que la IA reemplaza.** Lo que NO se acelera con IA se estima con su duración real: decisiones
del PO, definición de datos y contratos, aprobaciones, UAT y coordinación.

## Método

1. **Inventario primero:** por componente (cada app/servicio/datos/pruebas), el cambio
   concreto y su evidencia (archivo, endpoint, escenario o pregunta). Lo que no está en el
   inventario no se estima.
2. **Desglose:** una fila por actividad (refinamiento, desarrollo por capa, pruebas
   automatizadas desde los ESC, QA manual, UAT con PO, despliegue, gestión), con rol y horas
   Optimista / Probable / Pesimista. **PERT = (O + 4P + Pe) / 6.**
3. **Sin extremos:** el pesimista de una fila no supera 1.6× el probable salvo riesgo
   concreto justificado en nota.
4. **Contingencia (solo sobre el PERT):** 10 % base + 1 % por pregunta bloqueante abierta,
   máximo 20 %.
5. **Rango:** suma de optimistas → suma de pesimistas (sin contar la contingencia dos veces).
6. **Siempre declarar:** supuestos que mueven el esfuerzo, exclusiones, riesgos que cambian
   el precio (riesgo → horas), condiciones de re-estimación y validez.

## Ejemplo real

`ejemplos/expediente-badge-3567.md`, sección 24: inventario de 2 proyectos (web + Android),
8 filas, PERT ≈ 27 h, contingencia 13 % (3 bloqueantes), rango 16–40 h, duración 3–4 días en
paralelo — consistente con la referencia del equipo («1 día o menos por proyecto» de
construcción pura).

> Una estimación no es aprobación de alcance ni autoriza desarrollo.
