# CP4 — Validación de contexto y revisión de propuestas

Historia LISTA y diseño v3 aprobado mediante «hazlo», conversación Codex 2026-11-27. La implementación está integrada. Gates del producto aprobados; publicación pendiente de recibo en CP5.

## Evidencia TDD

| Tarea | Estado | Comando | Resultado observado |
|---|---|---|---|
| T01 | RED | node --test test/v4-context-files.test.js test/v4-context-url.test.js test/v4-context-extractor.test.js | Servicios sin comportamiento rechazaban upload/captura/extracción; evidence/files-red.txt y files-extractor-red.txt |
| T01 | GREEN | node --test test/v4-context-files.test.js test/v4-context-url.test.js test/v4-context-extractor.test.js | Upload/versiones/replay/ACL/URL/extracción reales aprobados; evidence/files-green.txt |
| T02 | RED | node --test test/v4-context-retrieval.test.js test/v4-context-contract.test.js | Documento propio ausente de contexto; selección no invalidaba diagnóstico y contrato rechazaba puntos; context-retrieval-red.txt y context-contract-red.txt |
| T02 | GREEN | node --test test/v4-context-retrieval.test.js test/v4-context-contract.test.js | Recuperación efectiva, selección/binding y v2 con puntos canónicos aprobados; context-retrieval-green.txt y context-contract-green.txt |
| T03 | RED | node --test test/v4-context-ui.test.js | Cuatro comportamientos de interfaz faltantes; evidence/ui-red.txt |
| T03 | GREEN | node --test test/v4-context-ui.test.js | Estado, historial, agrupación, grafo y contexto aprobados; evidence/ui-green.txt |
| T04 | RED | node --test test/v4-context-http.test.js | GET contexto devolvía404 y multipart devolvía400 en lugar de200/202; evidence/integration-red.txt |
| T04 | GREEN | node --test test/v4-context-http.test.js test/v4-http-integrations.test.js | 10/10 aprobadas: flujo completo archivos+URL→grafo→propuesta→pregunta→asignación y regresión documental heredada |
| T05 | RED | Pruebas dirigidas de integridad, recuperación, locales OCR/CSV/macros y socket aislado | Se reprodujeron hash de fragmento cambiado aceptado, carrera de recuperación y arranque Unix con resolución DNS; archivos context-integrity-red.txt, context-recovery-red.txt y files-worker-review-red.txt |
| T05 | GREEN | Suites dirigidas y contenedor real con red deshabilitada | Backend contexto84/84; lectura real de SQL/HTML/PNG/PDF escaneado/DOCX/XLSX; salud y protocolo Unix verificados |

Excepcion TDD: Docker/Compose, documentación y artefactos de operación se verifican por build real, configuración, aislamiento, extracción real, lectura y publicación con respaldo. Las pruebas de comportamiento del producto sí tienen evidencia RED→GREEN.

No se cuentan los fallos de importación temporal durante integración como RED de producto. Migraciones de fixtures documentadas: las salidas nuevas aportan reviewPoints y toolTrace; los escenarios Azure con PDF no leído consienten explícitamente cobertura parcial. El adaptador heredado recibe únicamente sus campos originales. En navegador, cerrar el nuevo popup antes de editar respeta el comportamiento nativo de dialog; no se elimina la comprobación de foco ni borradores. La integración comprueba las citas en la expansión de fuente, donde están ambos extremos visibles, conforme al contrato de paginación.

## TRUST 5

- **Tested:** suites de backend, HTTP y navegador; fixtures binarios reales y contenedor aislado. Los totales finales y logs se agregan al completar los gates.
- **Readable:** módulos de archivos, captura URL, extractor, grafo y popup separados; guía de usuario/operación enlazada desde docs/onboarding-v4.
- **Unified:** misma cola serial, ACL de catálogo, catálogo de Equipo y dominio de Preguntas. Puntos incorporados no crean un sistema paralelo de asignación.
- **Secured:** Origin/sesión, revisión/recibos, hashes/versiones, URL pública con DNS fijado y redirecciones validadas, extractor sin red/credenciales; texto del modelo/archivos mostrado como texto. Propuestas privadas filtradas por autor.
- **Trackable:** historia aprobada, CP0–CP5, ADR007–009, bindings de fuentes/fragmentos/grafo, evidencia RED→GREEN, receta de despliegue y respaldo.

## Límites y distinciones

Las 13 comprobaciones del prototipo pertenecen al diseño, no a pruebas del producto. Las pruebas de navegador usan fixtures explícitas; no equivalen a una sesión humana de Microsoft. La verificación del proveedor nativo usa únicamente contenido sintético en un directorio temporal, separado de expedientes productivos. OCR depende de legibilidad y presupuestos; cobertura parcial se conserva. Los enlaces autenticados quedan registrados sin importar credenciales. La nueva extracción no procesa automáticamente los adjuntos Azure.

## Resultado final del producto antes de publicación

- `TESSDATA_PREFIX=<runtime local con eng/spa> npm run test:v4`: **320/320 PASS, cero fallos y cero omitidas**, en `evidence/suite-final.txt`.
- `npm run check:v4`: **PASS**, en `evidence/check-final.txt`.
- Gobierno estricto con perfil de producto y feature absoluta: **PASS**, en `evidence/governance.txt`.
- Cuatro recorridos Chrome seriales: **4/4 PASS**, en `evidence/ui-browser-regression-final.txt`; escritorio y móvil inspeccionados en `evidence/screenshots/`.
- Extractor de la imagen real sin red, usuario1000, datos de solo lectura, 512MiB/1CPU: SQL, HTML, DOCX, XLSX, PNG OCR y PDF escaneado **PASS**, más health/protocolo Unix; `evidence/extractor-container-preflight.json`.
- Hermes nativo real: diagnóstico v2 y documental v2 leyeron fragmentos sintéticos cargados; **3 puntos** generados y validados. Captura real de example.org exitosa. **Cero expedientes productivos escritos**; `evidence/native-profile-preflight.json`. La extracción de este smoke del proveedor es fixture explícita; la extracción real se verifica por separado en la imagen aislada.

El primer preflight del proveedor no recibió el grupo suplementario del socket; falló cerrado. Se corrigió el comando del contenedor temporal para heredar el grupo ya configurado en Compose; el servicio publicado no requirió cambios de credenciales.

Control de red adicional: nueve pruebas de política/rollback/idempotencia de `scripts/v4-context-egress.py` aprobadas. Canary real aislado del servicio publicado comprobó DNS y HTTPS públicos, rechazo de destinos privados/metadatos y conservación de DTRACK-ACCESS; aplicación idempotente y retiro de sus reglas verificados (`evidence/egress-container-preflight.json`). No se cambian políticas globales ni reglas de otros contenedores.
