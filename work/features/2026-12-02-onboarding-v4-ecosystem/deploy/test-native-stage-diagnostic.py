"""Local-only checks: fake broker, no network or Hermes credentials."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('native-stage-diagnostic.py')
SECRET = 'SYNTHETIC_SECRET_DO_NOT_PRINT'
FAKE = '''import json,sys
from pathlib import Path
ROOT=Path(__file__).parent
def validate_request(request):
    assert request['actorId']=='synthetic-ecosystem-smoke'
def provider(body,timeout):
    print('SYNTHETIC_SECRET_DO_NOT_PRINT')
    print('SYNTHETIC_SECRET_DO_NOT_PRINT',file=sys.stderr)
    return {'choices':[{'message':{'content':'SYNTHETIC_SECRET_DO_NOT_PRINT'}}]}, {'input_tokens':12,'output_tokens':7,'total_tokens':19,'secret':'SYNTHETIC_SECRET_DO_NOT_PRINT'}
def parse_output(result,request):
    if request.get('fail'): raise TypeError('SYNTHETIC_SECRET_DO_NOT_PRINT')
    return {'text':'SYNTHETIC_SECRET_DO_NOT_PRINT','operations':[],'citations':[],'toolTrace':[]}
def run_native(profile_dir,request,real):
    assert real is True
    for i in range(2): provider({'messages':[{'content':'SYNTHETIC_SECRET_DO_NOT_PRINT'}]},45)
    refs=[{'sourceId':'SYNTHETIC_SECRET_DO_NOT_PRINT'}] if request.get('fail') else ['synthetic-source']
    return parse_output({'answer':json.dumps({'text':'SYNTHETIC_SECRET_DO_NOT_PRINT','operations':[{'evidenceRefs':refs}],'citations':['synthetic-source']}),'toolTrace':[]},request)
class Broker:
    def __init__(self,*args,**kwargs): raise AssertionError('Broker must not be instantiated')
def serve(*args,**kwargs): raise AssertionError('Service must not be started')
'''

class NativeDiagnosticTests(unittest.TestCase):
    def run_probe(self, payload, broker=FAKE):
        self.assertTrue(SCRIPT.is_file(), 'the isolated diagnostic does not exist yet')
        with tempfile.TemporaryDirectory(prefix='v4-diagnostic-test-') as directory:
            root=Path(directory); script=root/'fake-broker.py'; request=root/'payload.json'
            script.write_text(broker); request.write_text(json.dumps(payload))
            result=subprocess.run([sys.executable,str(SCRIPT),str(script),str(request)],capture_output=True,text=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'},timeout=10)
            self.assertNotIn(SECRET,result.stdout+result.stderr)
            self.assertEqual(result.stderr,'')
            return result,[json.loads(line) for line in result.stdout.splitlines()]

    def test_rejects_non_synthetic_actor_before_importing_broker(self):
        result,events=self.run_probe({'actorId':'other-actor'},broker="raise RuntimeError('must-not-import')")
        self.assertNotEqual(result.returncode,0)
        self.assertEqual(events[-1]['error']['code'],'invalid-synthetic-actor')

    def test_success_emits_metrics_only_without_daemon_or_database(self):
        result,events=self.run_probe({'actorId':'synthetic-ecosystem-smoke'})
        self.assertEqual(result.returncode,0,result.stdout)
        self.assertEqual(len([e for e in events if e['event']=='provider-start']),2)
        completed=[e for e in events if e['event']=='provider-returned']
        self.assertTrue(all(e['usage']=={'input_tokens':12,'output_tokens':7,'total_tokens':19} for e in completed))
        self.assertEqual(events[-1]['event'],'diagnostic-completed')
        self.assertEqual(events[-1]['providerRequests'],2)

    def test_parser_failure_keeps_reference_shape_and_safe_stack_without_exception_text(self):
        result,events=self.run_probe({'actorId':'synthetic-ecosystem-smoke','fail':True})
        self.assertNotEqual(result.returncode,0)
        shape=next(e for e in events if e['event']=='parse-start')
        self.assertEqual(shape['shape']['evidenceRefTypes'],['dict'])
        error=events[-1]['error']; self.assertEqual(error['class'],'TypeError');self.assertEqual(error['code'],'unclassified')
        self.assertTrue(error['frames'])
        for frame in error['frames']:
            self.assertEqual(set(frame),{'file','line','name'})
            self.assertNotIn('/',frame['file'])

    def test_known_inference_budget_error_preserves_code_without_raw_result(self):
        fake=FAKE.replace("if request.get('fail'): raise TypeError('SYNTHETIC_SECRET_DO_NOT_PRINT')","if request.get('fail'): raise ValueError('inference-budget')")
        result,events=self.run_probe({'actorId':'synthetic-ecosystem-smoke','fail':True},broker=fake)
        self.assertNotEqual(result.returncode,0)
        self.assertEqual(events[-1]['error']['code'],'inference-budget')

if __name__=='__main__':
    unittest.main()
