# Recuperación tras lock huérfano heredado

Se reprodujo el fallo con una instancia People anterior cerrada, estado canónico ya avanzado a revisión 5, proyección aún en revisión 9 y archivo `.lock` residual. La nueva instancia terminó `server.ready` sin recuperar; su lectura HTTP devolvió 503. La prueba no falló por compilación ni importación.

| Par | Fase | Comando | Resultado |
| --- | --- | --- | --- |
| T02-recovery | RED | `node --test test/people-v4-projection.test.js` | 9 PASS, 1 FAIL; recuperación devuelve 503 en lugar de 200. `backend-orphan-lock-red.txt`. |
| T02-recovery | GREEN | `node --test test/people.test.js test/people-simple-domain.test.js test/people-v4-projection.test.js test/people-v4-integration.test.js` | 25/25 PASS. La instancia nueva publica revisión 10, conserva en bytes el estado canónico y no duplica historia en lectura/reintento. `backend-orphan-lock-green.txt`. |

Decisión propuesta para ADR-005: People se despliega como un solo proceso escritor. La cola de proceso por ruta canónica serializa escritura, lectura/publicación y reintento; las escrituras conservan `rename` atómico. No usa leases persistentes `.lock`, cuya existencia no permite distinguir un escritor vivo de uno muerto. Un archivo residual de la versión anterior se ignora y permanece intacto; no se elimina un supuesto lock ajeno. Esta solución no permite varias réplicas escritoras: exigirían otro contrato de coordinación.

Las pruebas previas de concurrencia continúan pasando. También pasaron sintaxis de `store.js` y `v4-directory.js`, y `git diff --check`.
