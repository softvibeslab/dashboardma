#!/usr/bin/env python3
"""Prepared live-demo-onboarding web-only V4 cutover. Preserves the existing OCR worker.

Run on the deployment host only after the reviewed release source is installed:
  python3 deploy-live-demo-onboarding.py prepare <full reviewed commit>
  python3 deploy-live-demo-onboarding.py cutover <same full reviewed commit>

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

OLD_WEB_REVISION = '9cabea0a84ef16e38f9adb9aa5a6f8ef3d916ea5'
EXISTING_EXTRACTOR_REVISION = 'ee15c662a64489203a01bc3b5b0494588570c0d1'
RELEASES = Path('/root/.config/dashboardma-onboarding-v4/releases')
BACKUPS = Path('/root/.config/dashboardma-onboarding-v4/backups')
CONTAINER = 'dashboardma-onboarding-v4'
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
    active = {'queued','running','in-progress','preparing-context'}
    result = {'documentary':0,'context':0,'chat':0,'files':0,'ecosystem':0,'discoveryReports':0,'autoEnrichRuns':0,'vaultIngests':0}
    for file in (DATA/'cases').glob('*.json'):
        record = json.loads(file.read_text())
        for key, rows in [('documentary',record.get('aiExecutions',[])),('context',record.get('contextJobs',[])),('files',record.get('contextFileJobs',[])),('ecosystem',(record.get('ecosystem') or {}).get('jobs',[])),('discoveryReports',record.get('discoveryReports',[])),('autoEnrichRuns',record.get('autoEnrichRuns',[])),('vaultIngests',record.get('vaultIngests',[]))]:
            result[key] += sum(j.get('status') in active for j in rows)
    for file in (DATA/'chat/runs').glob('*.json'):
        result['chat'] += json.loads(file.read_text()).get('status') in active
    return result


HEALTH_SCRIPT = """import {resolveV4Runtime} from './src/onboarding-v4/runtime-config.js';
import {HermesProfileClient} from './src/onboarding-v4/hermes-profile-client.js';
import {ContextExtractorClient} from './src/onboarding-v4/context-extractor.js';
const c=resolveV4Runtime(process.env);
const h=await new HermesProfileClient({socketPath:c.chat.socketPath,key:c.chat.key}).available();
const x=await new ContextExtractorClient({socketPath:c.contextExtractorSocket}).available();
console.log(JSON.stringify({hermes:{available:h.available,activeRuns:h.activeRuns,profileId:h.profileId},extractor:{available:x.available,identity:x.extractor}}));"""


def adapter_health():
    return json_command(['docker','exec',CONTAINER,'node','--input-type=module','-e',HEALTH_SCRIPT], timeout=45)


def drain_check():
    jobs = state_jobs()
    require(all(count == 0 for count in jobs.values()), 'V4 jobs remain active; wait and rerun, without interrupting user work.')
    health = adapter_health()
    require(health['hermes'].get('available') and health['hermes'].get('activeRuns') == 0, 'Hermes unavailable or has active runs.')
    require(health['extractor'].get('available') is True, 'Existing extractor must be available before web cutover.')
    return {**jobs, **health}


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
    content = content.replace(str(old_root),str(new_root))
    new_env.write_text(re.sub(r'^V4_RELEASE=.*$', 'V4_RELEASE='+revision, content, flags=re.M));new_env.chmod(0o600)
    shutil.copy2(old_root/'private/runtime.env',new_root/'private/runtime.env')
    shutil.copy2(old_pin,pin)
    new_compose = compose(new_root,new_env,pin)
    (new_root/'private/compose-cmd.txt').write_text(shlex.join(new_compose)+'\n')
    (new_root/'private/compose-cmd.txt').chmod(0o600)
    command(new_compose+['config','--quiet'])
    old_effective = json_command(compose(old_root,old_env,old_pin)+['config','--format','json'])['services']['onboarding-v4']['environment']
    new_effective = json_command(new_compose+['config','--format','json'])['services']['onboarding-v4']['environment']
    require(old_effective == new_effective, 'Effective web environment changed; no values disclosed.')
    live_lines = json_command(['docker','inspect','--format','{{json .Config.Env}}',CONTAINER])
    live_env = dict(line.split('=',1) for line in live_lines)
    require(all(str(value) == live_env.get(key) for key,value in new_effective.items()), 'Live web differs from prepared environment; no values disclosed.')
    require(bool(new_effective.get('V4_SECRETS_KEY')) and new_effective['V4_SECRETS_KEY'] == live_env.get('V4_SECRETS_KEY'), 'Existing V4_SECRETS_KEY was not preserved; no values disclosed.')
    # Explicit service target and --no-deps: the healthy worker must never restart.
    command(new_compose+['build','onboarding-v4'],timeout=900,capture=False)
    output = command(new_compose+['run','--rm','--no-deps','-e','V4_DATA_DIR=/tmp/v4-live-demo-onboarding-preflight',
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
        'preflight':preflight,'preservedServices':before_protected,'extractorHealth':health['extractor'],
        'existingEgress':egress,'privateEnvHash':sha256(new_env),'runtimeEnvHash':sha256(new_root/'private/runtime.env'),'pinHash':sha256(pin),'oldPinHash':sha256(old_pin),
        'unchangedRuntimeHashes':{p:sha256(new_root/'source'/p) for p in UNCHANGED_RUNTIME}}
    write_json(new_root/'private/live-demo-onboarding-preflight.json',record)
    print(json.dumps({'prepared':True,'revision':revision,'webImageId':image,'webOnly':True,
        'extractorPreserved':True,'otherServicesPreserved':True,'preflight':preflight}),flush=True)


def cutover(revision, old_root, new_root):
    old_env = old_root/'private/v4.deploy.env';new_env = new_root/'private/v4.deploy.env'
    pin = new_root/'private/keep-existing-extractor.override.yml'
    old_pin = old_root/'private/keep-existing-extractor.override.yml'
    old_compose = compose(old_root,old_env,old_pin)
    new_compose = compose(new_root,new_env,pin)
    old_egress = old_root/'source/scripts/v4-context-egress.py'
    new_egress = new_root/'source/scripts/v4-context-egress.py'
    record = json.loads((new_root/'private/live-demo-onboarding-preflight.json').read_text())
    require(record.get('prepared') is True and record['revision'] == revision and record['baseRevision'] == OLD_WEB_REVISION and record['extractorRevision'] == EXISTING_EXTRACTOR_REVISION, 'Run prepare for this reviewed revision first.')
    require(record['privateEnvHash'] == sha256(new_env) and record['runtimeEnvHash'] == sha256(new_root/'private/runtime.env') and record['pinHash'] == sha256(pin), 'Prepared deployment configuration changed.')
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
    jobs = drain_check()
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    backup = BACKUPS/('live-demo-onboarding-'+stamp)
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
    try:
        # Recheck immediately before stopping; after stop, detect a request admitted in the gap.
        jobs = drain_check()
        stop_attempted = True
        command(old_compose+['stop','-t','30','onboarding-v4'],timeout=60)
        require(inspect(CONTAINER)['status'] == 'exited', 'Old web did not stop; no data snapshot was taken.')
        require(all(count == 0 for count in state_jobs().values()), 'A user job raced the drain; restore old web and wait before retrying.')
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
        require(fingerprint(DATA) == before_files, 'Data changed after restart; preserve current data and investigate without restoring the backup.')
        require(protected_state() == before_protected, 'An unrelated service or the preserved worker changed.')
        require(all(sha256(Path(file)) == value for file,value in private_hashes.items()), 'Approved private configuration changed.')
        require(existing_egress(new_egress)['policyHash'] == egress['policyHash'], 'Published egress verification failed.')
        output = {'published':True,'revision':revision,'baseRevision':OLD_WEB_REVISION,'extractorRevision':EXISTING_EXTRACTOR_REVISION,'webOnly':True,
            'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'backup':str(backup),
            'dataPreserved':True,'backupVerified':True,'fileCount':len(before_files),'dataManifestHash':manifest_hash(before_files),
            'privateConfigurationPreserved':True,'otherServicesPreserved':True,'extractorPreserved':True,
            'service':web,'extractor':before_protected[WORKER],'healthy':True,'drain':jobs,
            'egress':{**egress,'receipt':str(EGRESS_RECEIPT)}}
        write_json(new_root/'private/live-demo-onboarding-deployment.json',output)
        print(json.dumps(output),flush=True)
    except Exception as original:
        rollback_errors = []
        if stop_attempted:
            try:
                command(old_compose+['up','-d','--no-deps','onboarding-v4'],timeout=120)
            except Exception as error:
                rollback_errors.append('restore-old-web: '+str(error))
            # Never remove the preexisting policy. Rebind its stable receipt to the restored IPs.
            try:
                apply_egress(old_egress)
            except Exception as error:
                rollback_errors.append('reapply-egress: '+str(error))
            try:
                wait_healthy('dashboardma-onboarding-v4:'+OLD_WEB_REVISION)
                require(protected_state() == before_protected, 'Protected service changed during rollback.')
            except Exception as error:
                rollback_errors.append('verify-rollback: '+str(error))
        write_json(backup/'rollback.json',{'attempted':stop_attempted,'dataRestored':False,
            'extractorTouched':False,'egressRemoved':False,'errors':rollback_errors})
        if rollback_errors:
            raise RuntimeError('Cutover failed; rollback needs operator attention. Current volume and egress rules were preserved. See private rollback.json.') from original
        raise RuntimeError('Cutover failed; prior web restored with egress reapplied. Current volume preserved. Cause: '+str(original)) from original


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
