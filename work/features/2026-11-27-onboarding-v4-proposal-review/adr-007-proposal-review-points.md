**Aprobación v3:** «hazlo» — PO solicitante, conversación Codex 2026-11-27, después de presentar diseño y contrato. Las notas previas se conservan como línea base; implementación autorizada.

# ADR-007 — Puntos de propuesta como preguntas gestionadas

**Estado:** accepted por aprobación del paquete v3 mediante «hazlo».
**Fecha:** 2026-11-27

## Contexto

El usuario solicita popup con resultado y puntos revisables por área y asignables. Las salidas documentales no tienen área. El diagnóstico sí, pero no es el mismo resultado. Preguntas ya ofrece seguimiento, responsables, permisos e historial.

## Decisión propuesta

Crear formato documental v2 exclusivo de V4, generado desde contexto caseOnly. Incluir clasificación de puntos que referencian campos de esa misma salida sin duplicar texto. El servidor materializa candidatos canónicos. Una adopción selectiva en lote crea/reutiliza preguntas y guarda un recibo punto→pregunta atómicamente. Asignación y confirmación reutilizan endpoints y permisos vigentes.

## Alternativas

- Mostrar diagnóstico existente: menos cambios, pero no asegura correspondencia con el resumen ni existe en todas las generaciones.
- Nueva colección de tareas: duplica permisos, asignación y estado, sin necesidad solicitada.
- Mantener contexto amplio y filtrar referencias después: no acredita que la conclusión compartida no dependa de datos externos.
- Segunda inferencia caseOnly para puntos: agrega coste y latencia; no necesaria al acotar toda la generación v2.

## Consecuencias

Puntos y preguntas tienen una sola identidad de seguimiento. Propuestas históricas siguen legibles. Los nuevos resúmenes/enriquecimientos se restringen al contexto compartible del expediente. Adoptar cambia la versión funcional: los puntos restantes se vuelven obsoletos; no se permiten adopciones incrementales sin revalidación adicional. Se conservan presupuestos actuales mediante referencias breves a campos.

No se implementó la decisión en esta fase.
