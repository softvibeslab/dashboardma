# TRUST 5 Checklist

> Idioma: **Espanol** · [English](trust5-checklist.en.md)

## Tested

- Pruebas escritas primero: evidencia RED -> GREEN observada por cada par de tareas
  (`ftd.md` o `cp4-validation.md`), o `Excepcion TDD: <tipo> - <razon>` declarada con tipo cerrado.
- Evidencia manual solo como excepcion declarada, con lo que se valido y como.
- Casos positivos, negativos y bordes.
- Suite completa en verde al cerrar, no solo las pruebas nuevas.
- Bloqueos documentados.
- Verificable: `install/verify-governance.* <raiz> --feature <carpeta> --strict`.

## Readable

- Nombres claros.
- Documentacion en idioma acordado.
- Codigo con intencion entendible.

## Unified

- Respeta arquitectura por capas.
- No duplica contratos sin razon.
- Usa patrones del ecosistema.

## Secured

- Sin secretos hardcoded.
- Sin datos privados innecesarios.
- Inputs validados.
- Logs seguros.

## Trackable

- Spec, ADR o decision log enlazado.
- Commit o ticket con referencia.
- Evidencia disponible.

