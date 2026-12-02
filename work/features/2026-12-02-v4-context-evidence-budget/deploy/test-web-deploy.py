"""Offline deployment checks. No Docker, network or production data is accessed."""
import importlib.util
from pathlib import Path
import unittest
import json
import tempfile
import contextlib
import io
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('v4_web_deploy', Path(__file__).with_name('web-deploy.py'))
deploy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(deploy)


class MaintenanceTests(unittest.TestCase):
    def test_gate_uses_old_image_without_private_mounts_and_only_routes_v4_post(self):
        self.assertTrue(callable(getattr(deploy, 'maintenance_command', None)), 'maintenance container command is implemented')
        args = deploy.maintenance_command('synthetic-owner')
        self.assertIn('dashboardma-onboarding-v4:' + deploy.OLD_WEB_REVISION, args)
        for value in ('--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true', '--pids-limit', '32', '--tmpfs'):
            self.assertIn(value, args)
        self.assertEqual(args[args.index('--network') + 1], 'coolify')
        self.assertNotIn('--env-file', args)
        self.assertNotIn('--env', args)
        self.assertNotIn('--volume', args)
        self.assertNotIn('-v', args)
        labels = [args[i + 1] for i, item in enumerate(args) if item == '--label']
        rule = next(item for item in labels if '.rule=' in item)
        self.assertIn('Host(`iamobilityappsinc.com`)', rule)
        self.assertIn('Method(`POST`)', rule)
        self.assertIn('Path(`/dashboard/onboarding-v4`)', rule)
        self.assertIn('PathPrefix(`/dashboard/onboarding-v4/`)', rule)
        self.assertTrue(any(item.endswith('.priority=13000') for item in labels))
        self.assertTrue(all('dashboardma-onboarding-v4.rule' not in item for item in labels))
        self.assertIn('v4-write-maintenance', args[-1])
        self.assertIn('Retry-After', args[-1])

    def test_public_probe_requires_503_marker_and_uninterrupted_get(self):
        self.assertTrue(callable(getattr(deploy, 'verify_maintenance', None)), 'public admission verification is implemented')
        responses = [(503, {'error': {'code': 'v4-write-maintenance'}}), (200, {'basePath': '/dashboard/onboarding-v4'})]
        with patch.object(deploy, 'public_json', side_effect=responses) as probe:
            self.assertTrue(deploy.verify_maintenance(timeout=0)['verified'])
        self.assertEqual(probe.call_args_list[0].args, ('POST', '/api/login', {}))
        self.assertEqual(probe.call_args_list[1].args, ('GET', '/api/config'))

    def test_public_probe_does_not_accept_a_login_response_from_old_web(self):
        self.assertTrue(callable(getattr(deploy, 'verify_maintenance', None)))
        with patch.object(deploy, 'public_json', return_value=(401, {'error': {'code': 'authentication'}})):
            with self.assertRaisesRegex(RuntimeError, 'maintenance'):
                deploy.verify_maintenance(timeout=0)

    def test_drain_waits_for_active_jobs_and_hermes(self):
        self.assertTrue(callable(getattr(deploy, 'wait_drained', None)), 'bounded polling drain is implemented')
        clock = [0]
        jobs = [{'ecosystem': 1, 'chat': 0}, {'ecosystem': 0, 'chat': 0}, {'ecosystem': 0, 'chat': 0}]
        health = {'hermes': {'available': True, 'activeRuns': 0}, 'extractor': {'available': True}}
        with patch.object(deploy, 'state_jobs', side_effect=lambda: jobs.pop(0) if len(jobs)>1 else jobs[0]), patch.object(deploy, 'adapter_health', return_value=health), patch.object(deploy.time, 'monotonic', side_effect=lambda: clock[0]), patch.object(deploy.time, 'sleep', side_effect=lambda seconds: clock.__setitem__(0, clock[0] + seconds)):
            result = deploy.wait_drained(timeout=180, poll=2)
        self.assertEqual(result['ecosystem'], 0)
        self.assertGreaterEqual(clock[0], 107, 'wait 105 seconds then require two zero readings separated by 2 seconds')

    def test_drain_times_out_without_stopping_web(self):
        self.assertTrue(callable(getattr(deploy, 'wait_drained', None)))
        clock = [0]
        health = {'hermes': {'available': True, 'activeRuns': 1}, 'extractor': {'available': True}}
        with patch.object(deploy, 'state_jobs', return_value={'ecosystem': 1}), patch.object(deploy, 'adapter_health', return_value=health), patch.object(deploy, 'command') as commands, patch.object(deploy.time, 'monotonic', side_effect=lambda: clock[0]), patch.object(deploy.time, 'sleep', side_effect=lambda seconds: clock.__setitem__(0, clock[0] + seconds)):
            with self.assertRaisesRegex(RuntimeError, 'active'):
                deploy.wait_drained(timeout=4, poll=2)
            commands.assert_not_called()
        self.assertLessEqual(clock[0], 4)

    def test_health_probe_cannot_extend_the_total_drain_deadline(self):
        clock = [0]
        limits = []
        def health(**kwargs):
            self.assertIn('timeout',kwargs,'pass the remaining drain deadline to the health subprocess')
            limits.append(kwargs['timeout'])
            clock[0] += 1
            return {'hermes':{'available':True,'activeRuns':1},'extractor':{'available':True}}
        with patch.object(deploy,'state_jobs',return_value={'ecosystem':1}), patch.object(deploy,'adapter_health',side_effect=health), patch.object(deploy.time,'monotonic',side_effect=lambda:clock[0]), patch.object(deploy.time,'sleep',side_effect=lambda seconds:clock.__setitem__(0,clock[0]+seconds)):
            with self.assertRaisesRegex(RuntimeError,'active'):
                deploy.wait_drained(timeout=4,poll=2)
        self.assertEqual(limits,[4,1])
        self.assertEqual(clock[0],4)

    def test_gate_removal_uses_owned_id_and_preserves_unrelated_container(self):
        self.assertTrue(callable(getattr(deploy, 'remove_maintenance', None)))
        gate = {'owner': 'synthetic-owner', 'enabled': True, 'removed': False, 'id': 'a' * 64}
        with patch.object(deploy, 'maintenance_identity', return_value={'id': 'b' * 64, 'owner': 'another-owner'}), patch.object(deploy, 'command') as commands:
            with self.assertRaisesRegex(RuntimeError, 'ownership'):
                deploy.remove_maintenance(gate)
            commands.assert_not_called()
        with patch.object(deploy, 'maintenance_identity', return_value={'id': 'a' * 64, 'owner': 'synthetic-owner'}), patch.object(deploy, 'command') as commands:
            deploy.remove_maintenance(gate)
            self.assertEqual(commands.call_args.args[0], ['docker', 'rm', '-f', 'a' * 64])
        self.assertTrue(gate['removed'])


class CutoverTests(unittest.TestCase):
    def exercise(self, failure=None):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name)
        old = root/'old'
        new = root/'new'
        revision = 'b'*40
        for directory in (old/'private', new/'private', root/'data'):
            directory.mkdir(parents=True)
        for release in (old,new):
            for name in ('v4.deploy.env','keep-existing-extractor.override.yml'):
                (release/'private'/name).write_text('Synthetic configuration')
        receipt = root/'egress.json'
        receipt.write_text('{}')
        protected = {deploy.WORKER:{'id':'worker','image':'preserved','imageId':'worker-image','startedAt':'unchanged'}}
        record = {'prepared':True,'revision':revision,'baseRevision':deploy.OLD_WEB_REVISION,'extractorRevision':deploy.EXISTING_EXTRACTOR_REVISION,'privateEnvHash':'digest','pinHash':'digest','oldPinHash':'digest','unchangedRuntimeHashes':{p:'digest' for p in deploy.UNCHANGED_RUNTIME},'webImageId':'new-image','preservedServices':protected,'methodology':deploy.EXPECTED_METHODOLOGY}
        (new/'private/context-evidence-budget-preflight.json').write_text(json.dumps(record))
        image = ['dashboardma-onboarding-v4:'+deploy.OLD_WEB_REVISION]
        status = ['running']
        events = []
        def inspect(name):
            return {'id':'old-web','image':image[0],'imageId':'old-image','startedAt':'unchanged','status':status[0],'health':'healthy','mounts':[]}
        def command(args, **kwargs):
            if 'stop' in args:
                events.append('stop'); status[0]='exited'
            elif 'up' in args:
                target = 'old' if str(old) in args else 'new'
                events.append('up-'+target); status[0]='running'; image[0]='dashboardma-onboarding-v4:'+(deploy.OLD_WEB_REVISION if target=='old' else revision)
            return ''
        def start(gate):
            events.append('enable');gate.update({'attempted':True,'enabled':True,'id':'g'*64})
        def verify(**kwargs):
            events.append('verify-public')
            return {'verified':True}
        def drain(**kwargs):
            events.append('drain')
            if failure=='drain': raise RuntimeError('Synthetic active jobs')
            return {'ecosystem':0,'settleSeconds':105,'zeroSamples':2}
        def healthy(expected):
            target='old' if expected.endswith(deploy.OLD_WEB_REVISION) else 'new'
            events.append('healthy-'+target)
            if failure in ('new','rollback','rollback-adapter','rollback-egress') and target=='new': raise RuntimeError('Synthetic new health failure')
            if failure=='rollback' and target=='old': raise RuntimeError('Synthetic rollback health failure')
            self.assertEqual(image[0],expected)
            return {'image':expected}
        def remove(gate):
            events.append('remove');gate['removed']=True
        mocks = {
            'BACKUPS':root/'backups','DATA':root/'data','EGRESS_RECEIPT':receipt,
            'sha256':lambda _: 'digest','check_source':lambda *_: None,
            'compose':lambda release,*_: ['compose',str(release)],
            'json_command':lambda *_args,**_kwargs: 'new-image',
            'inspect':inspect,'protected_state':lambda:protected,
            'existing_egress':lambda _: {'policyHash':'changed' if failure=='rollback-egress' and 'up-old' in events else 'policy','receiptHash':'receipt'},
            'private_files':lambda *_: [old/'private/v4.deploy.env'],
            'start_maintenance':start,'verify_maintenance':verify,'wait_drained':drain,
            'drain_check':lambda: {'ecosystem':0},'state_jobs':lambda:{'ecosystem':0},
            'command':command,'fingerprint':lambda _: {},
            'apply_egress':lambda _: {'applied':True,'policyHash':'policy'},
            'wait_healthy':healthy,'adapter_health':lambda **_: {'hermes':{'available':not(failure=='rollback-adapter' and 'up-old' in events)},'extractor':{'available':True}},
            'remove_maintenance':remove,
        }
        error=None
        with contextlib.ExitStack() as stack:
            for name,value in mocks.items(): stack.enter_context(patch.object(deploy,name,value))
            stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
            try: deploy.cutover(revision,old,new)
            except RuntimeError as caught: error=caught
        gate = json.loads(next((root/'backups').glob('*/maintenance.json')).read_text())
        return events,gate,error,new

    def test_success_holds_gate_until_new_web_verified_and_records_removal(self):
        events,gate,error,new = self.exercise()
        self.assertIsNone(error)
        self.assertLess(events.index('enable'),events.index('verify-public'))
        self.assertLess(events.index('verify-public'),events.index('drain'))
        self.assertLess(events.index('drain'),events.index('stop'))
        self.assertLess(events.index('healthy-new'),events.index('remove'))
        receipt=json.loads((new/'private/context-evidence-budget-deployment.json').read_text())
        self.assertTrue(receipt['maintenance']['enabled'])
        self.assertTrue(receipt['maintenance']['removed'])

    def test_drain_abort_removes_gate_after_old_health_without_stopping_web(self):
        events,gate,error,_ = self.exercise('drain')
        self.assertRegex(str(error),'before stopping')
        self.assertNotIn('stop',events)
        self.assertNotIn('up-old',events)
        self.assertLess(events.index('healthy-old'),events.index('remove'))
        self.assertTrue(gate['removed'])

    def test_successful_rollback_keeps_data_and_releases_gate_after_old_health(self):
        events,gate,error,_ = self.exercise('new')
        self.assertRegex(str(error),'prior web verified healthy')
        self.assertLess(events.index('up-old'),events.index('healthy-old'))
        self.assertLess(events.index('healthy-old'),events.index('remove'))
        self.assertTrue(gate['removed'])

    def test_rollback_with_unavailable_adapter_keeps_gate_closed(self):
        events,gate,error,_ = self.exercise('rollback-adapter')
        self.assertRegex(str(error),'operator attention')
        self.assertNotIn('remove',events)
        self.assertFalse(gate['removed'])

    def test_rollback_with_unverified_egress_keeps_gate_closed(self):
        events,gate,error,_ = self.exercise('rollback-egress')
        self.assertRegex(str(error),'operator attention')
        self.assertNotIn('remove',events)
        self.assertFalse(gate['removed'])

    def test_incomplete_rollback_keeps_gate_closed_for_operator(self):
        events,gate,error,_ = self.exercise('rollback')
        self.assertRegex(str(error),'operator attention')
        self.assertNotIn('remove',events)
        self.assertFalse(gate['removed'])


class ImageMethodologyTests(unittest.TestCase):
    def test_prepared_image_contains_the_exact_pinned_methodology_without_network(self):
        self.assertTrue(callable(getattr(deploy,'verify_image_methodology',None)))
        expected={'revision':'a0d4f9fdb50482527dd17140f8159e73330c2381','bundleHash':'ca6468e0a1d76ed41df815f632ce83e9fe0ad6caba635d620f78b4a577e54eac','resourceCount':27}
        with patch.object(deploy,'json_command',return_value=expected) as commands:
            self.assertEqual(deploy.verify_image_methodology('b'*40),expected)
        args=commands.call_args.args[0]
        self.assertEqual(args[:4],['docker','run','--rm','--network'])
        self.assertEqual(args[4],'none')
        self.assertIn('--read-only',args)
        self.assertEqual(args[args.index('--entrypoint')+1],'node')
        self.assertNotIn('--env-file',args)
        self.assertNotIn('--volume',args)
        self.assertIn('metadata()',args[-1])

    def test_wrong_image_bundle_rejects_prepare(self):
        self.assertTrue(callable(getattr(deploy,'verify_image_methodology',None)))
        with patch.object(deploy,'json_command',return_value={'revision':'wrong','bundleHash':'wrong','resourceCount':27}):
            with self.assertRaisesRegex(RuntimeError,'methodology'):
                deploy.verify_image_methodology('b'*40)


if __name__ == '__main__':
    unittest.main(verbosity=2)
