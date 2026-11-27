"""Synthetic, offline tool contract for a shared question conversation."""
import importlib.util
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('v4_worker',ROOT/'scripts/onboarding-v4-hermes-worker.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
question={'id':'Q-one','text':'What happens offline?','blocking':True,'ownerId':'synthetic-a','questionVersion':2,'questionHash':'c'*64,'status':'pending-answer'}
source={'id':'synthetic-title','kind':'case-field','scope':'case','version':1,'contentHash':'b'*64,'locator':'functional.title','coverage':'complete','text':'Synthetic request.'}
context={'audience':'case','activeQuestion':question,'manifest':{'hash':'a'*64,'sources':[{k:v for k,v in source.items() if k!='text'}]},'sources':[source],'primarySearchCompleted':False,'coverage':{'partial':False},'section':'questions'}
result=m.ContextTools({'runId':'synthetic','context':context}).execute('authorized_context',{})
assert result.get('activeQuestion')==question,'The read tool must expose the server-bound active question'
assert result['sources'][0]['id']=='synthetic-title' and result['unsavedDraftIncluded'] is False
assert len(m.encode(result))<=8000
general=m.ContextTools({'runId':'synthetic','context':{k:v for k,v in context.items() if k not in ('activeQuestion','audience')}}).execute('authorized_context',{})
assert 'activeQuestion' not in general
large={**source,'text':'long synthetic excerpt '*600}
limited=m.ContextTools({'runId':'synthetic','context':{**context,'sources':[large]}}).execute('authorized_context',{})
assert callable(getattr(m,'source_trace',None)),'Executed source coverage must be available for truthful read counts'
assert m.source_trace(limited)=={'sourceIds':['synthetic-title'],'partialSourceIds':['synthetic-title']}
print('question-chat-runtime: PASS')
