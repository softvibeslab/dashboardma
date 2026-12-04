import importlib.util
import json
import tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
path=ROOT/'scripts/onboarding-v4-hermes-broker.py'
assert path.exists(), 'The V4 runtime must implement the approved private profile boundary'
spec=importlib.util.spec_from_file_location('v4_broker',path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
profile=ROOT/'integrations/hermes/onboarding-v4'
p=m.load_profile(profile)
assert p['profileId']=='onboarding-v4' and len(p['skills'])==8
assert 'Onboarding V4' in p['system'] and 'MEMORY' in p['system']
context={'manifest':{'hash':'a'*64,'sources':[{'id':'source-a','kind':'case-field','scope':'case','version':1,'contentHash':'b'*64,'locator':'need','coverage':'ready'}]},'sources':[{'id':'source-a','kind':'case-field','scope':'case','version':1,'contentHash':'b'*64,'locator':'need','coverage':'ready','text':'Human review required.'}],'primarySearchCompleted':True,'coverage':'case-only'}
request={'runId':'run-a','actorId':'actor-a','caseId':'case-a','scope':{'clientId':None,'projectId':None},'context':context,'history':[],'text':'What is required?','intent':'ask'}
tools=m.worker.ContextTools(request)
assert tools.execute('authorized_context',{})['sources'][0]['text']=='Human review required.'
for name,args in [('terminal',{}),('apply',{}),('authorized_context',{'path':'/root'}),('search_related_knowledge',{'query':'x','scope':'common'})]:
 try:tools.execute(name,args)
 except (ValueError,PermissionError):pass
 else:raise AssertionError('Unapproved tool or scope was accepted')
related={'id':'related-a','kind':'document','scope':'same-client','projectId':'project-b','version':1,'contentHash':'c'*64,'locator':'rule','coverage':'ready','text':'Other authorized project rule.'}
ctx={**context,'primarySearchCompleted':False,'sources':context['sources']+[related],'manifest':{**context['manifest'],'sources':context['manifest']['sources']+[{k:v for k,v in related.items() if k!='text'}]}}
ordered=m.worker.ContextTools({**request,'context':ctx,'scope':{'clientId':'client-a','projectId':'project-a'}})
assert len(ordered.execute('authorized_context',{})['sources'])==1
try:ordered.execute('read_authorized_source',{'sourceId':'related-a','version':1})
except PermissionError:pass
else:raise AssertionError('Secondary source bypassed primary retrieval')
ordered.execute('search_project_knowledge',{'query':'review'})
assert ordered.execute('search_related_knowledge',{'query':'rule','scope':'same-client'})['sources'][0]['id']=='related-a'
body={'model':m.MODEL,'messages':[{'role':'system','content':p['system']},{'role':'user','content':'What is required?'}],'tools':m.worker.TOOLS}
wire=m.build_provider_request(body)
assert len(m.encode(wire))<=40000 and wire['max_output_tokens']==2000
try:m.build_provider_request({**body,'messages':[{'role':'user','content':'x'*40001}]})
except ValueError:pass
else:raise AssertionError('Serialized request budget was not enforced')
seen=[]
def runner(**kwargs):
 seen.append(kwargs);return {'text':'Human review required.','operations':[],'citations':['source-a'],'coverage':'case-only','profile':m.profile_public(p,real=False),'toolTrace':[]}
with tempfile.TemporaryDirectory() as directory:
 broker=m.Broker(directory,profile,runner=runner)
 result=broker.execute(request);assert result['contextHash']=='a'*64
 assert broker.execute(request)==result and len(seen)==1
 try:broker.execute({**request,'text':'Different request'})
 except ValueError:pass
 else:raise AssertionError('Conflicting replay accepted')
print('runtime-contract: PASS')
# Documentary references must be read by a real permitted tool, just like chat citations.
for output in [{'businessNeed':{'text':'x','sourceRefs':['source-a']}},{'attachments':[{'sourceRef':'source-a'}]}]:
 try:m.parse_output({'answer':json.dumps(output),'toolTrace':[]},{**request,'intent':'documentary'})
 except ValueError:pass
 else:raise AssertionError('Documentary output cited an unread source')
 assert m.parse_output({'answer':json.dumps(output),'toolTrace':[{'status':'executed','sourceIds':['source-a']}]},{**request,'intent':'documentary'})['documentaryOutput']==output
# A stale private socket may be replaced; a listening socket or non-socket must survive.
import socket
with tempfile.TemporaryDirectory() as directory:
 sockpath=Path(directory)/'agent.sock'
 sock=socket.socket(socket.AF_UNIX);sock.bind(str(sockpath));sock.close()
 m.prepare_socket(sockpath);assert not sockpath.exists()
 sock=socket.socket(socket.AF_UNIX);sock.bind(str(sockpath));sock.listen()
 try:m.prepare_socket(sockpath)
 except ValueError:pass
 else:raise AssertionError('Active socket was replaced')
 assert sockpath.exists();sock.close();sockpath.unlink();sockpath.write_text('preserve')
 try:m.prepare_socket(sockpath)
 except ValueError:pass
 else:raise AssertionError('Non-socket was replaced')
 assert sockpath.read_text()=='preserve'
print('documentary-read-and-restart: PASS')
# SSE transport metadata can exceed 256 KiB while the model output remains in budget.
import io
final={'id':'synthetic-response','status':'completed','output':[{'type':'message','content':[{'type':'output_text','text':'{"text":"Synthetic summary"}'}]}],'usage':{'input_tokens':400,'output_tokens':500,'total_tokens':900}}
wire=b''.join(b'data: '+json.dumps({'type':'response.output_text.delta','delta':'x'*1000}).encode()+b'\n\n' for _ in range(300))+b'data: '+json.dumps({'type':'response.completed','response':final}).encode()+b'\n\n'
class Response(io.BytesIO):status=200
class Connection:
 sock=None
 def __init__(self,*args,**kwargs):pass
 def request(self,*args,**kwargs):pass
 def getresponse(self):return Response(wire)
 def close(self):pass
original_connection=m.http.client.HTTPSConnection;original_credential=m.native.provider_credential
try:
 m.http.client.HTTPSConnection=Connection;m.native.provider_credential=lambda:('synthetic-token','')
 completion,usage=m.provider(body,10);assert usage['output_tokens']==500
finally:m.http.client.HTTPSConnection=original_connection;m.native.provider_credential=original_credential
print('bounded-sse-metadata: PASS')
