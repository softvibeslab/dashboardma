# Preparación de release — MVP de descubrimiento

**Estado:** receta preparada, sin release final aprobada para publicar. No se ejecutaron upload, build, `prepare` ni `cutover` del MVP. Falta el SHA revisado después de los gates de root. Las consultas del VPS fueron de solo lectura y no incluyeron secretos, configuración privada ni datos de negocio.

## Base real y correspondencia con el repositorio

[Auditoría VPS](vps-audit.md), con snapshot a `2026-12-08T10:11:14Z`:

- Imagen/tag y label OCI de producción: `22b42c19deb111ef1da8acfea10edc5c04d12cd0`.
- El commit existe en Git local. El worktree nuevo parte de `d9eddc43fd66e68d1e0e40641cbf1c49532a7510`; sus fuentes productivas iniciales son idénticas a la release. El commit posterior sólo añade documentación de cierre.
- 186 archivos de fuente remota y 156 archivos dentro del web coinciden por SHA-256 con Git, sin diferencias, adicionales, faltantes ni symlinks en las rutas auditadas.
- Web, extractor, People, V3 y V2 mantienen IDs, imágenes y fechas de arranque del recibo previo; running/healthy y restartCount=0. Runtime web observado: Node v24.23.0.
- No se encontraron cambios remotos de código que haya que incorporar antes del MVP. Esta conclusión se limita a las rutas de fuente/runtime auditadas; no afirma nada sobre cambios de expedientes o configuración privada, que no se leyeron.

La copia de los JSON a esta feature conserva el instante original: no es una consulta remota nueva. Revalidar la base inmediatamente antes de publicar.

## Receta adaptada

[deploy-discovery-mvp.py](deploy-discovery-mvp.py) deriva de la receta que publicó el onboarding de demo. Cambios exclusivamente de base y nombres:

| Elemento | Valor |
|---|---|
| Base y rollback web | `22b42c19deb111ef1da8acfea10edc5c04d12cd0` |
| Extractor conservado | `ee15c662a64489203a01bc3b5b0494588570c0d1` |
| Datos temporales de preflight | `/tmp/v4-discovery-mvp-preflight` |
| Recibo de preparación | `private/discovery-mvp-preflight.json` |
| Recibo de publicación | `private/discovery-mvp-deployment.json` |
| Prefijo del respaldo nuevo | `discovery-mvp-<UTC>` |

Conserva seis manifests Compose y el séptimo archivo privado `keep-existing-extractor.override.yml`. El pin es obligatorio: el override de contexto emplea `V4_RELEASE` para la imagen por defecto del extractor; omitirlo invalidaría la preservación de su revisión.

Permanecen protegidos los cinco archivos del runtime: egress, script extractor, Dockerfile extractor, cliente extractor y override de contexto. Se compararon sus hashes y los seis manifests locales con el snapshot VPS: iguales. El código nuevo de aplicación se revisará aparte; cambiar estos archivos protegidos requiere revisar esta receta antes de utilizarla.

Validación ejecutada: AST Python, constantes de base/extractor, conteos de manifests/runtime, ausencia del prefijo anterior y `python3 -B ... --help`: PASS. Las funciones operativas no se invocaron.

**Excepcion TDD:** receta de operación/configuración y documentación, acorde a CP4. No sustituye el RED/GREEN del backend, wizard e integración aprobados en CP2.

## Condiciones antes de ejecutar

1. Root entrega SHA completo revisado, pruebas de participación/snapshot/adopción/idempotencia/acceso, browser sintético de tres pasos, suite V4, check:v4, revisión y gobierno. Confirmar que los campos opcionales definidos en CP2 no generan escrituras ni migraciones al arrancar o leer casos antiguos.
2. Archivar exactamente ese commit, verificar SHA-256 antes y después del traslado e instalar en una release nueva. No reutilizar el archivo anterior `22b42c19`, que no contiene el MVP. No incluir cambios locales ajenos ni sobrescribir una release existente.
3. Revalidar web healthy en `22b42c19`, identidad de vecinos/extractor y existencia del pin/configuración privada de esa release. Si cambió la base, detener la publicación y conciliar código/receta.
4. `prepare` debe copiar sólo la configuración autorizada de `releases/22b42c19.../private`, cambiar revisión/rutas y exigir igualdad del entorno efectivo con el contenedor vivo, incluido `V4_SECRETS_KEY`. Construcción sólo web; preflight con datos temporales y runtime/SSO/Azure/documental válidos. No imprimir archivos privados ni `compose config` completo.
5. `cutover` exige hashes de preparación/imagen/configuración intactos, siete manifests/pin, egress vigente y cero jobs activos; Hermes disponible sin ejecuciones y extractor disponible. Esperar al trabajo activo, sin cancelarlo. El MVP no introduce un servicio ni worker nuevo.
6. Detener únicamente web; comprobar de nuevo jobs para detectar carreras; crear respaldo nuevo de datos/configuración y verificar hashes. Levantar sólo web con `--no-deps`, reanclar la misma política egress a sus IPs y exigir datos/configuración idénticos tras arranque. Preservar extractor, People, V3 y V2.
7. Verificar smoke público 7/7, hashes HTTP de todos los assets modificados/nuevos según el diff final, rutas privadas protegidas y UAT corporativa de lectura. No adoptar preguntas, responder/asignar, crear enlaces de invitación ni contactar personas reales para el smoke. El ciclo completo de escrituras e invitación se prueba con fixtures temporales y contactos sintéticos.

La configuración privada, permisos de sus archivos, reglas egress y actividad del momento serán comprobados por `prepare`/`cutover`; esta auditoría de fuentes no los da por verificados nuevamente.

## Invocación futura, después de SHA y gates

```sh
DISCOVERY_MVP_RELEASE_ROOT="/root/.config/dashboardma-onboarding-v4/releases/${DISCOVERY_MVP_REVIEWED_REVISION:?Set the exact reviewed full commit}"
python3 -B "$DISCOVERY_MVP_RELEASE_ROOT/source/work/features/2026-12-08-discovery-mvp/evidence/deploy-discovery-mvp.py" prepare "$DISCOVERY_MVP_REVIEWED_REVISION"
python3 -B "$DISCOVERY_MVP_RELEASE_ROOT/source/work/features/2026-12-08-discovery-mvp/evidence/deploy-discovery-mvp.py" cutover "$DISCOVERY_MVP_REVIEWED_REVISION"
```

El alias SSH existente puede usar un ControlMaster temporal con keepalive para conservar una conexión estable. No cambiar infraestructura para el despliegue. Si una escritura queda sin respuesta, consultar primero estado y recibos; no repetirla a ciegas.

Ante fallo durante el cutover, el runner intenta recrear únicamente el web anterior `22b42c19` con su pin, reaplica egress y verifica vecinos/health. No restaura automáticamente el volumen, no borra preguntas ni reportes, y no reinicia el extractor. Cualquier reversión posterior a escrituras de negocio conserva el volumen y requiere revisar la compatibilidad de sus metadatos; nunca sustituirlo automáticamente por el respaldo.
