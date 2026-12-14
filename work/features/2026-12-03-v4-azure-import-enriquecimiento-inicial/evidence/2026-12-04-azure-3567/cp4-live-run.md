# CP4 — Prueba integral de importación Azure 3567

**Fecha:** 2026-12-04, America/Cancun.  
**Modo:** live-run. **Ejecutor:** Codex, con verificadores independientes.  
**Estado:** blocked — ejecución terminada con defectos; no hay waiver aprobado.  
**Autorización:** solicitud del usuario en Codex: «pruebas completas de todo el flujo […] para importar un requerimiento desde azure […] 3567 […] que se genere el analsis y el reporte y prueba».  
**Contrato existente:** [CP2 importación y enriquecimiento](../../cp2-spec.md), [CP3](../../cp3-implementation-plan.md), [aprobación/cierre anterior](../../cp5-closure.md). Contrato relacionado: [reporte de descubrimiento](../../../2026-12-03-v4-reporte-descubrimiento/cp0-intake.md).

Esta es una nueva ejecución de validación; no modifica la aceptación histórica de la iniciativa ni representa aprobación del contenido funcional del ticket. Se aplicó la guía [qa-validate](/Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/skills-neutral/qa-validate.md) y el checklist TRUST 5.

## Resultado

El requerimiento solicitado se buscó e importó. El PDF quedó en la bóveda y abre. El análisis completó ocho etapas y se descargó. El reporte versión 1 se generó automáticamente y abre por su alias numérico, con siete secciones y exportación PDF. El resultado conserva su condición de propuesta sin aprobación.

El flujo no pasa QA: hay ocho hallazgos de producto/presentación, incluido el enlace inmutable que no abre y una propuesta recién terminada que no permite incorporación. La redacción del reporte quedó parcial en preguntas y datos, aunque la UI muestra «Listo». El gate local de gobernanza también queda incompleto.

Matriz final: **25 comprobaciones — 16 PASS, 9 FAIL y 0 PENDING**. Los nueve fallos corresponden a ocho hallazgos y al gate de gobernanza. La matriz detallada se conserva en el dashboard; los estados y notas se verificaron contra sus datos finales. Se comprobó sintaxis JavaScript, ausencia de dependencias externas y existencia de todos los enlaces locales de evidencia.

- [Expediente importado](https://iamobilityappsinc.com/dashboard/onboarding-v4/#case/8b45be19-9fe9-432b-8924-fd40d5a92121/context)
- [Reporte accesible](https://iamobilityappsinc.com/dashboard/enrich/3567/)
- [Dashboard QA](qa-dashboard.html)
- [Secuencia y evidencia en vivo](live-observations.md)

## Entornos y límites

| Entorno | Versión | Evidencia atribuible |
|---|---|---|
| Producción | `bcc3edb4a7bb67f870d6a85c88f3074fffa02308` | Recorrido UI, generación real, consulta de metadata y archivo publicado |
| Runtime local | `cd12bdd6c8c492481b49696ba23a3882cb35d6eb` | `npm run check:v4` exit 0; `npm run test:v4` 632 PASS, 0 FAIL, 0 SKIP |

Los commits difieren: la suite local no se presenta como validación de ese mismo artefacto desplegado. Sus fixtures son simulados. La lectura remota fue limitada a metadata, hashes, existencia del archivo y regla de proxy; no se alteró infraestructura.

Excepcion TDD: validación de una funcionalidad existente y documentación de evidencia; no se modificó código productivo ni se corrigieron comportamientos. Las reproducciones de defectos y suites se ejecutaron sobre código existente.

La prueba cubre onboarding, importación, generación y consulta. No ejecuta la funcionalidad Android descrita por el requerimiento, no constituye UAT del PO, ni auditoría completa de seguridad. No se prueba guardar incorporación porque F03 deshabilita las selecciones; aceptación funcional, asignaciones y divulgación externa no se ejecutaron.

## Resultados técnicos

| Suite / gate | Resultado | Evidencia |
|---|---|---|
| Comprobación sintáctica local | PASS, exit 0 | [check log](v4-azure-3567-qa-check.log) |
| Regresión V4 local | PASS, 632/632, 35.01 s | [test log](v4-azure-3567-qa-test.log) |
| Importación y análisis vivo | PASS de ejecución; cobertura parcial declarada | [observaciones](live-observations.md) |
| Publicación por alias | PASS de acceso; contenido con hallazgos | [metadata](production-report-metadata.json) |
| Gobernanza strict | FAIL, exit 1; marco/layer-packs ausentes | [governance log](governance.log) |

Comando de gobernanza ejecutado: `bash /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/install/verify-governance.sh <runtime> --feature <feature> --profile <runtime>/team-bootstrap/project-profile.local.yml --strict`. El log conserva las rutas exactas. No se modificó el paquete central; sus gates de modificación no aplican a esta ejecución documental del producto.

## Hallazgos

| ID | Severidad | Resultado observado | Evidencia / verificación |
|---|---|---|---|
| F01 | Medio | Fuente sin enlace humano y adjunto Azure deshabilitado; copia en bóveda usable | [Verificación independiente](finding-verification.md): destino legacy incompatible con conector |
| F02 | Medio | Cobertura conserva referencia Azure no extraída pese a copia lista en bóveda | [Verificación independiente](finding-verification.md): doble referencia sin reconciliación |
| F03 | Medio | Propuesta recién completada no permite seleccionar/incorporar | [Verificación independiente](finding-verification.md): refresh del brief invalida la propuesta; historial vivo correlacionado |
| F04 | Alto | «Abrir esta versión» devuelve Not found, reproducido dos veces | [Metadata remota](production-report-metadata.json): archivo existe; proxy solo admite ruta numérica, excluye `/cases/` |
| F05 | Medio | Redacción parcial en preguntas/datos presentada como «Listo» | [Metadata remota](production-report-metadata.json): `partial:preguntas,datos`; UI 12/12 |
| F06 | Medio | AC-01 declara hueco/sin escenarios y ESC-01 referencia ese criterio | [Verificación independiente](finding-verification.md): cobertura y escenarios independientes sin reconciliación |
| F07 | Bajo | Horas propuestas por IA rotuladas como manuales | [Verificación independiente](finding-verification.md): suma correcta, procedencia mal rotulada |
| F08 | Bajo | PDF exportado incluye primera/última página sin contenido del documento | [Observación 28](live-observations.md): visor y extracción local; contexto Chrome de esta ejecución |

F01/F02/F03/F06/F07 cuentan con reproducciones locales independientes; sus límites de versión están declarados. F04 se contrastó contra la configuración desplegada y archivo real. F05 se confirma por metadata persistida y contraste UI. F08 es observación directa de esta exportación, sin atribuir una causa de código no comprobada.

No se reportan como defectos: demora de cuatro minutos del reporte (generador desplegado de ocho inferencias), mantener snapshot y copia en bóveda, no aprobar automáticamente una propuesta, ni ausencia de pruebas Android ejecutadas. El contador «0 leídas por Hermes» depende del diagnóstico separado y no prueba falta de lectura del análisis; las citas FILE/AZ sí acreditan uso parcial.

## Artefactos generados

| Artefacto | Resultado |
|---|---|
| Propuesta descargada | Markdown, 16 487 bytes, job `532d21b4-aea7-4f6d-8fd8-a0e4021a78dd`; SHA-256 en observaciones |
| Reporte publicado | Versión 1, `e4973a5d-05f0-43c4-a4d4-0b220a892c57`, 100 813 bytes; alias y archivo de versión idénticos |
| Documento PDF | 5 páginas, 216 137 bytes; incluye defecto de paginación F08 |
| Evidencia QA | Notas anonimizadas, metadata, verificaciones, logs y dashboard HTML autocontenido |

Los documentos privados descargados se conservan en Downloads y no se incorporan al expediente anonimizado. El reporte de producto permanece en la aplicación con sus controles existentes. No se creó enlace externo de cliente.

## TRUST 5

| Dimensión | Resultado | Fundamento |
|---|---|---|
| Tested | NO PASA | Pruebas ejecutadas y evidencia presente; defectos reproducidos sin resolver |
| Readable | PASA para evidencia | Informe en español, resultados y límites explícitos |
| Unified | NO PASA para flujo | Incompatibilidad de routing y procedencia/coverage entre componentes |
| Secured | Acotado | Sin secretos en evidencia nueva ni ampliación de acceso; no es auditoría integral |
| Trackable | PASA para evidencia; gate incompleto | Contratos, commits, case/job/report IDs, hashes, logs y verificadores enlazados |

**Veredicto TRUST 5: NO PASA.** Gobernanza strict incompleta por ausencia del marco en el runtime, además de los defectos funcionales.

## Decisión y seguimiento

**Decisión QA: blocked.** Sin waiver. La generación solicitada se realizó; la aceptación del flujo queda bloqueada por defectos. Responsable de resolución propuesto: equipo de Onboarding V4; routing con DevOps; aceptación de riesgos con responsable de producto. No se inventa asignación nominal ni fecha comprometida.

El siguiente trabajo concreto es corregir F04/F03, hacer visible la degradación F05 y repetir estos casos contra el mismo commit que se despliegue; después resolver cobertura, trazabilidad y presentación. Esto es seguimiento documentado, no una aprobación ni una implementación iniciada en esta solicitud.
