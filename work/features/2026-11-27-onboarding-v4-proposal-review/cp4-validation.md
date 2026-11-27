# CP4 — Validación de contexto y revisión de propuestas

Historia LISTA y diseño v3 aprobado mediante «hazlo», conversación Codex 2026-11-27. La implementación está integrada. Gates del producto aprobados; publicación registrada en CP5.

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
| T06 | RED | node --test test/v4-context-upload-browser.test.js | Cambiar de requerimiento durante un lote enviaba el segundo archivo al nuevo expediente; evidence/ui-upload-race-red.txt |
| T06 | GREEN | node --test test/v4-context-upload-browser.test.js | Lote fijado al requerimiento y navegación iniciales; pendientes detenidos,409 refresca revisión y respuesta incierta no reenvía; evidence/ui-upload-race-green.txt |
| T07 | RED | python3 test/v4-context-egress.test.py | Política IPv6 impedía descubrimiento de vecinos; evidence/egress-nd-red.txt |
| T07 | GREEN | python3 test/v4-context-egress.test.py y canary real | 10/10; solo NS/NA135/136 con hoplimit255, HTTP IPv6 funciona y TCP al host sigue rechazado; evidence/egress-nd-green.txt y egress-final.json |

Excepcion TDD: Docker/Compose, documentación y artefactos de operación se verifican por build real, configuración, aislamiento, extracción real, lectura y publicación con respaldo. Las pruebas de comportamiento del producto sí tienen evidencia RED→GREEN.

No se cuentan los fallos de importación temporal durante integración como RED de producto. Migraciones de fixtures documentadas: las salidas nuevas aportan reviewPoints y toolTrace; los escenarios Azure con PDF no leído consienten explícitamente cobertura parcial. El adaptador heredado recibe únicamente sus campos originales. En navegador, cerrar el nuevo popup antes de editar respeta el comportamiento nativo de dialog; no se elimina la comprobación de foco ni borradores. La integración comprueba las citas en la expansión de fuente, donde están ambos extremos visibles, conforme al contrato de paginación.

## TRUST 5

- **Tested:** 321 pruebas del producto,10 de política de red, fixtures binarios reales y contenedor aislado; evidencia detallada abajo.
- **Readable:** módulos de archivos, captura URL, extractor, grafo y popup separados; guía de usuario/operación enlazada desde docs/onboarding-v4.
- **Unified:** misma cola serial, ACL de catálogo, catálogo de Equipo y dominio de Preguntas. Puntos incorporados no crean un sistema paralelo de asignación.
- **Secured:** Origin/sesión, revisión/recibos, hashes/versiones, URL pública con DNS fijado y redirecciones validadas, extractor sin red/credenciales; texto del modelo/archivos mostrado como texto. Propuestas privadas filtradas por autor.
- **Trackable:** historia aprobada, CP0–CP5, ADR007–009, bindings de fuentes/fragmentos/grafo, evidencia RED→GREEN, receta de despliegue y respaldo.

## Límites y distinciones

Las 13 comprobaciones del prototipo pertenecen al diseño, no a pruebas del producto. Las pruebas de navegador usan fixtures explícitas; no equivalen a una sesión humana de Microsoft. La verificación del proveedor nativo usa únicamente contenido sintético en un directorio temporal, separado de expedientes productivos. OCR depende de legibilidad y presupuestos; cobertura parcial se conserva. Los enlaces autenticados quedan registrados sin importar credenciales. La nueva extracción no procesa automáticamente los adjuntos Azure.

## Resultado final del producto antes de publicación

- `TESSDATA_PREFIX=<runtime local con eng/spa> npm run test:v4`: **321/321 PASS, cero fallos y cero omitidas**, en `evidence/suite-final.txt`.
- `npm run check:v4`: **PASS**, en `evidence/check-final.txt`.
- Gobierno estricto con perfil de producto y feature absoluta: **PASS**, en `evidence/governance.txt`.
- Cinco recorridos Chrome seriales: **5/5 PASS**, en `evidence/ui-upload-regression-green.txt`; escritorio y móvil inspeccionados en `evidence/screenshots/`.
- Extractor de la imagen real sin red, usuario1000, datos de solo lectura, 512MiB/1CPU: SQL, HTML, DOCX, XLSX, PNG OCR y PDF escaneado **PASS**, más health/protocolo Unix; `evidence/extractor-container-preflight.json`.
- Hermes nativo real: diagnóstico v2 y documental v2 leyeron fragmentos sintéticos cargados; **3 puntos** generados y validados. Captura real de example.org exitosa. **Cero expedientes productivos escritos**; `evidence/native-profile-preflight.json`. La extracción de este smoke del proveedor es fixture explícita; la extracción real se verifica por separado en la imagen aislada.

El primer preflight del proveedor no recibió el grupo suplementario del socket; falló cerrado. Se corrigió el comando del contenedor temporal para heredar el grupo ya configurado en Compose; el servicio publicado no requirió cambios de credenciales.

Control de red adicional: diez pruebas de política/rollback/idempotencia de `scripts/v4-context-egress.py` aprobadas (`evidence/egress-unit-final.txt`). Canary real aislado del servicio publicado comprobó DNS y HTTPS públicos, HTTP entrante IPv4/IPv6, rechazo directo con contadores de destinos privados/metadatos y conservación de DTRACK-ACCESS; aplicación idempotente y retiro de sus reglas verificados (`evidence/egress-final.json`). El descubrimiento IPv6 se limita a NS/NA con hoplimit255. Los hashes completos de reglas se restauraron y los servicios publicados permanecieron intactos. No se cambian políticas globales ni reglas de otros contenedores.

La imagen preparada en e8a5f1d se verificó con seis formatos reales (`evidence/extractor-release.json`). Los cambios posteriores afectan la carga del navegador y la política del host; no modifican el worker OCR ni sus dependencias.

## Verificación publicada

Revisión `ee15c662a64489203a01bc3b5b0494588570c0d1`, registrada en CP5. Siete comprobaciones públicas y nueve de rutas/lectura autorizada aprobadas; nueve archivos corresponden a la revisión publicada. El HTML requiere la sustitución normal de basePath: una primera comparación contra la plantilla sin renderizar detectó únicamente ese marcador; se corrigió el verificador, sin cambiar código productivo. DNS/HTTPS y rechazo directo de metadatos aprobados. Extractor eng/spa y Hermes disponibles. Los detalles, hashes y límites del smoke están en `evidence/production-*.json`.
