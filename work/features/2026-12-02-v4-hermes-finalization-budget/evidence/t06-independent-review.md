# Revisión independiente — T06, clasificación de evidencia en diagnóstico

Fecha: 2026-12-02. Base nativa: `8c4de364fadd8f09b07eacfcc2750d9fa65808c5`. Revisión de solo lectura del replay saneado, contrato, instrucciones del broker y delta de la receta operativa. Única escritura de esta revisión: este informe. No se ejecutaron pruebas, inferencias, despliegues ni escrituras productivas.

**Dictamen de código, contrato y receta: PASS, sin bloqueantes observados.** El ajuste aclara restricciones existentes; no relaja el validador. Este dictamen no acredita obediencia del proveedor real ni resultado de una ejecución posterior.

## Causa observada

El replay exacto documentado en `t06-diagnosis-replay.json` conserva coincidencia de payload/contexto, revalidación correcta y expediente intacto. El broker completó tres solicitudes, pero `validateDiagnosisOutput()` rechazó un hallazgo `known` que citaba dos fuentes `derived-proposal` con `basis: hypothesis`.

El texto del hallazgo reconocía que los apartados incorporados eran propuestas y no decisiones confirmadas. El problema fue clasificarlos y citarlos como `known`, incluso para describir su condición provisional; no se observó una afirmación de que las hipótesis hubieran sido confirmadas. El informe conserva esa distinción y no atribuye al modelo una afirmación distinta de la observada.

## Contrato y redacción

- `diagnosis-contract.js:20–29` identifica como inciertas las bases `hypothesis` y `pending`. Los hallazgos `known` y las respuestas sugeridas `supported` exigen referencias leídas y no inciertas. El rechazo del replay es correcto.
- Las fuentes del payload conservan `basis` y `decisionState`; las herramientas del worker conservan esos metadatos. La instrucción tiene información suficiente para distinguir la base de la fuente y no depende de inferirla del texto truncado.
- El diff productivo modifica únicamente las instrucciones de `diagnose` en el broker. Prohíbe citar ambas bases inciertas en `known` o `suggestedAnswer.basis: supported`, también al describir incorporación o estado. Indica expresar la confirmación faltante como `gap` o formular una respuesta sugerida explícitamente hipotética.
- No prohíbe todo `derived-proposal`: una fuente de base `supported` conserva el tratamiento admitido por el contrato. Tampoco prohíbe referencias válidas en contradicciones, preguntas o sugerencias hipotéticas. Incorporación no se convierte en aprobación ni en decisión humana confirmada.
- No reclasifica fuentes, elimina citas automáticamente ni normaliza resultados para hacerlos pasar. `ask`, `propose` y `documentary`, worker, validador, esquemas, herramientas, perfil/SOUL, runtime/modelo y presupuestos permanecen sin cambios.

El FTD T06 registra el alcance y la excepción de TDD para configuración de prompt, con RED real preservado. Una prueba de coincidencia de strings no sustituye la verificación del contrato ni demuestra el comportamiento del proveedor.

## Delta de publicación revisado

La receta cambia únicamente `OLD_NATIVE_REVISION` de la base nativa anterior a `8c4de364fadd8f09b07eacfcc2750d9fa65808c5`. La base Web sigue en `a7869eb97304f82c08c32c61886e96d1221a5d82`; no cambian la secuencia, las guardas ni el rollback previamente revisados en `deployment-independent-review.md`.

Prepare/cutover continúan comprobando los scripts contra la base nativa y validando `nativeBaseRevision` del recibo antes de detener servicios. Compose, imagen Web y egress siguen usando la base Web. La selección de archivos modificados permite sustituir solo el broker, preservando el worker. El drenaje con propietario, los backups tras detener escritores y la prohibición de restaurar datos/SQLite automáticamente permanecen intactos.

Se leyó `t06-deploy-green.txt`: **19 pruebas, OK**, ejecutadas por el autor con archivos sintéticos y operaciones simuladas. El delta de las fixtures usa la constante de base vigente y conserva la prueba en que Native y Web contienen scripts distintos. Esta revisión no repitió esas pruebas. La evidencia offline no acredita el estado del host ni un despliegue real.

## Identidad exacta revisada

| Archivo | SHA-256 |
| --- | --- |
| `scripts/onboarding-v4-hermes-broker.py` | `fcd817d5f1d552ad365dd24f36bd6f1cf0cf6fd9c5b258393ccb5cefc1420060` |
| `scripts/onboarding-v4-hermes-worker.py`, sin cambios | `de0b1b61fd57ae3f375ce4b49c15be8d208d63f52bba9640bc694a41a1a1da25` |
| `src/onboarding-v4/diagnosis-contract.js`, sin cambios | `4663a58189b87faf4d0653dc90541df2548ecc367a38d8e24f07da5066ebcea5` |
| `deploy/hermes-finalization-deploy.py` | `4756e1294520b22b411ad64920e16d641cac22209d119e5aa4d80ff4fa9da682` |
| `deploy/test-deploy.py` | `09e6ebfb67dc6674084127f0afe462b2f49384403df43f1c08addb30602d29ed` |
| `deploy/README.md` | `c1d6bb0d8460a70191008cc65b8d0ee3c6afc3926520a2239513b36cc3ee2dd2` |

La validación controlada posterior y su resultado corresponden al coordinador y al implementador; se documentan aparte. No se presumen a partir de esta revisión.
