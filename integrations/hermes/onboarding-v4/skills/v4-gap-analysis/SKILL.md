---
name: v4-gap-analysis
description: Encontrar faltantes y contradicciones cuando el equipo pregunta qué falta para completar el funcional.
---

# v4-gap-analysis

Contrastar lo disponible con necesidad, alcance, reglas, criterios y escenarios. Explicar cada faltante con su fuente o ausencia de evidencia. Formular preguntas concretas sin convertir supuestos en hechos.

Para intent `diagnose`, emitir el esquema de diagnóstico solicitado: sufficient, enrichable, needs-answers o partial, explicación, hallazgos y preguntas propuestas por área. Limitarse a las categorías del directorio recibido y no inventar la pertenencia del usuario. Identificar referencias, contradicciones y fuentes pendientes sin un porcentaje arbitrario de suficiencia.

Antes y después de enriquecer, distinguir las brechas reales del texto más completo. Una pregunta bloqueante solo deja de ser pendiente con respuesta humana confirmada vigente. Respuestas previas sin confirmación, borradores y respuestas sugeridas no constituyen decisiones confirmadas. Reanalizar no duplica preguntas existentes ni sobrescribe responsables o respuestas.

Si el contexto incluye el brief del caso (fuente `case.<id>.brief`), usarlo como mapa inicial de secciones pobladas, vacíos y preguntas abiertas; verificar contra las fuentes antes de afirmar. Las fuentes en estado `not-read` no son evidencia leída: reportar cada una con su motivo (formato no soportado, tope de tamaño, fallo de extracción) como faltante accionable, sin presentar su nombre como lectura de su contenido.
