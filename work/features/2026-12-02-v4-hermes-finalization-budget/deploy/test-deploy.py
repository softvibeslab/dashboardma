"""Offline checks only: temporary synthetic files and mocked operational calls."""
import importlib.util
import contextlib
import io
import json
from pathlib import Path
import shutil
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('finalization_deploy',Path(__file__).with_name('hermes-finalization-deploy.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class SafetyTests(unittest.TestCase):
    def test_drain_counts_ecosystem_jobs(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'cases').mkdir()
            (root/'cases/synthetic.json').write_text(json.dumps({'ecosystem':{'jobs':[{'status':'running'},{'status':'failed'}]}}))
            with patch.object(m,'DATA',root):self.assertEqual(m.state_jobs().get('ecosystem'),1)

    def test_gate_is_owned_post_only_without_configuration_mounts(self):
        self.assertTrue(callable(getattr(m,'maintenance_command',None)),'Native cutover must close POST admission with an owned gate')
        args=m.maintenance_command('synthetic-owner')
        self.assertIn(m.GATE_OWNER_LABEL+'=synthetic-owner',args)
        self.assertTrue(any('Method(`POST`)' in value for value in args))
        self.assertFalse(any(value in args for value in ['--env-file','--volume','-v']))

    def test_python_only_release_rejects_node_change(self):
        with tempfile.TemporaryDirectory() as directory:
            old,new=Path(directory)/'old',Path(directory)/'new'
            for root in (old,new):
                for relative in m.UNCHANGED_RUNTIME:
                    p=root/'source'/relative;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('same')
                for folder in ['src','public','deploy']:(root/'source'/folder).mkdir(exist_ok=True)
                for name in ['package.json','Dockerfile.onboarding-v4']:(root/'source'/name).write_text('same')
                (root/'source/src/example.js').write_text('old' if root==old else 'changed')
            with self.assertRaisesRegex(RuntimeError,'web|Web|Node'):
                m.check_source(old,new)

    def test_database_semantics_detect_changed_job_without_exporting_rows(self):
        self.assertTrue(callable(getattr(m,'broker_database_state',None)),'Broker database needs a semantic preservation check')
        with tempfile.TemporaryDirectory() as directory:
            file=Path(directory)/'jobs.sqlite'
            with sqlite3.connect(file) as db:
                db.execute('CREATE TABLE jobs(actor TEXT,case_id TEXT,run_id TEXT,fingerprint TEXT,status TEXT,result TEXT,created REAL)')
                db.execute('INSERT INTO jobs VALUES (?,?,?,?,?,?,?)',('synthetic-person','synthetic-case','synthetic-run','hash','failed-no-retry',None,1.0))
            with patch.object(m,'BROKER_DB',file):
                first=m.broker_database_state()
                with sqlite3.connect(file) as db:db.execute("UPDATE jobs SET status='completed'")
                second=m.broker_database_state()
            self.assertNotEqual(first['logicalHash'],second['logicalHash'])
            self.assertNotIn('synthetic-person',json.dumps(first));self.assertEqual(first['rows'],1)

    def test_another_gate_owner_is_never_removed(self):
        with patch.object(m,'maintenance_identity',return_value={'id':'a'*64,'owner':'another'}), patch.object(m,'command') as run:
            with self.assertRaisesRegex(RuntimeError,'ownership'):
                m.remove_maintenance({'owner':'ours','id':'a'*64})
            run.assert_not_called()

    def test_database_byte_metadata_change_does_not_hide_semantic_change(self):
        before={'rows':1,'running':0,'logicalHash':'same','schemaHash':'same','files':{'jobs.sqlite':'old'}}
        after={**before,'files':{'jobs.sqlite':'new'}}
        self.assertTrue(m.database_preserved(before,after)['metadataChanged'])
        with self.assertRaisesRegex(RuntimeError,'semantics'):
            m.database_preserved(before,{**after,'logicalHash':'different'})


class Fixture:
    """Isolated synthetic filesystem; every operational command must match the fake."""
    def __init__(self, directory, only_worker=False):
        self.root=Path(directory);self.old=self.root/'old';self.new=self.root/'new'
        self.events=[];self.web_up=True;self.hermes_up=True;self.gate=False;self.fail=None;self.failed=False
        self.health={'hermes':{'available':True,'activeRuns':0,'profileId':'synthetic-profile','profileRevision':'a'*64,'hermesCommit':m.RUNTIME_COMMIT,'model':'synthetic-model'},'extractor':{'available':True}}
        self.targets={self.root/'runtime/broker.py':'scripts/onboarding-v4-hermes-broker.py',self.root/'runtime/worker.py':'scripts/onboarding-v4-hermes-worker.py'}
        for root in (self.old,self.new):
            for folder in ('src','public','deploy','scripts','integrations/hermes/onboarding-v4','private'):
                (root/'source'/folder).mkdir(parents=True,exist_ok=True)
            for relative in ('package.json','Dockerfile.onboarding-v4',*m.UNCHANGED_RUNTIME):
                file=root/'source'/relative;file.parent.mkdir(parents=True,exist_ok=True);file.write_text('same')
            for target,relative in self.targets.items():
                changed=root==self.new and (not only_worker or target.name=='worker.py')
                (root/'source'/relative).write_text('new' if changed else 'old')
            (root/'private').mkdir();(root/'private/v4.deploy.env').write_text('V4_RELEASE='+m.OLD_WEB_REVISION)
            (root/'private/keep-existing-extractor.override.yml').write_text('same-pin')
        self.native=self.root/'3cd3a11af02f0f7d07e175d19e5d75de45e7c7cd'
        shutil.copytree(self.old,self.native)
        for target in self.targets:
            target.parent.mkdir(exist_ok=True);target.write_text('old')
        self.data=self.root/'data';(self.data/'cases').mkdir(parents=True)
        (self.data/'cases/synthetic.json').write_text('{"revision":1,"ecosystem":{"jobs":[]}}')
        self.db=self.root/'jobs.sqlite'
        with sqlite3.connect(self.db) as db:
            db.execute('CREATE TABLE jobs(actor TEXT,case_id TEXT,run_id TEXT,fingerprint TEXT,status TEXT,result TEXT,created REAL)')
            db.execute("INSERT INTO jobs VALUES('synthetic-actor','synthetic-case','synthetic-run','hash','failed-no-retry',NULL,1.0)")
        self.egress=self.root/'egress.json';self.egress.write_text('{}')
        self.backups=self.root/'backups'
        self.protected={name:{'image':'dashboardma-onboarding-v4-extractor:'+m.EXISTING_EXTRACTOR_REVISION if name==m.WORKER else name,'id':name} for name in m.PROTECTED}
        self.hermes_identity={'ActiveState':'active','SubState':'running','MainPID':'123','ExecMainStartTimestampMonotonic':'1'}

    def inspect(self,name):
        if name!=m.CONTAINER:return {**self.protected[name],'health':'healthy'}
        return {'id':'web','image':'dashboardma-onboarding-v4:'+m.OLD_WEB_REVISION,'imageId':'same-image','startedAt':'same-start',
                'status':'running' if self.web_up else 'exited','health':'healthy','mounts':[]}

    def command(self,args,**kwargs):
        if args==['compose','config','--quiet']:return ''
        if args==['compose','stop','-t','30','onboarding-v4']:
            self.events.append('stop-web');self.web_up=False;return ''
        if args==['compose','up','-d','--no-deps','onboarding-v4']:
            self.events.append('start-web');self.web_up=True;return ''
        if args==['systemctl','stop',m.HERMES_UNIT]:
            self.events.append('stop-hermes');self.hermes_up=False;return ''
        if args==['systemctl','start',m.HERMES_UNIT]:
            self.events.append('start-hermes');self.hermes_up=True;return ''
        raise AssertionError('Unexpected operational command: '+str(args))

    def gate_start(self,gate):
        self.events.append('gate-on');self.gate=True;gate.update(attempted=True,id='a'*64,enabled=True)

    def gate_remove(self,gate):
        self.events.append('gate-off');self.gate=False;gate['removed']=True

    def drained(self):
        self.events.append('drain');return {**self.health,'ecosystem':0}

    def stopped(self):
        if self.hermes_up:raise AssertionError('Hermes must stop before snapshot')
        self.events.append('verify-stopped')

    def database(self,real):
        self.events.append('snapshot-db' if not self.hermes_up else 'verify-db')
        if not self.hermes_up and self.web_up:raise AssertionError('Web must stop before DB snapshot')
        return real()

    def copy(self,source,target,real):
        if self.hermes_up:raise AssertionError('Native script copied while daemon running')
        self.events.append('copy-'+target.name+('-new' if str(source).startswith(str(self.new)) else '-old'))
        if self.fail=='partial-copy' and target.name=='worker.py' and not self.failed:
            self.failed=True;raise OSError('synthetic partial-copy failure')
        return real(source,target)

    def healthy(self,image):
        if self.fail=='web-health' and not self.failed:
            self.failed=True;raise RuntimeError('synthetic health failure')
        return {key:self.inspect(m.CONTAINER)[key] for key in ('id','image','imageId','startedAt')}

    @contextlib.contextmanager
    def patched(self):
        real_db=m.broker_database_state;real_copy=m.atomic_copy
        values={'DATA':self.data,'BROKER_DB':self.db,'BACKUPS':self.backups,'HERMES_FILES':self.targets,'EGRESS_RECEIPT':self.egress,'RELEASES':self.root,
            'inspect':self.inspect,'protected_state':lambda:self.protected,'hermes_state':lambda:self.hermes_identity,
            'profile_fingerprint':lambda:{'SOUL.md':'same-profile'},'runtime_fingerprint':lambda:{'commit':m.RUNTIME_COMMIT,'files':{}},
            'compose':lambda *args:['compose'],'command':self.command,'staged_profile':lambda root:self.health['hermes'],
            'adapter_health':lambda **kw:self.health,'compose_health':lambda args:self.health,
            'wait_hermes':lambda *args:self.health['hermes'],'require_hermes_stopped':self.stopped,
            'existing_egress':lambda script:{'policyHash':'same-policy','receiptHash':'same-receipt'},
            'apply_egress':lambda script:{'policyHash':'same-policy','applied':True},'wait_healthy':self.healthy,
            'maintenance_identity':lambda:None,'start_maintenance':self.gate_start,'remove_maintenance':self.gate_remove,
            'verify_maintenance':lambda:{'verified':True},'wait_drained':self.drained,
            'broker_database_state':lambda:self.database(real_db),'atomic_copy':lambda s,t:self.copy(s,t,real_copy)}
        with contextlib.ExitStack() as stack:
            for key,value in values.items():stack.enter_context(patch.object(m,key,value))
            stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
            yield

    def prepare(self):m.prepare('b'*40,self.old,self.new)
    def cutover(self):m.cutover('b'*40,self.old,self.new)


class SequenceTests(unittest.TestCase):
    def test_native_base_can_advance_while_web_image_remains_pinned(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            native_revision='3cd3a11af02f0f7d07e175d19e5d75de45e7c7cd'
            for relative in f.targets.values():(f.old/'source'/relative).write_text('obsolete-web-native')
            with f.patched(),patch.object(m,'RELEASES',f.root):
                f.prepare();f.cutover()
                receipt=json.loads(m.receipt_path(f.new,'deployment').read_text())
            self.assertEqual(receipt['nativeBaseRevision'],native_revision)
            self.assertEqual(receipt['webRevision'],m.OLD_WEB_REVISION)

    def test_prepare_does_not_restart_build_or_write_data(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            with f.patched():
                before=m.fingerprint(f.data);db=m.sha256(f.db);f.prepare()
                self.assertEqual(f.events,[]);self.assertEqual(before,m.fingerprint(f.data));self.assertEqual(db,m.sha256(f.db))

    def test_success_stops_writers_before_snapshot_and_preserves_same_web(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            with f.patched():
                f.prepare();f.cutover()
                receipt=json.loads(m.receipt_path(f.new,'deployment').read_text())
            self.assertTrue(receipt['published']);self.assertEqual(receipt['webRevision'],m.OLD_WEB_REVISION)
            self.assertTrue(receipt['brokerDatabase']['semanticsPreserved']);self.assertFalse(f.gate)
            self.assertLess(f.events.index('gate-on'),f.events.index('drain'))
            self.assertLess(f.events.index('stop-web'),f.events.index('stop-hermes'))
            self.assertLess(f.events.index('stop-hermes'),f.events.index('snapshot-db'))
            self.assertLess(f.events.index('snapshot-db'),f.events.index('copy-broker.py-new'))
            self.assertEqual(f.events[-1],'gate-off')

    def test_only_changed_reviewed_script_is_replaced(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory,only_worker=True)
            with f.patched():f.prepare();f.cutover()
            self.assertIn('copy-worker.py-new',f.events);self.assertNotIn('copy-broker.py-new',f.events)

    def test_broker_only_update_preserves_worker_from_native_base(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            (f.new/'source/scripts/onboarding-v4-hermes-worker.py').write_text('old')
            with f.patched():f.prepare();f.cutover()
            self.assertIn('copy-broker.py-new',f.events);self.assertNotIn('copy-worker.py-new',f.events)
            self.assertEqual(next(t for t in f.targets if t.name=='worker.py').read_text(),'old')

    def test_preflight_for_another_native_base_cannot_stop_services(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            with f.patched():
                f.prepare();file=m.receipt_path(f.new,'preflight');value=json.loads(file.read_text())
                value['nativeBaseRevision']='0'*40;file.write_text(json.dumps(value))
                with self.assertRaisesRegex(RuntimeError,'exact native release'):f.cutover()
            self.assertEqual(f.events,[])

    def test_second_script_failure_restores_prior_scripts_without_restoring_database(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory);f.fail='partial-copy'
            with f.patched():
                before=m.sha256(f.db);f.prepare()
                with self.assertRaisesRegex(RuntimeError,'prior scripts'):f.cutover()
                self.assertEqual(before,m.sha256(f.db))
            self.assertTrue(all(p.read_text()=='old' for p in f.targets));self.assertTrue(f.web_up and f.hermes_up);self.assertFalse(f.gate)
            receipt=json.loads(next(f.backups.glob('*/rollback.json')).read_text())
            self.assertFalse(receipt['databaseRestored']);self.assertFalse(receipt['dataRestored']);self.assertEqual(receipt['errors'],[])

    def test_new_web_health_failure_restores_scripts_and_same_web(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory);f.fail='web-health'
            with f.patched():
                f.prepare()
                with self.assertRaisesRegex(RuntimeError,'prior scripts'):f.cutover()
            self.assertTrue(all(p.read_text()=='old' for p in f.targets));self.assertFalse(f.gate)

    def test_failed_rollback_leaves_gate_closed(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            with f.patched():
                f.prepare()
                with patch.object(m,'wait_healthy',side_effect=RuntimeError('synthetic unavailable')):
                    with self.assertRaisesRegex(RuntimeError,'operator attention'):f.cutover()
            self.assertTrue(f.gate)

    def test_semantic_database_change_is_not_restored_or_reopened(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            def start_then_change(image):
                with sqlite3.connect(f.db) as db:db.execute("UPDATE jobs SET status='completed'")
                return f.healthy(image)
            with f.patched():
                f.prepare()
                with patch.object(m,'wait_healthy',side_effect=start_then_change):
                    with self.assertRaisesRegex(RuntimeError,'operator attention'):f.cutover()
            self.assertTrue(f.gate)
            with sqlite3.connect(f.db) as db:self.assertEqual(db.execute('SELECT status FROM jobs').fetchone()[0],'completed')

    def test_source_drift_prevents_stopping_services(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            with f.patched():
                f.prepare();(f.new/'source/scripts/onboarding-v4-hermes-worker.py').write_text('unexpected')
                with self.assertRaisesRegex(RuntimeError,'Prepared native source'):f.cutover()
            self.assertEqual(f.events,[])

    def test_running_broker_row_never_restarts_writer_or_reopens_gate(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory)
            with sqlite3.connect(f.db) as db:db.execute("UPDATE jobs SET status='running'")
            with f.patched():
                f.prepare()
                with self.assertRaisesRegex(RuntimeError,'operator attention'):f.cutover()
            self.assertNotIn('start-hermes',f.events);self.assertTrue(f.gate)
            with sqlite3.connect(f.db) as db:self.assertEqual(db.execute('SELECT status FROM jobs').fetchone()[0],'running')

    def test_receipt_failure_after_reopening_admission_never_restarts_services(self):
        with tempfile.TemporaryDirectory() as directory:
            f=Fixture(directory);real=m.write_json
            def write(path,value):
                if path.name.endswith('-deployment.json'):raise OSError('synthetic full disk')
                return real(path,value)
            with f.patched():
                f.prepare()
                with patch.object(m,'write_json',side_effect=write):
                    with self.assertRaisesRegex(RuntimeError,'finalization needs operator'):f.cutover()
            self.assertEqual(f.events.count('stop-hermes'),1);self.assertEqual(f.events.count('stop-web'),1)
            self.assertFalse(f.gate);self.assertTrue(all(p.read_text()=='new' for p in f.targets))

if __name__=='__main__':unittest.main()
