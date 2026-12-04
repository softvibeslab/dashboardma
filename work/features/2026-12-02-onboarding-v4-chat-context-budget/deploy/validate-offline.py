"""Exercise the deploy recipe with temp files/mocks. No Docker/systemd/SSH runs."""
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SCRIPT = Path(__file__).with_name('context-budget-deploy.py')
compile(SCRIPT.read_text(), str(SCRIPT), 'exec')
spec = importlib.util.spec_from_file_location('context_budget_deploy', SCRIPT)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class DeployTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='v4-context-budget-deploy-check-')
        self.root = Path(self.tmp.name)
        self.old = self.root/m.OLD_WEB_REVISION
        self.revision = 'a'*40
        self.new = self.root/self.revision
        self.runtime = self.root/'hermes-runtime'
        self.profile = self.root/'profile'
        self.profile.mkdir()
        (self.profile/'profile.json').write_text('{"synthetic":true}')
        self.files = {self.runtime/'scripts'/name: 'scripts/'+name for name in ('onboarding-v4-hermes-broker.py', 'onboarding-v4-hermes-worker.py')}
        for root in (self.old, self.new):
            (root/'private').mkdir(parents=True)
            for relative in m.UNCHANGED_RUNTIME:
                target = root/'source'/relative
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text('# unchanged runtime\n')
            profile = root/'source/integrations/hermes/onboarding-v4'
            profile.mkdir(parents=True)
            (profile/'profile.json').write_text('{"synthetic":true}')
            for relative in self.files.values():
                target = root/'source'/relative
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text('# synthetic '+('old' if root == self.old else 'new')+'\n')
        for target, relative in self.files.items():
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes((self.old/'source'/relative).read_bytes())
            target.chmod(0o640)
        self.old_env = self.old/'private/v4.deploy.env'
        self.old_env.write_text('V4_RELEASE='+m.OLD_WEB_REVISION+'\nSYNTHETIC=fixture\n')
        (self.old/'private/keep-existing-extractor.override.yml').write_text('synthetic prior worker pin '+m.EXISTING_EXTRACTOR_REVISION)
        self.current = {'id': 'web-before', 'image': 'dashboardma-onboarding-v4:'+m.OLD_WEB_REVISION,
            'imageId': 'sha256:old', 'startedAt': 'synthetic-before', 'status': 'running', 'health': 'healthy', 'mounts': [], 'networks': {}}
        self.protected = {name: {'id': name, 'image': name+':synthetic', 'imageId': 'sha256:fixed', 'startedAt': 'fixed'} for name in m.PROTECTED}
        self.protected[m.WORKER]['image'] = 'dashboardma-onboarding-v4-extractor:'+m.EXISTING_EXTRACTOR_REVISION
        self.protected['dashboardma-people']['image'] = 'dashboardma-people:'+m.OLD_WEB_REVISION
        self.unit = {'ActiveState': 'active', 'SubState': 'running', 'MainPID': '123', 'ExecMainStartTimestampMonotonic': '42'}
        self.health = {'hermes': {'available': True, 'activeRuns': 0, 'profileId': 'onboarding-v4', 'profileRevision': 'b'*64},
            'extractor': {'available': True, 'identity': {'id': 'synthetic'}}}
        self.data = self.root/'data'; self.data.mkdir()
        (self.data/'synthetic.json').write_text('{"preserve":"exactly"}')
        self.original_data = m.fingerprint(self.data)
        self.receipt = self.root/'egress.json'; self.receipt.write_text('{"synthetic":true}')
        self.calls = []
        self.fail_step = None
        self.failed = False
        self.patches = patch.multiple(m, HERMES_FILES=self.files, PROFILE=self.profile, DATA=self.data, BACKUPS=self.root/'backups',
            EGRESS_RECEIPT=self.receipt, command=self.command, json_command=lambda *args, **kwargs: 'sha256:new',
            inspect=self.inspect, service_state=lambda name: self.service_state(name), protected_state=lambda: self.protected,
            hermes_state=lambda: dict(self.unit), staged_profile=lambda root: {'profileId': 'onboarding-v4', 'profileRevision': 'b'*64},
            adapter_health=lambda: self.health, compose_health=self.compose_health, wait_hermes=self.wait_hermes,
            existing_egress=lambda script: {'policyHash': 'synthetic-policy', 'receiptHash': 'synthetic-hash'},
            apply_egress=lambda script: {'applied': True, 'policyHash': 'synthetic-policy'},
            wait_healthy=self.wait_healthy, private_files=lambda *args: [self.old_env], time=type('NoSleep', (), {'sleep': lambda self, seconds: None})())
        self.patches.start()
        self.output = contextlib.redirect_stdout(io.StringIO()); self.output.__enter__()

    def tearDown(self):
        self.output.__exit__(None, None, None)
        self.patches.stop()
        self.tmp.cleanup()

    def inspect(self, name):
        return dict(self.current) if name == m.CONTAINER else {**self.protected[name], 'health': 'healthy'}

    def service_state(self, name):
        value = self.inspect(name)
        return {key: value[key] for key in ('id', 'image', 'imageId', 'startedAt')}

    def command(self, args, **kwargs):
        self.calls.append(args)
        if '--check-config' in args:
            return json.dumps(dict(runtimeValid=True, ssoConfigured=True, azureConfigured=True, documentaryReady=True))
        if args[:2] == ['systemctl', 'stop']:
            self.unit['ActiveState'] = 'inactive'
        elif args[:2] == ['systemctl', 'start']:
            if self.fail_step == 'hermes-start' and not self.failed:
                self.failed = True
                raise RuntimeError('Synthetic new Hermes start failure')
            self.unit['ActiveState'] = 'active'
        elif 'stop' in args:
            self.current['status'] = 'exited'
        elif 'up' in args:
            new = str(self.new/'private/v4.deploy.env') in args
            if new and self.fail_step == 'web-up' and not self.failed:
                self.failed = True
                raise RuntimeError('Synthetic new web failure')
            revision = self.revision if new else m.OLD_WEB_REVISION
            self.current.update(status='running', image='dashboardma-onboarding-v4:'+revision,
                id='web-after', imageId='sha256:new' if new else 'sha256:old')
        return ''

    def compose_health(self, args):
        if self.fail_step == 'drain-race' and self.current['status'] == 'exited':
            return {**self.health, 'hermes': {**self.health['hermes'], 'activeRuns': 1}}
        return self.health

    def wait_hermes(self, args, revision):
        self.assertEqual(self.unit['ActiveState'], 'active')
        self.assertEqual(revision, 'b'*64)
        return self.health['hermes']

    def wait_healthy(self, image):
        self.assertEqual(self.current['image'], image)
        self.assertEqual(self.current['status'], 'running')
        return self.service_state(m.CONTAINER)

    def prepare(self):
        m.prepare(self.revision, self.old, self.new)

    def assert_preserved(self):
        self.assertEqual(m.fingerprint(self.data), self.original_data)
        self.assertTrue(all('dashboardma-people' not in args for args in self.calls))
        self.assertTrue(all(args[-1] == 'onboarding-v4' for args in self.calls if 'up' in args or 'build' in args or 'stop' in args and args[0] != 'systemctl'))
        self.assertEqual((self.profile/'profile.json').read_text(), '{"synthetic":true}')

    def test_prepare_never_restarts_services_or_changes_hermes(self):
        before = m.hermes_hashes()
        self.prepare()
        self.assertEqual(m.hermes_hashes(), before)
        self.assertFalse(any(args[0] == 'systemctl' or 'up' in args or 'stop' in args for args in self.calls))
        self.assertIn(m.EXISTING_EXTRACTOR_REVISION, (self.new/'private/keep-existing-extractor.override.yml').read_text())
        self.assert_preserved()

    def test_live_ticker_progress_is_not_a_profile_configuration_change(self):
        (self.profile/'cron').mkdir()
        for name in ('ticker_heartbeat', 'ticker_last_success'):
            (self.profile/'cron'/name).write_text('initial runtime marker')
        self.prepare()
        for name in ('ticker_heartbeat', 'ticker_last_success'):
            (self.profile/'cron'/name).write_text('new runtime marker')
        m.cutover(self.revision, self.old, self.new)
        self.assert_preserved()
        self.assertEqual((self.profile/'cron/ticker_heartbeat').read_text(), 'new runtime marker')

    def test_profile_configuration_drift_still_blocks_before_stopping_anything(self):
        self.prepare()
        self.calls.clear()
        (self.profile/'profile.json').write_text('{"unexpected":true}')
        with self.assertRaisesRegex(RuntimeError, 'profile or service changed'):
            m.cutover(self.revision, self.old, self.new)
        self.assertFalse(any('stop' in args or args[0] == 'systemctl' for args in self.calls))

    def test_success_replaces_only_two_scripts_and_web_with_verified_backup(self):
        self.prepare()
        m.cutover(self.revision, self.old, self.new)
        result = json.loads((self.new/'private/context-budget-deployment.json').read_text())
        self.assertTrue(result['published'] and result['dataPreserved'] and result['profilePreserved'])
        for target, relative in self.files.items():
            self.assertEqual(target.read_bytes(), (self.new/'source'/relative).read_bytes())
            self.assertEqual(target.stat().st_mode & 0o777, 0o640)
        backup = Path(result['backup'])
        self.assertEqual(m.fingerprint(backup/'data'), self.original_data)
        self.assert_preserved()

    def test_web_failure_restores_scripts_and_web_without_data_restore(self):
        self.prepare(); self.fail_step = 'web-up'
        with self.assertRaisesRegex(RuntimeError, 'prior web/Hermes restored'):
            m.cutover(self.revision, self.old, self.new)
        self.assert_rollback()

    def test_hermes_start_failure_restores_scripts_before_old_web(self):
        self.prepare(); self.fail_step = 'hermes-start'
        with self.assertRaisesRegex(RuntimeError, 'prior web/Hermes restored'):
            m.cutover(self.revision, self.old, self.new)
        self.assert_rollback()

    def test_job_race_restores_web_without_touching_hermes(self):
        self.prepare(); self.fail_step = 'drain-race'
        with self.assertRaisesRegex(RuntimeError, 'prior web/Hermes restored'):
            m.cutover(self.revision, self.old, self.new)
        self.assertFalse(any(args[0] == 'systemctl' for args in self.calls))
        self.assert_rollback()

    def test_partial_script_replacement_restores_both_previous_scripts(self):
        self.prepare()
        real_copy = m.atomic_copy
        replacements = 0
        def fail_second_new_copy(source, target):
            nonlocal replacements
            if str(source).startswith(str(self.new/'source')):
                replacements += 1
                if replacements == 2:
                    raise RuntimeError('Synthetic second-script copy failure')
            real_copy(source, target)
        with patch.object(m, 'atomic_copy', fail_second_new_copy):
            with self.assertRaisesRegex(RuntimeError, 'prior web/Hermes restored'):
                m.cutover(self.revision, self.old, self.new)
        self.assertEqual(replacements, 2)
        self.assert_rollback()

    def test_prepared_source_drift_blocks_before_any_stop(self):
        self.prepare()
        next(iter(self.files)).write_text('# unexpected runtime change\n')
        with self.assertRaisesRegex(RuntimeError, 'reviewed production base'):
            m.cutover(self.revision, self.old, self.new)
        self.assertFalse(any(args[0] == 'systemctl' or 'stop' in args for args in self.calls))
        self.assert_preserved()

    def assert_rollback(self):
        self.assertEqual(self.current['image'], 'dashboardma-onboarding-v4:'+m.OLD_WEB_REVISION)
        for target, relative in self.files.items():
            self.assertEqual(target.read_bytes(), (self.old/'source'/relative).read_bytes())
        backup = next((self.root/'backups').iterdir())
        result = json.loads((backup/'rollback.json').read_text())
        self.assertFalse(result['dataRestored'] or result['peopleTouched'] or result['extractorTouched'])
        self.assertEqual(result['errors'], [])
        self.assert_preserved()


if __name__ == '__main__':
    unittest.main()
