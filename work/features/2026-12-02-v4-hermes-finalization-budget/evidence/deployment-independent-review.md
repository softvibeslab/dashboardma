# Revisión independiente de la receta de publicación nativa

Fecha: 2026-12-02. Revisión de solo lectura de la receta estable, su documentación y las pruebas offline. Única escritura de esta revisión: este informe. No se ejecutaron `prepare`, `cutover`, pruebas duplicadas, inferencias ni operaciones sobre producción.

**Dictamen: PASS, sin bloqueantes observados en la receta identificada abajo.** La evidencia offline no acredita disponibilidad productiva ni una inferencia real completada. La ejecución y sus resultados corresponden al coordinador y a los recibos privados del despliegue.

## Secuencia y preservación

- La preparación y el corte comparan la imagen Web base y su identidad, los scripts originales y candidatos, el perfil, el runtime fijado, la configuración privada, el extractor y los servicios protegidos. La receta rechaza cambios de código Web/Node y scripts ajenos al arreglo. Usa los Compose/env/pin de la misma versión Web; no construye imágenes ni publica un Web nuevo.
- El gate tiene propietario único y bloquea POST; su verificación exige POST 503 y GET de configuración del Web 200. La retirada comprueba propietario e identidad y no elimina un gate ajeno. El drenaje incluye trabajos ecosystem, documentales, contexto, archivos y chat, junto con `activeRuns` de Hermes; espera al menos 105 segundos y dos muestras de reposo.
- El corte detiene Web, vuelve a comprobar trabajos y salud, y después detiene Hermes. Solo con Hermes `inactive` y `MainPID=0` se lee y respalda SQLite y sus sidecars, se exige cero filas `running` y se comprueba estabilidad de los hashes. El volumen se copia y verifica después de detener ambos escritores.
- Se respaldan ambos scripts y se sustituyen exclusivamente los modificados, mediante archivo temporal, `fsync` y `os.replace`, preservando dueño y permisos. No se confunde la atomicidad de cada archivo con una transacción entre ambos: Hermes permanece detenido durante la sustitución y el rollback incluye el archivo cuya copia se intentó, aunque la segunda copia falle.
- Tras arrancar Hermes se verifican perfil, revisión, runtime y modelo. Se inicia la misma imagen Web, se conserva su `imageId` y se reaplica la misma política egress. Antes de abrir admisión se contrastan volumen, configuración, perfil, runtime y servicios protegidos; SQLite se verifica por esquema y contenido lógico, distinguiendo cambios de metadatos físicos.

## Recuperación

- Antes de restaurar scripts se detiene nuevamente Web y después Hermes. Solo se restauran scripts intentados y verificados contra sus hashes anteriores; no se copian backups sobre el volumen ni sobre SQLite.
- Una fila persistida `running` impide reiniciar Hermes y mantiene la admisión cerrada, evitando la recuperación del constructor que la marcaría como interrumpida. Un fallo de rollback o una diferencia de datos también mantiene el gate para revisión.
- El recibo `verified` se escribe con admisión cerrada. Después de marcar esa fase, un fallo al retirar el gate o guardar el recibo final no ejecuta un rollback que reinicie servicios sobre trabajo recién admitido.
- Los límites operativos se declaran correctamente: el drenaje cubre el timeout conocido y se vuelve a comprobar tras detener Web; no se afirma que pruebe la finalización de cualquier cliente arbitrario.

## Evidencia revisada

Se leyó `deploy/test-deploy.py` y su salida `evidence/deploy-green.txt`: **16 pruebas, OK**, ejecutadas por el autor sobre archivos sintéticos y operaciones simuladas. La revisión no volvió a ejecutarlas. Cubren preparación sin reinicios, orden de parada y snapshot, conservación de la imagen, subconjunto de scripts, fallo de segunda copia, fallo de salud, rollback incompleto, diferencia semántica de SQLite, gate ajeno, fuente modificada, fila `running` y fallo del recibo después de reabrir admisión.

La inspección de código confirma los caminos de recuperación que las pruebas ejercitan. Los mocks no demuestran el estado del host real; los controles de `prepare` y `cutover` siguen siendo necesarios al ejecutar la publicación.

## Identidad revisada

| Archivo | SHA-256 |
| --- | --- |
| `deploy/hermes-finalization-deploy.py` | `7de907848dee2fa7ce8b828f767d4b3b84dfc1abd91d7a4291c9199fde88c929` |
| `deploy/test-deploy.py` | `c9bde983219e5cb25682a4d95409f57e9d36be454833fc6b2987c5a666395adc` |
| `deploy/README.md` | `60e26898b49caef2fb50ac51bd9d633b2957242f4c8b9da2294e8f4b2ddf842f` |
| `evidence/deploy-green.txt` | `623c246a5bbcad6aec3e5eefb077fe4772a3aaf9152aea3406eb9e8b77e64036` |

## Segunda revisión — base nativa separada para T05

Fecha: 2026-12-02, posterior a la primera publicación nativa. **Dictamen del delta: PASS, sin bloqueantes observados.** La revisión anterior identifica la primera receta; los hashes de esta sección identifican la receta actualizada para el ajuste posterior de instrucciones. No se ejecutó ningún despliegue ni prueba duplicada desde esta revisión.

- `OLD_NATIVE_REVISION` identifica `3cd3a11af02f0f7d07e175d19e5d75de45e7c7cd`; `OLD_WEB_REVISION` permanece en `a7869eb97304f82c08c32c61886e96d1221a5d82`. Tanto prepare como cutover verifican los scripts originales contra la base nativa y comparan la configuración del perfil entre esa base y el candidato. La imagen, Compose y egress siguen tomando la base Web.
- `nativeBaseRevision` queda en los recibos y se exige al entrar a cutover antes de crear el gate o detener servicios. No se acepta un recibo preparado contra otra base ni se compara el worker publicado contra la copia obsoleta del Web.
- La selección de archivos modificados y las copias del rollback conservan los hashes originales nativos. El cambio T05 puede publicar solo el broker, preservando el worker ya publicado. No cambió el orden de drenaje, backups, arranque, comprobación ni recuperación revisado arriba.
- Se leyó el RED de `deploy-native-base-red.txt`: la fixture con scripts nativos distintos de la copia del Web falla en la comparación anterior, por la razón esperada. El GREEN de `deploy-native-base-green.txt` registra **19/19 OK**: las 16 pruebas previas más separación Native/Web, actualización solo de broker y recibo con otra base rechazado antes de parar servicios.
- El único detalle editorial encontrado fue una repetición inocua de `-B` en los ejemplos; el autor la corrigió sin modificar código. No quedan observaciones pendientes.

| Archivo actual | SHA-256 |
| --- | --- |
| `deploy/hermes-finalization-deploy.py` | `dcb3eb53c4623523596e61c5ab9d26a65614a47cc7360ededa214e8c785a6dac` |
| `deploy/test-deploy.py` | `fffce6ad77f6badb9866492d31dfcfe838383d83c4622beff91b5733e00c3986` |
| `deploy/README.md` | `f680533169827f8d1ced389af045cd95d416086782ee6aaf23222eef20a5c654` |
| `evidence/deploy-native-base-red.txt` | `8abdbf34c7859a8fec15c85f8ca6afa06a0407eadb97415389e67d10a190104a` |
| `evidence/deploy-native-base-green.txt` | `d8213d672e36d17bdeca3575c6e2fbd5e0beee64a809082e4a9b83fdeff87850` |

Normalización final por el coordinador: se retiró únicamente una línea vacía al final de la receta; AST Python idéntico. SHA-256 del archivo preparado para publicación: `0e9f3ab1045244cdabb2aa5d1d6c579b2e5846cebae2831b8b0d0daa9ca85042`. Sin cambio de comportamiento.
