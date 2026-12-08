# Comandos de publicación y UAT — enrich handoff

**Estado:** receta ejecutada para publicar `9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5`; [recibo final](deployment-result.json). Conserva las precondiciones del despliegue y no debe repetirse sobre la base nueva. No usar `HEAD` implícito. Base anterior: `fbce530c1fb59c77756ac2fa9c7f88158fc680f9`; extractor preservado: `ee15c662a64489203a01bc3b5b0494588570c0d1`.

## 1. Empaquetar únicamente el commit revisado

Ejecutar en bash, en el worktree de esta feature, después de reemplazar el marcador con el SHA comunicado. No publicar si el gate se ejecutó sobre código distinto al commit archivado. La revisión final también debe excluir los screenshots ajenos que algunas pruebas actualizan.

```bash
set -euo pipefail
cd /Users/rogergv/Documents/SoftvibesLab/dashboardma/.runtime/v4-enrich-handoff
export V4_HANDOFF_REVISION='<SHA_REVISADO_DE_40_CARACTERES>'
[[ "$V4_HANDOFF_REVISION" =~ ^[a-f0-9]{40}$ ]]
test "$(git rev-parse "$V4_HANDOFF_REVISION^{commit}")" = "$V4_HANDOFF_REVISION"
test -z "$(git status --porcelain)"
V4_HANDOFF_PACKAGE_DIR=$(mktemp -d /tmp/dashboardma-v4-handoff.XXXXXX)
git archive --format=tar "$V4_HANDOFF_REVISION" | gzip -n > "$V4_HANDOFF_PACKAGE_DIR/source.tar.gz"
V4_HANDOFF_ARCHIVE_SHA256=$(shasum -a 256 "$V4_HANDOFF_PACKAGE_DIR/source.tar.gz" | awk '{print $1}')
export V4_HANDOFF_ARCHIVE_SHA256
```

## 2. Comprobar base, trasladar y verificar archivo

Estos comandos se ejecutan solo tras la autorización de root para preparación. La primera consulta es de solo lectura. Debe devolver la imagen base exacta, `running healthy`; si no coincide, detenerse. No cambia permisos ni claves SSH.

```bash
ssh -o BatchMode=yes -o ConnectTimeout=10 dashboardma-vps \
  'docker inspect --format "{{.Config.Image}} {{.State.Status}} {{.State.Health.Status}}" dashboardma-onboarding-v4'

scp -o BatchMode=yes -o ConnectTimeout=10 \
  "$V4_HANDOFF_PACKAGE_DIR/source.tar.gz" \
  "dashboardma-vps:/tmp/v4-enrich-handoff-${V4_HANDOFF_REVISION}.tar.gz"

ssh -o BatchMode=yes -o ConnectTimeout=10 dashboardma-vps \
  "python3 - '$V4_HANDOFF_REVISION' '$V4_HANDOFF_ARCHIVE_SHA256'" <<'PY'
import hashlib, json, os, re, subprocess, sys, tarfile
from pathlib import Path, PurePosixPath
revision, expected = sys.argv[1:]
assert re.fullmatch(r'[a-f0-9]{40}', revision)
assert re.fullmatch(r'[a-f0-9]{64}', expected)
assert os.geteuid() == 0
os.umask(0o077)
archive = Path('/tmp') / ('v4-enrich-handoff-' + revision + '.tar.gz')
assert archive.is_file() and not archive.is_symlink()
actual = hashlib.sha256(archive.read_bytes()).hexdigest()
assert actual == expected, 'Archive checksum mismatch'
release = Path('/root/.config/dashboardma-onboarding-v4/releases') / revision
assert not release.exists(), 'Release already exists; inspect it before any retry'
with tarfile.open(archive, 'r:gz') as package:
    members = package.getmembers()
    assert members
    for member in members:
        entry = PurePosixPath(member.name)
        assert not entry.is_absolute() and '..' not in entry.parts
        assert member.isfile() or member.isdir(), 'Non-regular archive member'
source = release / 'source'
source.mkdir(parents=True, mode=0o700)
subprocess.run(['tar', '-xzf', str(archive), '-C', str(source)], check=True)
(release / 'archive.sha256').write_text(actual + '\n')
(release / 'reviewed-revision.txt').write_text(revision + '\n')
assert (source / 'work/features/2026-12-08-enrich-agent-handoff/evidence/deploy-enrich-handoff.py').is_file()
print(json.dumps({'staged': True, 'revision': revision, 'archiveSha256': actual, 'members': len(members)}))
PY
```

Si se interrumpe el traslado, volver a verificar la ruta concreta y su hash. No sobrescribir ni eliminar una release existente por rutina. El archivo procede de `git archive`, sin archivos locales, `.git`, env ni configuración privada del host.

## 3. Preparar imagen y preflight, sin cutover

```bash
V4_HANDOFF_REMOTE_ROOT="/root/.config/dashboardma-onboarding-v4/releases/$V4_HANDOFF_REVISION"
V4_HANDOFF_RUNNER='work/features/2026-12-08-enrich-agent-handoff/evidence/deploy-enrich-handoff.py'
ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ServerAliveCountMax=2 dashboardma-vps \
  "python3 '$V4_HANDOFF_REMOTE_ROOT/source/$V4_HANDOFF_RUNNER' prepare '$V4_HANDOFF_REVISION'"
```

Exigir `prepared:true`, revisión exacta, `webOnly:true`, extractor/vecinos preservados y los cuatro booleanos de preflight verdaderos. La receta compara configuración efectiva con el contenedor vivo sin imprimir valores, valida los siete manifests y conserva los cinco archivos del runtime. El recibo completo queda en `private/enrich-handoff-preflight.json`. No imprimir archivos `.env`, `compose config` completo ni `.Config.Env`.

## 4. Cutover del mismo SHA, solo tras gates y decisión de root

```bash
ssh -o BatchMode=yes -o ConnectTimeout=10 -o ServerAliveInterval=15 -o ServerAliveCountMax=2 dashboardma-vps \
  "python3 '$V4_HANDOFF_REMOTE_ROOT/source/$V4_HANDOFF_RUNNER' cutover '$V4_HANDOFF_REVISION'"
```

El runner comprueba de nuevo base/imagen/configuración/vecinos/egress, exige cero jobs activos y Hermes sin ejecuciones, detiene solo web, verifica respaldo por hashes y levanta solo web. El resultado válido incluye `published:true`, revisión exacta, `healthy:true`, datos/configuración/extractor/vecinos preservados y respaldo verificado. Si SSH se pierde, comprobar primero recibo privado, imagen y health; no repetir cutover a ciegas. Una base ya cambiada hará fallar sus precondiciones.

Ante fallo durante el cutover, la receta intenta volver al web anterior con su pin y egress. Conserva el volumen actual y no reinicia extractor. Una regresión descubierta después de un cutover exitoso requiere decidir una reversión web con root; el runner no expone un modo `rollback` separado y nunca debe tratarse el respaldo como una restauración automática de datos.

## 5. Smoke público y correspondencia del código servido

```bash
node scripts/v4-deployed-smoke.mjs --origin https://iamobilityappsinc.com
node --input-type=module <<'JS'
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const revision=process.env.V4_HANDOFF_REVISION;
if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('Reviewed revision required');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const base='https://iamobilityappsinc.com/dashboard/onboarding-v4/';
const files=['app.js','guide.js','report.js','enrich-handoff.js','enrich-handoff.css'];
for(const file of files){
 const expected=digest(execFileSync('git',['show',`${revision}:public/onboarding-v4/${file}`]));
 const response=await fetch(base+file,{redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(10000)});
 const mime=(response.headers.get('content-type')||'').split(';')[0];
 if(response.status!==200||!['text/javascript','application/javascript','text/css'].includes(mime))throw Error('Asset status/MIME mismatch: '+file);
 const actual=digest(Buffer.from(await response.arrayBuffer()));
 if(actual!==expected)throw Error('Asset hash mismatch: '+file);
 console.log(JSON.stringify({asset:file,status:response.status,sha256:actual,matchesReviewedCommit:true}));
}
JS
```

La primera comprobación debe pasar 7/7; la segunda exige cinco hashes iguales al commit revisado. El HTML se identifica por el smoke y carga la nueva hoja de estilos; no comparar su hash bruto porque el servidor sustituye `__V4_BASE__`.

## 6. UAT productiva de solo lectura

Usar una sesión corporativa ya autorizada en el navegador. No copiar cookies/tokens a herramientas ni crear identidades de prueba en producción. Si no existe sesión disponible, registrar esa parte como pendiente de inicio de sesión; las pruebas sintéticas locales no equivalen a SSO productivo.

1. Abrir el expediente existente vinculado al reporte 3567 mediante sus controles ya autorizados. Leer lista/versiones y verificar `published/current`; capturar solo IDs técnicos, versión, booleanos y estado, sin persistir cuerpos del expediente.
2. Abrir «Guía del reporte», comprobar título del expediente en pantalla, pasos, fuentes, pendientes y permisos. Cerrar con Escape y comprobar foco en el botón; reabrir explícitamente y cerrar con «Ahora no». Los GET no deben iniciar POST de generación, aplicación, decisiones ni inferencia.
3. Navegar desde la guía a fuentes/preguntas/criterios. Si existe propuesta incorporable para esa identidad, abrir su revisión sin seleccionar ni aplicar contenido. «Guíame con Hermes» debe preparar texto sin enviarlo. Conservar cualquier borrador de chat preexistente.
4. Abrir el enlace explícito construido con UUID/reportId obtenidos de esas lecturas y comprobar la misma versión/caso. No inventar UUID ni usar el ID Azure como UUID. Si `current=false`, el resultado correcto es orientación limitada/reconsulta, no éxito vigente; no regenerar para forzar el escenario.
5. Verificar desktop y 390 px, Escape/foco y ausencia de errores JS. Mantener evidencias productivas sanitizadas; screenshots con contenido real no se añaden al repositorio.

No crear, importar, regenerar ni modificar casos/reportes para el smoke. Los históricos sellados mantienen su HTML y por diseño no reciben el CTA nuevo. El flujo automático `running → published`, retry, publicación manual y CTA de reporte nuevo se acredita con `test/v4-enrich-handoff-browser.test.js` y `test/v4-enrich-handoff-report.test.js`, usando servidor real local, autenticación sintética y fixtures temporales. La UAT productiva acredita carga del release, SSO/lecturas y navegación del caso existente; no se debe declarar una nueva generación productiva si no ocurrió.
