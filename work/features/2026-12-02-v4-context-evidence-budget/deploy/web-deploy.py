#!/usr/bin/env python3
"""Prepared web-only V4 cutover. Does not restart the existing OCR worker.

Run on the deployment host only after the reviewed release source is installed:
  python3 deploy.py prepare <full reviewed commit>
  python3 deploy.py cutover <same full reviewed commit>

The current volume is never restored automatically. Rollback recreates only the
previous web image and reapplies its unchanged egress policy to its current IPs.
This script is an operational artifact; creating/reviewing it is not deployment.
"""
import argparse
import datetime
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import time
import urllib.error
import urllib.request
import uuid

OLD_WEB_REVISION = '550891b2899d36019b11ff94e730377bf2dad4c7'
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
    'deploy/onboarding-v4-context.override.yml']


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
console.log(JSON.stringify({hermes:{available:h.available,activeRuns:h.activeRuns,profileId:h.profileId},extractor:{available:x.available,identity:x.extractor}}));"""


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


def check_source(old_root, new_root):
    require(new_root != old_root, 'A new reviewed revision is required.')
    for relative in UNCHANGED_RUNTIME:
        require(sha256(old_root/'source'/relative) == sha256(new_root/'source'/relative),
                'Worker/egress runtime changed; this web-only recipe cannot deploy it: '+relative)



def verify_image_methodology(revision):
    script = "import {metadata} from './src/onboarding-v4/ecosystem-methodology.js'; const m=metadata(); console.log(JSON.stringify({revision:m.revision,bundleHash:m.bundleHash,resourceCount:Object.keys(m.resourceHashes).length}));"
    value = json_command(['docker','run','--rm','--network','none','--read-only',
        '--cap-drop','ALL','--security-opt','no-new-privileges:true','--pids-limit','32',
        '--entrypoint','node','dashboardma-onboarding-v4:'+revision,'--input-type=module','-e',script],timeout=60)
    require(value == EXPECTED_METHODOLOGY, 'Prepared image methodology does not match the reviewed bundle and resource count.')
    return value


def prepare(revision, old_root, new_root):
    current = inspect(CONTAINER)
    require(current['image'] == 'dashboardma-onboarding-v4:'+OLD_WEB_REVISION, 'Production base changed; reconcile before prepare.')
    before_protected = protected_state()
    require(before_protected[WORKER]['image'] == 'dashboardma-onboarding-v4-extractor:'+EXISTING_EXTRACTOR_REVISION, 'Extractor image differs from the reviewed preserved image.')
    require(inspect(WORKER)['health'] == 'healthy', 'Existing extractor is not healthy.')
    check_source(old_root,new_root)
    old_env = old_root/'private/v4.deploy.env'
    old_pin = old_root/'private/keep-existing-extractor.override.yml'
    require(old_pin.is_file() and not old_pin.is_symlink(), 'Prior extractor pin is missing or symbolic; preserve the exact rollback configuration.')
    new_env = new_root/'private/v4.deploy.env'
    pin = new_root/'private/keep-existing-extractor.override.yml'
    new_env.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    content = old_env.read_text()
    require(len(re.findall(r'^V4_RELEASE=',content,re.M)) == 1, 'Expected one explicit V4_RELEASE in prior deployment env.')
    new_env.write_text(re.sub(r'^V4_RELEASE=.*$', 'V4_RELEASE='+revision, content, flags=re.M));new_env.chmod(0o600)
    pin.write_text('services:\n  onboarding-v4-extractor:\n    image: dashboardma-onboarding-v4-extractor:'+EXISTING_EXTRACTOR_REVISION+'\n    build:\n      args:\n        V4_REVISION: '+EXISTING_EXTRACTOR_REVISION+'\n');pin.chmod(0o600)
    new_compose = compose(new_root,new_env,pin)
    command(new_compose+['config','--quiet'])
    # Explicit service target and --no-deps: the healthy worker must never restart.
    command(new_compose+['build','onboarding-v4'],timeout=900,capture=False)
    methodology = verify_image_methodology(revision)
    output = command(new_compose+['run','--rm','--no-deps','-e','V4_DATA_DIR=/tmp/v4-context-evidence-budget-preflight',
        '--entrypoint','node','onboarding-v4','src/onboarding-v4/server.js','--check-config'],timeout=90)
    preflight = json.loads(output[output.index('{'):])
    require(all(preflight.get(key) is True for key in ('runtimeValid','ssoConfigured','azureConfigured','documentaryReady')), 'Web runtime preflight failed.')
    health = adapter_health()
    require(health['extractor'].get('available') is True, 'Existing worker socket became unavailable.')
    egress = existing_egress(old_root/'source/scripts/v4-context-egress.py')
    require(service_state(CONTAINER) == {k:current[k] for k in ('id','image','imageId','startedAt')}, 'Prepare unexpectedly changed production web.')
    require(protected_state() == before_protected, 'Prepare unexpectedly changed a protected service.')
    image = json_command(['docker','image','inspect','--format','{{json .Id}}','dashboardma-onboarding-v4:'+revision])
    record = {'prepared':True,'revision':revision,'baseRevision':OLD_WEB_REVISION,'extractorRevision':EXISTING_EXTRACTOR_REVISION,'webImageId':image,
        'preflight':preflight,'methodology':methodology,'preservedServices':before_protected,'extractorHealth':health['extractor'],
        'existingEgress':egress,'privateEnvHash':sha256(new_env),'pinHash':sha256(pin),'oldPinHash':sha256(old_pin),
        'unchangedRuntimeHashes':{p:sha256(new_root/'source'/p) for p in UNCHANGED_RUNTIME}}
    write_json(new_root/'private/context-evidence-budget-preflight.json',record)
    print(json.dumps({'prepared':True,'revision':revision,'webImageId':image,'webOnly':True,
        'extractorPreserved':True,'otherServicesPreserved':True,'preflight':preflight,'methodology':methodology}),flush=True)


def cutover(revision, old_root, new_root):
    old_env = old_root/'private/v4.deploy.env';new_env = new_root/'private/v4.deploy.env'
    pin = new_root/'private/keep-existing-extractor.override.yml'
    old_pin = old_root/'private/keep-existing-extractor.override.yml'
    old_compose = compose(old_root,old_env,old_pin)
    new_compose = compose(new_root,new_env,pin)
    old_egress = old_root/'source/scripts/v4-context-egress.py'
    new_egress = new_root/'source/scripts/v4-context-egress.py'
    record = json.loads((new_root/'private/context-evidence-budget-preflight.json').read_text())
    require(record.get('prepared') is True and record['revision'] == revision and record['baseRevision'] == OLD_WEB_REVISION and record['extractorRevision'] == EXISTING_EXTRACTOR_REVISION, 'Run prepare for this reviewed revision first.')
    require(record.get('methodology') == EXPECTED_METHODOLOGY, 'Prepared image methodology verification is missing; run prepare again.')
    require(record['privateEnvHash'] == sha256(new_env) and record['pinHash'] == sha256(pin), 'Prepared deployment configuration changed.')
    require(old_pin.is_file() and not old_pin.is_symlink() and record['oldPinHash'] == sha256(old_pin), 'Prior rollback extractor pin changed since prepare.')
    check_source(old_root,new_root)
    require(all(record['unchangedRuntimeHashes'][p] == sha256(new_root/'source'/p) for p in UNCHANGED_RUNTIME), 'Prepared worker/egress files changed.')
    require(json_command(['docker','image','inspect','--format','{{json .Id}}','dashboardma-onboarding-v4:'+revision]) == record['webImageId'], 'Prepared web image changed.')
    current = inspect(CONTAINER)
    require(current['image'] == 'dashboardma-onboarding-v4:'+OLD_WEB_REVISION and current['health'] == 'healthy', 'Production web is not the healthy expected base.')
    before_protected = protected_state()
    require(before_protected == record['preservedServices'], 'Protected service changed since prepare; reconcile before cutover.')
    require(inspect(WORKER)['health'] == 'healthy', 'Existing extractor is not healthy.')
    egress_before = existing_egress(old_egress)
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    backup = BACKUPS/('context-evidence-budget-'+stamp)
    backup.mkdir(parents=True,mode=0o700)
    write_json(backup/'prior-container-metadata.json',current)
    write_json(backup/'prior-protected.json',before_protected)
    shutil.copy2(EGRESS_RECEIPT,backup/'egress-receipt-before.json')
    shutil.copy2(old_pin,backup/'keep-existing-extractor.override.yml')
    approved_private = private_files(current,old_env)
    private_hashes = {str(file):sha256(file) for file in approved_private}
    for index,file in enumerate(approved_private):
        shutil.copy2(file,backup/('private-'+str(index)+'-'+file.name))
    write_json(backup/'private-file-hashes.json',private_hashes)
    stop_attempted = False
    gate = {'owner':str(uuid.uuid4()),'attempted':False,'enabled':False,'removed':False}
    release_allowed = False
    output = None
    failure = None
    rollback_errors = []
    release_errors = []
    try:
        start_maintenance(gate)
        gate.update(verify_maintenance())
        write_json(backup/'maintenance.json',gate)
        jobs = wait_drained()
        # New POSTs are gated; recheck admitted work just before the stop.
        drain_check()
        require(all(sha256(Path(file)) == value for file,value in private_hashes.items()), 'Approved private configuration changed while draining; retry without stopping web.')
        stop_attempted = True
        command(old_compose+['stop','-t','30','onboarding-v4'],timeout=60)
        require(inspect(CONTAINER)['status'] == 'exited', 'Old web did not stop; no data snapshot was taken.')
        require(all(count == 0 for count in state_jobs().values()), 'An admitted job raced the drain; restore old web before removing maintenance.')
        before_files = fingerprint(DATA)
        shutil.copytree(DATA,backup/'data',copy_function=shutil.copy2)
        require(fingerprint(backup/'data') == before_files, 'Backup hash verification failed; do not cut over.')
        require(fingerprint(DATA) == before_files, 'Data changed during stopped-web backup; investigate.')
        write_json(backup/'file-hashes.json',before_files)
        require(protected_state() == before_protected, 'Protected service changed during backup.')
        command(new_compose+['up','-d','--no-deps','onboarding-v4'],timeout=120)
        egress = apply_egress(new_egress)
        require(egress['policyHash'] == egress_before['policyHash'], 'Egress policy unexpectedly changed.')
        web = wait_healthy('dashboardma-onboarding-v4:'+revision)
        health = adapter_health()
        require(health['hermes'].get('available') is True and health['extractor'].get('available') is True, 'Published web cannot reach its preserved adapters.')
        require(fingerprint(DATA) == before_files, 'Data changed while admission is closed; preserve current data and investigate without restoring the backup.')
        require(protected_state() == before_protected, 'An unrelated service or the preserved worker changed.')
        require(all(sha256(Path(file)) == value for file,value in private_hashes.items()), 'Approved private configuration changed.')
        require(existing_egress(new_egress)['policyHash'] == egress['policyHash'], 'Published egress verification failed.')
        release_allowed = True
        output = {'published':True,'revision':revision,'baseRevision':OLD_WEB_REVISION,'extractorRevision':EXISTING_EXTRACTOR_REVISION,'webOnly':True,
            'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'backup':str(backup),
            'dataPreserved':True,'backupVerified':True,'fileCount':len(before_files),'dataManifestHash':manifest_hash(before_files),
            'privateConfigurationPreserved':True,'otherServicesPreserved':True,'extractorPreserved':True,
            'service':web,'extractor':before_protected[WORKER],'healthy':True,'drain':jobs,'methodology':record['methodology'],
            'egress':{**egress,'receipt':str(EGRESS_RECEIPT)}}
    except Exception as original:
        failure = original
        if stop_attempted:
            try:
                command(old_compose+['up','-d','--no-deps','onboarding-v4'],timeout=120)
            except Exception as error:
                rollback_errors.append('restore-old-web: '+str(error))
            # Never remove the preexisting policy. Rebind its stable receipt to restored IPs.
            try:
                apply_egress(old_egress)
            except Exception as error:
                rollback_errors.append('reapply-egress: '+str(error))
        try:
            wait_healthy('dashboardma-onboarding-v4:'+OLD_WEB_REVISION)
            require(protected_state() == before_protected, 'Protected service changed during abort or rollback.')
            if stop_attempted:
                restored_health = adapter_health()
                require(restored_health['hermes'].get('available') is True and restored_health['extractor'].get('available') is True, 'Restored web cannot reach its preserved adapters.')
                require(existing_egress(old_egress)['policyHash'] == egress_before['policyHash'], 'Restored egress policy is not verified.')
        except Exception as error:
            rollback_errors.append('verify-old-web: '+str(error))
        release_allowed = not rollback_errors
    finally:
        # A failed rollback keeps admission closed for operator recovery.
        if gate['attempted'] and release_allowed:
            try:
                remove_maintenance(gate)
            except Exception as error:
                release_errors.append('remove-maintenance: '+str(error))
        gate['releaseErrors'] = release_errors
        write_json(backup/'maintenance.json',gate)
    if failure:
        write_json(backup/'rollback.json',{'attempted':stop_attempted,'dataRestored':False,
            'extractorTouched':False,'egressRemoved':False,'maintenance':gate,'errors':rollback_errors+release_errors})
        if rollback_errors or release_errors:
            raise RuntimeError('Cutover failed; recovery needs operator attention. Current data and egress are preserved; inspect maintenance.json and rollback.json before reopening writes.') from failure
        if not stop_attempted:
            status = 'maintenance removed' if gate['removed'] else 'maintenance not changed'
            raise RuntimeError('Cutover aborted before stopping web; '+status+' and existing web preserved. Cause: '+str(failure)) from failure
        raise RuntimeError('Cutover failed; prior web verified healthy and maintenance removed. Current volume preserved. Cause: '+str(failure)) from failure
    if release_errors:
        raise RuntimeError('New web is healthy but maintenance removal needs operator attention. Data was preserved; inspect maintenance.json.')
    output['maintenance'] = gate
    write_json(new_root/'private/context-evidence-budget-deployment.json',output)
    print(json.dumps(output),flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode',choices=('prepare','cutover'))
    parser.add_argument('revision')
    args = parser.parse_args()
    require(re.fullmatch(r'[a-f0-9]{40}',args.revision) is not None, 'Use the exact reviewed full commit.')
    require(os.geteuid() == 0, 'Run deployment commands as root on the approved host.')
    os.umask(0o077)
    old_root = RELEASES/OLD_WEB_REVISION;new_root = RELEASES/args.revision
    if args.mode == 'prepare':
        prepare(args.revision,old_root,new_root)
    else:
        cutover(args.revision,old_root,new_root)


if __name__ == '__main__':
    main()
