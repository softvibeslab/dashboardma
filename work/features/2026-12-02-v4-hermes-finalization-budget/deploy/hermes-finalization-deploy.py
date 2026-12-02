#!/usr/bin/env python3
"""Native Hermes-only cutover; preserve the existing Web and extractor images.

Run on the deployment host only after the reviewed release source is installed:
  python3 deploy.py prepare <full reviewed commit>
  python3 deploy.py cutover <same full reviewed commit>

The current volume is never restored automatically. Rollback recreates only the
previous web image and reapplies its unchanged egress policy to its current IPs.
This script is an operational artifact; creating/reviewing it is not deployment.
"""
import argparse
import contextlib
import datetime
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import sqlite3
import tempfile
import subprocess
import time
import urllib.error
import urllib.request
import uuid

OLD_WEB_REVISION = 'a7869eb97304f82c08c32c61886e96d1221a5d82'
OLD_NATIVE_REVISION = '8c4de364fadd8f09b07eacfcc2750d9fa65808c5'
EXISTING_EXTRACTOR_REVISION = 'ee15c662a64489203a01bc3b5b0494588570c0d1'
RELEASES = Path('/root/.config/dashboardma-onboarding-v4/releases')
BACKUPS = Path('/root/.config/dashboardma-onboarding-v4/backups')
CONTAINER = 'dashboardma-onboarding-v4'
MAINTENANCE = 'dashboardma-onboarding-v4-write-maintenance'
PUBLIC_ORIGIN = 'https://iamobilityappsinc.com'
BASE_PATH = '/dashboard/onboarding-v4'
GATE_OWNER_LABEL = 'com.mobilityapps.v4.maintenance-owner'
EXPECTED_METHODOLOGY = {'revision':'a0d4f9fdb50482527dd17140f8159e73330c2381',
    'bundleHash':'ca6468e0a1d76ed41df815f632ce83e9fe0ad6caba635d620f78b4a577e54eac','resourceCount':27}
WORKER = 'dashboardma-onboarding-v4-extractor'
PROTECTED = [WORKER, 'dashboardma-people', 'dashboardma-onboarding-v3', 'dashboardma-onboarding-v2']
DATA = Path('/var/lib/docker/volumes/dashboardma-onboarding-v4-data/_data')
EGRESS_RECEIPT = Path('/var/lib/dashboardma-v4-egress') / (hashlib.sha256(CONTAINER.encode()).hexdigest()[:10] + '.json')
COMPOSE_FILES = ['onboarding-v4.compose.yml', 'onboarding-v4-preview.override.yml',
    'onboarding-v4-inherit.override.yml', 'onboarding-v4-hermes.override.yml',
    'onboarding-v4-context.override.yml', 'onboarding-v4-people-directory.override.yml']
UNCHANGED_RUNTIME = ['scripts/v4-context-egress.py', 'scripts/v4-context-extractor.py',
    'Dockerfile.onboarding-v4-extractor', 'src/onboarding-v4/context-extractor.js',
    'deploy/onboarding-v4-context.override.yml', 'scripts/v3-hermes-agent-probe.py']


def command(args, *, timeout=120, capture=True):
    result = subprocess.run(args, check=False, capture_output=capture, text=True, timeout=timeout)
    if result.returncode:
        # Paths and command names are operational metadata; never print env/config bodies.
        raise RuntimeError('Command failed (' + str(result.returncode) + '): ' + shlex.join(args))
    return result.stdout if capture else ''


def json_command(args, **kwargs):
    return json.loads(command(args, **kwargs))


def inspect(name):
    template = ('{"id":{{json .Id}},"image":{{json .Config.Image}},"imageId":{{json .Image}},'
        '"startedAt":{{json .State.StartedAt}},"status":{{json .State.Status}},'
        '"health":{{if .State.Health}}{{json .State.Health.Status}}{{else}}null{{end}},'
        '"mounts":{{json .Mounts}},"networks":{{json .NetworkSettings.Networks}}}')
    return json_command(['docker', 'inspect', '--format', template, name])


def service_state(name):
    value = inspect(name)
    return {key:value[key] for key in ('id','image','imageId','startedAt')}


def protected_state():
    return {name:service_state(name) for name in PROTECTED}


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def sha256(file):
    value = hashlib.sha256()
    with file.open('rb') as stream:
        for block in iter(lambda:stream.read(1024*1024), b''):
            value.update(block)
    return value.hexdigest()


def fingerprint(root):
    require(root.is_dir() and not root.is_symlink(), 'Data directory is absent or symbolic.')
    result = {}
    for file in sorted(root.rglob('*')):
        require(not file.is_symlink(), 'Unexpected symlink in data; preserve and investigate before cutover.')
        if file.is_file():
            result[str(file.relative_to(root))] = sha256(file)
        else:
            require(file.is_dir(), 'Unexpected special file in data; preserve before cutover.')
    return result


def manifest_hash(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',',':')).encode()).hexdigest()


def write_json(file, value):
    file.write_text(json.dumps(value, indent=2)+'\n')
    file.chmod(0o600)


def compose(root, env, pin=None):
    args = ['docker', 'compose', '--env-file', str(env), '-p', 'dashboardma-v4']
    for name in COMPOSE_FILES:
        args += ['-f', str(root/'source/deploy'/name)]
    if pin is not None:
        args += ['-f', str(pin)]
    return args


def state_jobs():
    result = {'documentary':0, 'context':0, 'chat':0, 'files':0, 'ecosystem':0}
    for file in (DATA/'cases').glob('*.json'):
        record = json.loads(file.read_text())
        result['ecosystem'] += sum(j.get('status') in ('queued','running') for j in record.get('ecosystem',{}).get('jobs',[]))
        result['documentary'] += sum(j.get('status') == 'in-progress' for j in record.get('aiExecutions',[]))
        result['context'] += sum(j.get('status') in ('queued','in-progress') for j in record.get('contextJobs',[]))
        result['files'] += sum(j.get('status') in ('queued','running','in-progress') for j in record.get('contextFileJobs',[]))
    for file in (DATA/'chat/runs').glob('*.json'):
        result['chat'] += json.loads(file.read_text()).get('status') in ('queued','preparing-context','running')
    return result


HEALTH_SCRIPT = """import {resolveV4Runtime} from './src/onboarding-v4/runtime-config.js';
import {HermesProfileClient} from './src/onboarding-v4/hermes-profile-client.js';
import {ContextExtractorClient} from './src/onboarding-v4/context-extractor.js';
const c=resolveV4Runtime(process.env);
const h=await new HermesProfileClient({socketPath:c.chat.socketPath,key:c.chat.key}).available();
const x=await new ContextExtractorClient({socketPath:c.contextExtractorSocket}).available();
console.log(JSON.stringify({hermes:{available:h.available,activeRuns:h.activeRuns,profileId:h.profileId,profileRevision:h.profileRevision,hermesCommit:h.hermesCommit,model:h.model},extractor:{available:x.available,identity:x.extractor}}));"""


def adapter_health(timeout=45):
    return json_command(['docker','exec',CONTAINER,'node','--input-type=module','-e',HEALTH_SCRIPT], timeout=timeout)


def drain_check():
    jobs = state_jobs()
    require(all(count == 0 for count in jobs.values()), 'V4 jobs remain active; wait and rerun, without interrupting user work.')
    health = adapter_health()
    require(health['hermes'].get('available') and health['hermes'].get('activeRuns') == 0, 'Hermes unavailable or has active runs.')
    require(health['extractor'].get('available') is True, 'Existing extractor must be available before web cutover.')
    return {**jobs, **health}



# Dedicated POST-only router; this container has no app data or private configuration.
MAINTENANCE_SERVER = """import http from 'node:http';
http.createServer((request,response)=>{
 const health=request.method==='GET'&&request.url==='/dashboard/onboarding-v4/api/config';
 response.writeHead(health?200:503,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...(health?{}:{'Retry-After':'30'})});
 response.end(JSON.stringify(health?{maintenance:true}:{error:{code:'v4-write-maintenance',message:'Estamos actualizando V4. Conserva tu trabajo e intenta guardarlo de nuevo en unos momentos.'}}));
}).listen(4194,'0.0.0.0');"""


def maintenance_command(owner):
    router = 'dashboardma-v4-write-maintenance'
    labels = {
        'traefik.enable':'true',
        'traefik.docker.network':'coolify',
        GATE_OWNER_LABEL:owner,
        'traefik.http.routers.'+router+'.rule':'Host(`iamobilityappsinc.com`) && (Path(`/dashboard/onboarding-v4`) || PathPrefix(`/dashboard/onboarding-v4/`)) && Method(`POST`)',
        'traefik.http.routers.'+router+'.priority':'13000',
        'traefik.http.routers.'+router+'.entrypoints':'https',
        'traefik.http.routers.'+router+'.tls':'true',
        'traefik.http.routers.'+router+'.tls.certresolver':'letsencrypt',
        'traefik.http.routers.'+router+'.service':router,
        'traefik.http.services.'+router+'.loadbalancer.server.port':'4194',
    }
    args = ['docker','run','--detach','--name',MAINTENANCE,'--network','coolify',
        '--read-only','--cap-drop','ALL','--security-opt','no-new-privileges:true',
        '--pids-limit','32','--tmpfs','/tmp:rw,noexec,nosuid,size=16m']
    for key,value in labels.items():
        args += ['--label',key+'='+value]
    return args+['dashboardma-onboarding-v4:'+OLD_WEB_REVISION,'node','--input-type=module','-e',MAINTENANCE_SERVER]


def maintenance_identity():
    identity = command(['docker','ps','-aq','--no-trunc','--filter','name=^'+MAINTENANCE+'$']).strip()
    if not identity:
        return None
    require(re.fullmatch(r'[a-f0-9]{64}',identity) is not None, 'Unexpected maintenance container identity.')
    template = '{"id":{{json .Id}},"owner":{{json (index .Config.Labels "'+GATE_OWNER_LABEL+'")}}}'
    return json_command(['docker','inspect','--format',template,identity])


def start_maintenance(gate):
    require(maintenance_identity() is None, 'A maintenance gate already exists; reconcile it before a new cutover.')
    gate['attempted'] = True
    identity = command(maintenance_command(gate['owner']),timeout=60).strip()
    require(re.fullmatch(r'[a-f0-9]{64}',identity) is not None, 'Maintenance creation returned an invalid identity.')
    gate.update({'id':identity,'enabled':True,'enabledAt':datetime.datetime.now(datetime.timezone.utc).isoformat()})


def remove_maintenance(gate):
    identity = maintenance_identity()
    if identity:
        require(identity.get('owner') == gate['owner'] and (not gate.get('id') or identity.get('id') == gate['id']), 'Maintenance ownership changed; leave the gate for operator review.')
        gate.update({'id':identity['id'],'enabled':True})
        command(['docker','rm','-f',identity['id']],timeout=60)
    gate.update({'removed':True,'removedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()})


def public_json(method, suffix, body=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(PUBLIC_ORIGIN+BASE_PATH+suffix,data=data,method=method,
        headers={'Content-Type':'application/json','Origin':PUBLIC_ORIGIN,'Cache-Control':'no-cache'})
    try:
        response = urllib.request.urlopen(request,timeout=10)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        raw = response.read(8192)
        try:
            value = json.loads(raw)
        except (ValueError,UnicodeError):
            value = {}
        return response.status,value


def verify_maintenance(timeout=60,poll=2):
    deadline = time.monotonic()+timeout
    while True:
        try:
            status,value = public_json('POST','/api/login',{})
            if status == 503 and isinstance(value,dict) and value.get('error',{}).get('code') == 'v4-write-maintenance':
                read_status,read_value = public_json('GET','/api/config')
                if read_status == 200 and isinstance(read_value,dict) and read_value.get('basePath') == BASE_PATH and not read_value.get('maintenance'):
                    return {'verified':True,'verifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'postStatus':503,'getStatus':200}
        except (OSError,ValueError):
            pass
        if time.monotonic() >= deadline:
            raise RuntimeError('Public maintenance verification failed; do not stop the existing web.')
        time.sleep(min(poll,max(0,deadline-time.monotonic())))


def wait_drained(timeout=180,poll=2,settle_seconds=105):
    # Persisted jobs do not expose an HTTP upload still being received. The old
    # web has a 70s request timeout plus Node's up-to-30s timeout-check cadence.
    # Keep reads available and allow 105s after public gate verification before
    # requiring two zero samples. This reduces the race; it is not an absolute
    # proof that arbitrary pre-existing HTTP clients have finished.
    started = time.monotonic()
    deadline = started+timeout
    zero_samples = 0
    while True:
        remaining = deadline-time.monotonic()
        require(remaining > 0, 'V4 jobs remain active or not stably drained; remove maintenance and retry without stopping web.')
        jobs = state_jobs()
        health = adapter_health(timeout=min(45,remaining))
        require(health['hermes'].get('available') is True, 'Hermes unavailable while draining; preserve the running web.')
        require(health['extractor'].get('available') is True, 'Extractor unavailable while draining; preserve the running web.')
        idle = all(count == 0 for count in jobs.values()) and health['hermes'].get('activeRuns') == 0
        zero_samples = zero_samples+1 if idle and time.monotonic()-started >= settle_seconds else 0
        if zero_samples >= 2:
            return {**jobs,**health,'waitedSeconds':round(time.monotonic()-started,3),'settleSeconds':settle_seconds,'zeroSamples':zero_samples}
        if time.monotonic() >= deadline:
            raise RuntimeError('V4 jobs remain active or not stably drained; remove maintenance and retry without stopping web.')
        time.sleep(min(poll,max(0,deadline-time.monotonic())))


def existing_egress(script):
    require(EGRESS_RECEIPT.is_file() and not EGRESS_RECEIPT.is_symlink(), 'Current egress receipt is missing or symbolic.')
    spec = importlib.util.spec_from_file_location('v4_existing_egress', script)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    receipt = module.read_receipt(EGRESS_RECEIPT)
    identity = module.inspect_container(CONTAINER)
    require(receipt == identity, 'Current egress receipt does not match the running container and IPs.')
    firewall = module.Firewall()
    for family in (4,6):
        if not receipt['addresses'][str(family)]:
            continue
        for kind in ('outbound','input'):
            firewall.verify_chain(family,CONTAINER,kind)
            parent = 'DOCKER-USER' if kind == 'outbound' else 'INPUT'
            for address in receipt['addresses'][str(family)]:
                require(firewall.matches(family,parent,firewall.hook(CONTAINER,address,kind)), 'A required existing egress hook is missing.')
    return {'policyHash':receipt['policyHash'], 'receiptHash':sha256(EGRESS_RECEIPT)}


def apply_egress(script):
    # Applying against the stable receipt updates source-IP hooks without removing protection.
    value = json_command(['python3',str(script),'apply',CONTAINER,'--receipt',str(EGRESS_RECEIPT)], timeout=90)
    require(value.get('applied') is True, 'Egress did not report a successful application.')
    return {key:value[key] for key in ('applied','policyHash')}


def wait_healthy(expected_image):
    for _ in range(45):
        state = inspect(CONTAINER)
        if state['status'] in ('exited','dead'):
            break
        if state['health'] == 'healthy':
            require(state['image'] == expected_image, 'Web image changed unexpectedly.')
            return service_state(CONTAINER)
        time.sleep(2)
    raise RuntimeError('Web did not become healthy; current data will be preserved during rollback.')


def private_files(state, env):
    files = {Path(mount['Source']) for mount in state['mounts'] if mount['Type'] == 'bind' and Path(mount['Source']).is_file()}
    files.add(env)
    for line in env.read_text().splitlines():
        if line.startswith('V4_RUNTIME_ENV_FILE='):
            values = shlex.split(line.split('=',1)[1])
            require(len(values) == 1, 'Runtime env reference is ambiguous.')
            files.add(Path(values[0]))
    require(all(file.is_file() for file in files), 'An approved private configuration file is absent.')
    return sorted(files)


HERMES_UNIT = 'dashboardma-onboarding-v4-hermes.service'
HERMES_RELEASE = Path('/srv/mobilityapps/hermes/onboarding-v4/release')
PROFILE = Path('/root/.hermes/profiles/onboarding-v4')
HERMES_FILES = {
    HERMES_RELEASE/'scripts/onboarding-v4-hermes-broker.py': 'scripts/onboarding-v4-hermes-broker.py',
    HERMES_RELEASE/'scripts/onboarding-v4-hermes-worker.py': 'scripts/onboarding-v4-hermes-worker.py',
}
BROKER_DB = Path('/srv/mobilityapps/hermes/onboarding-v4/run/jobs.sqlite')
RUNTIME = Path('/usr/local/lib/hermes-agent')
RUNTIME_COMMIT = 'ae2a81ccc00e9b7c06301523e5bb09608397149c'
RECEIPT_PREFIX = 'finalization-budget'

def hermes_state():
    raw = command(['systemctl', 'show', HERMES_UNIT, '-p', 'ActiveState', '-p', 'SubState',
                   '-p', 'MainPID', '-p', 'ExecMainStartTimestampMonotonic'])
    value = dict(line.split('=', 1) for line in raw.splitlines() if '=' in line)
    require(value.get('ActiveState') == 'active' and value.get('SubState') == 'running', 'Hermes service must be active.')
    return value


def profile_fingerprint():
    # These two cron liveness markers advance independently of the sealed V4
    # profile. All other files and the runtime profile revision remain checked.
    transient = {'cron/ticker_heartbeat', 'cron/ticker_last_success'}
    return {name: digest for name, digest in fingerprint(PROFILE).items() if name not in transient}


def hermes_hashes():
    for target in HERMES_FILES:
        require(target.is_file() and not target.is_symlink(), 'Hermes target is missing or symbolic.')
    return {str(target): sha256(target) for target in HERMES_FILES}


def check_hermes_source(old_root, new_root):
    current = hermes_hashes()
    for target, relative in HERMES_FILES.items():
        require(current[str(target)] == sha256(old_root/'source'/relative), 'Hermes runtime differs from the reviewed production base.')
        require((new_root/'source'/relative).is_file() and not (new_root/'source'/relative).is_symlink(), 'New Hermes source is missing or symbolic.')
    require(fingerprint(old_root/'source/integrations/hermes/onboarding-v4') == fingerprint(new_root/'source/integrations/hermes/onboarding-v4'),
            'This release must not change the Hermes profile.')
    return current


def staged_profile(new_root):
    # Import from the isolated release; only read the existing profile. No service starts.
    script = ('import importlib.util,json,sys;'
              's=importlib.util.spec_from_file_location("budget_stage",sys.argv[1]);'
              'm=importlib.util.module_from_spec(s);s.loader.exec_module(m);'
              'p=m.load_profile(sys.argv[2]);p=m.profile_public(p,True);'
              'print(json.dumps({"profileId":p["profileId"],"profileRevision":p["profileRevision"],"model":p["model"],"hermesCommit":p["hermesCommit"]}))')
    for relative in HERMES_FILES.values():
        compile((new_root/'source'/relative).read_text(), relative, 'exec')
    return json_command(['python3', '-B', '-I', '-c', script, str(new_root/'source/scripts/onboarding-v4-hermes-broker.py'), str(PROFILE)], timeout=60)


def compose_health(compose_args):
    # The web is stopped during cutover; a one-shot Node process checks only Unix adapters.
    # It does not start V4, infer, read cases or write application data.
    output = command(compose_args + ['run', '--rm', '--no-deps', '--entrypoint', 'node',
                    'onboarding-v4', '--input-type=module', '-e', HEALTH_SCRIPT], timeout=45)
    return json.loads(output[output.index('{'):])


def wait_hermes(compose_args, expected_revision):
    for attempt in range(8):
        try:
            hermes_state()
            health = compose_health(compose_args)
            if health['hermes'].get('available') and health['hermes'].get('profileRevision') == expected_revision:
                return health['hermes']
        except Exception:
            pass
        time.sleep(2)
    raise RuntimeError('Hermes did not become available with the unchanged expected profile.')


def atomic_copy(source, target):
    # Preserve target ownership/mode; no in-place partial Python source is visible.
    require(target.is_file() and not target.is_symlink(), 'Refuse to replace a missing or symbolic Hermes script.')
    metadata = target.stat()
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(prefix='.finalization-budget-', dir=target.parent, delete=False) as stream:
            temporary = Path(stream.name)
            with source.open('rb') as reader:
                shutil.copyfileobj(reader, stream)
            stream.flush()
            os.fsync(stream.fileno())
        temporary.chmod(metadata.st_mode & 0o7777)
        if (temporary.stat().st_uid, temporary.stat().st_gid) != (metadata.st_uid, metadata.st_gid):
            os.chown(temporary, metadata.st_uid, metadata.st_gid)
        os.replace(temporary, target)
    finally:
        if temporary is not None and temporary.exists():
            temporary.unlink()


def check_source(old_root, new_root):
    require(new_root != old_root, 'A new reviewed revision is required.')
    # This recipe deliberately cannot deploy changed Node/browser/runtime code.
    for relative in ('src', 'public', 'deploy'):
        require(fingerprint(old_root/'source'/relative) == fingerprint(new_root/'source'/relative),
                'Web/Node source changed; use a separately reviewed Web release: '+relative)
    for relative in ('package.json', 'Dockerfile.onboarding-v4', *UNCHANGED_RUNTIME):
        require(sha256(old_root/'source'/relative) == sha256(new_root/'source'/relative),
                'Web/Node or unrelated runtime changed: '+relative)
    allowed = {Path(relative).name for relative in HERMES_FILES.values()}
    def scripts(root):
        return {name:digest for name,digest in fingerprint(root/'source/scripts').items() if name not in allowed}
    require(scripts(old_root) == scripts(new_root), 'Unrelated scripts changed outside the reviewed native fix.')


def runtime_fingerprint():
    revision = command(['git','-C',str(RUNTIME),'rev-parse','HEAD']).strip()
    require(revision == RUNTIME_COMMIT, 'Pinned Hermes runtime revision changed.')
    names = ('run_agent.py','agent/chat_completion_helpers.py','agent/turn_finalizer.py')
    # Hashes identify the actual files, including any local edit not reflected by HEAD.
    return {'commit':revision, 'files':{name:sha256(RUNTIME/name) for name in names}}


def broker_database_state():
    require(BROKER_DB.is_file() and not BROKER_DB.is_symlink(), 'Broker database is missing or symbolic.')
    # Read-only connection: never construct Broker (its constructor marks runs interrupted).
    with contextlib.closing(sqlite3.connect(BROKER_DB.as_uri()+'?mode=ro', uri=True, timeout=5)) as db:
        db.execute('PRAGMA query_only=ON')
        db.execute('BEGIN')
        schema = db.execute("SELECT type,name,tbl_name,sql FROM sqlite_master ORDER BY type,name").fetchall()
        rows = db.execute('SELECT actor,case_id,run_id,fingerprint,status,result,created FROM jobs ORDER BY actor,case_id,run_id').fetchall()
        running = sum(row[4] == 'running' for row in rows)
        db.rollback()
    files = {}
    for suffix in ('','-wal','-shm','-journal'):
        file = Path(str(BROKER_DB)+suffix)
        if file.exists():
            require(file.is_file() and not file.is_symlink(), 'Unexpected broker database sidecar.')
            files[file.name] = sha256(file)
    # Actor/case/run/result values are never emitted; only aggregate hashes leave memory.
    return {'rows':len(rows),'running':running,'logicalHash':manifest_hash(rows),
            'schemaHash':manifest_hash(schema),'files':files}


def database_preserved(before, after):
    require(all(before[key] == after[key] for key in ('rows','running','logicalHash','schemaHash')),
            'Broker database semantics changed; preserve current database and investigate.')
    return {'rows':after['rows'],'logicalHash':after['logicalHash'],'schemaHash':after['schemaHash'],
            'semanticsPreserved':True,'bytesPreserved':before['files'] == after['files'],
            'metadataChanged':before['files'] != after['files']}


def require_hermes_stopped():
    value = dict(line.split('=',1) for line in command(['systemctl','show',HERMES_UNIT,
        '-p','ActiveState','-p','SubState','-p','MainPID']).splitlines() if '=' in line)
    require(value.get('ActiveState') == 'inactive' and value.get('MainPID') == '0',
            'Hermes is not fully stopped; do not snapshot or replace its files.')


def require_health(health, expected):
    actual = health['hermes']
    require(actual.get('available') is True and actual.get('activeRuns') == 0 and
            all(actual.get(key) == expected[key] for key in ('profileId','profileRevision','hermesCommit','model')),
            'Hermes is unavailable, busy, or changed its pinned profile/runtime/model.')
    require(health['extractor'].get('available') is True, 'The preserved extractor is unavailable.')


def receipt_path(root, kind):
    return root/'private'/(RECEIPT_PREFIX+'-'+kind+'.json')


def prepare(revision, old_root, new_root):
    current = inspect(CONTAINER)
    require(current['image'] == 'dashboardma-onboarding-v4:'+OLD_WEB_REVISION and current['health'] == 'healthy',
            'Production web differs from the healthy expected base.')
    require(maintenance_identity() is None, 'Another deployment owns a maintenance gate.')
    before_protected = protected_state()
    require(before_protected[WORKER]['image'] == 'dashboardma-onboarding-v4-extractor:'+EXISTING_EXTRACTOR_REVISION and
            inspect(WORKER)['health'] == 'healthy', 'The preserved extractor changed or is unhealthy.')
    before_hermes = hermes_state()
    prior_hashes = check_hermes_source(RELEASES/OLD_NATIVE_REVISION,new_root)
    profile = profile_fingerprint()
    runtime = runtime_fingerprint()
    check_source(old_root,new_root)
    new_hashes = {str(target):sha256(new_root/'source'/relative) for target,relative in HERMES_FILES.items()}
    changed = [str(target) for target in HERMES_FILES if new_hashes[str(target)] != prior_hashes[str(target)]]
    require(changed, 'No changed native script to publish.')
    old_env = old_root/'private/v4.deploy.env'
    old_pin = old_root/'private/keep-existing-extractor.override.yml'
    require(old_env.is_file() and not old_env.is_symlink() and old_pin.is_file() and not old_pin.is_symlink(),
            'Prior exact Web/extractor deployment configuration is missing or symbolic.')
    old_compose = compose(old_root,old_env,old_pin)
    command(old_compose+['config','--quiet'])
    # No image build, env rewrite, service restart or inference in prepare.
    stage = staged_profile(new_root)
    health = adapter_health()
    require_health(health,stage)
    egress = existing_egress(old_root/'source/scripts/v4-context-egress.py')
    private_hashes = {str(file):sha256(file) for file in private_files(current,old_env)}
    private_hashes[str(old_pin)] = sha256(old_pin)
    require(service_state(CONTAINER) == {key:current[key] for key in ('id','image','imageId','startedAt')},
            'Production web changed during prepare.')
    require(protected_state() == before_protected and hermes_state() == before_hermes, 'A service changed during prepare.')
    require(hermes_hashes() == prior_hashes and profile_fingerprint() == profile and runtime_fingerprint() == runtime,
            'Hermes profile/runtime/source changed during prepare.')
    new_root.joinpath('private').mkdir(parents=True,exist_ok=True,mode=0o700)
    record = {'prepared':True,'revision':revision,'baseRevision':OLD_WEB_REVISION,'nativeBaseRevision':OLD_NATIVE_REVISION,
        'extractorRevision':EXISTING_EXTRACTOR_REVISION,'web':service_state(CONTAINER),
        'preservedServices':before_protected,'hermesState':before_hermes,'hermesBefore':health['hermes'],
        'hermesStage':stage,'priorHermesHashes':prior_hashes,'newHermesHashes':new_hashes,'changedTargets':changed,
        'profileHashes':profile,'runtime':runtime,'existingEgress':egress,'privateHashes':private_hashes}
    write_json(receipt_path(new_root,'preflight'),record)
    print(json.dumps({'prepared':True,'revision':revision,'webRevision':OLD_WEB_REVISION,'nativeBaseRevision':OLD_NATIVE_REVISION,
        'nativeOnly':True,'changedScriptCount':len(changed),'profilePreserved':True,'noServicesRestarted':True}),flush=True)


def cutover(revision, old_root, new_root):
    old_env = old_root/'private/v4.deploy.env'
    old_pin = old_root/'private/keep-existing-extractor.override.yml'
    old_compose = compose(old_root,old_env,old_pin)
    egress_script = old_root/'source/scripts/v4-context-egress.py'
    record = json.loads(receipt_path(new_root,'preflight').read_text())
    require(record.get('prepared') is True and record['revision'] == revision and record['baseRevision'] == OLD_WEB_REVISION and
            record.get('nativeBaseRevision') == OLD_NATIVE_REVISION,
            'Prepare this exact native release first.')
    check_source(old_root,new_root)
    require(check_hermes_source(RELEASES/OLD_NATIVE_REVISION,new_root) == record['priorHermesHashes'], 'Production Hermes source changed.')
    require(all(sha256(new_root/'source'/relative) == record['newHermesHashes'][str(target)]
        for target,relative in HERMES_FILES.items()), 'Prepared native source changed.')
    expected_changed = [str(target) for target in HERMES_FILES if record['newHermesHashes'][str(target)] != record['priorHermesHashes'][str(target)]]
    require(record['changedTargets'] == expected_changed and expected_changed, 'Changed script manifest is inconsistent.')
    require(profile_fingerprint() == record['profileHashes'] and runtime_fingerprint() == record['runtime'] and
            hermes_state() == record['hermesState'], 'Hermes profile/runtime/service changed since prepare.')
    require(all(sha256(Path(file)) == digest for file,digest in record['privateHashes'].items()), 'Private configuration changed.')
    current = inspect(CONTAINER)
    require(service_state(CONTAINER) == record['web'] and current['health'] == 'healthy', 'Web changed after prepare.')
    before_protected = protected_state()
    require(before_protected == record['preservedServices'] and inspect(WORKER)['health'] == 'healthy', 'A protected service changed.')
    egress_before = existing_egress(egress_script)
    require(egress_before == record['existingEgress'], 'Egress changed after prepare.')
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    backup = BACKUPS/(RECEIPT_PREFIX+'-'+stamp)
    backup.mkdir(parents=True,mode=0o700)
    gate = {'owner':RECEIPT_PREFIX+'-'+revision+'-'+str(uuid.uuid4()),'attempted':False}
    stop_attempted = hermes_touched = False
    publication_verified = False
    changed_copied = []
    before_files = before_db = None
    hermes_backup = backup/'hermes'
    try:
        start_maintenance(gate)
        gate['publicVerification'] = verify_maintenance()
        jobs = wait_drained()
        require_health(jobs,record['hermesStage'])
        require(service_state(CONTAINER) == record['web'] and protected_state() == before_protected and
                hermes_state() == record['hermesState'], 'Concurrent deployment detected during drain.')
        stop_attempted = True
        command(old_compose+['stop','-t','30','onboarding-v4'],timeout=60)
        require(inspect(CONTAINER)['status'] == 'exited', 'Web did not stop.')
        require(all(count == 0 for count in state_jobs().values()), 'A job raced the drain; restore the Web and wait.')
        require_health(compose_health(old_compose),record['hermesStage'])
        require(hermes_hashes() == record['priorHermesHashes'] and profile_fingerprint() == record['profileHashes'] and
                runtime_fingerprint() == record['runtime'], 'Hermes runtime/source changed before replacement.')
        # Stop the writer BEFORE any stable database snapshot. No running jobs admitted.
        hermes_touched = True
        command(['systemctl','stop',HERMES_UNIT],timeout=90)
        require_hermes_stopped()
        before_db = broker_database_state()
        require(before_db['running'] == 0, 'Broker has a running persisted row; preserve it and investigate.')
        broker_backup = backup/'broker-database'; broker_backup.mkdir(mode=0o700)
        for name in before_db['files']:
            shutil.copy2(BROKER_DB.parent/name,broker_backup/name)
        require(fingerprint(broker_backup) == before_db['files'] and broker_database_state() == before_db,
                'Stopped broker database changed during backup.')
        write_json(backup/'broker-state-before.json',before_db)
        before_files = fingerprint(DATA)
        shutil.copytree(DATA,backup/'data',copy_function=shutil.copy2)
        require(fingerprint(backup/'data') == before_files and fingerprint(DATA) == before_files, 'Application backup verification failed.')
        write_json(backup/'data-file-hashes.json',before_files)
        hermes_backup.mkdir(mode=0o700)
        for index,target in enumerate(HERMES_FILES):
            file = hermes_backup/(str(index)+'-'+target.name)
            shutil.copy2(target,file)
            require(sha256(file) == record['priorHermesHashes'][str(target)], 'Native script backup verification failed.')
        write_json(backup/'prior-state.json',record)
        for index,file in enumerate(record['privateHashes']):
            shutil.copy2(file,backup/('private-'+str(index)+'-'+Path(file).name))
        shutil.copy2(EGRESS_RECEIPT,backup/'egress-receipt-before.json')
        require(protected_state() == before_protected and all(sha256(Path(file)) == digest for file,digest in record['privateHashes'].items()),
                'A protected service/private configuration changed during backup.')
        for target,relative in HERMES_FILES.items():
            if str(target) in expected_changed:
                # Include before copy: rollback must also cover a partial atomic-copy failure.
                changed_copied.append(target)
                atomic_copy(new_root/'source'/relative,target)
        require(hermes_hashes() == record['newHermesHashes'], 'Published native scripts differ from the reviewed manifest.')
        command(['systemctl','start',HERMES_UNIT],timeout=90)
        wait_hermes(old_compose,record['hermesStage']['profileRevision'])
        require_health(compose_health(old_compose),record['hermesStage'])
        command(old_compose+['up','-d','--no-deps','onboarding-v4'],timeout=120)
        egress = apply_egress(egress_script)
        require(egress['policyHash'] == egress_before['policyHash'], 'Egress policy changed.')
        web = wait_healthy('dashboardma-onboarding-v4:'+OLD_WEB_REVISION)
        require(web['imageId'] == record['web']['imageId'], 'Existing web image identity changed.')
        health = adapter_health(); require_health(health,record['hermesStage'])
        require(fingerprint(DATA) == before_files, 'Application data changed; preserve current volume and investigate.')
        database = database_preserved(before_db,broker_database_state())
        require(protected_state() == before_protected, 'An unrelated service changed.')
        require(profile_fingerprint() == record['profileHashes'] and runtime_fingerprint() == record['runtime'] and
                hermes_hashes() == record['newHermesHashes'], 'Hermes profile/runtime/source changed unexpectedly.')
        require(all(sha256(Path(file)) == digest for file,digest in record['privateHashes'].items()), 'Private configuration changed.')
        require(existing_egress(egress_script)['policyHash'] == egress_before['policyHash'], 'Egress verification failed.')
        output = {'published':True,'revision':revision,'webRevision':OLD_WEB_REVISION,'nativeBaseRevision':OLD_NATIVE_REVISION,'nativeOnly':True,
            'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'backup':str(backup),'changedScriptCount':len(expected_changed),
            'dataPreserved':True,'backupVerified':True,'fileCount':len(before_files),'dataManifestHash':manifest_hash(before_files),
            'brokerDatabase':database,'privateConfigurationPreserved':True,'otherServicesPreserved':True,
            'extractorPreserved':True,'profilePreserved':True,'runtimePreserved':True,'hermesHashes':hermes_hashes(),
            'hermes':health['hermes'],'service':web,'extractor':before_protected[WORKER],'healthy':True,'drain':jobs,
            'egress':egress,'gate':gate}
        # Persist verified state while admission is still closed. After this point,
        # gate/receipt errors must never trigger a restart of newly admitted work.
        write_json(receipt_path(new_root,'verified'),output)
        publication_verified = True
        remove_maintenance(gate)
        write_json(receipt_path(new_root,'deployment'),output)
        print(json.dumps(output),flush=True)
    except Exception as original:
        if publication_verified:
            raise RuntimeError('Native release verified; gate/receipt finalization needs operator review. No automatic restart after reopening admission.') from original
        errors = []
        if hermes_touched:
            try:
                if stop_attempted:
                    command(old_compose+['stop','-t','30','onboarding-v4'],timeout=60)
                    require(inspect(CONTAINER)['status'] == 'exited', 'Web must stop before native rollback.')
                command(['systemctl','stop',HERMES_UNIT],timeout=90)
                require_hermes_stopped()
                for index,target in enumerate(HERMES_FILES):
                    if target in changed_copied:
                        source = hermes_backup/(str(index)+'-'+target.name)
                        require(sha256(source) == record['priorHermesHashes'][str(target)], 'Rollback script backup changed.')
                        atomic_copy(source,target)
                require(hermes_hashes() == record['priorHermesHashes'], 'Prior native scripts were not restored.')
                require(broker_database_state()['running'] == 0,
                        'A running broker row requires review; restarting would mark it interrupted.')
                command(['systemctl','start',HERMES_UNIT],timeout=90)
                wait_hermes(old_compose,record['hermesBefore']['profileRevision'])
                require_health(compose_health(old_compose),record['hermesBefore'])
            except Exception:
                errors.append('restore-hermes')
        if stop_attempted:
            try:
                command(old_compose+['up','-d','--no-deps','onboarding-v4'],timeout=120)
                restored_egress = apply_egress(egress_script)
                require(restored_egress['policyHash'] == egress_before['policyHash'], 'Rollback policy changed.')
                web = wait_healthy('dashboardma-onboarding-v4:'+OLD_WEB_REVISION)
                require(web['imageId'] == record['web']['imageId'], 'Rollback web image changed.')
            except Exception:
                errors.append('restore-web-egress')
        try:
            require_health(adapter_health(),record['hermesBefore'])
            require(protected_state() == before_protected and profile_fingerprint() == record['profileHashes'] and
                    runtime_fingerprint() == record['runtime'], 'Protected services/profile/runtime changed during rollback.')
            if before_files is not None:
                require(fingerprint(DATA) == before_files, 'Application data changed; preserve for operator review.')
            if before_db is not None:
                database_preserved(before_db,broker_database_state())
        except Exception:
            errors.append('verify-rollback-preservation')
        # A failing rollback or changed data leaves admission closed for review.
        if not errors and gate.get('attempted'):
            try:
                remove_maintenance(gate)
            except Exception:
                errors.append('remove-owned-gate')
        write_json(backup/'rollback.json',{'attempted':stop_attempted,'hermesAttempted':hermes_touched,
            'dataRestored':False,'databaseRestored':False,'changedScriptsAttempted':len(changed_copied),
            'gate':gate,'errors':errors,'causeCategory':type(original).__name__})
        if errors:
            raise RuntimeError('Native cutover failed; rollback or preservation needs operator attention. Gate and data preserved; see private rollback receipt.') from original
        raise RuntimeError('Native cutover failed; prior scripts and same Web restored; current data preserved.') from original


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode',choices=('prepare','cutover'))
    parser.add_argument('revision')
    args = parser.parse_args()
    require(re.fullmatch(r'[a-f0-9]{40}',args.revision) is not None, 'Use the exact reviewed full commit.')
    require(os.geteuid() == 0, 'Run only on the approved host as root.')
    os.umask(0o077)
    old_root = RELEASES/OLD_WEB_REVISION; new_root = RELEASES/args.revision
    (prepare if args.mode == 'prepare' else cutover)(args.revision,old_root,new_root)


if __name__ == '__main__':
    main()
