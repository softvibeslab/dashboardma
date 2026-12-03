"""No provider calls: diagnosis protocol, read provenance and separate intent contract."""
import importlib.util
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('v4_broker',ROOT/'scripts/onboarding-v4-hermes-broker.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
source={'id':'synthetic-title','kind':'case-field','scope':'case','version':1,'contentHash':'b'*64,'locator':'functional.title','coverage':'complete','text':'Consulta sintética.'}
context={'manifest':{'hash':'a'*64,'sources':[{k:v for k,v in source.items() if k!='text'}]},'sources':[source],'primarySearchCompleted':False,'coverage':{'partial':False},'section':'context','revision':1}
request={'runId':'synthetic-diagnosis','actorId':'synthetic-editor','caseId':'synthetic-case','scope':{'clientId':None,'projectId':None},'context':context,'history':[],'text':'Analizar contexto','intent':'diagnose','diagnosis':{'prompt':'Return a concise JSON diagnosis with referenced findings and questions.'}}
try:m.validate_request(request)
except ValueError as e:raise AssertionError('Dedicated diagnosis intent must be accepted without widening documentary purposes') from e
profile=m.load_profile(ROOT/'integrations/hermes/onboarding-v4');assert m.profile_public(profile)['capabilities']['diagnose'] is True
for bad in [{**request,'documentary':{'purpose':'summary','prompt':'x'}},{**request,'diagnosis':{'prompt':'x','path':'/root'}},{**request,'intent':'documentary','documentary':{'purpose':'diagnose','prompt':'x'}}]:
 try:m.validate_request(bad)
 except ValueError:pass
 else:raise AssertionError('Diagnosis accepted an unapproved envelope')
reply={'status':'needs-answers','summary':'Faltan decisiones.','findings':[{'kind':'known','text':'Hay una consulta.','sourceRefs':['synthetic-title']}],'questions':[]}
try:m.parse_output({'answer':json.dumps(reply),'toolTrace':[]},request)
except ValueError:pass
else:raise AssertionError('Unread diagnostic reference accepted')
result=m.parse_output({'answer':json.dumps(reply),'toolTrace':[{'status':'executed','sourceIds':['synthetic-title']}]},request)
assert result['diagnosisOutput']==reply and 'documentaryOutput' not in result
assert len(m.encode(m.build_provider_request({'model':m.MODEL,'messages':[{'role':'system','content':profile['system']},{'role':'user','content':request['diagnosis']['prompt']}],'tools':m.worker.TOOLS})))<=40000
print('diagnosis-runtime-contract: PASS')
