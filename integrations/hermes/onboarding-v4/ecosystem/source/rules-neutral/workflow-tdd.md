# Tests primero - TDD verificable (siempre activa)

Aplica a todo codigo productivo, en FTD y en CP0-CP5. Comandos: `verification.test_cmd` del
perfil local; el marco no asume stack.

1. **Pares de tareas.** Cada comportamiento se planea como dos tareas: `Txx-test` (escribe la
   prueba; hecha cuando FALLA por la razon esperada, no por error de compilacion o sintaxis) y
   `Txx-impl` (hecha cuando esa misma prueba PASA sin romper las demas).
2. **Evidencia RED -> GREEN.** Registra la salida observada de ambos pasos en la tabla de
   evidencia (`ftd.md` o `cp4-validation.md`):
   `| T01 | RED | <comando> | <resumen de la salida que falla> |` y luego la fila `GREEN`.
3. **Bug = prueba que lo reproduce.** Primero un test rojo que reproduce el bug; despues el arreglo.
4. **No adaptes la prueba al codigo.** Para pasar a verde cambia la implementacion, no la
   expectativa. Si la expectativa estaba mal, dilo y registralo como decision.
5. **Excepciones declaradas, nunca silenciosas.** Si no aplica test-first, escribe en la
   evidencia `Excepcion TDD: <tipo> - <razon>` con un tipo cerrado: `spike` (desechable),
   `visual` (cita la captura o video del antes y despues), `config`, `docs`, `datos` (datos de
   demo o semilla) u `ops` (entorno, empaquetado, integracion). Sin tipo, o con `N/A`, no
   cuenta. Si el mismo cambio toca codigo productivo, `docs|config|datos|ops` no alcanzan:
   corresponde RED -> GREEN.
6. **El checkbox no es la prueba.** Una tarea se marca hecha solo con la salida observada; si
   un check no pudo correr, se registra como bloqueado, no como hecho.

Verificacion: `install/verify-governance.* <raiz> --feature <carpeta> --strict` exige al menos
una fila RED y una GREEN llenas (o una excepcion con tipo). Fuera del agente lo mismo corre en
el pre-commit de git del producto (`--staged`) y en el CI del PR (`--changed-since`), que ademas
detectan si el cambio toca codigo productivo.
