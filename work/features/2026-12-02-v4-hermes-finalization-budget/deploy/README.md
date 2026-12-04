# Publicación nativa de Hermes — reserva de finalización

Receta preparada para revisión. Este documento y las pruebas offline no acreditan una publicación ni una inferencia real.

La versión inicial publicó dos scripts en `3cd3a11`; el ajuste de listas publicó solo el broker en `8c4de364`. Esta revisión prepara la precisión del diagnóstico, nuevamente solo en el broker, desde esa base nativa. El worker y la imagen Web se conservan. Los recibos anteriores permanecen como evidencia histórica y no acreditan este tercer corte.

## Alcance e invariantes

- Publicar únicamente los archivos revisados `onboarding-v4-hermes-broker.py` y `onboarding-v4-hermes-worker.py` que difieran de la base. Se respaldan ambos; solo se reemplazan los modificados.
- Conservar la imagen Web `a7869eb97304f82c08c32c61886e96d1221a5d82`, su configuración Compose privada y el extractor `ee15c662a64489203a01bc3b5b0494588570c0d1`. No se construye una imagen ni se actualiza el Web a la revisión de este parche Python.
- Verificar los scripts actualmente instalados contra la base nativa `8c4de364fadd8f09b07eacfcc2750d9fa65808c5`, independientemente de la base Web. Los recibos de prepare/publicación incluyen `nativeBaseRevision`; un recibo con otra base se rechaza antes de detener servicios.
- Mantener el perfil, SOUL, modelo, bundle y commit de Hermes `ae2a81ccc00e9b7c06301523e5bb09608397149c`. La huella del perfil excluye únicamente los dos marcadores de vida cron ya exceptuados por la receta anterior.
- Preservar archivos del volumen, semántica de todas las filas de SQLite, configuración privada, egress y servicios People/V2/V3/extractor. Nunca restaurar automáticamente el volumen ni la base de jobs.
- Sin llamadas al proveedor en `prepare` o `cutover`. Los sondeos usan `/health` del adaptador Unix; no construyen servicios V4 con recuperación de jobs ni ejecutan `Broker.execute`.

La receta rechaza diferencias en `src/`, `public/`, `deploy/`, dependencias declaradas, Dockerfile del Web, runtime del extractor y scripts ajenos a los dos adaptadores. Si cambia Node, usar un despliegue Web revisado aparte.

## Precondiciones

1. FTD, evidencia de las pruebas del fix y revisión independiente listas; commit completo e inmutable definido por el coordinador.
2. Copia íntegra del árbol revisado en `releases/<commit>/source` del host. El helper ejecutado debe proceder de ese mismo árbol. No copiar `.env`, credenciales, datos de casos ni artefactos privados al repositorio.
3. Release Web base y sus archivos privados disponibles en `releases/a7869eb97304f82c08c32c61886e96d1221a5d82`. Se usan exactamente esos Compose/env/pin al detener y arrancar el Web.
4. Árbol de la base nativa disponible en `releases/8c4de364fadd8f09b07eacfcc2750d9fa65808c5/source`. Debe coincidir con los hashes del broker y worker instalados. No comparar esos scripts contra las copias anteriores contenidas en la imagen Web.
5. Ningún mantenimiento concurrente. Si existe un gate, un job activo o cambia una huella desde `prepare`, reconciliar el estado antes de proseguir. No retirar gates ajenos ni interrumpir trabajo admitido.

Desde el host autorizado, con `python3 -B`, ejecutar el helper de esta carpeta en dos fases, pasando el **mismo commit completo revisado**:

```text
python3 -B <release-revisado>/source/work/features/2026-12-02-v4-hermes-finalization-budget/deploy/hermes-finalization-deploy.py prepare <commit-completo>
python3 -B <release-revisado>/source/work/features/2026-12-02-v4-hermes-finalization-budget/deploy/hermes-finalization-deploy.py cutover <commit-completo>
```

`prepare` comprueba servicios, scripts, perfil, runtime, configuración y egress, y guarda un recibo privado. No reinicia servicios, crea contenedores ni modifica imágenes/configuración. `cutover` vuelve a verificar ese recibo; no acepta un release preparado diferente o cambios concurrentes.

## Secuencia del corte

1. Crear gate POST con dueño único y sin montar datos/configuración. Verificar públicamente 503 de mantenimiento para POST y 200 del Web para GET.
2. Esperar al menos 105 segundos; exigir dos muestras de reposo consecutivas. Contar jobs documentales, contexto, chat, archivos y ecosystem, además de `activeRuns` de Hermes. El plazo total del drenaje es 180 segundos; si no drena, conservar el Web y retirar solo el gate propio cuando los controles de preservación lo permitan.
3. Detener únicamente el Web; revalidar jobs y salud/reposo de Hermes. Detectar cambios concurrentes antes del corte.
4. Detener Hermes y verificar estado `inactive`, `MainPID=0`. **Solo entonces** leer y respaldar SQLite, con sidecars presentes; verificar hashes estables y cero filas `running`. Respaldar volumen, ambos scripts y configuración privada.
5. Reemplazar atómicamente los scripts modificados; arrancar Hermes y comprobar perfil/runtime/modelo idénticos. Arrancar la misma imagen Web sin dependencias; reaplicar/verificar la misma política egress.
6. Comprobar salud, archivos del volumen idénticos, perfil/runtime/configuración idénticos, servicios ajenos intactos y base de jobs con filas/esquema/huella lógica idénticos. Un cambio de bytes SQLite con semántica idéntica se registra por separado; no implica restauración.
7. Guardar recibo de verificación con admisión cerrada, retirar únicamente el gate propio y guardar recibo final. Si falla la escritura del recibo después de abrir admisión, no reiniciar ni revertir servicios automáticamente.

El drenaje protege solicitudes admitidas dentro del timeout conocido del Web; no acredita que cualquier cliente arbitrario haya terminado. La parada y segunda comprobación de jobs cierran la carrera antes de sustituir Hermes.

## Recuperación

Antes de finalizar la verificación, un fallo provoca: detener Web antes de detener Hermes, restaurar exclusivamente los scripts que se intentaron sustituir, arrancar Hermes con el mismo perfil y el mismo Web, reaplicar egress y verificar preservación. Una copia parcial del segundo script también se revierte.

- Una fila SQLite `running` no se convierte en `interrupted` por un reinicio automático: se deja Hermes detenido y el gate cerrado para revisión.
- Si cambian datos o falla la recuperación, el gate permanece cerrado. No restaurar backups por cuenta propia; conservar los datos actuales para reconciliar.
- Si cambia el dueño del gate, el helper no lo elimina.
- Un fallo al finalizar gate/recibo después de verificar el release requiere revisar los recibos; no provoca un reinicio sobre trabajo recién admitido.
- Los backups incluyen archivos de SQLite y sidecars en reposo como evidencia/recuperación manual. No se reemplaza una DB abierta ni se copian automáticamente esos backups sobre los datos actuales.

Recibos privados: `private/finalization-budget-preflight.json`, `private/finalization-budget-verified.json`, `private/finalization-budget-deployment.json`; en fallo, `backups/finalization-budget-<fecha>/rollback.json`. Para evidencia versionada, extraer solo estados, conteos y hashes; nunca filas, IDs de personas/casos, contenidos, configuración o credenciales.

## Validación offline ejecutada

```text
python3 -B work/features/2026-12-02-v4-hermes-finalization-budget/deploy/test-deploy.py
```

- RED inicial: cuatro fallos esperados de la receta anterior: sin conteo ecosystem, gate propio, rechazo de cambios Web ni comparación semántica SQLite.
- GREEN: 16 pruebas, todas aprobadas. Incluye secuencia de parada/snapshot, preservación de imagen y datos, copia de un subconjunto, fallo de segunda copia, fallo de salud, rollback incompleto con gate cerrado, cambio lógico de DB preservado para revisión, fila running sin reinicio y fallo de recibo tras reapertura sin rollback.
- Revisión con base nativa separada: RED reproduce el rechazo al comparar los scripts instalados con la copia antigua del Web; GREEN 19/19 incluye las 16 anteriores, `Native != Web`, actualización solo del broker conservando worker y rechazo de un recibo con base nativa diferente.
- Solo archivos temporales sintéticos y operaciones Docker/systemd simuladas. Esto valida la receta, no la disponibilidad del host ni el resultado del proveedor real.

Evidencia: [RED](../evidence/deploy-red.txt) y [GREEN](../evidence/deploy-green.txt). La revisión independiente y la ejecución real se documentan por separado en el FTD/recibos; no se deducen de estas pruebas.

Evidencia de la revisión de bases: [RED](../evidence/deploy-native-base-red.txt) y [GREEN](../evidence/deploy-native-base-green.txt). No hubo despliegue ni inferencia en esta validación offline.

T06 actualiza únicamente la base operativa a `8c4de364`, sin cambiar la secuencia del corte. Las fixtures usan la constante de base vigente para mantener la prueba `Native != Web`. Las 19 pruebas siguen aprobadas: [GREEN T06](../evidence/t06-deploy-green.txt). La lectura de producción confirmó que broker, worker y probe coinciden exactamente con esa base antes de preparar el siguiente corte.
