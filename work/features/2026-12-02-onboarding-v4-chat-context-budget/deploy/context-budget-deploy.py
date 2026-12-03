#!/usr/bin/env python3
"""Prepared V4 web + Hermes context-budget cutover. OCR and People stay unchanged.

Run on the deployment host only after the reviewed release source is installed:
  python3 context-budget-deploy.py prepare <full reviewed commit>
  python3 context-budget-deploy.py cutover <same full reviewed commit>

The current volume is never restored automatically. Rollback recreates only the
previous web image and the two prior Hermes scripts, then reapplies its unchanged egress policy to its current IPs.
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
import tempfile

OLD_WEB_REVISION = '5e6deb6ccc287e18e260f7f89bf90a6af32dab11'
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
    'deploy/onboarding-v4-context.override.yml', 'scripts/v3-hermes-agent-probe.py']
HERMES_UNIT = 'dashboardma-onboarding-v4-hermes.service'
HERMES_RELEASE = Path('/srv/mobilityapps/hermes/onboarding-v4/release')
PROFILE = Path('/root/.hermes/profiles/onboarding-v4')
HERMES_FILES = {
    HERMES_RELEASE/'scripts/onboarding-v4-hermes-broker.py': 'scripts/onboarding-v4-hermes-broker.py',
    HERMES_RELEASE/'scripts/onboarding-v4-hermes-worker.py': 'scripts/onboarding-v4-hermes-worker.py',
}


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
    result = {'documentary':0, 'context':0, 'chat':0, 'files':0}
    for file in (DATA/'cases').glob('*.json'):
        record = json.loads(file.read_text())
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
console.log(JSON.stringify({hermes:{available:h.available,activeRuns:h.activeRuns,profileId:h.profileId,profileRevision:h.profileRevision},extractor:{available:x.available,identity:x.extractor}}));"""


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
                'Worker/egress runtime changed; this context-budget recipe cannot deploy it: '+relative)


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
              'p=m.load_profile(sys.argv[2]);'
              'print(json.dumps({"profileId":p["profileId"],"profileRevision":p["profileRevision"]}))')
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
        with tempfile.NamedTemporaryFile(prefix='.context-budget-', dir=target.parent, delete=False) as stream:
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


def prepare(revision, old_root, new_root):
    current = inspect(CONTAINER)
    require(current['image'] == 'dashboardma-onboarding-v4:'+OLD_WEB_REVISION and current['health'] == 'healthy', 'Production web differs from the healthy expected base.')
    before_protected = protected_state()
    require(before_protected[WORKER]['image'] == 'dashboardma-onboarding-v4-extractor:'+EXISTING_EXTRACTOR_REVISION, 'Extractor image differs from the preserved image.')
    require(inspect(WORKER)['health'] == 'healthy', 'Existing extractor is not healthy.')
    before_hermes = hermes_state()
    prior_hermes_hashes = check_hermes_source(old_root, new_root)
    profile_hashes = profile_fingerprint()
    check_source(old_root, new_root)
    old_env = old_root/'private/v4.deploy.env'
    old_pin = old_root/'private/keep-existing-extractor.override.yml'
    require(old_pin.is_file() and not old_pin.is_symlink(), 'Prior extractor pin is absent or symbolic.')
    new_env = new_root/'private/v4.deploy.env'
    pin = new_root/'private/keep-existing-extractor.override.yml'
    new_env.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    content = old_env.read_text()
    require(len(re.findall(r'^V4_RELEASE=', content, re.M)) == 1, 'Expected one explicit prior V4_RELEASE.')
    new_env.write_text(re.sub(r'^V4_RELEASE=.*$', 'V4_RELEASE='+revision, content, flags=re.M)); new_env.chmod(0o600)
    pin.write_text('services:\n  onboarding-v4-extractor:\n    image: dashboardma-onboarding-v4-extractor:'+EXISTING_EXTRACTOR_REVISION+'\n    build:\n      args:\n        V4_REVISION: '+EXISTING_EXTRACTOR_REVISION+'\n'); pin.chmod(0o600)
    new_compose = compose(new_root, new_env, pin)
    command(new_compose+['config', '--quiet'])
    command(new_compose+['build', 'onboarding-v4'], timeout=900, capture=False)
    output = command(new_compose+['run', '--rm', '--no-deps', '-e', 'V4_DATA_DIR=/tmp/v4-context-budget-preflight',
        '--entrypoint', 'node', 'onboarding-v4', 'src/onboarding-v4/server.js', '--check-config'], timeout=90)
    preflight = json.loads(output[output.index('{'):])
    require(all(preflight.get(key) is True for key in ('runtimeValid', 'ssoConfigured', 'azureConfigured', 'documentaryReady')), 'Web runtime preflight failed.')
    stage = staged_profile(new_root)
    health = adapter_health()
    require(health['extractor'].get('available') is True and health['hermes'].get('available') is True, 'Existing adapters must remain available.')
    require(health['hermes'].get('profileRevision') == stage['profileRevision'], 'The new scripts would change the active profile revision.')
    egress = existing_egress(old_root/'source/scripts/v4-context-egress.py')
    require(service_state(CONTAINER) == {key: current[key] for key in ('id', 'image', 'imageId', 'startedAt')}, 'Prepare changed production web.')
    require(protected_state() == before_protected and hermes_state() == before_hermes, 'A service changed during prepare.')
    require(hermes_hashes() == prior_hermes_hashes and profile_fingerprint() == profile_hashes, 'Prepare changed Hermes files/profile.')
    image = json_command(['docker', 'image', 'inspect', '--format', '{{json .Id}}', 'dashboardma-onboarding-v4:'+revision])
    record = {'prepared': True, 'revision': revision, 'baseRevision': OLD_WEB_REVISION, 'extractorRevision': EXISTING_EXTRACTOR_REVISION,
        'webImageId': image, 'preflight': preflight, 'preservedServices': before_protected, 'hermesState': before_hermes,
        'hermesBefore': health['hermes'], 'hermesStage': stage, 'priorHermesHashes': prior_hermes_hashes,
        'newHermesHashes': {str(target): sha256(new_root/'source'/relative) for target, relative in HERMES_FILES.items()},
        'profileHashes': profile_hashes, 'existingEgress': egress, 'privateEnvHash': sha256(new_env), 'pinHash': sha256(pin), 'oldPinHash': sha256(old_pin),
        'unchangedRuntimeHashes': {name: sha256(new_root/'source'/name) for name in UNCHANGED_RUNTIME}}
    write_json(new_root/'private/context-budget-preflight.json', record)
    print(json.dumps({'prepared': True, 'revision': revision, 'webImageId': image, 'webAndHermes': True,
        'extractorPreserved': True, 'otherServicesPreserved': True, 'profilePreserved': True, 'preflight': preflight}), flush=True)


def cutover(revision, old_root, new_root):
    old_env = old_root/'private/v4.deploy.env'; new_env = new_root/'private/v4.deploy.env'
    old_pin = old_root/'private/keep-existing-extractor.override.yml'; pin = new_root/'private/keep-existing-extractor.override.yml'
    old_compose = compose(old_root, old_env, old_pin); new_compose = compose(new_root, new_env, pin)
    old_egress = old_root/'source/scripts/v4-context-egress.py'; new_egress = new_root/'source/scripts/v4-context-egress.py'
    record = json.loads((new_root/'private/context-budget-preflight.json').read_text())
    require(record.get('prepared') is True and record['revision'] == revision and record['baseRevision'] == OLD_WEB_REVISION and record['extractorRevision'] == EXISTING_EXTRACTOR_REVISION, 'Prepare this exact release first.')
    require(sha256(new_env) == record['privateEnvHash'] and sha256(pin) == record['pinHash'] and sha256(old_pin) == record['oldPinHash'], 'Prepared deployment configuration changed.')
    check_source(old_root, new_root)
    require(check_hermes_source(old_root, new_root) == record['priorHermesHashes'], 'Prior Hermes source changed.')
    require(all(sha256(new_root/'source'/relative) == record['newHermesHashes'][str(target)] for target, relative in HERMES_FILES.items()), 'Prepared Hermes source changed.')
    require(profile_fingerprint() == record['profileHashes'] and hermes_state() == record['hermesState'], 'Hermes profile or service changed since prepare.')
    require(all(record['unchangedRuntimeHashes'][name] == sha256(new_root/'source'/name) for name in UNCHANGED_RUNTIME), 'Prepared unrelated runtime changed.')
    require(json_command(['docker', 'image', 'inspect', '--format', '{{json .Id}}', 'dashboardma-onboarding-v4:'+revision]) == record['webImageId'], 'Prepared web image changed.')
    current = inspect(CONTAINER)
    require(current['image'] == 'dashboardma-onboarding-v4:'+OLD_WEB_REVISION and current['health'] == 'healthy', 'Web base is no longer healthy/current.')
    before_protected = protected_state()
    require(before_protected == record['preservedServices'] and inspect(WORKER)['health'] == 'healthy', 'A protected service changed.')
    egress_before = existing_egress(old_egress)
    jobs = drain_check()
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    backup = BACKUPS/('context-budget-'+stamp)
    backup.mkdir(parents=True, mode=0o700)
    write_json(backup/'prior-container-metadata.json', current)
    write_json(backup/'prior-protected.json', before_protected)
    shutil.copy2(EGRESS_RECEIPT, backup/'egress-receipt-before.json')
    shutil.copy2(old_pin, backup/'keep-existing-extractor.override.yml')
    approved_private = private_files(current, old_env)
    private_hashes = {str(file): sha256(file) for file in approved_private}
    for index, file in enumerate(approved_private):
        shutil.copy2(file, backup/('private-'+str(index)+'-'+file.name))
    write_json(backup/'private-file-hashes.json', private_hashes)
    hermes_backup = backup/'hermes'; hermes_backup.mkdir(mode=0o700)
    for index, target in enumerate(HERMES_FILES):
        shutil.copy2(target, hermes_backup/(str(index)+'-'+target.name))
        require(sha256(hermes_backup/(str(index)+'-'+target.name)) == record['priorHermesHashes'][str(target)], 'Hermes backup verification failed.')
    write_json(hermes_backup/'targets.json', {str(index): str(target) for index, target in enumerate(HERMES_FILES)})
    stop_attempted = False
    hermes_touched = False
    try:
        jobs = drain_check()
        stop_attempted = True
        command(old_compose+['stop', '-t', '30', 'onboarding-v4'], timeout=60)
        require(inspect(CONTAINER)['status'] == 'exited', 'Old web did not stop.')
        require(all(count == 0 for count in state_jobs().values()), 'A job raced drain; restore old web and wait.')
        stopped_health = compose_health(old_compose)
        require(stopped_health['hermes'].get('available') and stopped_health['hermes'].get('activeRuns') == 0, 'Hermes still has a task after web stop; restore old web and wait.')
        require(hermes_hashes() == record['priorHermesHashes'] and profile_fingerprint() == record['profileHashes'], 'Hermes files changed before replacement.')
        before_files = fingerprint(DATA)
        shutil.copytree(DATA, backup/'data', copy_function=shutil.copy2)
        require(fingerprint(backup/'data') == before_files and fingerprint(DATA) == before_files, 'Data backup verification failed.')
        write_json(backup/'file-hashes.json', before_files)
        require(protected_state() == before_protected, 'Protected service changed during backup.')
        hermes_touched = True
        command(['systemctl', 'stop', HERMES_UNIT], timeout=60)
        for target, relative in HERMES_FILES.items():
            atomic_copy(new_root/'source'/relative, target)
        require(hermes_hashes() == record['newHermesHashes'], 'New Hermes scripts differ after copy.')
        command(['systemctl', 'start', HERMES_UNIT], timeout=60)
        hermes = wait_hermes(new_compose, record['hermesStage']['profileRevision'])
        command(new_compose+['up', '-d', '--no-deps', 'onboarding-v4'], timeout=120)
        egress = apply_egress(new_egress)
        require(egress['policyHash'] == egress_before['policyHash'], 'Egress policy changed.')
        web = wait_healthy('dashboardma-onboarding-v4:'+revision)
        health = adapter_health()
        require(health['hermes'].get('available') and health['hermes'].get('profileRevision') == record['hermesStage']['profileRevision'] and health['extractor'].get('available'), 'Published adapters are not healthy.')
        require(fingerprint(DATA) == before_files, 'Data changed after restart; preserve volume and investigate.')
        require(protected_state() == before_protected, 'An unrelated service changed.')
        require(profile_fingerprint() == record['profileHashes'] and hermes_hashes() == record['newHermesHashes'], 'Hermes profile or scripts changed unexpectedly.')
        require(all(sha256(Path(file)) == digest for file, digest in private_hashes.items()), 'Private configuration changed.')
        require(existing_egress(new_egress)['policyHash'] == egress['policyHash'], 'Published egress check failed.')
        output = {'published': True, 'revision': revision, 'baseRevision': OLD_WEB_REVISION, 'extractorRevision': EXISTING_EXTRACTOR_REVISION,
            'webAndHermes': True, 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'backup': str(backup),
            'dataPreserved': True, 'backupVerified': True, 'fileCount': len(before_files), 'dataManifestHash': manifest_hash(before_files),
            'privateConfigurationPreserved': True, 'otherServicesPreserved': True, 'extractorPreserved': True, 'profilePreserved': True,
            'hermesHashes': hermes_hashes(), 'hermes': hermes, 'service': web, 'extractor': before_protected[WORKER], 'healthy': True, 'drain': jobs,
            'egress': {**egress, 'receipt': str(EGRESS_RECEIPT)}}
        write_json(new_root/'private/context-budget-deployment.json', output)
        print(json.dumps(output), flush=True)
    except Exception as original:
        errors = []
        if hermes_touched:
            try:
                command(['systemctl', 'stop', HERMES_UNIT], timeout=60)
                for index, target in enumerate(HERMES_FILES):
                    source = hermes_backup/(str(index)+'-'+target.name)
                    require(sha256(source) == record['priorHermesHashes'][str(target)], 'Prior Hermes backup changed.')
                    atomic_copy(source, target)
                command(['systemctl', 'start', HERMES_UNIT], timeout=60)
                wait_hermes(old_compose, record['hermesBefore']['profileRevision'])
                require(hermes_hashes() == record['priorHermesHashes'], 'Hermes rollback script verification failed.')
            except Exception as error:
                errors.append('restore-hermes: '+str(error))
        if stop_attempted:
            try:
                command(old_compose+['up', '-d', '--no-deps', 'onboarding-v4'], timeout=120)
            except Exception as error:
                errors.append('restore-old-web: '+str(error))
            try:
                apply_egress(old_egress)
            except Exception as error:
                errors.append('reapply-egress: '+str(error))
            try:
                wait_healthy('dashboardma-onboarding-v4:'+OLD_WEB_REVISION)
                require(protected_state() == before_protected and profile_fingerprint() == record['profileHashes'], 'Protected services/profile changed during rollback.')
            except Exception as error:
                errors.append('verify-rollback: '+str(error))
        write_json(backup/'rollback.json', {'attempted': stop_attempted, 'hermesAttempted': hermes_touched, 'dataRestored': False,
            'extractorTouched': False, 'peopleTouched': False, 'egressRemoved': False, 'errors': errors})
        if errors:
            raise RuntimeError('Cutover failed; rollback needs operator attention. Current volume and egress preserved; see private rollback.json.') from original
        raise RuntimeError('Cutover failed; prior web/Hermes restored. Current volume preserved. Cause: '+str(original)) from original


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=('prepare', 'cutover'))
    parser.add_argument('revision')
    args = parser.parse_args()
    require(re.fullmatch(r'[a-f0-9]{40}', args.revision) is not None, 'Use the exact reviewed full commit.')
    require(os.geteuid() == 0, 'Run only on the approved host as root.')
    os.umask(0o077)
    old_root = RELEASES/OLD_WEB_REVISION; new_root = RELEASES/args.revision
    (prepare if args.mode == 'prepare' else cutover)(args.revision, old_root, new_root)


if __name__ == '__main__':
    main()
