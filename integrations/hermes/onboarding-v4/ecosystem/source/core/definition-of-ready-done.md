# Definition Of Ready / Definition Of Done

Criterios transversales para entrar y salir de cada checkpoint. Una capa puede agregar criterios en su `CHECKLISTS.md`, nunca quitar estos.

## Definition Of Ready (entrar a un checkpoint)

### Listo para CP1 (SRS)

- [ ] Intake CP0 con contexto, fuentes y no-goals.
- [ ] Accountable preliminar definido.

### Listo para CP2 (SPEC)

- [ ] SRS aprobado por humano.
- [ ] Riesgos altos con mitigacion o waiver.

### Listo para CP3 (Plan)

- [ ] SPEC aprobada con criterios de aceptacion verificables y plan de pruebas.
- [ ] Cada criterio de aceptacion enlazado a una prueba con nombre.
- [ ] Capas afectadas confirmadas.

### Listo para CP4 (Validation)

- [ ] Implementacion completa segun el plan, ejecutando los pares test -> implementacion.
- [ ] Evidencia esperada generada, incluida la evidencia TDD RED -> GREEN por par.

### Listo para CP5 (Closure)

- [ ] Decision de avance tomada en CP4.

## Definition Of Done (salir de un checkpoint)

### Done global (toda entrega)

- [ ] TRUST 5 completo o waiver aprobado.
- [ ] Spec / ADR / decision log enlazado (Trackable).
- [ ] Sin secretos ni datos privados en entregables (Secured).
- [ ] Evidencia disponible y referenciada.

### Done por iniciativa

- [ ] Criterios de aceptacion de la SPEC cumplidos.
- [ ] Pruebas escritas primero con evidencia RED -> GREEN (o excepcion declarada); suite completa en verde o bloqueo documentado.
- [ ] Memoria compartida guardada en CP5.

### Done FTD (carril Fast-Track)

- [ ] `ftd.md` con Intencion, Alcance y Escalamiento llenos antes del primer cambio de codigo.
- [ ] Ningun criterio de escalamiento aplica (si aplica, se escalo al carril Contrato).
- [ ] Evidencia RED -> GREEN por par; suite completa en verde.
- [ ] TRUST 5 de alcance FTD y `verify-governance --feature <carpeta> --strict` en verde.

## Regla

Si un item de DoR/DoD no se cumple, el avance requiere **waiver aprobado** por el rol con decision right (ver `governance.md`), no una excepcion silenciosa.
