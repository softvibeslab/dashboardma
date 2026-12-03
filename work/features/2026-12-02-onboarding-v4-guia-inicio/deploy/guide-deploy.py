#!/usr/bin/env python3
"""Configurar áreas + guía release (base 7d097f4): People -> Hermes broker/profile -> V4 web, each step backward compatible.

Adapted from the reviewed chat-visibility web-only recipe (same drain, backup, egress and
rollback rules). Run on the deployment host as root after the reviewed source is installed in
both release directories:
  python3 mis-areas-deploy.py prepare <full reviewed commit>   # builds and validates, no production change
  python3 mis-areas-deploy.py cutover <same full reviewed commit>

Order and compatibility:
- People first: adds GET/POST /api/self; nothing calls it until the new V4 web is live.
- Hermes broker/profile second: accepts the optional `team` payload; the current V4 never sends it.
- V4 web last: sends `team` and serves the Mis áreas UI.
A failed step restores only that step; already-completed steps stay (they are compatible with the
prior web). Volumes are never restored automatically; backups are hash-verified copies.
Never prints env or configuration bodies.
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
import tempfile
import time

OLD_WEB_REVISION = '7d097f467794046ede9111ebe7df6a1bb2e91b5a'
OLD_PEOPLE_REVISION = '7d097f467794046ede9111ebe7df6a1bb2e91b5a'
EXISTING_EXTRACTOR_REVISION = 'ee15c662a64489203a01bc3b5b0494588570c0d1'
RELEASES = Path('/root/.config/dashboardma-onboarding-v4/releases')
BACKUPS = Path('/root/.config/dashboardma-onboarding-v4/backups')
PEOPLE_RELEASES = Path('/root/.config/dashboardma-people/releases')
CONTAINER = 'dashboardma-onboarding-v4'
WORKER = 'dashboardma-onboarding-v4-extractor'
PEOPLE = 'dashboardma-people'
ALWAYS_PROTECTED = [WORKER, 'dashboardma-onboarding-v3', 'dashboardma-onboarding-v2']
DATA = Path('/var/lib/docker/volumes/dashboardma-onboarding-v4-data/_data')
PEOPLE_DATA = Path('/var/lib/docker/volumes/dashboardma-people-data/_data')
PEOPLE_DIRECTORY = Path('/root/.config/dashboardma-people/v4-directory')
EGRESS_RECEIPT = Path('/var/lib/dashboardma-v4-egress') / (hashlib.sha256(CONTAINER.encode()).hexdigest()[:10] + '.json')
COMPOSE_FILES = ['onboarding-v4.compose.yml', 'onboarding-v4-preview.override.yml',
    'onboarding-v4-inherit.override.yml', 'onboarding-v4-hermes.override.yml',
    'onboarding-v4-context.override.yml', 'onboarding-v4-people-directory.override.yml']
PEOPLE_COMPOSE_FILES = ['people.compose.yml', 'people-v4-directory.override.yml']
UNCHANGED_RUNTIME = ['scripts/v4-context-egress.py', 'scripts/v4-context-extractor.py',
    'Dockerfile.onboarding-v4-extractor', 'src/onboarding-v4/context-extractor.js',
    'deploy/onboarding-v4-context.override.yml', 'scripts/onboarding-v4-hermes-worker.py']
HERMES_UNIT = 'dashboardma-onboarding-v4-hermes.service'
HERMES_RELEASE = Path('/srv/mobilityapps/hermes/onboarding-v4/release')
PROFILE = Path('/root/.hermes/profiles/onboarding-v4')
# production target -> path in reviewed source
HERMES_FILES = {
    HERMES_RELEASE/'scripts/onboarding-v4-hermes-broker.py': 'scripts/onboarding-v4-hermes-broker.py',
    PROFILE/'AGENTS.md': 'integrations/hermes/onboarding-v4/AGENTS.md',
    PROFILE/'SOUL.md': 'integrations/hermes/onboarding-v4/SOUL.md',
    PROFILE/'skills/v4-proposal-apply/SKILL.md': 'integrations/hermes/onboarding-v4/skills/v4-proposal-apply/SKILL.md',
}


def command(args, *, timeout=120, capture=True):
    result = subprocess.run(args, check=False, capture_output=capture, text=True, timeout=timeout)
    if result.returncode:
        raise RuntimeError('Command failed (' + str(result.returncode) + '): ' + shlex.join(args))
    return result.stdout if capture else ''


def json_command(args, **kwargs):
    return json.loads(command(args, **kwargs))


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def inspect(name):
    template = ('{"id":{{json .Id}},"image":{{json .Config.Image}},"imageId":{{json .Image}},'
        '"startedAt":{{json .State.StartedAt}},"status":{{json .State.Status}},'
        '"health":{{if .State.Health}}{{json .State.Health.Status}}{{else}}null{{end}},'
        '"mounts":{{json .Mounts}}}')
    return json_command(['docker', 'inspect', '--format', template, name])


def service_state(name):
    value = inspect(name)
    return {key: value[key] for key in ('id', 'image', 'imageId', 'startedAt')}


def protected_state(names):
    return {name: service_state(name) for name in names}


def sha256(file):
    value = hashlib.sha256()
    with Path(file).open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            value.update(block)
    return value.hexdigest()


def fingerprint(root):
    require(root.is_dir() and not root.is_symlink(), 'Data directory is absent or symbolic: ' + str(root))
    result = {}
    for file in sorted(root.rglob('*')):
        require(not file.is_symlink(), 'Unexpected symlink in data; investigate before cutover.')
        if file.is_file():
            result[str(file.relative_to(root))] = sha256(file)
        else:
            require(file.is_dir(), 'Unexpected special file in data; preserve before cutover.')
    return result


def manifest_hash(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def write_json(file, value):
    file.write_text(json.dumps(value, indent=2) + '\n')
    file.chmod(0o600)


def v4_compose(root, env, pin):
    args = ['docker', 'compose', '--env-file', str(env), '-p', 'dashboardma-v4']
    for name in COMPOSE_FILES:
        args += ['-f', str(root/'source/deploy'/name)]
    return args + ['-f', str(pin)]


def people_compose(root, env):
    args = ['docker', 'compose', '--env-file', str(env), '-p', 'dashboardma-people']
    for name in PEOPLE_COMPOSE_FILES:
        args += ['-f', str(root/'source/deploy'/name)]
    return args


def state_jobs():
    result = {'documentary': 0, 'context': 0, 'chat': 0, 'files': 0}
    for file in (DATA/'cases').glob('*.json'):
        record = json.loads(file.read_text())
        result['documentary'] += sum(j.get('status') == 'in-progress' for j in record.get('aiExecutions', []))
        result['context'] += sum(j.get('status') in ('queued', 'in-progress') for j in record.get('contextJobs', []))
        result['files'] += sum(j.get('status') in ('queued', 'running', 'in-progress') for j in record.get('contextFileJobs', []))
    for file in (DATA/'chat/runs').glob('*.json'):
        result['chat'] += json.loads(file.read_text()).get('status') in ('queued', 'preparing-context', 'running')
    return result


HEALTH_SCRIPT = """import {resolveV4Runtime} from './src/onboarding-v4/runtime-config.js';
import {HermesProfileClient} from './src/onboarding-v4/hermes-profile-client.js';
import {ContextExtractorClient} from './src/onboarding-v4/context-extractor.js';
const c=resolveV4Runtime(process.env);
const h=await new HermesProfileClient({socketPath:c.chat.socketPath,key:c.chat.key}).available();
const x=await new ContextExtractorClient({socketPath:c.contextExtractorSocket}).available();
console.log(JSON.stringify({hermes:{available:h.available,activeRuns:h.activeRuns,profileId:h.profileId,profileRevision:h.profileRevision},extractor:{available:x.available,identity:x.extractor}}));"""


def adapter_health():
    return json_command(['docker', 'exec', CONTAINER, 'node', '--input-type=module', '-e', HEALTH_SCRIPT], timeout=45)


def drain_check():
    jobs = state_jobs()
    require(all(count == 0 for count in jobs.values()), 'V4 jobs remain active; wait and rerun, without interrupting user work.')
    health = adapter_health()
    require(health['hermes'].get('available') and health['hermes'].get('activeRuns') == 0, 'Hermes unavailable or has active runs.')
    require(health['extractor'].get('available') is True, 'Existing extractor must be available.')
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
    for family in (4, 6):
        if not receipt['addresses'][str(family)]:
            continue
        for kind in ('outbound', 'input'):
            firewall.verify_chain(family, CONTAINER, kind)
            parent = 'DOCKER-USER' if kind == 'outbound' else 'INPUT'
            for address in receipt['addresses'][str(family)]:
                require(firewall.matches(family, parent, firewall.hook(CONTAINER, address, kind)), 'A required existing egress hook is missing.')
    return {'policyHash': receipt['policyHash'], 'receiptHash': sha256(EGRESS_RECEIPT)}


def apply_egress(script):
    value = json_command(['python3', str(script), 'apply', CONTAINER, '--receipt', str(EGRESS_RECEIPT)], timeout=90)
    require(value.get('applied') is True, 'Egress did not report a successful application.')
    return {key: value[key] for key in ('applied', 'policyHash')}


def wait_healthy(name, expected_image):
    for _ in range(45):
        state = inspect(name)
        if state['status'] in ('exited', 'dead'):
            break
        if state['health'] == 'healthy':
            require(state['image'] == expected_image, name + ' image changed unexpectedly.')
            return service_state(name)
        time.sleep(2)
    raise RuntimeError(name + ' did not become healthy.')


def wait_hermes(previous_revision=None):
    last = None
    for _ in range(40):
        try:
            last = adapter_health()['hermes']
            if last.get('available') is True and (previous_revision is None or last.get('profileRevision') != previous_revision):
                return last
        except Exception:
            pass
        time.sleep(3)
    raise RuntimeError('Hermes did not become available with the expected profile: ' + json.dumps(last))


def private_files(state, env):
    files = {Path(mount['Source']) for mount in state['mounts'] if mount['Type'] == 'bind' and Path(mount['Source']).is_file()}
    files.add(env)
    for line in env.read_text().splitlines():
        if re.match(r'^(V4_RUNTIME_ENV_FILE|PEOPLE_SESSION_ENV)=', line):
            values = shlex.split(line.split('=', 1)[1])
            require(len(values) == 1, 'Env file reference is ambiguous.')
            files.add(Path(values[0]))
    require(all(file.is_file() for file in files), 'An approved private configuration file is absent.')
    return sorted(files)


def roots(revision):
    return RELEASES/OLD_WEB_REVISION, RELEASES/revision, PEOPLE_RELEASES/OLD_PEOPLE_REVISION, PEOPLE_RELEASES/revision


def pin_text():
    return ('services:\n  onboarding-v4-extractor:\n    image: dashboardma-onboarding-v4-extractor:' + EXISTING_EXTRACTOR_REVISION +
            '\n    build:\n      args:\n        V4_REVISION: ' + EXISTING_EXTRACTOR_REVISION + '\n')


def validate_hermes_stage(new_root):
    """Load the new broker and validate the new profile on a staged copy; production is untouched."""
    source = new_root/'source'
    command(['python3', '-m', 'py_compile', str(source/'scripts/onboarding-v4-hermes-broker.py')])
    with tempfile.TemporaryDirectory(prefix='v4-profile-stage-', dir=str(new_root/'private')) as stage:
        stage = Path(stage)
        shutil.copy2(PROFILE/'profile.json', stage/'profile.json')
        integration = source/'integrations/hermes/onboarding-v4'
        shutil.copy2(integration/'SOUL.md', stage/'SOUL.md')
        shutil.copy2(integration/'AGENTS.md', stage/'AGENTS.md')
        shutil.copytree(integration/'skills', stage/'skills')
        script = ('import importlib.util,json,sys;'
                  's=importlib.util.spec_from_file_location("b",sys.argv[1]);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);'
                  'p=m.load_profile(sys.argv[2]);print(json.dumps({"profileId":p["profileId"],"profileRevision":p["profileRevision"],"skills":len(p["skills"])}))')
        return json.loads(command(['python3', '-I', '-c', script, str(source/'scripts/onboarding-v4-hermes-broker.py'), str(stage)], timeout=60))


def check_sources(revision):
    old_root, new_root, old_people, new_people = roots(revision)
    require(new_root != old_root, 'A new reviewed revision is required.')
    for relative in UNCHANGED_RUNTIME:
        require(sha256(old_root/'source'/relative) == sha256(new_root/'source'/relative), 'Runtime outside this release changed: ' + relative)
    require(sha256(new_root/(revision + '.tar')) == sha256(new_people/(revision + '.tar')), 'People and V4 sources differ.')
    for target, relative in HERMES_FILES.items():
        require(target.is_file() and not target.is_symlink(), 'Hermes target missing or symbolic: ' + str(target))
        require(sha256(target) == sha256(old_root/'source'/relative), 'Hermes production file differs from the reviewed base: ' + str(target))
    require(sha256(HERMES_RELEASE/'scripts/onboarding-v4-hermes-worker.py') == sha256(new_root/'source/scripts/onboarding-v4-hermes-worker.py'), 'Hermes worker differs from release.')


def prepare(revision):
    old_root, new_root, old_people, new_people = roots(revision)
    web = inspect(CONTAINER)
    require(web['image'] == 'dashboardma-onboarding-v4:' + OLD_WEB_REVISION and web['health'] == 'healthy', 'Production V4 base changed; reconcile before prepare.')
    people = inspect(PEOPLE)
    require(people['image'] == 'dashboardma-people:' + OLD_PEOPLE_REVISION and people['health'] == 'healthy', 'Production People base changed; reconcile before prepare.')
    before = protected_state(ALWAYS_PROTECTED + [CONTAINER, PEOPLE])
    require(before[WORKER]['image'] == 'dashboardma-onboarding-v4-extractor:' + EXISTING_EXTRACTOR_REVISION, 'Extractor image differs.')
    check_sources(revision)
    for directory in (new_root/'private', new_people/'private'):
        directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    # V4 private configuration: identical to the prior release except the pinned revision.
    old_env, new_env = old_root/'private/v4.deploy.env', new_root/'private/v4.deploy.env'
    content = old_env.read_text()
    require(len(re.findall(r'^V4_RELEASE=', content, re.M)) == 1, 'Expected one V4_RELEASE.')
    new_env.write_text(re.sub(r'^V4_RELEASE=.*$', 'V4_RELEASE=' + revision, content, flags=re.M)); new_env.chmod(0o600)
    pin = new_root/'private/keep-existing-extractor.override.yml'
    pin.write_text(pin_text()); pin.chmod(0o600)
    # People private configuration: identical except the pinned revision.
    old_people_env, new_people_env = old_people/'private/people.deploy.env', new_people/'private/people.deploy.env'
    content = old_people_env.read_text()
    require(len(re.findall(r'^PEOPLE_RELEASE=', content, re.M)) == 1, 'Expected one PEOPLE_RELEASE.')
    new_people_env.write_text(re.sub(r'^PEOPLE_RELEASE=.*$', 'PEOPLE_RELEASE=' + revision, content, flags=re.M)); new_people_env.chmod(0o600)
    command(v4_compose(new_root, new_env, pin) + ['config', '--quiet'])
    command(people_compose(new_people, new_people_env) + ['config', '--quiet'])
    command(['docker', 'build', '-f', str(new_people/'source/Dockerfile.people'), '-t', 'dashboardma-people:' + revision, str(new_people/'source')], timeout=900, capture=False)
    command(['docker', 'run', '--rm', '--network', 'none', '--entrypoint', 'node', 'dashboardma-people:' + revision, '--check', 'src/people/store.js'])
    require('person.areas.self' in command(['docker', 'run', '--rm', '--network', 'none', '--entrypoint', 'cat', 'dashboardma-people:' + revision, 'src/people/store.js']), 'People image lacks the reviewed self-service code.')
    command(v4_compose(new_root, new_env, pin) + ['build', 'onboarding-v4'], timeout=900, capture=False)
    output = command(v4_compose(new_root, new_env, pin) + ['run', '--rm', '--no-deps', '-e', 'V4_DATA_DIR=/tmp/v4-guide-preflight',
        '--entrypoint', 'node', 'onboarding-v4', 'src/onboarding-v4/server.js', '--check-config'], timeout=90)
    preflight = json.loads(output[output.index('{'):])
    require(all(preflight.get(key) is True for key in ('runtimeValid', 'ssoConfigured', 'azureConfigured', 'documentaryReady')), 'Web runtime preflight failed.')
    require('my-areas.js' in command(['docker', 'run', '--rm', '--network', 'none', '--entrypoint', 'ls', 'dashboardma-onboarding-v4:' + revision, 'public/onboarding-v4']), 'V4 image lacks my-areas.js.')
    hermes_stage = validate_hermes_stage(new_root)
    health = adapter_health()
    egress = existing_egress(old_root/'source/scripts/v4-context-egress.py')
    require(protected_state(ALWAYS_PROTECTED + [CONTAINER, PEOPLE]) == before, 'Prepare unexpectedly changed a running service.')
    record = {'prepared': True, 'revision': revision, 'baseWebRevision': OLD_WEB_REVISION, 'basePeopleRevision': OLD_PEOPLE_REVISION,
        'extractorRevision': EXISTING_EXTRACTOR_REVISION,
        'webImageId': json_command(['docker', 'image', 'inspect', '--format', '{{json .Id}}', 'dashboardma-onboarding-v4:' + revision]),
        'peopleImageId': json_command(['docker', 'image', 'inspect', '--format', '{{json .Id}}', 'dashboardma-people:' + revision]),
        'preflight': preflight, 'hermesStage': hermes_stage, 'hermesBefore': health['hermes'], 'services': before,
        'existingEgress': egress, 'v4EnvHash': sha256(new_env), 'peopleEnvHash': sha256(new_people_env), 'pinHash': sha256(pin),
        'hermesSourceHashes': {str(t): sha256(new_root/'source'/r) for t, r in HERMES_FILES.items()},
        'unchangedRuntimeHashes': {p: sha256(new_root/'source'/p) for p in UNCHANGED_RUNTIME}}
    write_json(new_root/'private/guide-preflight.json', record)
    print(json.dumps({k: record[k] for k in ('prepared', 'revision', 'webImageId', 'peopleImageId', 'preflight', 'hermesStage')}), flush=True)


def cutover(revision):
    old_root, new_root, old_people, new_people = roots(revision)
    record = json.loads((new_root/'private/guide-preflight.json').read_text())
    require(record.get('prepared') is True and record['revision'] == revision, 'Run prepare for this revision first.')
    old_env, new_env = old_root/'private/v4.deploy.env', new_root/'private/v4.deploy.env'
    old_pin, pin = old_root/'private/keep-existing-extractor.override.yml', new_root/'private/keep-existing-extractor.override.yml'
    old_people_env, new_people_env = old_people/'private/people.deploy.env', new_people/'private/people.deploy.env'
    require(sha256(new_env) == record['v4EnvHash'] and sha256(new_people_env) == record['peopleEnvHash'] and sha256(pin) == record['pinHash'], 'Prepared configuration changed.')
    require(all(sha256(new_root/'source'/r) == record['hermesSourceHashes'][str(t)] for t, r in HERMES_FILES.items()), 'Prepared Hermes sources changed.')
    check_sources(revision)
    require(json_command(['docker', 'image', 'inspect', '--format', '{{json .Id}}', 'dashboardma-onboarding-v4:' + revision]) == record['webImageId'], 'Prepared web image changed.')
    require(json_command(['docker', 'image', 'inspect', '--format', '{{json .Id}}', 'dashboardma-people:' + revision]) == record['peopleImageId'], 'Prepared People image changed.')
    require(protected_state(ALWAYS_PROTECTED + [CONTAINER, PEOPLE]) == record['services'], 'A service changed since prepare; reconcile first.')
    old_v4 = v4_compose(old_root, old_env, old_pin); new_v4 = v4_compose(new_root, new_env, pin)
    old_pc = people_compose(old_people, old_people_env); new_pc = people_compose(new_people, new_people_env)
    egress_before = existing_egress(old_root/'source/scripts/v4-context-egress.py')
    drain = drain_check()
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    backup = BACKUPS/('guide-' + stamp)
    backup.mkdir(parents=True, mode=0o700)
    result = {'revision': revision, 'backup': str(backup), 'drain': drain, 'steps': {}}

    # ---- Step 1: People ----------------------------------------------------------------------
    people_state = inspect(PEOPLE)
    write_json(backup/'people-prior-container.json', people_state)
    people_private = private_files(people_state, old_people_env)
    people_private_hashes = {str(f): sha256(f) for f in people_private}
    for index, file in enumerate(people_private):
        shutil.copy2(file, backup/('people-private-' + str(index) + '-' + file.name))
    others = protected_state(ALWAYS_PROTECTED + [CONTAINER])
    stopped = False
    try:
        stopped = True
        command(old_pc + ['stop', '-t', '30', 'people'], timeout=60)
        require(inspect(PEOPLE)['status'] == 'exited', 'Old People did not stop.')
        people_files = fingerprint(PEOPLE_DATA); directory_files = fingerprint(PEOPLE_DIRECTORY)
        shutil.copytree(PEOPLE_DATA, backup/'people-data', copy_function=shutil.copy2)
        shutil.copytree(PEOPLE_DIRECTORY, backup/'people-v4-directory', copy_function=shutil.copy2)
        require(fingerprint(backup/'people-data') == people_files and fingerprint(backup/'people-v4-directory') == directory_files, 'People backup verification failed.')
        command(new_pc + ['up', '-d', '--no-deps', 'people'], timeout=120)
        people_service = wait_healthy(PEOPLE, 'dashboardma-people:' + revision)
        require(fingerprint(PEOPLE_DATA) == people_files, 'People data changed on startup; investigate without restoring.')
        require(protected_state(ALWAYS_PROTECTED + [CONTAINER]) == others, 'Another service changed during People step.')
        require(all(sha256(Path(f)) == v for f, v in people_private_hashes.items()), 'People private configuration changed.')
        result['steps']['people'] = {'published': True, 'service': people_service, 'fileCount': len(people_files),
            'dataManifestHash': manifest_hash(people_files), 'directoryManifestHash': manifest_hash(directory_files)}
    except Exception as error:
        errors = []
        if stopped:
            try:
                command(old_pc + ['up', '-d', '--no-deps', 'people'], timeout=120)
                wait_healthy(PEOPLE, 'dashboardma-people:' + OLD_PEOPLE_REVISION)
            except Exception as rollback_error:
                errors.append(str(rollback_error))
        write_json(backup/'rollback.json', {'step': 'people', 'cause': str(error), 'rollbackErrors': errors, 'dataRestored': False})
        raise RuntimeError('People step failed; prior People ' + ('restored' if not errors else 'NEEDS OPERATOR') + '. Nothing else changed. Cause: ' + str(error)) from error

    # ---- Step 2: Hermes broker + profile -----------------------------------------------------
    hermes_backup = backup/'hermes'
    hermes_backup.mkdir(mode=0o700)
    replaced = []
    try:
        drain = drain_check()
        before_revision = drain['hermes'].get('profileRevision')
        for index, (target, relative) in enumerate(HERMES_FILES.items()):
            shutil.copy2(target, hermes_backup/(str(index) + '-' + target.name))
        write_json(hermes_backup/'targets.json', {str(i): str(t) for i, t in enumerate(HERMES_FILES)})
        for target, relative in HERMES_FILES.items():
            shutil.copyfile(new_root/'source'/relative, target)  # keeps existing owner and mode
            replaced.append(target)
            require(sha256(target) == sha256(new_root/'source'/relative), 'Hermes file copy mismatch: ' + str(target))
        command(['systemctl', 'restart', HERMES_UNIT], timeout=60)
        hermes = wait_hermes(before_revision)
        require(hermes.get('profileRevision') == record['hermesStage']['profileRevision'], 'Hermes loaded an unexpected profile revision.')
        result['steps']['hermes'] = {'published': True, 'profileRevision': hermes['profileRevision'], 'previousProfileRevision': before_revision}
    except Exception as error:
        errors = []
        try:
            for index, target in enumerate(HERMES_FILES):
                shutil.copyfile(hermes_backup/(str(index) + '-' + target.name), target)
            command(['systemctl', 'restart', HERMES_UNIT], timeout=60)
            wait_hermes()
        except Exception as rollback_error:
            errors.append(str(rollback_error))
        write_json(backup/'rollback.json', {'step': 'hermes', 'cause': str(error), 'rollbackErrors': errors, 'peopleKept': True})
        raise RuntimeError('Hermes step failed; prior broker/profile ' + ('restored' if not errors else 'NEEDS OPERATOR') + '. New People kept (compatible). Cause: ' + str(error)) from error

    # ---- Step 3: V4 web ----------------------------------------------------------------------
    current = inspect(CONTAINER)
    write_json(backup/'web-prior-container.json', current)
    approved = private_files(current, old_env)
    private_hashes = {str(f): sha256(f) for f in approved}
    for index, file in enumerate(approved):
        shutil.copy2(file, backup/('web-private-' + str(index) + '-' + file.name))
    shutil.copy2(EGRESS_RECEIPT, backup/'egress-receipt-before.json')
    others = protected_state(ALWAYS_PROTECTED + [PEOPLE])
    stop_attempted = False
    try:
        drain = drain_check()
        stop_attempted = True
        command(old_v4 + ['stop', '-t', '30', 'onboarding-v4'], timeout=60)
        require(inspect(CONTAINER)['status'] == 'exited', 'Old web did not stop.')
        require(all(count == 0 for count in state_jobs().values()), 'A user job raced the drain.')
        files = fingerprint(DATA)
        shutil.copytree(DATA, backup/'web-data', copy_function=shutil.copy2)
        require(fingerprint(backup/'web-data') == files and fingerprint(DATA) == files, 'Web backup verification failed.')
        command(new_v4 + ['up', '-d', '--no-deps', 'onboarding-v4'], timeout=120)
        egress = apply_egress(new_root/'source/scripts/v4-context-egress.py')
        require(egress['policyHash'] == egress_before['policyHash'], 'Egress policy unexpectedly changed.')
        web = wait_healthy(CONTAINER, 'dashboardma-onboarding-v4:' + revision)
        health = adapter_health()
        require(health['hermes'].get('available') is True and health['extractor'].get('available') is True, 'New web cannot reach its adapters.')
        require(fingerprint(DATA) == files, 'Web data changed after restart; investigate without restoring.')
        require(protected_state(ALWAYS_PROTECTED + [PEOPLE]) == others, 'Another service changed during web step.')
        require(all(sha256(Path(f)) == v for f, v in private_hashes.items()), 'Approved private configuration changed.')
        require(existing_egress(new_root/'source/scripts/v4-context-egress.py')['policyHash'] == egress['policyHash'], 'Published egress verification failed.')
        result['steps']['web'] = {'published': True, 'service': web, 'fileCount': len(files), 'dataManifestHash': manifest_hash(files),
            'egress': {**egress, 'receipt': str(EGRESS_RECEIPT)}, 'adapters': health}
    except Exception as error:
        errors = []
        if stop_attempted:
            try:
                command(old_v4 + ['up', '-d', '--no-deps', 'onboarding-v4'], timeout=120)
            except Exception as rollback_error:
                errors.append('restore-old-web: ' + str(rollback_error))
            try:
                apply_egress(old_root/'source/scripts/v4-context-egress.py')
            except Exception as rollback_error:
                errors.append('reapply-egress: ' + str(rollback_error))
            try:
                wait_healthy(CONTAINER, 'dashboardma-onboarding-v4:' + OLD_WEB_REVISION)
            except Exception as rollback_error:
                errors.append('verify-rollback: ' + str(rollback_error))
        write_json(backup/'rollback.json', {'step': 'web', 'cause': str(error), 'rollbackErrors': errors, 'peopleKept': True, 'hermesKept': True, 'dataRestored': False})
        raise RuntimeError('Web step failed; prior web ' + ('restored' if not errors else 'NEEDS OPERATOR') + '. New People and Hermes kept (compatible). Cause: ' + str(error)) from error

    result.update({'published': True, 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'backupVerified': True, 'privateConfigurationPreserved': True, 'otherServicesPreserved': True,
        'extractor': service_state(WORKER)})
    write_json(new_root/'private/guide-deployment.json', result)
    print(json.dumps(result), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=('prepare', 'cutover'))
    parser.add_argument('revision')
    args = parser.parse_args()
    require(re.fullmatch(r'[a-f0-9]{40}', args.revision) is not None, 'Use the exact reviewed full commit.')
    require(os.geteuid() == 0, 'Run as root on the approved host.')
    os.umask(0o077)
    (prepare if args.mode == 'prepare' else cutover)(args.revision)


if __name__ == '__main__':
    main()
