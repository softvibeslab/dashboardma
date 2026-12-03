# Backend de contexto, grafo y puntos — evidencia sintética

Implementación del contrato aprobado: selección por versión y captura histórica explícita; catálogo `caseOnly` con lectura real y validación de fragmentos; recuperación determinista textual con prioridad acotada de citas del grafo; manifiesto/binding con IDs realmente enviados; diagnóstico v2 y dependencia de contexto; puntos canónicos del documental v2; incorporación atómica mediante el dominio existente de preguntas, recibos idempotentes y reutilización exacta; reconfirmación ante evidencia excluida/sustituida; grafo de procedencia paginado y privado por autor, con inspector leído del original extraído y proyección nueva sin inferencia tras acciones humanas.

Los originales y los textos completos de fragmentos no se duplican en el JSON del caso. El grafo conserva identidad/hash/localizador; el GET autorizado hidrata únicamente los fragmentos visibles desde el almacén verificado. Su hash corresponde al grafo completo persistido; cada página tiene ambos extremos de sus aristas. El grafo histórico permanece inmutable. `inferenceInputHash` conserva el origen de la inferencia cuando se proyectan asignaciones nuevas y evita declarar actual una inferencia anterior.

| Evidencia | RED observado | GREEN observado |
|---|---|---|
| context-retrieval-red.txt / context-retrieval-green.txt | Un documento propio seleccionado no era recuperado y su exclusión no se aplicaba | Selección, último fragmento y regresión de búsqueda tardía aprobadas |
| context-contract-red.txt / context-contract-green.txt | La selección no cambiaba el hash de diagnóstico; la salida con puntos era rechazada por el contrato antiguo | V2, puntos canónicos, áreas y citas leídas validadas |
| context-graph-red.txt / context-graph-green.txt | No existía servicio de grafo | 420 fragmentos, páginas ≤300 nodos/600 aristas, cursor vinculado e inspector literal |
| context-adoption-red.txt / context-adoption-green.txt | Un lote compuesto solo por duplicados fallaba al cambiar la versión | Reutiliza preguntas gestionadas sin reescribir respuestas/historial y consume la propuesta |
| context-integrity-red.txt / context-integrity-green.txt | Revalidación aceptaba texto de fragmento cambiado después de capturarlo | Relee fragmentos y verifica hashes/versión antes de adoptar |
| context-recovery-red.txt / context-recovery-green.txt | Recuperación de diagnóstico sobrescribía la recuperación concurrente de archivos | Relectura y escritura bajo la cola serial existente |

La suite final dirigida `context-backend-final.txt` ejecutó **84 pruebas: 84 aprobadas, 0 fallidas**. Incluye HTTP de upload→análisis→grafo→propuesta→adopción→asignación y regresiones de diagnóstico, preguntas, alcance y presupuesto. `context-dependencies-green.txt` incluye exclusión→reconfirmación permanente, captura histórica y recuperación efectiva por cita. `context-security-green.txt` cubre refs no leídas, targets/áreas fabricadas, ACL, privacidad de puntos, manipulación de salida y replay incompatible.

Migración explícita de fixtures: `v4-profile-documentary.test.js` y `v4-questions-http.test.js` aportan `reviewPoints:[]` y `toolTrace` ejecutada para las nuevas salidas v2. No se alteraron expectativas de carrera, idempotencia o decisiones humanas. Los registros v1 conservan sus validadores de lectura/adopción.

Revisión de integración del servidor: Origin/sesión, autorización en servicios nuevos, filtrado v1/v2 por autor, recibos privados, binding de trabajo y escritura del grafo junto con propuesta verificados. Se comunicó al integrador que `context-not-ready` debe exponer únicamente IDs/estados autorizados en `details` conforme al anexo.
