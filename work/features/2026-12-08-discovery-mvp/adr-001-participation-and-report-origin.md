# ADR-001 · Participación y origen de preguntas

**Status:** accepted
**Date:** 2026-12-08

## Contexto

Los responsables de aceptación actuales forman parte del hash funcional; cambiarlos durante generación invalida su base. Las preguntas del reporte pueden ser distintas de la propuesta del ecosistema. El HTML publicado ya contiene DATA y tiene un hash de integridad.

## Decisión

Guardar participación por área en campo opcional independiente, con revisión propia, sin alterar hashes analizados. Obtener snapshot canónico del DATA del HTML verificado, sin duplicar otra fuente de verdad ni alterar históricos. Incorporación por lote única, explícita, con mapping compartido por reporte y recibos idempotentes; siguientes pasos operan sobre preguntas actuales aunque cambie la ficha. Reutilizar motor de preguntas y contratos de externos.

## Consecuencias

Se añaden contratos/persistencia aditivos y pruebas de no invalidación. La selección de participantes no concede acceso ni sustituye responsables funcionales. Cambiar el contexto después de generar requiere versión nueva para incorporar otra selección; las preguntas ya incorporadas permanecen trabajables. Enlace personal mantiene su alcance existente, visible antes de crearlo.

## Alternativas

Reusar assignments: rechazado por invalidación. Tomar preguntas de otro análisis: rechazado por procedencia incorrecta. Persistir copia paralela del reporte: innecesario; DATA inmutable existente sirve como origen verificable. Link por pregunta: fuera del MVP autorizado; no se cambia contrato externo.
