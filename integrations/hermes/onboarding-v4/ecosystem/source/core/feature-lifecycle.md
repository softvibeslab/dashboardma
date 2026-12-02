# Feature Lifecycle CP0-CP5

> Idioma: **Espanol** · [English](feature-lifecycle.en.md)

## Carriles

Antes del ciclo, cada peticion toma un carril (`rules-neutral/workflow-lanes.md`, guia
`docs/work-lanes.md`):

| Carril | Cuando | Artefacto |
|---|---|---|
| Respuesta | Explicar, comparar, auditar, revisar | Ninguno (solo lectura) |
| FTD | Cambio acotado a una capa sin contrato nuevo (historia pequena, bug, ajuste) | `ftd.md` unico |
| Contrato | Cualquier criterio de escalamiento: multi-capa, contrato, esquema, auth/datos sensibles, dependencia, ADR, > 2 dias | CP0-CP5 (este documento) o ai-specs |

## Flujo

```text
CP0 Intake
-> CP1 SRS
-> CP2 SPEC
-> CP3 Implementation Plan
-> CP4 Validation
-> CP5 Closure
```

## CP0 Intake

Entrada desde ticket, conversacion, archivos, reunion o dashboard.

Salida:

- contexto
- fuentes
- preguntas abiertas
- no-goals
- responsables preliminares

## CP1 SRS

Transforma contexto en problema, usuarios, necesidades, riesgos y trazabilidad.

Salida:

- problemas
- necesidades
- vision
- matriz de trazabilidad
- aprobacion humana

## CP2 SPEC

Convierte SRS en especificacion ejecutable.

Salida:

- requisitos funcionales
- requisitos no funcionales
- RACI
- criterios de aceptacion verificables, cada uno enlazado a una prueba con nombre
- plan de pruebas
- tareas iniciales

## CP3 Implementation Plan

Planea implementacion por capa.

Salida:

- tareas por equipo, en pares test -> implementacion (`Txx-test` RED, `Txx-impl` GREEN)
- contratos
- branch strategy
- evidencia esperada
- gates

## CP4 Validation

Valida pruebas, seguridad, evidencia y TRUST 5. Entre CP3 y CP4 se implementa ejecutando
los pares en orden: RED, GREEN, refactor.

Salida:

- resultados de pruebas
- evidencia TDD: filas RED y GREEN observadas por par (`--strict` la verifica)
- hallazgos
- waivers si existen
- decision de avance

## CP5 Closure

Cierra con memoria, aprendizaje, dashboard final y siguiente backlog.

