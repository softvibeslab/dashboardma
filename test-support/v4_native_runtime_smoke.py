"""Run on the Linux VPS staging only; native Hermes with deterministic fixture inference."""
import importlib.util
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('v4_broker',ROOT/'scripts/onboarding-v4-hermes-broker.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
source={'id':'synthetic-need','kind':'case-field','scope':'case','version':1,'contentHash':'b'*64,'locator':'functional.need','coverage':'ready','text':'The synthetic request requires human review before release.'}
context={'manifest':{'hash':'a'*64,'sources':[{k:v for k,v in source.items() if k!='text'}]},'sources':[source],'primarySearchCompleted':True,'coverage':'case-only','section':'functional','revision':1}
request={'runId':'synthetic-runtime-smoke','actorId':'synthetic-editor','caseId':'synthetic-case','scope':{'clientId':None,'projectId':None},'context':context,'history':[],'text':'What must happen before release?','intent':'ask'}
profile=ROOT/'integrations/hermes/onboarding-v4'
results=[]
for intent,reply in [('ask',{'text':'Debe revisarse con una persona antes de publicar.','operations':[],'citations':['synthetic-need'],'coverage':'case-only'}),('propose',{'text':'Propongo un criterio de revisión humana.','operations':[{'key':'criterion-review','op':'append','field':'criteria','value':{'text':'Revisar el resultado antes de publicar.','expectedOutcome':'Una persona confirma la revisión.','sourceRefs':[]},'evidenceRefs':['synthetic-need'],'explanation':'La necesidad exige revisión humana.'}],'citations':['synthetic-need'],'coverage':'case-only'}),('documentary',{'schema':'synthetic.documentary.test','purpose':'summary','context':'Revisión humana requerida.'}),('diagnose',{'status':'needs-answers','summary':'Falta confirmar la decisión humana.','findings':[{'kind':'known','text':'Se requiere revisión humana.','sourceRefs':['synthetic-need']}],'questions':[{'text':'¿Quién confirma la revisión?','reason':'Identificar la responsabilidad de confirmar.','areaId':None,'blocking':True,'suggestedAnswer':{'text':'','basis':'unknown','sourceRefs':[]},'sourceRefs':['synthetic-need']}]})]:
 req={**request,'runId':'synthetic-runtime-'+intent,'intent':intent}
 if intent=='documentary':req['documentary']={'purpose':'summary','prompt':'Return a JSON documentary summary of the authorized synthetic source.'}
 if intent=='diagnose':req['diagnosis']={'prompt':'Return a concise diagnosis of the authorized synthetic source with referenced findings and questions.'}
 result=m.run_native(profile,request=req,real=False,fixture_reply=reply)
 assert result['profile']['profileId']=='onboarding-v4' and len(result['profile']['skills'])==8
 assert all(result['isolation'].values()) and result['providerRequests']==0
 assert result['inferenceRequests']==2 and result['toolTrace'][0]['sourceIds']==['synthetic-need']
 if intent=='documentary':assert result['documentaryOutput']==reply
 elif intent=='diagnose':assert result['diagnosisOutput']==reply
 else:assert result['text']==reply['text'] and result['operations']==reply['operations']
 results.append({'intent':intent,'profileRevision':result['profile']['profileRevision'],'isolation':result['isolation'],'inferenceRequests':result['inferenceRequests'],'providerRequests':result['providerRequests'],'sourceIds':result['toolTrace'][0]['sourceIds']})
print(json.dumps({'result':'PASS','nativeLoop':True,'inference':'deterministic-fixture','cases':results}))
