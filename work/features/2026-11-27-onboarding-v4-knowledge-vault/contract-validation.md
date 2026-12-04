# Validación del paquete contractual

Fecha: 2026-11-27. Alcance: documentación del perfil Hermes y chat V4; no implementación ni publicación.

**Excepcion TDD:** creación/ampliación de documentación contractual. No cambia código productivo ni requiere pruebas RED/GREEN de comportamiento en esta vuelta. Los pares de desarrollo están pendientes en CP3.

## Comprobaciones de esta entrega

| Comprobación | Evidencia observada | Resultado y alcance |
|---|---|---|
| Estructura y referencias, Python | 12 documentos; 66 enlaces locales existentes; fences cerrados y sin espacios finales | PASS documental |
| Trazabilidad, Python | 28 AC y 28 escenarios; 11 datasets; alias numéricos de historia y 12 pares test/impl completos | PASS de diseño; no son resultados funcionales |
| Revisión independiente de contrato contra dominio | Se detectaron y cerraron definiciones faltantes de catálogo/grants, operaciones tipadas, evidencia externa y herramientas | Incorporadas en `chat-domain-contract.md` y subcasos de pruebas |
| `verify-governance.sh`, marco + perfil de producto + `--strict` | Exit 0; adaptadores sincronizados (16 agentes, 13 skills, 6 rules y 7 bloques); metodología/plantillas completas | PASS del marco/perfil; no certifica aprobación de la nueva feature |
| `verify-story.sh`, historia nueva | Exit 1; reconoce criterios/escenarios/datasets y no encuentra placeholders. Informa 62 pendientes de revisión/aceptación, incluyendo diseño y decisión del PO | NO LISTA para desarrollo, conforme al estado EN REVISION; no es una prueba funcional fallida |

Comandos de gobierno ejecutados desde este workspace:

```bash
bash /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/install/verify-governance.sh \
  /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen \
  --profile /Users/rogergv/Documents/SoftvibesLab/dashboardma/team-bootstrap/project-profile.local.yml \
  --strict

bash /Users/rogergv/Documents/SoftvibesLab/px-onboarding-mob-gen/install/verify-story.sh \
  /Users/rogergv/Documents/SoftvibesLab/dashboardma/work/stories/2026-11-27-onboarding-v4-hermes-chat.md
```

El check Python recorrió los Markdown de esta feature y la historia, verificó destinos de enlaces relativos, saltos de línea/fences y conjuntos exactos de IDs. Al añadir el enlace final a este informe, el conteo pasó de 65 a 66: se actualizó el resumen y se repitió la validación de destinos. Los alias `AC-001`, `ESC-001` y `DS-001` del expediente se corresponden con `AC-CHAT-001`, `ESC-CHAT-001` y `DS-CHAT-001`: el verificador del marco solo reconoce prefijos numéricos. No se modificó ese verificador para acomodar esta entrega.

## TRUST 5 proporcional

| Dimensión | Evidencia |
|---|---|
| Tested | Excepción documental declarada; checks de estructura/trazabilidad y gobierno ejecutados; desarrollo y sus pruebas pendientes |
| Readable | Documentación en español, índice del paquete, wireframe textual y tipos explícitos en el anexo |
| Unified | Rutas del producto, CP0/CP1/CP2 y CP3 propuesto; reutilización del dominio V4 y compatibilidad histórica descrita |
| Secured | Ejemplos y datasets sintéticos; ningún secreto o catálogo real incorporado; RK-001 en catálogo, herramientas, historial y aplicación |
| Trackable | Citas de las dos respuestas del usuario, historia enlazada, ADR-003, 28 AC/escenarios y evidencia de esta revisión |

No se ejecutaron suites de producto porque el cambio es documental. El gate con `--feature`, pruebas RED/GREEN, validación real de proveedor, UAT y CP4/CP5 pertenecen a la implementación futura; no se declaran completos por pasar el gate general del marco.

## Límites

Perfil, servicio, widget y automatizaciones no creados ni desplegados. Las 28 pruebas funcionales son escenarios previstos, no pruebas ejecutadas. No se hicieron llamadas de inferencia ni se modificaron servicios del VPS en esta entrega. La historia continúa EN REVISION y CP2 requiere aprobación humana antes del desarrollo.
